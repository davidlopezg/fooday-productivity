-- 0056: estrategia anual reutilizable y dossier estratégico completo.
-- Extiende 0055 de forma aditiva: conserva datos, IDs y compatibilidad histórica.
alter table public.planes_anuales
  add column if not exists estrategia_completa jsonb not null default '{}'::jsonb,
  add column if not exists plan_trimestral jsonb not null default '[]'::jsonb,
  add column if not exists diagnostico jsonb not null default '{}'::jsonb,
  add column if not exists marco_decision jsonb not null default '{}'::jsonb,
  add column if not exists cadencia_revision jsonb not null default '{}'::jsonb;

alter table public.objetivos_anuales
  add column if not exists anio_decision integer,
  add column if not exists decision_siguiente_ejercicio text not null default 'pendiente',
  add column if not exists trimestre_objetivo smallint,
  add column if not exists fecha_inicio date,
  add column if not exists fecha_objetivo date,
  add column if not exists resultado_esperado text,
  add column if not exists criterio_exito text,
  add column if not exists riesgos jsonb not null default '[]'::jsonb,
  add column if not exists dependencias jsonb not null default '[]'::jsonb,
  add column if not exists recursos jsonb not null default '{}'::jsonb,
  add column if not exists hipotesis jsonb not null default '[]'::jsonb;

alter table public.objetivos_anuales
  drop constraint if exists objetivos_anuales_estado_revision_check;
alter table public.objetivos_anuales
  add constraint objetivos_anuales_estado_revision_check
  check (estado_revision in (
    'pendiente_revision','completado','parcial','bloqueado',
    'pausado','descartado','no_ejecutado','trasladado'
  ));

alter table public.objetivos_anuales
  drop constraint if exists objetivos_anuales_decision_siguiente_ejercicio_check;
alter table public.objetivos_anuales
  add constraint objetivos_anuales_decision_siguiente_ejercicio_check
  check (decision_siguiente_ejercicio in (
    'pendiente','continuar','reformular','sustituir','descartar','posponer'
  ));

alter table public.objetivos_anuales
  drop constraint if exists objetivos_anuales_trimestre_objetivo_check;
alter table public.objetivos_anuales
  add constraint objetivos_anuales_trimestre_objetivo_check
  check (trimestre_objetivo is null or trimestre_objetivo between 1 and 4);

update public.objetivos_anuales
set estado_revision = 'trasladado'
where estado_revision = 'trasladado_2027';

update public.objetivos_anuales
set decision_siguiente_ejercicio = decision_2027,
    anio_decision = (select p.anio + 1 from public.planes_anuales p where p.id = objetivos_anuales.plan_id)
where decision_siguiente_ejercicio = 'pendiente'
  and decision_2027 <> 'pendiente';

create index if not exists idx_objetivos_anuales_plan_trimestre
  on public.objetivos_anuales(owner_id, plan_id, trimestre_objetivo);
