# Modelo de datos

Esquema definido en [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql).
Todas las tablas tienen **RLS** y columna `owner_id` (`default auth.uid()`).

## Jerarquía

```
Planes anuales (planes_anuales)
 └── Objetivos del ejercicio (objetivos_anuales) ── Meta operativa existente (meta_id)
                                                    └── puede estar dentro de un proyecto (proyecto_id)
Áreas
 └── Propósitos
 └── Proyectos (area_id) ─── Metas (proyecto_id) ── Key Results (resultados_periodo)
                                                     ├── kr_periodos (N:M) ── Periodos
                                                     └── Tareas (resultado_periodo_id)
Tareas ── (area_id, meta_id, proyecto_id)
Rituales (reglas fijas de la semana)
Planes semanales
Planes diarios ── Plan diario tareas ── Tareas
Capturas (inbox / vaciar-cabeza)
```

> La estrategia anual es una capa de planificación que referencia metas existentes; no duplica ni reemplaza la jerarquía operativa proyecto → metas → KR. La guía conceptual está en [CONCEPTOS-OBJETIVOS-PROYECTOS-METAS.md](CONCEPTOS-OBJETIVOS-PROYECTOS-METAS.md).
>
> Migration `0024_metas_proyecto_contexto.sql` añade `metas.proyecto_id`,
> `metas.fecha_objetivo`, `metas.contexto`, `metas.situacion_actual` y
> `proyectos.area_id`. Cierra el hueco que provocaba la confusión
> "¿esto es meta o proyecto?": ahora la jerarquía es completa y el
> agente en `/agente` clasifica el contexto libre en proyecto / meta /
> captura antes de proponer estructura.
>
> Migration `0028_kr_separado_de_trimestre.sql` corrige el bug "solo
> puedo poner un KR por meta". Antes `resultados_periodo` forzaba
> `unique(meta_id, periodo_id)` (1 KR por trimestre). Ahora un KR es
> independiente del trimestre y vive en uno o varios periodos a través
> de la tabla puente `kr_periodos` (asignación N:M).

## Tablas

| Tabla | Función | Clave natural (idempotencia) |
|:---|:---|:---|
| `configuracion` | Ajustes por usuario: `base_url`, `minimax_api_key`, `model`, `prompt_pagos` y el **perfil para la IA** (`perfil`, `familia`, `restricciones`, `contexto_negocio`, migration 0032). Las 4 columnas del perfil son `null` = la app usa `DEFAULT_PERFIL_IA`. | `user_id` |
| `areas` | Ámbitos (Familia, Finanzas, Salud, Sol de Nit…) | `owner_id + nombre` |
| `propositos` | Propósito (el "por qué") | — |
| `valores` | Valores personales | — |
| `visiones` | Visión / BHAG | — |
| `metas` | Metas (card por meta) | `owner_id + codigo` |
| `resultados_periodo` | Key Results (KR) de una meta. Migration 0028: ya no tiene `periodo_id`; la asignación a 1..N trimestres/meses vive en `kr_periodos`. Migration 0038: `es_wig` + `wig_orden` (1-3) para marcar el KR como WIG del ciclo (RPC `toggle_kr_wig`, máx 3). | — |
| `kr_periodos` | Asignación N:M KR↔periodo. Migration 0028. | `kr_id + periodo_id` |
| `periodos` | Trimestres / meses / rangos custom. | `owner_id + tipo + anio + numero` |
| `proyectos` | Proyectos (área_id, hijos de area). | `owner_id + nombre` |
| `okrs` | **ELIMINADA** en migration 0030 (0001; nunca la usó la app; sustituida por `resultados_periodo`). | — |
| `key_results` | **ELIMINADA** en migration 0030 (0001; nunca la usó la app). | — |
| `hitos` | **ELIMINADA** en migration 0030 (0001; nunca la usó la app). | — |
| `rituales` | Qué toca cada día de la semana | `owner_id + dia + hora + descripcion` |
| `tareas` | Tareas | `owner_id + codigo` |
| `planes_semanales` | **ELIMINADA** en migration 0030. La cabecera de semana vive en `plan_semanal_tareas` (0009). | — |
| `planes_diarios` | Plan de cada día | `owner_id + fecha` |
| `plan_diario_tareas` | Tareas del día (R1/R2/micro) | — |
| `capturas` | Inbox sin procesar | — |

## Enumerados (`check`)

- **estado meta:** `sin_empezar · en_progreso · bloqueada · completada · archivada`
- **estado tarea:** `pendiente · en_progreso · bloqueada · hecha · descartada · archivada`
- **prioridad:** `critica · urgente · alta · media · baja`
- **semáforo:** `verde · amarillo · rojo`
- **tipo tarea del día:** `imprescindible · autocuidado · micro · extra`
- **rama captura:** `tarea · problema · reflexion · idea · pago · maria · sin_clasificar`

