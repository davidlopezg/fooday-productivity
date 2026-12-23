-- Plan Diario adaptativo: check-in, capacidad elegida y cierre del día.
create table if not exists public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fecha date not null,
  despertar text not null, mente text not null, cuerpo text not null,
  rueda text not null, necesidad text not null,
  puntuacion smallint not null check (puntuacion between 0 and 8),
  capacidad_calculada text not null check (capacidad_calculada in ('alta','media','baja')),
  capacidad_elegida text not null check (capacidad_elegida in ('alta','media','baja')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint daily_checkins_owner_fecha_unique unique(owner_id, fecha)
);
create table if not exists public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fecha date not null,
  checkin_id uuid references public.daily_checkins(id) on delete set null,
  checkin_respondido boolean not null default true,
  estado text not null default 'confirmado' check (estado in ('propuesto','confirmado','cerrado')),
  realismo text check (realismo in ('poco_para_mi','justo','demasiado')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint daily_plans_owner_fecha_unique unique(owner_id, fecha)
);
create table if not exists public.daily_plan_tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid not null references public.daily_plans(id) on delete cascade,
  tarea_id uuid not null references public.tareas(id) on delete cascade,
  rol text not null check (rol in ('critica','complementaria')),
  orden smallint not null check (orden between 1 and 3),
  minutos integer not null check (minutos between 1 and 240),
  primer_paso text,
  resultado text not null default 'pendiente' check (resultado in ('pendiente','hecha','parcial','movida')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint daily_plan_tasks_plan_tarea_unique unique(plan_id, tarea_id),
  constraint daily_plan_tasks_plan_orden_unique unique(plan_id, orden)
);
create index if not exists idx_daily_checkins_owner_fecha on public.daily_checkins(owner_id, fecha desc);
create index if not exists idx_daily_plans_owner_fecha on public.daily_plans(owner_id, fecha desc);
create index if not exists idx_daily_plan_tasks_owner_plan on public.daily_plan_tasks(owner_id, plan_id, orden);

do $$
declare t text;
begin
  foreach t in array array['daily_checkins','daily_plans','daily_plan_tasks'] loop
    execute format('drop trigger if exists %I on public.%I', 'trg_'||t||'_updated', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', 'trg_'||t||'_updated', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists own_select on public.%I', t);
    execute format('drop policy if exists own_insert on public.%I', t);
    execute format('drop policy if exists own_update on public.%I', t);
    execute format('drop policy if exists own_delete on public.%I', t);
    execute format('create policy own_select on public.%I for select to authenticated using ((select auth.uid()) = owner_id)', t);
    execute format('create policy own_insert on public.%I for insert to authenticated with check ((select auth.uid()) = owner_id)', t);
    execute format('create policy own_update on public.%I for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id)', t);
    execute format('create policy own_delete on public.%I for delete to authenticated using ((select auth.uid()) = owner_id)', t);
  end loop;
end $$;

revoke all on public.daily_checkins, public.daily_plans, public.daily_plan_tasks from public, anon;
grant select, insert, update, delete on public.daily_checkins, public.daily_plans, public.daily_plan_tasks to authenticated;

create or replace function public.guardar_daily_plan(p_fecha date, p_checkin_id uuid, p_tareas jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  v_owner uuid := auth.uid();
  v_plan uuid;
  v_count integer := jsonb_array_length(coalesce(p_tareas, '[]'::jsonb));
begin
  if v_owner is null then raise exception 'No autenticado'; end if;
  if v_count > 3 then raise exception 'El plan admite como máximo tres tareas'; end if;
  if p_checkin_id is not null and not exists (
    select 1 from public.daily_checkins c where c.id=p_checkin_id and c.owner_id=v_owner and c.fecha=p_fecha
  ) then raise exception 'El check-in no pertenece a este día o usuario'; end if;
  insert into public.daily_plans(owner_id,fecha,checkin_id,checkin_respondido,estado)
  values(v_owner,p_fecha,p_checkin_id,p_checkin_id is not null,'confirmado')
  on conflict(owner_id,fecha) do update set checkin_id=excluded.checkin_id,checkin_respondido=excluded.checkin_respondido,estado='confirmado',updated_at=now()
  returning id into v_plan;

  if exists (
    select 1 from jsonb_to_recordset(coalesce(p_tareas,'[]'::jsonb))
      as x(tarea_id uuid,rol text,orden integer,minutos integer,primer_paso text)
    where x.rol not in ('critica','complementaria') or x.minutos is null or x.minutos<1 or x.minutos>240
      or x.orden is null or x.orden<1 or x.orden>3
  ) then raise exception 'Datos de tarea no válidos'; end if;
  if (select count(distinct tarea_id) from jsonb_to_recordset(coalesce(p_tareas,'[]'::jsonb))
      as x(tarea_id uuid,rol text,orden integer,minutos integer,primer_paso text)) <> v_count
  then raise exception 'Hay tareas duplicadas'; end if;
  if v_count > 0 and (
    select count(*) from jsonb_to_recordset(coalesce(p_tareas,'[]'::jsonb))
      as x(tarea_id uuid,rol text,orden integer,minutos integer,primer_paso text)
    join public.tareas t on t.id=x.tarea_id and t.owner_id=v_owner and t.estado in ('pendiente','en_progreso')
  ) <> v_count then raise exception 'Una tarea ya no está disponible'; end if;
  if exists (
    select 1 from jsonb_to_recordset(coalesce(p_tareas,'[]'::jsonb))
      as x(tarea_id uuid,rol text,orden integer,minutos integer,primer_paso text)
    where (x.orden=1 and x.rol<>'critica') or (x.orden>1 and x.rol<>'complementaria')
  ) then raise exception 'El orden y el rol de las tareas no coinciden'; end if;

  delete from public.daily_plan_tasks where plan_id=v_plan and owner_id=v_owner;
  insert into public.daily_plan_tasks(owner_id,plan_id,tarea_id,rol,orden,minutos,primer_paso)
  select v_owner,v_plan,x.tarea_id,x.rol,x.orden,x.minutos,nullif(x.primer_paso,'')
  from jsonb_to_recordset(coalesce(p_tareas,'[]'::jsonb))
    as x(tarea_id uuid,rol text,orden integer,minutos integer,primer_paso text);
  return v_plan;
end;
$$;
revoke all on function public.guardar_daily_plan(date,uuid,jsonb) from public;
grant execute on function public.guardar_daily_plan(date,uuid,jsonb) to authenticated;
