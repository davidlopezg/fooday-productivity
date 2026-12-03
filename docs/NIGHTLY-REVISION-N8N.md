# Revisión de los workflows de n8n (fase 3, antes de aplicar nada)

> Issue #120 · Revisión hecha sobre los **JSON reales** exportados de tu n8n
> (`n8n/workflows/*.json`, D9) y contrastada con el esquema de la base de
> datos de producción.

Los workflows están **muy bien estructurados**: la separación en WF-01…WF-09, el
uso de las RPC con el cuerpo JSON correcto, el `target_date` calculado de forma
explícita en `Europe/Madrid`, `onError: continueRegularOutput` en todos los
nodos de red y el webhook con `headerAuth`.

Lo que falta son **8 cosas**, y son la diferencia entre "el flujo termina en
verde" y "el flujo hace su trabajo". Las dos primeras son bloqueantes.

---

## 🔴 Bloqueantes

### 1. Las RPC y las tablas **no existen todavía en producción**

En la base de datos real **no existe** ninguna función `prep_*` ni ninguna tabla
`preparation_*` (comprobado sobre el catálogo de Postgres). Y en tu n8n, las
**5 últimas ejecuciones de WF-01 aparecen como `success`**… pero están vacías:
cada llamada HTTP devuelve *404 function not found* y el `onError:
continueRegularOutput` se traga el error. **El flujo parece funcionar y no
hace nada.**

**Arreglo**: aplicar las migraciones `0047 → 0052` (pendientes de `0047` en
adelante: la BD de producción va por detrás del repo).

### 2. **Nadie calcula el hash** → el guardado falla siempre

- La RPC `prep_tareas_del_dia` devuelve la cadena canónica **`hash_input`**
  (no `source_task_hash`).
- En WF-02 se compara `ex.source_task_hash === t.source_task_hash` → compara
  `undefined` con el hash real → **nunca coincide** (y si algún día ambos fueran
  `undefined`, daría un falso positivo: creería que todo está al día).
- En WF-07 se guarda `source_task_hash: env.source_task_hash` → `undefined` →
  en SQL `p->>'source_task_hash'` es `NULL` → **viola el `NOT NULL`** de
  `task_preparations.source_task_hash` → la preparación no se guarda.

**Arreglo**: un nodo de hash entre el Collector y el Preparer.
Opción A (sin tocar nada del contenedor): nodo **Crypto** → operación *Hash*,
algoritmo *SHA-256*, entrada `{{ $json.task.hash_input }}`.
Opción B: nodo Code con el fichero versionado [`n8n/code/hash-tarea.js`](../n8n/code/hash-tarea.js)
(`require('crypto')`), que además tiene **6 tests** en `npm test`.
Y renombrar el campo en el flujo: `hash_input` → `source_task_hash`.

### 3. `preparation_settings?user_id=eq.…` → columna equivocada

La tabla tiene **`owner_id`**, no `user_id` → error `42703 column does not exist`.
Además el nodo es **redundante**: `prep_owners_del_dia` ya devuelve los
ajustes de cada usuario (`enabled_types`, `excluded_states`, `max_concurrency`,
`depth_level`…) y ya filtra por `enabled`.

**Arreglo**: borrar el nodo "Ajustes del usuario" y leer los ajustes del
`$json.settings` que trae la RPC (o, si se quiere mantener, cambiar a
`?owner_id=eq.`).

### 4. `owners.map(o => ({ owner_id: o }))` → `owner_id` sería un objeto

La RPC devuelve `owners: [{ owner_id, settings }, …]`, no una lista de uuids.
Tal como está, el `owner_id` que baja al resto del flujo es **un objeto**.

**Arreglo**: `owners.map(o => ({ owner_id: o.owner_id, settings: o.settings }))`.

### 5. `trigger_type: 'nightly'` → viola el CHECK

`preparation_runs.trigger_type` solo admite `('schedule','manual')` (decisión
D5). Con `'nightly'` el `INSERT` falla y el run no se registra.

**Arreglo**: `'schedule'` para el disparo automático y `'manual'` para el de
WF-09.

### 6. `Crear preparation_run` manda `user_id` → columna `owner_id`

Igual que en el punto 3: `42703`. Y el `INSERT` necesita también `target_date`
(ya va) y `status` (ya va).

**Arreglo**: `owner_id: $json.owner_id`.

### 7. `Registrar fin del run` → `preparation_logs` sin `owner_id`

