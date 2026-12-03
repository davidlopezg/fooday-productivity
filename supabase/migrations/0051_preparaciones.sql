-- ============================================================================
-- 0051_preparaciones.sql
--
-- Módulo "Nightly Task Preparation" (issue #120) — el asistente nocturno que
-- prepara el trabajo de las tareas que el usuario tiene EN EL CALENDARIO de
-- ese día (`calendario_bloques`).
--
-- EL PROBLEMA QUE RESUELVE
-- -----------------------
-- Hoy el usuario abre el día y ve tareas "en blanco": hay que investigar,
-- redactar, comparar… cada vez, desde cero. Este módulo guarda lo que el
-- asistente ya hizo por adelantado (trabajo de la IA) y lo que todavía
-- depende de la persona (pasos humanos con dependencias y tiempos).
--
-- QUÉ ES ESTE MÓDULO
--   6 tablas PROPIAS. NO se toca ninguna tabla existente: las tareas
--   originales (`tareas`, `calendario_bloques`, …) solo se LEEN. El
--   asistente nunca modifica el calendario ni marca tareas como hechas
--   (decisión no negociable del issue #120).
--
--   · preparation_runs      → una ejecución del asistente (nocturna o manual)
--   · task_preparations     → el resultado de preparar UNA tarea
--   · preparation_steps     → los pasos: lo que hizo la IA y lo que falta hacer
--   · preparation_artifacts → los entregables (contenido dentro de la fila)
--   · preparation_logs      → la traza de cada ejecución
--   · preparation_settings  → configuración y "registro de usuarios activos"
--
-- DECISIONES QUE ESTE FICHERO APLICA (issue #120, §0 y §15)
--   D5  Cola persistente: el disparo manual escribe una fila en
--       preparation_runs(status='pending', trigger_type='manual') y n8n la
--       recoge. Así la petición NO se pierde si n8n está caído.
--   D6  Multiusuario desde el inicio → todo con owner_id + RLS.
--   D8  preparation_settings es el índice de "usuarios con el asistente
--       activo": n8n lee las filas con enabled=true e itera.
--   D11 Estados excluidos por defecto: hecha, descartada, archivada y
--       bloqueada (configurable por usuario).
--   D12 200 KiB por artefacto: el CHECK de abajo lo hace cumplir la base de
--       datos, y n8n fragmenta lo que pase de ese tamaño.
--
-- IDEMPOTENCIA
--   task_preparations tiene UNIQUE (owner_id, task_id, target_date,
--   source_task_hash, skill_version): una tarea con el mismo contenido y la
--   misma versión de skill no se prepara dos veces. Si el contenido cambia,
--   cambia el hash y entra una preparación nueva (queda el histórico).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. preparation_runs — una ejecución del asistente
-- ----------------------------------------------------------------------------
create table if not exists public.preparation_runs (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  target_date     date not null,
  trigger_type    text not null default 'schedule'
                  check (trigger_type in ('schedule','manual')),
  status          text not null default 'pending'
                  check (status in ('pending','running','completed','partial','failed')),
  total_tasks     integer not null default 0,
  completed_tasks integer not null default 0,
  failed_tasks    integer not null default 0,
  started_at      timestamptz,
  finished_at     timestamptz,
  metadata        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.preparation_runs is
  'Una ejecución del asistente nocturno. Manual = encolado por la app (D5).';

create index if not exists idx_preparation_runs_owner_date
  on public.preparation_runs(owner_id, target_date desc);
create index if not exists idx_preparation_runs_status
  on public.preparation_runs(status) where status = 'pending';

-- ----------------------------------------------------------------------------
-- 2. task_preparations — el resultado de preparar una tarea
-- ----------------------------------------------------------------------------
create table if not exists public.task_preparations (
  id            uuid primary key default gen_random_uuid(),
  task_id       uuid not null references public.tareas(id) on delete cascade,
  run_id        uuid references public.preparation_runs(id) on delete set null,
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  target_date   date not null,
  task_type     text not null default 'other',
  status        text not null default 'queued'
                check (status in ('queued','preparing','ready','needs_review','blocked','failed')),
  preparation_summary text,
  result        jsonb not null default '{}'::jsonb,
  pending_actions jsonb not null default '[]'::jsonb,
  confidence    numeric,
  source_task_hash text not null,
  skill_version text not null,
  model_used    text,
  bloque_numero int,
  bloque_orden  int,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- Idempotencia (ver cabecera).
  unique (owner_id, task_id, target_date, source_task_hash, skill_version)
);

comment on table public.task_preparations is
  'Preparación de UNA tarea del calendario. El hash del contenido evita repetir trabajo.';

create index if not exists idx_task_preparations_owner_date
  on public.task_preparations(owner_id, target_date desc);
create index if not exists idx_task_preparations_task
  on public.task_preparations(owner_id, task_id, target_date desc);
create index if not exists idx_task_preparations_run
  on public.task_preparations(run_id);

-- ----------------------------------------------------------------------------
-- 3. preparation_steps — trabajo de la IA y trabajo pendiente del usuario
-- ----------------------------------------------------------------------------
create table if not exists public.preparation_steps (
  id            uuid primary key default gen_random_uuid(),
  preparation_id uuid not null references public.task_preparations(id) on delete cascade,
  task_id       uuid references public.tareas(id) on delete cascade,
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title         text not null,
  description   text,
  reason        text,
  instructions  text,
  responsible   text not null default 'human' check (responsible in ('ai','human')),
  status        text not null default 'pending'
                check (status in ('pending','in_progress','completed','blocked','skipped')),
  sequence      integer not null default 0,
  dependencies  jsonb not null default '[]'::jsonb,
  estimated_minutes integer,
  completion_criteria text,
  required_input jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.preparation_steps is
  'Pasos de la preparación: responsible=ai (hecho) o human (pendiente). Un paso completado NO completa la tarea original.';

create index if not exists idx_preparation_steps_preparation
  on public.preparation_steps(preparation_id, sequence);
create index if not exists idx_preparation_steps_task
  on public.preparation_steps(owner_id, task_id);
create index if not exists idx_preparation_steps_pending
  on public.preparation_steps(owner_id, status) where responsible = 'human';

-- ----------------------------------------------------------------------------
-- 4. preparation_artifacts — los entregables (D12: sin Storage)
-- ----------------------------------------------------------------------------
create table if not exists public.preparation_artifacts (
  id            uuid primary key default gen_random_uuid(),
  preparation_id uuid not null references public.task_preparations(id) on delete cascade,
  task_id       uuid references public.tareas(id) on delete cascade,
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name          text not null,
  artifact_type text not null default 'markdown'
                check (artifact_type in ('markdown','text','json','tabla','csv')),
  contenido     text,
  contenido_json jsonb,
  orden         integer not null default 0,
  parte         integer not null default 1,
  partes_total  integer not null default 1,
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  -- D12: 200 KiB por fragmento. Lo que pase de eso se fragmenta en varias
  -- filas (parte/partes_total). La base de datos hace cumplir el tope.
  constraint artifacts_contenido_tope
    check (contenido is null or octet_length(contenido) <= 204800)
);

comment on table public.preparation_artifacts is
  'Entregables del asistente. Sin Storage: el contenido va en la fila, fragmentado si supera 200 KiB (D12).';

create index if not exists idx_preparation_artifacts_preparation
  on public.preparation_artifacts(preparation_id, parte, orden);
create index if not exists idx_preparation_artifacts_task
  on public.preparation_artifacts(owner_id, task_id);

-- ----------------------------------------------------------------------------
-- 5. preparation_logs — traza
-- ----------------------------------------------------------------------------
create table if not exists public.preparation_logs (
  id            uuid primary key default gen_random_uuid(),
  run_id        uuid references public.preparation_runs(id) on delete cascade,
  preparation_id uuid references public.task_preparations(id) on delete cascade,
  task_id       uuid references public.tareas(id) on delete cascade,
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event         text not null,
  message       text,
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

comment on table public.preparation_logs is
  'Traza append-only de cada ejecución (auditoría del módulo).';

create index if not exists idx_preparation_logs_run
  on public.preparation_logs(run_id, created_at);
create index if not exists idx_preparation_logs_task
  on public.preparation_logs(owner_id, task_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 6. preparation_settings — configuración y registro de usuarios activos (D8)
-- ----------------------------------------------------------------------------
create table if not exists public.preparation_settings (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  enabled       boolean not null default false,
  enabled_types jsonb not null default '[]'::jsonb,
  excluded_states jsonb not null default '["hecha","descartada","archivada","bloqueada"]'::jsonb,
  model_settings jsonb not null default '{}'::jsonb,
  max_concurrency integer not null default 2,
  max_tokens_per_task integer,
  max_execution_seconds integer,
  depth_level  text not null default 'standard',
  updated_at    timestamptz not null default now(),
  unique (owner_id)
);

comment on table public.preparation_settings is
  'Una fila por usuario. Es también el índice que n8n usa para saber a quién preparar (D8).';

-- ----------------------------------------------------------------------------
-- Triggers updated_at
-- ----------------------------------------------------------------------------
drop trigger if exists trg_preparation_runs_updated on public.preparation_runs;
create trigger trg_preparation_runs_updated before update on public.preparation_runs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_task_preparations_updated on public.task_preparations;
create trigger trg_task_preparations_updated before update on public.task_preparations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_preparation_steps_updated on public.preparation_steps;
create trigger trg_preparation_steps_updated before update on public.preparation_steps
  for each row execute function public.set_updated_at();

drop trigger if exists trg_preparation_settings_updated on public.preparation_settings;
create trigger trg_preparation_settings_updated before update on public.preparation_settings
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (mismo patrón que el resto del repo)
-- ----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'preparation_runs',
    'task_preparations',
    'preparation_steps',
    'preparation_artifacts',
    'preparation_logs',
    'preparation_settings'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "own_select" on public.%I;', t);
    execute format('drop policy if exists "own_insert" on public.%I;', t);
    execute format('drop policy if exists "own_update" on public.%I;', t);
    execute format('drop policy if exists "own_delete" on public.%I;', t);
    execute format(
      'create policy "own_select" on public.%I for select using (owner_id = auth.uid());', t);
    execute format(
      'create policy "own_insert" on public.%I for insert with check (owner_id = auth.uid());', t);
    execute format(
      'create policy "own_update" on public.%I for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());', t);
    execute format(
      'create policy "own_delete" on public.%I for delete using (owner_id = auth.uid());', t);
  end loop;
end $$;