## El vínculo que da valor

```
tarea → meta → OKR/área → propósito
```

Sin ese vínculo, la app es una lista. Con él, es un **sistema de mando**.

## Módulo "Nightly Task Preparation" (issue #120)

Migración [`0051_preparaciones.sql`](../supabase/migrations/0051_preparaciones.sql).
6 tablas **propias** del asistente nocturno. **No modifica ninguna tabla
existente**: las tareas y los bloques del calendario solo se leen.

| Tabla | Función | Clave natural (idempotencia) |
|:---|:---|:---|
| `preparation_runs` | Una ejecución del asistente (nocturna o manual encolada) | — |
| `task_preparations` | El resultado de preparar **una** tarea del calendario | `owner_id + task_id + target_date + source_task_hash + skill_version` (UNIQUE) |
| `preparation_steps` | Los pasos: `responsible='ai'` (hecho) y `'human'` (pendiente), con dependencias y tiempos | — |
| `preparation_artifacts` | Los entregables. **Sin Storage**: el contenido va en la fila, fragmentado si supera 200 KiB | — |
| `preparation_logs` | Traza append-only de cada ejecución | — |
| `preparation_settings` | Configuración y **registro de usuarios activos** (una fila por usuario) | `owner_id` (UNIQUE) |

Enumerados nuevos:

- **estado preparación:** `queued · preparing · ready · needs_review · blocked · failed`
- **estado paso:** `pending · in_progress · completed · blocked · skipped`
- **responsable del paso:** `ai · human`
- **tipo de disparo:** `schedule · manual`

Notas:

- Un paso `completed` **no** completa la tarea original.
- `excluded_states` (por usuario) excluye por defecto `hecha, descartada, archivada, cancelada, bloqueada, en_espera`.
- `preparation_steps.step_type` (`ai_work · human_action · info_needed`) distingue las tres categorías: trabajo hecho por la IA, acción pendiente del usuario e información que falta. Lo añade la migración `0052`.
- Las funciones que usa n8n (`prep_owners_del_dia`, `prep_tareas_del_dia`, `prep_contexto_tarea`, `prep_guardar`) están en [`0052_preparaciones_rpc.sql`](../supabase/migrations/0052_preparaciones_rpc.sql); su contrato está en [`NIGHTLY-N8N-RPC.md`](NIGHTLY-N8N-RPC.md).
- La base de datos hace cumplir el tope de 200 KiB por artefacto (`artifacts_contenido_tope`).

## RLS

Cada tabla: 4 políticas (`select/insert/update/delete`) con `owner_id = auth.uid()`.
La `service_role` (ETL) omite RLS, por eso el ETL debe fijar `owner_id` explícitamente.


## Selección diaria del Modo Recuperación (migraciones 0053–0054)

- `recuperacion_misiones_dia` conserva una única misión crítica manual por usuario y fecha. Si no hay fila, se utiliza la sugerencia calculada por el motor.
- `recuperacion_tareas_dia` conserva hasta tres referencias ordenadas a tareas complementarias para ese usuario y fecha. No copia títulos ni descripciones: la fuente de verdad de cada tarea sigue siendo `public.tareas`.
- `guardar_recuperacion_plan_dia(fecha, mision_id, tarea_ids)` guarda o restablece la misión y reemplaza las complementarias en una sola transacción. Valida propiedad, estado activo, duplicados y que la misión no aparezca también como complementaria.
- El número total recomendado es de 1 a 4 tareas; la misión crítica cuenta dentro del total. RLS limita la lectura y escritura a las filas del usuario autenticado.

## Plan Diario adaptativo (migration 20261223070520)

- daily_checkins guarda por usuario y fecha las cuatro respuestas puntuables, la necesidad no puntuable, la puntuación 0–8 y la capacidad calculada/elegida.
- daily_plans registra el plan confirmado/cerrado y si se respondió el check-in. Si no se responde, se conserva la capacidad media por defecto.
- daily_plan_tasks referencia tareas de tareas; almacena rol (crítica/complementaria), orden, minutos reservados, primer paso y resultado (hecha/parcial/movida).
- Las tres tablas tienen RLS por owner_id; las escrituras de tareas del plan se validan en guardar_daily_plan, que limita el plan a tres tareas activas del mismo usuario y guarda sus referencias en una transacción.
- El cierre registra el resultado individual de cada tarea y la valoración de realismo del día. No cambia el estado permanente de las tareas.
- La RPC `tarea_movida_tres_dias` comprueba, con el usuario autenticado, si una misma tarea quedó marcada como movida en los tres días consecutivos más recientes del rango consultado; la interfaz avisa para dividirla, delegarla o descartarla.