`preparation_logs.owner_id` es `NOT NULL` → el registro del fin del run falla.

**Arreglo**: añadir `owner_id` al `log`.

### 8. Zona horaria del workflow: **no está fijada**

`WF-01` no define `settings.timezone`, así que el cron `5 0 * * *` usa la zona
del **contenedor** (Hostinger: probablemente UTC) → el disparo sería a las
**00:05 UTC = 01:05/02:05 hora de Madrid**, no a las 00:05 de Madrid.

**Arreglo**: en el workflow, *Settings → timezone → Europe/Madrid* (que se
guarda como `"timezone": "Europe/Madrid"` en el JSON), y en el contenedor
`TZ=Europe/Madrid` + `GENERIC_TIMEZONE=Europe/Madrid`.

---

## 🟡 Mejoras (no rompen, pero conviene)

| # | Dónde | Qué pasa | Arreglo |
|---|---|---|---|
| 9 | WF-01 "Cerrar preparation_run" | `PATCH ?id=eq.<id>` sin filtrar por `owner_id` | Añadir `&owner_id=eq.{{ $json.owner_id }}` |
| 10 | WF-01 "Configuración y fecha objetivo" | Modelos `light/medium/advanced` = `openrouter/free` (placeholder) | Poner los modelos reales de OpenRouter por nivel |
| 11 | Todo el flujo | No hay reintentos | `retryOnFail: 3` con `waitBetweenTries` en los nodos HTTP (OpenRouter da 429 con facilidad) |
| 12 | — | **Falta WF-08 (Error Handler)** | No es crítico: `onError: continueRegularOutput` ya aísla los fallos. Lo que falta es **registrar** los errores: que cada fallo de tarea escriba en `preparation_logs` (evento `task_failed`) |
| 13 | WF-09 | El webhook **ejecuta al instante**, no encola | D5 pedía **cola persistente**: el webhook debería insertar una fila en `preparation_runs(trigger_type='manual', status='pending')` y WF-01 recogerla. Con el diseño actual, si n8n está caído la petición se pierde (además el `continueRegularOutput` en "Llamar WF-01" se traga el fallo) |
| 14 | WF-09 | `headerAuth` ✓ bien, pero conviene comprobar que la credencial es una **secreta propia**, no la de OpenRouter ni la de Supabase | — |

---

## ✅ Lo que ya está bien (no lo toques)

- `target_date` con `Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Madrid'})` →
  fecha local explícita, **nunca** `toISOString()` (justo lo que pedía la auditoría).
- Las llamadas a las RPC con el cuerpo JSON correcto: `{p_date, p_task}`,
  `{p_owner, p_date, p_task}`, `{p_task, p_owner}`, `{p: payload}`.
- `onError: continueRegularOutput` en todos los nodos de red → una tarea que
  falla no impide las demás.
- Filtro por etiquetas `tags_excluidos` y por estados `okStates` en WF-02.
- El contrato del agente (`SCHEMA`) en WF-05 y el parseo tolerante a ```json.
- WF-07 construye los pasos con las **tres categorías**: `ai_work`,
  `human_action`, `info_needed` → encaja con el `step_type` que añade la
  migración `0052`.
- Webhook con `headerAuth` y validación de la entrada (uuid y fechas).

---

## Orden de aplicación recomendado

1. **Aplicar las migraciones `0047 → 0052`** en Supabase (sin esto no hay nada).
2. **Arreglar los 8 puntos** de arriba en n8n (o dejar que los arregle el
   agente: los JSON están versionados en `n8n/workflows/` y se pueden volver a
   importar).
3. **Fijar la zona horaria** del workflow y del contenedor.
4. **Probar en manual** (WF-09) con **una** tarea real bloqueada en
   `/calendario`, y comprobar en `task_preparations` que hay fila, pasos y
   artefactos.
5. Solo entonces, activar el Schedule Trigger.

---

## Cómo se versiona esto (D9)

`n8n/workflows/*.json` es la **copia canónica** de los workflows: se revisan en
el PR y se pueden reimportar en n8n (importando, n8n les asigna ids nuevos).
El workflow que corre sigue siendo el de n8n; el repo es la copia de control.

Cuando se cambie un workflow hay que: exportarlo de n8n → pegarlo en
`n8n/workflows/<nombre>.json` → commit. Si además hay lógica en nodos Code,
esa lógica va en `n8n/code/*.js` **con test** (así funciona
[`hash-tarea.js`](../n8n/code/hash-tarea.js)).
