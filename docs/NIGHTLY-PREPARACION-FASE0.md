# Fase 0 — Auditoría técnica: Asistente nocturno de preparación de tareas

> Módulo: `Nightly Task Preparation` · Fase 0 del plan del issue #120.
> **Este documento no cambia el esquema ni el código**: es el mapa entre la
> arquitectura actual de Fooday Productivity y la arquitectura objetivo del
> proceso nocturno, más los huecos que hay que cerrar antes de escribir código.

Decisiones ya cerradas (ver §0 del issue #120):

| # | Decisión |
|---|:---|
| D1 | Las skills viven **dentro del flujo de n8n** (sub-workflows / ramas de un `Switch`) |
| D2 | El LLM se llama **desde los nodos de n8n** (credencial OpenRouter en n8n; nunca en la app) |
| D3 | **n8n self-hosted** (Docker) |
| D4 | **Todo se guarda en Supabase, en tablas relacionales**, vinculados al `task_id`. Sin Storage |

---

## 1. Estado real del repositorio (verificado, no supuesto)

### 1.1 El dato clave: las tareas no tienen fecha

`tareas` **no tiene ninguna columna de fecha**. Se confirmó leyendo `0001_init.sql`
y todas las migraciones que la alteran:

| Origen | Cambio en `tareas` |
|:---|:---|
| `0001_init.sql` | tabla base: `id, owner_id, area_id, meta_id, codigo, titulo, descripcion, prioridad, capa, deadline, pts, esfuerzo, importe, estado, origen, notas, completada_at, created_at, updated_at` |
| `0005` / `0010` | `subtareas jsonb` (creada y **eliminada** → hoy están en `tareas_subtareas`) |
| `0007` | `criterio_terminacion text` |
| `0012` | `proyecto_id`, `recurrencia_tipo`, `recurrencia_dias_semana`, `recurrencia_dia_mes`, `recurrencia_ultima_generada` |
| `0014` | `fecha_fin date` |
| `0015` | `resultado_periodo_id` |
| `0019` | `ambito`, `tags text[]`, `es_wig`, `wig_orden` |
| `0026` | `pendiente_respuesta`, `pendiente_respuesta_at` |
| `0034` | `motivo_no_prioritaria`, `pospuesta_hasta`, `postergada_en` |
| `0047` | `orden_ejecucion` |

`fecha_fin` es un plazo, **no** la fecha de trabajo. Por eso "la tarea de hoy" **no**
se puede leer de `tareas`: hay que leerla de la tabla que asigna día y bloque.

### 1.2 La tabla del calendario: `calendario_bloques`

`0017_calendario_bloques.sql` + `0020_calendario_bloque_operativas.sql`:

```
calendario_bloques
  id, owner_id, fecha (date), numero_bloque (1..4), tarea_id → tareas(id),
  nota, orden (int, default 0), created_at, updated_at
```

- Restricción real: **índice único PARCIAL** `uniq_calendario_bloque_single` sobre
  `(owner_id, fecha, numero_bloque) WHERE numero_bloque in (1,2,4)` → en los bloques
  1, 2 y 4 cabe **una** tarea; el **bloque 3 admite varias** (la UI limita a 4).
- `orden` solo se usa en el bloque 3 (orden visual de las operativas en lote).
- RLS: `own_select/own_insert/own_update/own_delete` por `owner_id = auth.uid()`.
- Índices útiles: `idx_calendario_bloques_owner_fecha`, `idx_calendario_bloques_tarea`,
  `idx_calendario_bloques_bloque_orden`.

**La pantalla `/calendario` usa exactamente esta tabla** (`src/app/calendario/page.tsx`
→ `fetchCalendarioSemana()` en `src/lib/queries.ts:1723`). No consulta ni el plan
diario ni el plan semanal. Esto confirma el requisito: *"coger solo las tareas que
son de día en `/calendario`"* = filas de `calendario_bloques` de esa `fecha`.

### 1.3 Las otras tres fuentes de "tarea del día" (y por qué NO se usan)

| Tabla | Qué es | ¿Entra en el flujo nocturno? |
|:---|:---|:---|
| `calendario_bloques` | Bloques 1–4 del día: lo que el usuario **ha bloqueado** | ✅ **Sí** — es la fuente del requisito |
| `plan_diario_tareas` | Propuesta del plan diario que genera la IA (`/plan-diario`) | ❌ No: es una *propuesta*, no una decisión del usuario |
| `plan_semanal_tareas` | Reparto semanal de tareas por día | ❌ No: `/calendario` no lo muestra |
| `ritual_tareas_dia` | Compromiso de "las 3 del día" del ritual semanal | ❌ No: es otro ritual, no el calendario |

Riesgo detectado: si se mezclaran fuentes, el asistente prepararía tareas que el
usuario **no** tiene en su calendario (falsos positivos = ruido y coste). Regla
del flujo: **una sola fuente de verdad para "tarea del día" → `calendario_bloques`.**

### 1.4 Contexto adicional disponible (para el Context Builder)

| Fuente | Tabla / columna | Para qué |
|:---|:---|:---|
| Proyecto | `proyectos` (+ `area_id`) | De qué va la tarea |
| Meta / KR | `metas`, `resultados_periodo` | Objetivo y resultado esperado |
| Subtareas | `tareas_subtareas` | Ya está partido el trabajo → la IA no lo repite |
| Comentarios | `tarea_comentarios` | Última señal del usuario sobre la tarea |
| Adjuntos | `tarea_adjuntos` (bucket `tareas_adjuntos`) | Documentos que el usuario ya subió |
| Notas | `tareas.notas` | Contexto libre |
| Criterio de fin | `tareas.criterio_terminacion` | **Qué significa "hecha"** → clave para el paso 5 del protocolo |
| Preferencias | `configuracion` (`perfil`, `familia`, `restricciones`, `contexto_negocio`) | Perfil de la IA para adaptar el tono |
| Historial | `preparation_*` (nuevo) | No repetir investigaciones |

### 1.5 Autenticación y credenciales

- App: **Supabase Auth**, cliente `anon` en el navegador
  (`src/lib/supabase/client.ts` → `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- La protección de rutas se hace **en cliente** (no hay middleware: la PWA se
  publica en GitHub Pages). Consecuencia: la app no tiene backend propio donde
  esconder secretos → **toda clave del proceso nocturno vive en n8n**.
- La tabla `configuracion` guarda hoy la clave del LLM del usuario
  (`base_url`, `minimax_api_key`, `model`) y **la app la lee desde el navegador**.
  → Con D2, el proceso nocturno **no** usa esa clave: usa la credencial de n8n.
  La tabla `configuracion` puede seguir como está (es de la app) pero **no debe**
  ser la fuente para n8n.
- `runtime/` es un runtime Node independiente para agentes (#67). **No se usa**
  en el flujo nocturno: D1/D2 apuntan a n8n puro.

### 1.6 Convenciones del repo (a imitar en las migraciones)

- `create table if not exists` + `drop policy if exists` + `create policy` (idempotente).
- `owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade`.
- Trigger `public.set_updated_at()` antes de `updated_at`.
- RLS con 4 políticas `own_*` por `owner_id = auth.uid()`.
- Comentario `-- 00XX_nombre.sql` con el *porqué* arriba del `create table`.
- Numeración: hay **58 ficheros** en `supabase/migrations/`, con numeración
  duplicada (`0027` y `0028` aparecen dos veces). La siguiente libre es **`0051`**.
- Aplicar migraciones: `npm run db:push` (CLI de Supabase) o SQL Editor
  (ver `docs/MIGRACION.md` / `docs/CONFIGURACION.md`).

---

## 2. Correspondencia: arquitectura actual → objetivo

| Componente objetivo | Existe hoy | Qué hay que hacer |
|:---|:---|:---|
| **WF-01 Daily Orchestrator** | ❌ | Workflow n8n: Schedule Trigger 00:05 → calcular `target_date` → leer `preparation_settings` → `INSERT preparation_runs` → bucle por usuario → orquestar |
| **WF-02 Task Collector** | ⚠️ parcial: existe `fetchCalendarioSemana()` (cliente, por `owner_id` de la sesión) | Reimplementar en n8n como query con `service_role` **filtrando `owner_id` explícitamente** (§3, R1) |
| **WF-03 Context Builder** | ⚠️ hay piezas sueltas (`queries.ts` trae proyecto/meta/subtareas) | Un nodo `Code` que componga el contexto por tarea con **topes por campo** |
| **WF-04 Task Classifier** | ❌ (existe `src/lib/agentes/mvp.ts` y `/agente` con clasificación de *capturas*, no de tareas) | Nodo LLM + `Switch` por tipo |
| **WF-05 Task Preparer** | ⚠️ patrón de llamada LLM en `src/lib/llm.ts` (timeout por tamaño, parseo con `llm-parser.ts`) | Nodo LLM de n8n + sub-workflow por skill (D1) |
| **WF-06 Result Validator** | ⚠️ `src/lib/llm-parser.ts` (limpia fences, valida) | Nodo `Code` con JSON Schema + reglas de negocio |
| **WF-07 Result Saver** | ❌ | INSERT/UPSERT en las 6 tablas nuevas |
| **WF-08 Error Handler** | ⚠️ patrón en `src/lib/llm-retry.ts` (reintentos) | `onError: continueRegularOutput` por tarea + `preparation_logs` |
| **WF-09 Manual Preparation** | ❌ | Botón en la app → webhook n8n autenticado (D5) |
| **Tablas `preparation_*`** | ❌ | Migración `0051_preparaciones.sql` (§4) |
| **Dashboard `/trabajo-preparado`** | ❌ | Fase 6 (pantalla nueva → actualiza `/docs` + índice FEATURES) |
| **Idempotencia** | ❌ | Hash `sha256` en nodo `Code` + índice único (§4) |
| **Auditoría** | ⚠️ `agent_activity_log` (0039) existe pero es del runtime Node | `preparation_logs` propio del módulo |

---

## 3. Huecos y riesgos detectados (esto es lo que hay que cerrar antes de la fase 2)

### R1 — `service_role` **ignora RLS** (severidad alta)

n8n connects con `service_role`, que salta las políticas `own_*`. Si una consulta
olvida el filtro `owner_id`, el flujo puede leer (o escribir) datos de **otro
usuario**.

Mitigación obligatoria (en todas las consultas de n8n):
- `where b.owner_id = :owner_id` **siempre**;
- nunca `select *` sin filtro sobre tablas con `owner_id`;
- los `INSERT` llevan `owner_id` explícito, tomado del `owner_id` de la tarea
  (no del cuerpo de la petición ni de una variable global).

### R2 — El run de las 00:05 es **global**, pero el diseño es **por usuario** (hueco de diseño)

Hoy el usuario es uno, pero el esquema es multiusuario (`owner_id` en todas las
tablas). El workflow de las 00:05 tiene que saber **a quién** prepara.

Problema: n8n no puede listar usuarios de `auth.users` con el `anon` key, y con
`service_role` sí puede leer `auth.users` pero no es una tabla del esquema `public`
(accesible por REST en algunos setups, frágil).

**Solución recomendada (nueva decisión D8):** la tabla `preparation_settings` es el
índice de "usuarios con el asistente activo":

- la app hace `upsert` de su fila en `preparation_settings` la primera vez que
  entra (con `enabled` por defecto);
- n8n lee `select owner_id from preparation_settings where enabled` → itera;
- si no hay filas, el run termina con `total_tasks = 0` (no es error).

Alternativa: un usuario único en `preparation_settings` hardcodeado (simple, pero
rompe la promesa multiusuario).

### R3 — La fecha objetivo no se puede recalcular "en el momento" (severidad media)

Si el run falla a las 00:05 y se reintenta a las 02:00, o el contenedor se reinicia
y n8n reintenta el Schedule Trigger, `now` ya es otro día → se prepararía el día
equivocado.

Regla: **`target_date` se calcula una sola vez, al inicio del run, y se guarda en
`preparation_runs.target_date`.** Todos los pasos siguientes leen ese valor. Los
reintentos usan el valor guardado, nunca `now`.

### R4 — Zona horaria: dos relojes que pueden no coincidir

1. **El contenedor**: `TZ=Europe/Madrid` y `GENERIC_TIMEZONE=Europe/Madrid`.
2. **El workflow**: el Schedule Trigger de n8n tiene su propia zona horaria
   (workflow timezone) → hay que fijarla a `Europe/Madrid` en el workflow, no
   confiar en la del contenedor.
3. **El cálculo de `target_date`**: hacer explícito con `Intl.DateTimeFormat` /
   Luxon en el nodo `Code`, **nunca** con `toISOString()` (que es UTC).

Regla: `target_date` = la fecha local de Madrid **de la madrugada del disparo**
(00:05 del día D prepara el día D).

### R5 — La misma tarea puede estar en varios bloques (severidad baja)

El bloque 3 admite varias filas, y nada impide que la misma tarea esté en el
bloque 1 y en el 3. Sin deduplicar, la IA pagaría y produciría dos preparaciones
de lo mismo.

Regla: deduplicar por `tarea_id` antes de preparar (el repo ya tiene
`src/lib/dedupeTareas.ts` para duplicados *semánticos*, pero aquí hace falta solo
un `uniq` por `task_id` en el nodo `Code` de n8n).

### R6 — Tareas `bloqueada`: `/calendario` las muestra (severidad baja)

En `/calendario` los estados visibles son `pendiente`, `en_progreso`, `bloqueada`
(`ESTADOS_ACTIVOS`). Una tarea bloqueada casi siempre significa "espera algo",
así que preparar trabajo pesado puede ser tirar dinero.

Propuesta: excluir `bloqueada` por defecto y dejarlo configurable en
`preparation_settings.excluded_states` (por defecto `['hecha','descartada','archivada','bloqueada']`).
**Pendiente de tu OK.**

### R7 — D4 (sin Storage) tiene un techo técnico (severidad media)

Postgres guarda valores `text` grandes con TOAST (~1 MB por valor es el orden de
magnitud práctico), pero una fila con un entregable enorme ralentiza los listados
y los backups.

Propuesta:
- entregable ≤ 200 KB → una fila de `preparation_artifacts`;
- entregable > 200 KB → troceado en varias filas con `parte` / `partes_total` / `orden`;
- **el listado del dashboard nunca trae `contenido`** (solo metadatos); el contenido
  se carga al abrir la ficha (evita arrastrar MB en cada render).

Nota: ya existe un bucket (`tareas_adjuntos`, migración `0008`) con el patrón
`storage.foldername(name)[1] = auth.uid()::text` por si en el futuro se decide
volver a Storage para binarios.

### R8 — Los workflows de n8n no están versionados (severidad media)

Si la definición vive solo dentro de n8n, no hay diff, ni revisión, ni copia de
seguridad en el repo: un cambio grande se pierde o se rompe sin que nadie lo vea.

**Propuesta (decisión D9):** n8n es el entorno de ejecución, pero la **definición
JSON de los workflows se exporta al repo** (`n8n/workflows/*.json`) y se versiona en
el PR. Así el flujo es auditable y reversible (importar el JSON). No implica código
de app: sigue siendo "todo el flujo en n8n".

### R9 — La lógica del flujo no es testeable tal cual (severidad media)

Los nodos `Code` de n8n son JavaScript suelto dentro del JSON: no lo cubre
`npm test` (que solo corre `src/lib/*.test.mjs`).

**Propuesta (decisión D10):** los snippets de `Code` (cálculo de `target_date`, hash
de idempotencia, validación del contrato JSON, armado de pasos) viven como ficheros
JS reales en el repo (`n8n/code/*.js`), **con tests** en el harness existente, y se
pegan/importan en n8n. Si no, la lógica crítica queda sin tests.

### R10 — Coste sin techo (severidad media)

Sin límite de tokens ni de gasto, un día con 8 tareas caras puede vaciar la
cuenta de OpenRouter.

Mitigación: `max_tokens_per_task`, `max_execution_seconds`, `max_concurrency = 2`,
tope diario en OpenRouter (en la cuenta, no en el código) y registro de tokens por
preparación para poder medir.

---

## 4. Borrador de la migración `0051_preparaciones.sql` (fase 1)

```sql
-- 0051_preparaciones.sql
-- Módulo "Nightly Task Preparation" (issue #120).
-- Tablas propias del asistente nocturno. NO se toca ninguna tabla existente:
-- las tareas originales solo se LEEN.

create table if not exists public.preparation_runs (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  target_date   date not null,
  trigger_type  text not null default 'schedule'
                check (trigger_type in ('schedule','manual')),
  status        text not null default 'pending'
                check (status in ('pending','running','completed','partial','failed')),
  total_tasks     integer not null default 0,
  completed_tasks integer not null default 0,
  failed_tasks    integer not null default 0,
  started_at   timestamptz,
  finished_at  timestamptz,
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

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
  -- Idempotencia: una preparación por (usuario, tarea, día, contenido, versión de skill).
  unique (owner_id, task_id, target_date, source_task_hash, skill_version)
);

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
  created_at    timestamptz not null default now()
);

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
```

Índices, RLS `own_*` y triggers `set_updated_at()` siguiendo el patrón del repo
(`0017_calendario_bloques.sql` como plantilla). Se fleshed out en la fase 1.

---

## 5. Decisiones de esta fase — **TODAS CERRADAS**

| # | Decisión final | Consecuencia práctica |
|---|---|---|
| **D8** | `preparation_settings` = registro de usuarios activos | La app hace upsert de su fila al entrar; n8n lee `where enabled` → itera. Sin filas → run con `total_tasks = 0` |
| **D9** | Workflows versionados en GitHub | Se exportan a `n8n/workflows/*.json` y se revisan en el PR |
| **D10** | Código JS externo, testeado y sincronizado | Los snippets de los nodos `Code` viven en `n8n/code/*.js`, con tests en `npm test`, y se importan en n8n |
| **D11** | Excluir `bloqueada` por defecto | `excluded_states = ['hecha','descartada','archivada','bloqueada']` (configurable) |
| **D12** | 200 KiB por artefacto + fragmentación automática | `preparation_artifacts.parte / partes_total / orden` |

D1–D7 ya estaban cerradas (issue #120, §15). Con esto, **la fase 1 puede empezar**
sin decisiones pendientes.

---

## 6. Checklist de verificación de tu n8n (self-hosted)

Para que el flujo funcione a la perfección, el contenedor debe cumplir esto:

- [ ] `TZ=Europe/Madrid` y `GENERIC_TIMEZONE=Europe/Madrid` en el `docker-compose`/`.env`.
- [ ] La zona horaria **del workflow** (Schedule Trigger) también es `Europe/Madrid`.
- [ ] Credenciales en n8n: **Supabase** (URL + `service_role`) y **OpenRouter** (API key).
- [ ] Conectividad de salida a `api.openrouter.ai` y al proyecto Supabase.
- [ ] Límite de ejecuciones y **cola** activos: el run debe poder procesar ~5–10 tareas
      sin saturarse (subir el límite si el plan lo permite).
- [ ] **Backup del volume** de n8n (`.n8n`): ahí viven las credenciales y los workflows.
- [ ] Ejecuciones fallidas: **reintento** activado (2–3 intentos) y alerting.
- [ ] `service_role` **nunca** en variables `NEXT_PUBLIC_*` del repo ni en el bundle.
- [ ] Tope de gasto mensual configurado en la cuenta de OpenRouter.

## 7. Checklist de datos (para el piloto)

- [ ] La migración `0051` aplicada en Supabase (`npm run db:push` o SQL Editor).
- [ ] La app crea la fila de `preparation_settings` del usuario (D8) — se hace en la
      fase 6 (pantalla) o antes, en cuanto haya un punto de entrada en la app.
- [ ] Una tarea real bloqueada en `/calendario` **para la fecha del piloto**
      (el flujo solo prepara tareas con bloque; una tarea sin bloque no se prepara).
- [ ] `tareas.estado` de esa tarea = `pendiente` o `en_progreso` (no `bloqueada`).

---

## 8. Cómo leer este documento

- **§1** = el mapa de lo que hay hoy (lo verifiqué en las migraciones y en el código).
- **§2** = qué falta para llegar a la arquitectura objetivo.
- **§3** = los riesgos reales y cómo se mitigan (esto es lo que hace que "funcione a la perfección").
- **§4** = el borrador de la migración de la fase 1.
- **§5** = las decisiones que necesito de ti.
- **§6–§7** = los checklists de infraestructura y de datos.

Siguiente paso (fase 1): cerrar la migración `0051` con los puntos D8–D12 decididos y
aplicarla a Supabase.
