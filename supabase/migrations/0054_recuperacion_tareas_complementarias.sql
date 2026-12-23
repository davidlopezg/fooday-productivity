-- Selección manual de tareas complementarias del Plan Diario.
-- Las tareas siguen viviendo en public.tareas; esta tabla solo guarda
-- referencias ordenadas para el compromiso de un usuario y un día.
create table if not exists public.recuperacion_tareas_dia (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fecha date not null,
  tarea_id uuid not null references public.tareas(id) on delete cascade,
  orden integer not null check (orden between 1 and 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recuperacion_tareas_dia_owner_fecha_tarea_unique unique (owner_id, fecha, tarea_id),
  constraint recuperacion_tareas_dia_owner_fecha_orden_unique unique (owner_id, fecha, orden)
);

create index if not exists idx_recuperacion_tareas_dia_fecha
  on public.recuperacion_tareas_dia(owner_id, fecha, orden);

drop trigger if exists trg_recuperacion_tareas_dia_updated on public.recuperacion_tareas_dia;
create trigger trg_recuperacion_tareas_dia_updated
  before update on public.recuperacion_tareas_dia
  for each row execute function public.set_updated_at();

grant select, insert, update, delete on table public.recuperacion_tareas_dia to authenticated;
alter table public.recuperacion_tareas_dia enable row level security;

drop policy if exists "own_select" on public.recuperacion_tareas_dia;
drop policy if exists "own_insert" on public.recuperacion_tareas_dia;
drop policy if exists "own_update" on public.recuperacion_tareas_dia;
drop policy if exists "own_delete" on public.recuperacion_tareas_dia;

create policy "own_select" on public.recuperacion_tareas_dia
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "own_insert" on public.recuperacion_tareas_dia
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "own_update" on public.recuperacion_tareas_dia
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "own_delete" on public.recuperacion_tareas_dia
  for delete to authenticated using ((select auth.uid()) = owner_id);

-- Guarda misión y complementarias en una única transacción.
create or replace function public.guardar_recuperacion_plan_dia(
  p_fecha date,
  p_mision_id uuid,
  p_tarea_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_owner uuid := auth.uid();
  v_count integer := coalesce(cardinality(p_tarea_ids), 0);
begin
  if v_owner is null then
    raise exception 'No autenticado';
  end if;
  if v_count > 3 then
    raise exception 'El plan admite como máximo tres tareas complementarias';
  end if;
  if v_count <> (
    select count(distinct value)
    from unnest(coalesce(p_tarea_ids, '{}'::uuid[])) as seleccion(value)
  ) then
    raise exception 'La selección contiene tareas duplicadas';
  end if;
  if p_mision_id is not null and not exists (
    select 1 from public.tareas t
    where t.id = p_mision_id and t.owner_id = v_owner
      and t.estado in ('pendiente', 'en_progreso')
  ) then
    raise exception 'La misión crítica ya no está disponible';
  end if;
  if p_mision_id is not null and p_mision_id = any(coalesce(p_tarea_ids, '{}'::uuid[])) then
    raise exception 'La misión crítica no puede repetirse como tarea complementaria';
  end if;
  if exists (
    select 1
    from unnest(coalesce(p_tarea_ids, '{}'::uuid[])) as seleccion(id)
    left join public.tareas t
      on t.id = seleccion.id and t.owner_id = v_owner
     and t.estado in ('pendiente', 'en_progreso')
    where t.id is null
  ) then
    raise exception 'Una o más tareas complementarias ya no están disponibles';
  end if;

  if p_mision_id is null then
    delete from public.recuperacion_misiones_dia
    where owner_id = v_owner and fecha = p_fecha;
  else
    insert into public.recuperacion_misiones_dia (owner_id, fecha, tarea_id)
    values (v_owner, p_fecha, p_mision_id)
    on conflict (owner_id, fecha) do update
      set tarea_id = excluded.tarea_id, updated_at = now();
  end if;

  delete from public.recuperacion_tareas_dia
  where owner_id = v_owner and fecha = p_fecha;
  insert into public.recuperacion_tareas_dia (owner_id, fecha, tarea_id, orden)
  select v_owner, p_fecha, seleccion.id, seleccion.orden::integer
  from unnest(coalesce(p_tarea_ids, '{}'::uuid[])) with ordinality as seleccion(id, orden);
end;
$$;

revoke all on function public.guardar_recuperacion_plan_dia(date, uuid, uuid[]) from public;
grant execute on function public.guardar_recuperacion_plan_dia(date, uuid, uuid[]) to authenticated;
