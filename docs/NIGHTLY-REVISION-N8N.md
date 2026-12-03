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

## 🟠 Lo que faltaba y ya se ha arreglado (piloto del 3 de diciembre de 2026)

El flujo se probó **de verdad** contra la base de datos de producción con una
tarea real. Esto es lo que faltaba y lo que se corrigió:

| # | Qué pasaba | Cómo se resolvió |
|---|---|---|
| 1 | Las RPC y las tablas no existían en producción | Migraciones `0047 → 0052` aplicadas |
| 2 | **Nadie calculaba el hash** → `source_task_hash` era `NULL` y el guardado violaba el `NOT NULL` | La propia RPC lo calcula: `prep_sha256(hash_input)` (pgcrypto). **Una sola implementación**, en el repo, y el flujo lo consume tal cual |
| 3 | `preparation_settings?user_id=` → `42703` | `?owner_id=eq.` |
| 4 | `owners.map(o => ({owner_id: o}))` → era un objeto | `o.owner_id` |
| 5 | `trigger_type: 'nightly'` → violaba el CHECK | `'schedule'` |
| 6 | `Crear preparation_run` mandaba `user_id` | `owner_id` |
| 7 | `preparation_logs` sin `owner_id` (NOT NULL) | Añadido |
| 8 | `Cerrar preparation_run` sin filtro de dueño | `&owner_id=eq.` |
| 9 | Zona horaria sin fijar | `settings.timezone = Europe/Madrid` + cron `5 0 * * *` |
| 10 | **El `INSERT` del run no devolvía la fila** → `run_id: null` → el cierre del run fallaba | Cabecera `Prefer: return=representation` |
| 11 | **El entregable se perdía**: el flujo lo manda en `metadata.content` y la RPC leía `contenido` | La RPC acepta las dos formas |
| 12 | Los `artifact_type` del flujo no pasaban el CHECK | CHECK ampliado a los 10 tipos |
| 13 | **Los nodos de OpenRouter no tenían credencial** → "Credentials not found" | Credencial asignada (ver credenciales, más abajo) |
| 14 | El modelo de razonamiento se agotaba antes de devolver JSON | `max_tokens` 32 000 + instrucción "no tienes internet" |

### 🔑 Las credenciales de n8n están rotas (esto hay que arreglarlo en el panel)

Las dos credenciales que usa el flujo **no funcionan**:

- **Supabase**: la clave que tiene no es un JWT válido para este PostgREST
  (error `Authorization failed`). La clave `anon` da `permission denied for
  function …` (el `REVOKE` funciona ✓) y la `service_role` sí funciona ✓.
  Además, **este PostgREST no acepta las claves nuevas** (`sb_publishable_…`,
  `sb_secret_…`): hay que usar la **clave JWT `service_role` antigua**.
- **OpenRouter**: la credencial no resuelve la petición (se rompe al construir
  la cabecera).

**Solución applied (parche temporal):** los nodos llevan las cabeceras
literales (`apikey` = clave `anon` pública + `Authorization: Bearer
service_role`) y apuntan al proveedor que **la app ya usa** (MiniMax:
`api.minimax.io/v1`, modelo `MiniMax-M3`).

> ⚠️ Las claves literales **no se versionan**: en `n8n/workflows/*.json` están
> redactadas (`<<CLAVE-EN-REDACCION>>`). Lo definitivo es arreglar las
> credenciales en el panel de n8n y volver a poner `authentication:
> predefinedCredentialType`.

### ⚙️ El modelo de IA que funciona con tu clave

Tu app ya usa **MiniMax** (`configuracion.base_url = https://api.minimax.io/v1`,
modelo `MiniMax-M3`). Los modelos de MiniMax **razonan** (M3 gastó 11 900
tokens de razonamiento antes de escribir una línea), así que:

- `max_tokens` de la tarea: **32 000** (con 6 000 el modelo se corta a mitad y
  no devuelve JSON → "La respuesta no es un JSON interpretable").
- Se añadió al prompt: *"no tienes acceso a internet; no planifiques
  búsquedas; trabaja con el contexto dado"*. Sin eso, el modelo se spirals
  intentando investigar lo que no puede comprobar.
- Coste por tarea: ~19 000 tokens y ~2,5 minutos. Es un proceso nocturno, así
  que aguanta; con muchas tareas, conviene bajar `max_tokens` acortando el
  prompt o usar un modelo sin razonamiento (OpenRouter con
  `llama-3.3-70b-instruct:free`, por ejemplo, **cuando la credencial esté
  arreglada**).

### Resultado del piloto

Tarea real (`PILOTO: comparar proveedores de harina`, bloqueada en el
calendario de hoy) procesada de extremo a extremo:

| En la base de datos | |
|:---|:---|
| `preparation_runs` | `completed` / `partial`, con `total_tasks`, tokens y coste |
| `task_preparations` | `status = needs_review`, `task_type = research`, `confidence = 0.45`, `model_used = MiniMax-M3`, `source_task_hash` correcto |
| `preparation_steps` | **7 pasos de IA** (`ai_work`), **8 acciones humanas** (`human_action`) y **10 datos pendientes** (`info_needed`) → las tres categorías del módulo |
| `preparation_artifacts` | 4 entregables (informe markdown de 11,7 KB, plantilla de comparación, borrador de solicitud de precios, checklist de cierre) |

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

---

## Fase 4 · El parser no entendía la respuesta del modelo (2026-12-03)

### Qué pasaba

El flujo marcaba tareas como **fallidas** de forma aleatoria (3 de 7 ejecuciones
el 3 de diciembre). El log decía:

```
regeneration_failed → "Resultado no válido tras la corrección:
                       La respuesta no es un JSON interpretable"
```

La causa está en la respuesta real de MiniMax-M3 (ejecución `381093`):

