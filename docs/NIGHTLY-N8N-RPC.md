# Contrato de las funciones RPC (lo que n8n llama)

> Issue #120 · Módulo `Nightly Task Preparation` · Migración [`0052_preparaciones_rpc.sql`](../supabase/migrations/0052_preparaciones_rpc.sql)

n8n **no consulta tablas** del módulo: llama a estas 5 funciones con la
`service_role`. Motivo: la `service_role` **ignora RLS**, así que el filtro por
dueño tiene que estar en el SQL (un solo sitio, auditable) y no repartido en
cada nodo.

| Función | Para qué | Quién la llama |
|:---|:---|:---|
| `prep_owners_del_dia(p_date date, p_task uuid default null)` | A quién preparar hoy y con qué configuración | El orquestador, al empezar |
| `prep_tareas_del_dia(p_owner uuid, p_date date, p_task uuid default null)` | Las tareas del día con su `hash_input` | El orquestador, por usuario |
| `prep_contexto_tarea(p_task uuid, p_owner uuid)` | Contexto acotado de una tarea | Antes de cada llamada al modelo |
| `prep_guardar(p jsonb)` | Guarda la preparación (transaccional e idempotente) | Después de cada llamada al modelo |
| `prep_partes_texto(p_txt text, p_limite_bytes int default 200000)` | Fragmenta un entregable | La usa `prep_guardar` por dentro |

Permisos: `revoke` a `public`, `anon` y `authenticated`; `grant execute` solo a
`service_role`. **La app no las llama**: lee las tablas con la anon key y su JWT,
y las políticas `own_*` de la 0051 filtran por `owner_id`.

---

## 1. `prep_owners_del_dia(p_date, p_task)`

**Devuelve** (jsonb):

```json
{
  "owners": [
    {
      "owner_id": "uuid",
      "settings": {
        "enabled_types": [],
        "excluded_states": ["hecha","descartada","archivada","cancelada","bloqueada","en_espera"],
        "model_settings": {},
        "max_concurrency": 2,
        "max_tokens_per_task": null,
        "max_execution_seconds": null,
        "depth_level": "standard"
      }
    }
  ]
}
```

Solo entran los usuarios con `preparation_settings.enabled = true` (D8). Si no
hay ninguno → `{"owners": []}`: el run termina con `total_tasks = 0`, sin error.

`p_task` (opcional) añade al dueño de esa tarea concreta: es el **disparo
manual** de una tarea que no está bloqueada en el calendario (D5).

## 2. `prep_tareas_del_dia(p_owner, p_date, p_task)`

**Devuelve** (jsonb): `{"tasks": [ … ]}` con un objeto por tarea (no por
bloque: si la misma tarea está en dos bloques, sale una vez).

Campos útiles: `id`, `codigo`, `titulo`, `descripcion`, `prioridad`, `estado`,
`notas`, `criterio_terminacion`, `proyecto_id`, `meta_id`, `area_id`, `ambito`,
`tags`, `subtareas_texto`, `numero_bloque`, `nota_bloque`, `existing` (la
preparación previa, si la hay) y **`hash_input`**.

**`hash_input` es la cadena canónica que n8n hashea con sha256** (D10: una sola
implementación del hash, versionada y testeada en el repo). Es estable: no
incluye `estado` ni `updated_at`, así que un cambio de estado no regenera la
preparación.

> El hash **no** se calcula en SQL a propósito: si lo calculara Postgres y lo
> calculara también la app, ambos tienen que coincidir byte a byte o la
> idempotencia se rompe sola.

Filtros aplicados: solo tareas **con bloque en `calendario_bloques`** ese día;
`completada_at is null`; y estado fuera de `settings.excluded_states` (D11:
por defecto `bloqueada` y `en_espera` fuera).

## 3. `prep_contexto_tarea(p_task, p_owner)`

Contexto **acotado** (nunca un volcado masivo): `proyecto`, `meta`, `area`,
`subtareas`, `comentarios` (10 últimos, cuerpo recortado a 1500 caracteres),
`adjuntos` (nombre y mime), `preparaciones_anteriores` (3 últimas) y
`perfil_usuario` (perfil y contexto de negocio, recortados a 2000).

## 4. `prep_guardar(p jsonb)`

**Entrada**:

```json
{
  "user_id": "uuid",
  "run_id": "uuid|null",
  "task_id": "uuid",
  "target_date": "YYYY-MM-DD",
  "task_type": "research",
  "status": "ready | needs_review | blocked | failed",
  "preparation_summary": "…",
  "result": { "…": "contrato del agente" },
  "pending_actions": [],
  "confidence": 0.88,
  "source_task_hash": "sha256…",
  "skill_version": "research@1.0.0",
  "model_used": "…",
  "usage": { "…": "tokens y coste" },
  "steps": [
    {
      "title": "…",
      "description": "…",
      "responsible": "ai | human",
      "step_type": "ai_work | human_action | info_needed",
      "status": "pending | in_progress | completed | blocked | skipped",
      "sequence": 1,
      "dependencies": [1],
      "estimated_minutes": 10,
      "completion_criteria": "…",
      "required_input": null,
      "reason": "…",
      "instructions": "…"
    }
  ],
  "artifacts": [
    { "name": "informe.md", "artifact_type": "markdown", "contenido": "# …" }
  ]
}
```

**Salida**: `{"preparation_id": "uuid", "kept_previous": false}`.

Garantías (comprobadas contra un Postgres real):

| Garantía | Qué hace |
|:---|:---|
| El dueño se **deriva** de `tareas.owner_id` | Si el `user_id` del JSON no coincide, error. Con `service_role` no hay RLS que lo impida |
| Idempotencia | `ON CONFLICT (owner_id, task_id, target_date, source_task_hash, skill_version)`. El mismo hash → la misma fila actualizada; hash nuevo → **fila nueva** y se conserva el historial |
| Una regeneración **fallida** no pisa una preparación buena | Devuelve `kept_previous: true` y lo anota en `preparation_logs` |
| Regenerar **no borra** los pasos que el usuario ya tocó | Solo se rehacen los pasos `ai` y los `pending` |
| Regenerar **no borra** los entregables | Solo se reemplazan si el payload trae la clave `artifacts` |
| Fragmentación (D12) | Un entregable de 500 KB se guarda en 3 filas de ≤ 200 KiB (`parte`, `partes_total`) |

> `dependencies` es una **lista de `sequence`**, no de ids: al regenerar, los
> ids de los pasos cambian y las dependencias se romperían.

## 5. `prep_partes_texto(p_txt, p_limite_bytes)`

Parte un texto en trozos de ≤ `limite_bytes` (por caracteres, con margen de 4
bytes por carácter UTF-8, y luego alargando el trozo hasta llenarlo).

---

## Cómo queda el flujo en n8n

```
Schedule Trigger (00:05, Europe/Madrid)
   └─ Código: target_date = hoy en Europe/Madrid  (explícito, NUNCA toISOString)
      └─ RPC prep_owners_del_dia(target_date)
         └─ por cada owner (y en paralelo, máx. settings.max_concurrency)
            ├─ RPC prep_tareas_del_dia(owner, target_date)
            │   └─ por cada tarea (skip si existing y el hash no cambió)
            │      ├─ RPC prep_contexto_tarea(task, owner)
            │      ├─ nodo LLM (OpenRouter) → JSON del agente
            │      ├─ Código: sha256(hash_input) → source_task_hash
            │      └─ RPC prep_guardar({...})
            └─ RPC: cerrar preparation_runs (completed/partial/failed)
```

Todo nodo de Supabase: **función RPC**, nunca `SELECT` sobre una tabla.
