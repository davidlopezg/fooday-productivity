alter table public.daily_plans
  add column if not exists capacidad_calculada text not null default 'media'
    check (capacidad_calculada in ('alta','media','baja')),
  add column if not exists capacidad_elegida text not null default 'media'
    check (capacidad_elegida in ('alta','media','baja'));

drop function if exists public.guardar_daily_plan(date, uuid, jsonb);
create or replace function public.guardar_daily_plan(
  p_fecha date,
  p_checkin_id uuid,
  p_tareas jsonb,
  p_capacidad_calculada text,
  p_capacidad_elegida text
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_owner uuid := auth.uid();
  v_plan uuid;
  v_count integer := jsonb_array_length(coalesce(p_tareas, '[]'::jsonb));
begin
  if v_owner is null then raise exception 'No autenticado'; end if;
  if v_count > 3 then raise exception 'El plan admite como máximo tres tareas'; end if;
  if p_capacidad_calculada not in ('alta','media','baja') or p_capacidad_elegida not in ('alta','media','baja') then
    raise exception 'Capacidad no válida';
  end if;
  if p_checkin_id is not null and not exists (
    select 1 from public.daily_checkins c where c.id=p_checkin_id and c.owner_id=v_owner and c.fecha=p_fecha
  ) then raise exception 'El check-in no pertenece a este día o usuario'; end if;

  insert into public.daily_plans(owner_id,fecha,checkin_id,checkin_respondido,capacidad_calculada,capacidad_elegida,estado)
  values(v_owner,p_fecha,p_checkin_id,p_checkin_id is not null,p_capacidad_calculada,p_capacidad_elegida,'confirmado')
  on conflict(owner_id,fecha) do update set
    checkin_id=excluded.checkin_id,
    checkin_respondido=excluded.checkin_respondido,
    capacidad_calculada=excluded.capacidad_calculada,
    capacidad_elegida=excluded.capacidad_elegida,
    estado='confirmado',updated_at=now()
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
revoke all on function public.guardar_daily_plan(date,uuid,jsonb,text,text) from public;
grant execute on function public.guardar_daily_plan(date,uuid,jsonb,text,text) to authenticated;

drop policy if exists own_insert on public.daily_plans;
drop policy if exists own_update on public.daily_plans;
create policy own_insert on public.daily_plans for insert to authenticated
  with check ((select auth.uid()) = owner_id and (
    checkin_id is null or exists (
      select 1 from public.daily_checkins c where c.id=checkin_id and c.owner_id=(select auth.uid())
    )
  ));
create policy own_update on public.daily_plans for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id and (
    checkin_id is null or exists (
      select 1 from public.daily_checkins c where c.id=checkin_id and c.owner_id=(select auth.uid())
    )
  ));

drop policy if exists own_insert on public.daily_plan_tasks;
drop policy if exists own_update on public.daily_plan_tasks;
create policy own_insert on public.daily_plan_tasks for insert to authenticated
  with check ((select auth.uid()) = owner_id
    and exists (select 1 from public.daily_plans p where p.id=plan_id and p.owner_id=(select auth.uid()))
    and exists (select 1 from public.tareas t where t.id=tarea_id and t.owner_id=(select auth.uid())));
create policy own_update on public.daily_plan_tasks for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id
    and exists (select 1 from public.daily_plans p where p.id=plan_id and p.owner_id=(select auth.uid()))
    and exists (select 1 from public.tareas t where t.id=tarea_id and t.owner_id=(select auth.uid())));