| Dato | Valor |
|---|---|
| `message.content.length` | 77.190 caracteres |
| `content.indexOf('</think>')` | 36.574 |
| `usage.completion_tokens` | 17.576 (`reasoning_tokens`: 8.089) |

El modelo **mete su razonamiento dentro de `content`**, envuelto en
`<think>…</think>`, y **después** viene el JSON bueno. El helper `parseJson`
de los workflows hacía:

```js
try { return JSON.parse(s); } catch (e) {}                    // falla: empieza por "<think>"
const a = s.indexOf('{'), b = s.lastIndexOf('}');             // recorta del primer { al último }
try { return JSON.parse(s.slice(a, b + 1)); } catch (e) {}    // …incluyendo el razonamiento
```

O sea: el recorte "*del primer `{` al último `}`*" se tragaba el bloque de
razonamiento y el JSON se perdía. Cuando el razonamiento **no** contenía
llaves, el recorte acertaba y la ejecución pasaba: por eso el fallo era
aleatorio (dependía de cuánto pensara el modelo ese día).

### El arreglo

`parseJson` (idéntico en los 12 nodos Code de WF-02…WF-07) ahora:

1. Quita los bloques `<think>…</think>` cerrados.
2. Si el `<think>` se quedó **sin cerrar** (respuesta truncada), busca el
   **último** objeto JSON de primer nivel del texto (el bueno es el último;
   el del razonamiento suele ser el primero).
3. Si no, devuelve el **primer** objeto JSON de primer nivel, balanceado
   (respeta llaves anidadas, comillas y escapes).

Además se añade un test propio (`src/lib/n8nParseJson.test.mjs`, 22 casos)
que **extrae el parser de los JSON de `n8n/workflows/` y lo evalúa**: lo que
se prueba es exactamente el código que se despliega en n8n, no una copia.

### Verificación en producción (2026-12-03)

Disparo manual por WF-09 (`force_regenerate: true`) sobre la tarea piloto:

| Antes del arreglo | Después del arreglo |
|---|---|
| `status=failed`, 1 tarea fallida | `status=completed`, 1 tarea completada, **0 fallidas** |
| sin log `preparation_saved` | log `preparation_saved` con `usage.classifier` **y** `usage.preparer` |
| `task_preparations.updated_at` = 13:02 (sin cambios) | `updated_at` = 15:23:55, `confidence` 0.45 → **0.79** |
| `preparation_steps`: 0 | 5 pasos de IA + 7 pasos humanos con `estimated_minutes` |

### Lo que también se arregló de paso

- **WF-09 no tenía credencial** (`headerAuth` sin `credentials`): el webhook
  manual era inusable. Se creó la credencial `httpHeaderAuth`
  "Fooday prep webhook" (cabecera `X-Fooday-Prep-Key`) y se le asignó al nodo.
- **El workflow `ZZ-TEST-CREDENCIALES (temporal)`** disparaba cada minuto
  contra `prep_owners_del_dia`: estaba **desactivado** (consumía ejecuciones
  sin hacer nada).
- WF-01…WF-07 y WF-09 han quedado **publicados** en n8n. Con el cron
  `5 0 * * *` y `timezone: Europe/Madrid`, WF-01 dispara a las **00:05 de
  Madrid**.

### Lo que sigue pendiente (no bloquea, pero conviene)

- `preparation_runs.started_at` sigue a `null` → no se puede medir duración
  ni detectar runs colgados.
- No existe WF-08: cuando una tarea falla solo se ve el contador
  `failed_tasks`; falta un log `task_failed` con el motivo real.
- `usage.cost` siempre es `null` (MiniMax no lo devuelve en ese endpoint):
  no se puede medir el coste por tarea.

### Fase 5 · Modelo por defecto: MiniMax-M3.1-Flash (2026-12-03)

`cfg.models` (WF-01 · *Configuración y fecha objetivo*) es el **único** sitio
donde se decide qué modelo se usa… siempre que los nodos HTTP apunten al mismo
proveedor. Los ids que había puestos eran:

```js
light: 'MiniMax-M3',
medium: 'MiniMax-M3',
advanced: 'meta-llama/llama-3.3-70b-instruct:free'   // ← id de OpenRouter en un flujo que llama a MiniMax
```

El `advanced` estaba **mal desde el principio**: era un id de OpenRouter en un
flujo que llama a `api.minimax.io`. Si una tarea se classificaba como
`profunda`/`advanced`, la petición a MiniMax habría fallado con "model not
found".

Modelos disponibles en la cuenta (los devuelve `GET /v1/models`):

```
MiniMax-M4 · MiniMax-M3.1-Flash · MiniMax-M3 · MiniMax-M2.7 ·
MiniMax-M2.7-highspeed · MiniMax-M2.5 · MiniMax-M2.5-highspeed · …
```

Queda:

```js
light: 'MiniMax-M3.1-Flash',
medium: 'MiniMax-M3.1-Flash',
advanced: 'MiniMax-M3.1-Flash'
```

Verificado en producción (2026-12-03) con un disparo manual por WF-09 sobre la
tarea piloto: `status=completed`, 1 tarea completada, 0 fallidas, log
`preparation_saved` con `model: MiniMax-M3.1-Flash` en clasificador y
preparador, 6 pasos de IA y 17 pasos humanos generados.

> Ojo con los **modelos free de OpenRouter**: no admiten el plugin `web` que el
> flujo añade cuando el clasificador dice `use_web: true`, y tienen cupos
> muy bajos (~20 req/min, ~50 req/día). Si se cambia de proveedor, hay que
> cambiar **a la vez**: la URL del nodo HTTP, la cabecera de autenticación y
> los ids de `cfg.models`; y forzar `use_web: false`.
