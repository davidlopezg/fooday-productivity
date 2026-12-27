-- Estrategia anual: separar dirección estratégica de ejecución operativa.
-- Las metas y KRs siguen viviendo en sus tablas actuales. meta_id es solo un vínculo.
create table if not exists public.planes_anuales (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  anio integer not null check (anio between 2000 and 2100),
  estado text not null default 'borrador'
    check (estado in ('borrador','en_revision','aprobado','cerrado')),
  proposito text,
  vision text,
  bhag text,
  principios_no_negociables text,
  source_documents jsonb not null default '[]'::jsonb,
  imported_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint planes_anuales_owner_anio_unique unique (owner_id, anio)
);

create table if not exists public.objetivos_anuales (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid not null references public.planes_anuales(id) on delete cascade,
  meta_id uuid references public.metas(id) on delete set null,
  source_key text not null,
  titulo text not null,
  descripcion text,
  prioridad_original numeric,
  area_label text,
  contexto_original text,
  estado_revision text not null default 'pendiente_revision'
    check (estado_revision in (
      'pendiente_revision','completado','parcial','bloqueado',
      'pausado','descartado','no_ejecutado','trasladado_2027'
    )),
  decision_2027 text not null default 'pendiente'
    check (decision_2027 in (
      'pendiente','continuar','reformular','sustituir','descartar','posponer'
    )),
  documento_origen text,
  orden_origen integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint objetivos_anuales_owner_plan_source_unique unique (owner_id, plan_id, source_key)
);

create table if not exists public.revisiones_anuales (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid not null references public.planes_anuales(id) on delete cascade,
  fecha_revision date not null default current_date,
  tipo text not null default 'ad_hoc'
    check (tipo in ('mensual','trimestral','anual','ad_hoc')),
  titulo text not null,
  resumen text,
  aprendizajes text,
  decisiones jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_planes_anuales_owner_anio
  on public.planes_anuales(owner_id, anio desc);
create index if not exists idx_objetivos_anuales_plan
  on public.objetivos_anuales(owner_id, plan_id, orden_origen);
create index if not exists idx_objetivos_anuales_meta
  on public.objetivos_anuales(meta_id);
create index if not exists idx_revisiones_anuales_plan
  on public.revisiones_anuales(owner_id, plan_id, fecha_revision desc);

-- updated_at + RLS: cada usuario solo accede a sus propios registros.
do $$
declare t text;
begin
  foreach t in array array['planes_anuales','objetivos_anuales','revisiones_anuales']
  loop
    execute format('drop trigger if exists trg_%1$s_updated on public.%1$I;', t);
    execute format(
      'create trigger trg_%1$s_updated before update on public.%1$I
       for each row execute function public.set_updated_at();', t
    );
    execute format('alter table public.%1$I enable row level security;', t);
    execute format('drop policy if exists "own_select" on public.%1$I;', t);
    execute format('drop policy if exists "own_insert" on public.%1$I;', t);
    execute format('drop policy if exists "own_update" on public.%1$I;', t);
    execute format('drop policy if exists "own_delete" on public.%1$I;', t);
  end loop;
end $$;

create policy "own_select" on public.planes_anuales
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "own_insert" on public.planes_anuales
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "own_update" on public.planes_anuales
  for update to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "own_delete" on public.planes_anuales
  for delete to authenticated using ((select auth.uid()) = owner_id);

create policy "own_select" on public.objetivos_anuales
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "own_insert" on public.objetivos_anuales
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "own_update" on public.objetivos_anuales
  for update to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "own_delete" on public.objetivos_anuales
  for delete to authenticated using ((select auth.uid()) = owner_id);

create policy "own_select" on public.revisiones_anuales
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "own_insert" on public.revisiones_anuales
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "own_update" on public.revisiones_anuales
  for update to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "own_delete" on public.revisiones_anuales
  for delete to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.planes_anuales to authenticated;
grant select, insert, update, delete on public.objetivos_anuales to authenticated;
grant select, insert, update, delete on public.revisiones_anuales to authenticated;
