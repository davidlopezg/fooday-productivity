create or replace function public.tarea_movida_tres_dias(
  p_tarea_id uuid,
  p_fecha date
) returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select count(distinct p.fecha) = 3
  from public.daily_plan_tasks pt
  join public.daily_plans p on p.id = pt.plan_id and p.owner_id = pt.owner_id
  join public.tareas t on t.id = pt.tarea_id and t.owner_id = pt.owner_id
  where pt.owner_id = (select auth.uid())
    and pt.tarea_id = p_tarea_id
    and pt.resultado = 'movida'
    and p.fecha between p_fecha - 2 and p_fecha;
$$;
revoke all on function public.tarea_movida_tres_dias(uuid,date) from public;
grant execute on function public.tarea_movida_tres_dias(uuid,date) to authenticated;
