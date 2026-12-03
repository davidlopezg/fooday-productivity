-- ============================================================================
-- 0052_preparaciones_rpc.sql
--
-- Funciones RPC que usa el flujo de n8n del módulo "Nightly Task Preparation"
-- (issue #120). La DEFINICIÓN del esquema vive en `0051_preparaciones.sql`;
-- aquí vive la LÓGICA que n8n invoca.
--
-- POR QUÉ FUNCIONES Y NO TABLAS DIRECTAS
--   · n8n habla con Supabase usando `service_role`, que **ignora RLS**. Si el
--     flujo preguntara tablas sueltas, el filtro `owner_id` quedaría en manos
--     de cada nodo: un olvido = datos de otro usuario. Con RPC, el filtro
--     está en el SQL, en un solo sitio, y es auditable.
--   · El contrato con n8n es estable: el JSON de entrada y de salida no
--     depende de cómo se llame a las columnas. Por eso el JSON sigue usando
--     la clave `user_id` aunque la columna se llame `owner_id` (traducción
--     dentro de la función).
--   · Todo es idempotente: se puede volver a aplicar sin efectos.
--
-- DÓNDE ESTÁ EL "RUTOR" DE CADA DECISIÓN
--   · D4  Sin Storage: los entregables viven en `preparation_artifacts`.
--   · D5  Cola persistente: el disparo manual es una fila en
--        `preparation_runs(status='pending', trigger_type='manual')`.
--   · D8  `preparation_settings` = registro de usuarios activos.
--   · D11 Estados excluidos configurables (por defecto `bloqueada` fuera).
--   · D12 200 KiB por fragmento de artefacto, con fragmentación automática.
--
-- REQUISITOS
--   · 0051 aplicada (tablas `preparation_*`).
--   · La app crea la fila de `preparation_settings` del usuario (D8); si no
--     existe, el usuario no se prepara.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. Ajustes de esquema que necesitan 0051
-- ----------------------------------------------------------------------------
-- 0.1 step_type en preparation_steps: las TRES categorías del módulo
--     (issue #120 §8.2): trabajo hecho por la IA, acción pendiente del usuario
--     e INFORMACIÓN que falta. Sin esta columna, "necesito el presupuesto" y
--     "revisar el informe" serían el mismo tipo de paso.
alter table public.preparation_steps
  add column if not exists step_type text
    check (step_type is null or step_type in ('ai_work','human_action','info_needed'));

comment on column public.preparation_steps.step_type is
  'ai_work | human_action | info_needed. Null = se deduce de responsible.';

-- 0.1b Tipos de artefacto: el flujo usa markdown | table | checklist | draft |
--      code | other. Se admiten también los del repo (text, json, tabla, csv).
--      El CHECK se recrea para que quede la lista completa.
alter table public.preparation_artifacts
  drop constraint if exists preparation_artifacts_artifact_type_check;
alter table public.preparation_artifacts
  add constraint preparation_artifacts_artifact_type_check
  check (artifact_type is null or artifact_type in
    ('markdown','text','json','tabla','csv','table','checklist','draft','code','other'));

-- 0.2 Estados excluidos por defecto (D11). El CHECK real de tareas.estado en
--     producción admite 'cancelada' y 'en_espera' además de los de aquí: los
--     dos son estados "no se puede trabajar" y también se excluyen.
alter table public.preparation_settings
  alter column excluded_states set default
  '["hecha","descartada","archivada","cancelada","bloqueada","en_espera"]'::jsonb;

-- ----------------------------------------------------------------------------
-- 0.3. Utilidad: partir un texto en trozos que caben en el CHECK de 200 KiB
-- ----------------------------------------------------------------------------
create or replace function public.prep_partes_texto(p_txt text, p_limite_bytes integer default 200000)
returns text[]
language plpgsql
immutable
as $$
declare
  v_rest   text := p_txt;
  v_parte  text;
  v_candidato text;
  v_partes text[] := '{}'::text[];
begin
  if p_txt is null then
    return array[]::text[];
  end if;
  if octet_length(p_txt) <= p_limite_bytes then
    return array[p_txt];
  end if;

  -- Se corta por CARACTERES con un margen de 4 bytes/caracter (UTF-8 máximo),
  -- así que ningún fragmento puede pasar del límite de bytes; después se
  -- ALARGA el trozo hasta llenarlo (menos filas para el mismo contenido).
  while length(v_rest) > 0 loop
    v_parte := substr(v_rest, 1, greatest(1, p_limite_bytes / 4));
    while octet_length(v_parte) > p_limite_bytes loop
      v_parte := substr(v_parte, 1, greatest(1, length(v_parte) - 1));
    end loop;

    loop
      exit when length(v_rest) <= length(v_parte);
      v_candidato := substr(v_rest, 1, length(v_parte) + 4096);
      exit when octet_length(v_candidato) > p_limite_bytes;
      v_parte := v_candidato;
    end loop;

    v_rest := substr(v_rest, length(v_parte) + 1);
    v_partes := array_append(v_partes, v_parte);
  end loop;

  return v_partes;
end $$;

comment on function public.prep_partes_texto(text, integer) is
  'Parte un texto en trozos de <= limite_bytes. Se usa para fragmentar entregables (D12).';

-- ----------------------------------------------------------------------------
-- 0.4. SHA-256 portable (pgcrypto vive en `extensions` en Supabase y en
--     `public` en otros Postgres): se resuelve el esquema real una vez y se
--     expone una función propia. El HASH se calcula AQUÍ, en el repo y con
--     una sola implementación: si lo calculara también el flujo, ambos
--     tendrían que coincidir byte a byte o la idempotencia se rompería sola.
-- ----------------------------------------------------------------------------
do $$
declare v_schema text;
begin
  select n.nspname into v_schema
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where p.proname = 'digest'
   limit 1;

  if v_schema is null then
    create extension if not exists pgcrypto;
    select n.nspname into v_schema
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where p.proname = 'digest'
     limit 1;
  end if;

  if v_schema is null then
    raise exception 'prep_sha256: no se encuentra pgcrypto (digest)';
  end if;

  execute format(
    'create or replace function public.prep_sha256(p_txt text) returns text
       language sql immutable as $fn$ select encode(%I.digest(p_txt, ''sha256''), ''hex'') $fn$',
    v_schema);
end $$;

comment on function public.prep_sha256(text) is
  'SHA-256 en hexadecimal del texto. Es el hash de idempotencia del módulo.';

-- ----------------------------------------------------------------------------
-- 1. Quién preparar hoy: usuarios activos + su configuración (D8)
-- ----------------------------------------------------------------------------
-- Devuelve, para la fecha p_date:
--   · owners: los usuarios con el asistente ACTIVO (preparation_settings.enabled)
--     que tienen tareas con bloque ese día (calendario_bloques).
--   · settings: la configuración de cada uno (excluded_states, profundidad,
--     concurrencia, tipos activados...).
--
-- p_task: si no es null, se añade el dueño de esa tarea concreta (disparo
-- manual de una tarea que no está bloqueada).
create or replace function public.prep_owners_del_dia(p_date date, p_task uuid default null)
returns jsonb
language sql
stable
as $$
  with activos as (
    select owner_id from public.preparation_settings where enabled
  ),
  candidatos as (
    select distinct cb.owner_id
      from public.calendario_bloques cb
      join activos a on a.owner_id = cb.owner_id
     where p_task is null
       and cb.fecha = p_date
       and cb.tarea_id is not null
    union
    select t.owner_id
      from public.tareas t
     where p_task is not null
       and exists (select 1 from activos a where a.owner_id = t.owner_id)
  )
  select jsonb_build_object(
    'owners', coalesce(jsonb_agg(jsonb_build_object(
        'owner_id', c.owner_id,
        'settings', (select jsonb_build_object(
            'enabled_types', s.enabled_types,
            'excluded_states', s.excluded_states,
            'model_settings', s.model_settings,
            'max_concurrency', s.max_concurrency,
            'max_tokens_per_task', s.max_tokens_per_task,
            'max_execution_seconds', s.max_execution_seconds,
            'depth_level', s.depth_level)
           from public.preparation_settings s
          where s.owner_id = c.owner_id)
      ) order by c.owner_id), '[]'::jsonb)
    )
    from candidatos c;
$$;

comment on function public.prep_owners_del_dia(date, uuid) is
  'Usuarios con el asistente activo y tareas bloqueadas ese día, con su configuración (D8).';

-- ----------------------------------------------------------------------------
-- 2. Las tareas del día de un usuario, con su hash de contenido
-- ----------------------------------------------------------------------------
-- Solo tareas con BLOQUE en /calendario ese día (la fuente de verdad del
-- requisito). Filtra los estados excluidos de la configuración del usuario
-- (D11) y las tareas ya completadas.
--
-- El hash NO se calcula aquí: se devuelve `hash_input`, la cadena canónica
-- estable, y n8n la hashea con sha256 (D10: una única implementación del
-- hash, versionada y testeada). Así el hash no depende de que el código de la
-- app y el de Postgres coincidan.
create or replace function public.prep_tareas_del_dia(
  p_owner uuid,
  p_date  date,
  p_task  uuid default null
)
returns jsonb
language plpgsql
stable
as $$
declare
  v_excluidos text[];
  v_tareas    jsonb;
begin
  select array(select jsonb_array_elements_text(
           coalesce(s.excluded_states,
                    '["hecha","descartada","archivada","cancelada","bloqueada","en_espera"]'::jsonb)))
    into v_excluidos
    from public.preparation_settings s
   where s.owner_id = p_owner;

  if v_excluidos is null or cardinality(v_excluidos) = 0 then
    v_excluidos := array['hecha','descartada','archivada','cancelada','bloqueada','en_espera'];
  end if;

  with bloques as (
    select cb.tarea_id,
           min(cb.numero_bloque) as numero_bloque,
           string_agg(distinct nullif(cb.nota, ''), ' | ') as nota
      from public.calendario_bloques cb
     where cb.owner_id = p_owner
       and cb.fecha = p_date
       and cb.tarea_id is not null
       and (p_task is null or cb.tarea_id = p_task)
     group by cb.tarea_id
  ),
  tareas as (
    select t.id, t.codigo, t.titulo, t.descripcion, t.prioridad, t.capa, t.deadline,
           t.esfuerzo, t.importe, t.estado, t.notas, t.criterio_terminacion,
           t.proyecto_id, t.meta_id, t.area_id, t.ambito, t.tags, t.recurrencia_tipo,
           t.completada_at, t.updated_at,
           b.numero_bloque, b.nota as nota_bloque,
           (select coalesce(string_agg(s2.descripcion || coalesce('|' || s2.hecho::text, ''), ';' order by s2.orden), '')
              from public.tareas_subtareas s2
             where s2.tarea_id = t.id) as subtareas_texto,
           -- Cadena canónica del contenido de la tarea. NO incluye el estado ni
           -- la fecha de modificación: si el usuario mueve la tarea de
           -- "pendiente" a "en progreso", la preparación sigue valiendo.
           concat_ws('|',
             t.codigo, t.titulo, coalesce(t.descripcion, ''), coalesce(t.prioridad, ''),
             coalesce(t.deadline, ''), coalesce(t.notas, ''),
             coalesce(t.criterio_terminacion, ''), coalesce(t.proyecto_id::text, ''),
             coalesce(t.meta_id::text, ''), coalesce(t.ambito, ''),
             coalesce(array_to_string(t.tags, ','), ''), coalesce(t.recurrencia_tipo, ''),
             coalesce((select string_agg(s2.descripcion || coalesce('|' || s2.hecho::text, ''), ';' order by s2.orden)
                         from public.tareas_subtareas s2 where s2.tarea_id = t.id), ''),
             coalesce(b.nota, '')) as hash_input
      from public.tareas t
      join bloques b on b.tarea_id = t.id
     where t.owner_id = p_owner
       and t.completada_at is null
       and lower(coalesce(t.estado, '')) <> all (v_excluidos)
  )
  select coalesce(jsonb_agg(
           to_jsonb(x) || jsonb_build_object(
             -- El hash que se guarda en task_preparations.source_task_hash.
             'source_task_hash', public.prep_sha256(x.hash_input),
             'existing', (select to_jsonb(e) from (
                              select tp.id, tp.status, tp.source_task_hash, tp.skill_version,
                                     tp.task_type, tp.preparation_summary
                                from public.task_preparations tp
                               where tp.owner_id = p_owner
                                 and tp.task_id = x.id
                                 and tp.target_date = p_date
                               order by tp.updated_at desc
                               limit 1) e))
           order by x.numero_bloque nulls last, x.id), '[]'::jsonb)
    into v_tareas
    from tareas x;

  return jsonb_build_object('tasks', coalesce(v_tareas, '[]'::jsonb));
end $$;

comment on function public.prep_tareas_del_dia(uuid, date, uuid) is
  'Tareas con bloque en /calendario ese día, con hash_input canónico y la preparación existente.';

-- ----------------------------------------------------------------------------
-- 3. Contexto selectivo de una tarea
-- ----------------------------------------------------------------------------
create or replace function public.prep_contexto_tarea(p_task uuid, p_owner uuid)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'proyecto', (select jsonb_build_object('nombre', p.nombre, 'descripcion', p.descripcion, 'estado', p.estado)
                   from public.proyectos p
                  where p.id = (select t.proyecto_id from public.tareas t where t.id = p_task and t.owner_id = p_owner)
                    and p.owner_id = p_owner),
    'meta', (select jsonb_build_object('codigo', m.codigo, 'titulo', m.titulo, 'descripcion', m.descripcion,
                                        'contexto', m.contexto, 'situacion_actual', m.situacion_actual,
                                        'estado', m.estado, 'fase', m.fase, 'fecha_objetivo', m.fecha_objetivo)
               from public.metas m
              where m.id = (select t.meta_id from public.tareas t where t.id = p_task and t.owner_id = p_owner)
                and m.owner_id = p_owner),
    'area', (select a.nombre from public.areas a
              where a.id = (select t.area_id from public.tareas t where t.id = p_task and t.owner_id = p_owner)
                and a.owner_id = p_owner),
    'subtareas', coalesce((select jsonb_agg(jsonb_build_object('descripcion', s.descripcion, 'hecho', s.hecho,
                                                               'tiempo_estimado_min', s.tiempo_estimado_min) order by s.orden)
                             from public.tareas_subtareas s
                            where s.tarea_id = p_task and s.owner_id = p_owner), '[]'::jsonb),
    'comentarios', coalesce((select jsonb_agg(q.x) from (
                      select jsonb_build_object('fecha', c.created_at, 'cuerpo', left(c.cuerpo, 1500), 'tags', c.tags) as x
                        from public.tarea_comentarios c
                       where c.tarea_id = p_task and c.owner_id = p_owner
                       order by c.created_at desc
                       limit 10) q), '[]'::jsonb),
    'adjuntos', coalesce((select jsonb_agg(jsonb_build_object('filename', ad.filename, 'mime', ad.mime))
                            from public.tarea_adjuntos ad
                           where ad.tarea_id = p_task and ad.owner_id = p_owner), '[]'::jsonb),
    'preparaciones_anteriores', coalesce((select jsonb_agg(q2.x) from (
                      select jsonb_build_object('fecha', tp.target_date, 'status', tp.status,
                                                'resumen', tp.preparation_summary,
                                                'tipo', tp.task_type) as x
                        from public.task_preparations tp
                       where tp.task_id = p_task and tp.owner_id = p_owner
                       order by tp.updated_at desc
                       limit 3) q2), '[]'::jsonb),
    'perfil_usuario', (select jsonb_build_object('perfil', left(c.perfil, 2000),
                                                  'contexto_negocio', left(c.contexto_negocio, 2000))
                         from public.configuracion c where c.user_id = p_owner)
  );
$$;

comment on function public.prep_contexto_tarea(uuid, uuid) is
  'Contexto acotado de una tarea para el asistente: proyecto, meta, subtareas, comentarios y ajustes.';

-- ----------------------------------------------------------------------------
-- 4. Guardado transaccional e idempotente de una preparación
-- ----------------------------------------------------------------------------
-- Entrada (JSON). El CONTRATO es el mismo que n8n ya usa:
--   {
--     "user_id": "<uuid>",          -- se usa solo para COMPROBAR: el owner
--     "run_id": "<uuid|null>",
--     "task_id": "<uuid>",
--     "target_date": "YYYY-MM-DD",
--     "task_type": "research",
--     "status": "ready|needs_review|blocked|failed",
--     "preparation_summary": "...",
--     "result": { ... },            -- contrato del agente
--     "pending_actions": [ ... ],
--     "confidence": 0.88,
--     "source_task_hash": "sha256...",
--     "skill_version": "research@1.0.0",
--     "model_used": "...",
--     "usage": { ... },
--     "steps": [ { "title", "description", "responsible", "step_type", "status",
--                  "sequence", "dependencies", "estimated_minutes",
--                  "completion_criteria", "required_input", "reason",
--                  "instructions" } ],
--     "artifacts": [ { "name", "artifact_type", "contenido", "contenido_json",
--                      "metadata" } ]
--   }
--
-- GARANTÍAS
--   · El owner se DERIVA de `tareas.owner_id` (nunca se confía en el JSON):
--     con service_role no hay RLS que lo impida.
--   · Una regeneración fallida NO pisa una preparación buena (se conserva).
--   · Los pasos que el usuario ya ha tocado NO se borran al regenerar.
--   · Los entregables se fragmentan si superan 200 KiB (D12).
create or replace function public.prep_guardar(p jsonb)
returns jsonb
language plpgsql
as $$
declare
  v_id        uuid;
  v_owner     uuid;
  v_owner_env uuid := nullif(p->>'user_id', '')::uuid;
  v_run       uuid := nullif(p->>'run_id', '')::uuid;
  v_task      uuid := (p->>'task_id')::uuid;
  v_date      date := (p->>'target_date')::date;
  v_status    text := coalesce(p->>'status', 'ready');
  v_hash      text := p->>'source_task_hash';
  v_skill     text := coalesce(p->>'skill_version', 'desconocida');
  v_estado_previo text;
  v_artefacto jsonb;
  v_contenido text;
  v_partes    text[];
  v_total     int;
  v_orden     int := 0;
begin
  if v_task is null or v_date is null then
    raise exception 'prep_guardar: task_id y target_date son obligatorios';
  end if;

  -- El dueño sale de la TAREA, no del JSON.
  select t.owner_id into v_owner
    from public.tareas t
   where t.id = v_task;
  if v_owner is null then
    raise exception 'prep_guardar: la tarea % no existe', v_task;
  end if;
  if v_owner_env is not null and v_owner_env <> v_owner then
    raise exception 'prep_guardar: user_id (%) no coincide con el dueño de la tarea (%)',
      v_owner_env, v_owner;
  end if;

  -- Una regeneración fallida no pisa una preparación buena.
  select tp.status into v_estado_previo
    from public.task_preparations tp
   where tp.owner_id = v_owner
     and tp.task_id = v_task
     and tp.target_date = v_date
     and tp.source_task_hash = v_hash
     and tp.skill_version = v_skill;

  if v_status = 'failed' and v_estado_previo in ('ready','needs_review','blocked') then
    select tp.id into v_id
      from public.task_preparations tp
     where tp.owner_id = v_owner
       and tp.task_id = v_task
       and tp.target_date = v_date
       and tp.source_task_hash = v_hash
       and tp.skill_version = v_skill;
    insert into public.preparation_logs (run_id, preparation_id, owner_id, task_id, event, message, metadata)
    values (v_run, v_id, v_owner, v_task, 'regeneration_failed',
            left(coalesce(p->>'preparation_summary', ''), 1000),
            jsonb_build_object('kept_previous', true));
    return jsonb_build_object('preparation_id', v_id, 'kept_previous', true);
  end if;

  insert into public.task_preparations
    (task_id, run_id, owner_id, target_date, task_type, status, preparation_summary, result,
     pending_actions, confidence, source_task_hash, skill_version, model_used, updated_at)
  values
    (v_task, v_run, v_owner, v_date, coalesce(p->>'task_type', 'other'), v_status, p->>'preparation_summary',
     coalesce(p->'result', '{}'::jsonb),
     coalesce(p->'pending_actions', '[]'::jsonb), nullif(p->>'confidence', '')::numeric,
     v_hash, v_skill, p->>'model_used', now())
  on conflict (owner_id, task_id, target_date, source_task_hash, skill_version) do update set
     run_id = excluded.run_id,
     task_type = excluded.task_type,
     status = excluded.status,
     preparation_summary = excluded.preparation_summary,
     result = excluded.result,
     pending_actions = excluded.pending_actions,
     confidence = excluded.confidence,
     model_used = excluded.model_used,
     updated_at = now()
  returning id into v_id;

  -- Pasos: se regeneran los de la IA y los humanos pendientes. Los que el
  -- usuario ya tocó (completed / in_progress / blocked / skipped) se
  -- respetan: no se borran.
  delete from public.preparation_steps
   where preparation_id = v_id
     and (responsible = 'ai' or status = 'pending');

  insert into public.preparation_steps
    (preparation_id, task_id, owner_id, title, description, responsible, step_type, status, sequence,
     dependencies, estimated_minutes, completion_criteria, required_input, reason, instructions)
  select v_id, v_task, v_owner, s->>'title', s->>'description',
         coalesce(s->>'responsible', 'human'), s->>'step_type',
         coalesce(s->>'status', 'pending'), coalesce((s->>'sequence')::int, ord::int),
         coalesce(s->'dependencies', '[]'::jsonb), nullif(s->>'estimated_minutes', '')::int,
         s->>'completion_criteria', s->'required_input', s->>'reason', s->>'instructions'
    from jsonb_array_elements(coalesce(p->'steps', '[]'::jsonb)) with ordinality as t(s, ord)
   where not exists (select 1 from public.preparation_steps e
                      where e.preparation_id = v_id
                        and e.title = s->>'title');

  -- Artefactos: se reemplazan y se FRAGMENTAN si superan 200 KiB (D12).
  -- Solo si el payload trae la clave 'artifacts': si no la trae (p. ej. una
  -- regeneración que solo cambia el resumen), los entregables anteriores se
  -- CONSERVAN en vez de desaparecer.
  if p ? 'artifacts' then
    delete from public.preparation_artifacts where preparation_id = v_id;

    for v_artefacto in select * from jsonb_array_elements(coalesce(p->'artifacts', '[]'::jsonb)) loop
    v_orden := v_orden + 1;
    -- El contenido puede venir en 'contenido' o dentro de 'metadata.content'
    -- (así lo envía el flujo): se aceptan las dos formas.
    v_contenido := coalesce(v_artefacto->>'contenido', v_artefacto->'metadata'->>'content');
    v_partes := public.prep_partes_texto(v_contenido, 200000);
    v_total := greatest(coalesce(array_length(v_partes, 1), 0), 1);

    if v_total > 0 then
      insert into public.preparation_artifacts
        (preparation_id, task_id, owner_id, name, artifact_type, contenido, contenido_json,
         orden, parte, partes_total, metadata)
      select v_id, v_task, v_owner,
             v_artefacto->>'name', coalesce(v_artefacto->>'artifact_type', 'markdown'),
             partes.i, null,
             v_orden, partes.n, v_total,
             coalesce(v_artefacto->'metadata', '{}'::jsonb)
        from unnest(v_partes) with ordinality as partes(i, n);
    else
      -- Sin texto: puede venir solo el JSON (contenido_json).
      insert into public.preparation_artifacts
        (preparation_id, task_id, owner_id, name, artifact_type, contenido, contenido_json,
         orden, parte, partes_total, metadata)
      values (v_id, v_task, v_owner, v_artefacto->>'name',
              coalesce(v_artefacto->>'artifact_type', 'markdown'), null,
              v_artefacto->'contenido_json',
              v_orden, 1, 1, coalesce(v_artefacto->'metadata', '{}'::jsonb));
    end if;
    end loop;
  end if;

  insert into public.preparation_logs (run_id, preparation_id, owner_id, task_id, event, message, metadata)
  values (v_run, v_id, v_owner, v_task, 'preparation_saved', v_status,
          jsonb_build_object('task_id', v_task, 'model', p->>'model_used', 'usage', p->'usage'));

  return jsonb_build_object('preparation_id', v_id, 'kept_previous', false);
end $$;

comment on function public.prep_guardar(jsonb) is
  'Guarda una preparación de forma transaccional e idempotente. El owner se deriva de la tarea.';

-- ----------------------------------------------------------------------------
-- 5. Permisos: solo service_role ejecuta estas funciones (n8n)
-- ----------------------------------------------------------------------------
-- La app NO llama a estas funciones: lee las tablas con la anon key y su JWT
-- (y las políticas own_* de 0051 filtran por owner_id).
revoke all on function public.prep_sha256(text) from public, anon, authenticated;
revoke all on function public.prep_partes_texto(text, integer) from public, anon, authenticated;
revoke all on function public.prep_owners_del_dia(date, uuid) from public, anon, authenticated;
revoke all on function public.prep_tareas_del_dia(uuid, date, uuid) from public, anon, authenticated;
revoke all on function public.prep_contexto_tarea(uuid, uuid) from public, anon, authenticated;
revoke all on function public.prep_guardar(jsonb) from public, anon, authenticated;

grant execute on function public.prep_sha256(text) to service_role;
grant execute on function public.prep_partes_texto(text, integer) to service_role;
grant execute on function public.prep_owners_del_dia(date, uuid) to service_role;
grant execute on function public.prep_tareas_del_dia(uuid, date, uuid) to service_role;
grant execute on function public.prep_contexto_tarea(uuid, uuid) to service_role;
grant execute on function public.prep_guardar(jsonb) to service_role;
