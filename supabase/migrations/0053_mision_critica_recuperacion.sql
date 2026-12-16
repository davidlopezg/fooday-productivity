-- Misión crítica del Modo Recuperación: elección manual por usuario y día.
-- No altera prioridades, estado ni fechas de la tarea.
create table if not exists public.recuperacion_misiones_dia (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fecha date not null,
  tarea_id uuid not null references public.tareas(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recuperacion_misiones_dia_owner_fecha_unique unique (owner_id, fecha)
);

create index if not exists idx_recuperacion_misiones_dia_fecha
  on public.recuperacion_misiones_dia(owner_id, fecha);

drop trigger if exists trg_recuperacion_misiones_dia_updated on public.recuperacion_misiones_dia;
create trigger trg_recuperacion_misiones_dia_updated
  before update on public.recuperacion_misiones_dia
  for each row execute function public.set_updated_at();

alter table public.recuperacion_misiones_dia enable row level security;

drop policy if exists "own_select" on public.recuperacion_misiones_dia;
drop policy if exists "own_insert" on public.recuperacion_misiones_dia;
drop policy if exists "own_update" on public.recuperacion_misiones_dia;
drop policy if exists "own_delete" on public.recuperacion_misiones_dia;

create policy "own_select" on public.recuperacion_misiones_dia
  for select using (owner_id = auth.uid());
create policy "own_insert" on public.recuperacion_misiones_dia
  for insert with check (owner_id = auth.uid());
create policy "own_update" on public.recuperacion_misiones_dia
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own_delete" on public.recuperacion_misiones_dia
  for delete using (owner_id = auth.uid());

comment on table public.recuperacion_misiones_dia is
  'Elección manual de la misión crítica del Modo Recuperación por usuario y fecha. No modifica la prioridad permanente de la tarea.';
