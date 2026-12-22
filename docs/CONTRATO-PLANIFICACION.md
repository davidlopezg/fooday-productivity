# Contrato funcional de planificación — FOODAY

> Base inspeccionada: `main` (16-12-2026). Documento de lectura estática; no certifica comportamiento en una base ejecutada.
> Alcance: Hoy, Plan diario, Semana, Ritual semanal y sincronización con tareas.
> Restricción: no se modifican tablas, migraciones, RLS ni datos.

## 1. Regla central

Estos conceptos **no son una única lista ni una única fuente de verdad**. La UI puede presentarlos juntos, pero debe conservar su significado y sus escritores:

| Concepto | Qué representa | Persistencia / autoridad |
|---|---|---|
| Tarea | Trabajo real, estado y metadatos | `public.tareas` |
| Compromiso semanal | Día al que se asigna una tarea real dentro de una semana ISO | `public.plan_semanal_tareas` |
| Plan diario | Generación/snapshot de la planificación de una fecha | `public.planes_diarios` + `public.plan_diario_tareas` + bloques/subtareas |
| Tres del día | Selección explícita de hasta tres tareas por fecha/día en el ritual | `public.ritual_tareas_dia` |
| Foco semanal de KRs | KRs seleccionados para la semana | `public.kr_foco_semanal` (RPC `toggle_kr_foco_semanal`) |
| Bitácora/ritual | Decisiones y cierre de revisión semanal | `public.ritual_semanales` |
| Borrador de ritual | Trabajo aún no confirmado por paso | localStorage del navegador |

No se debe inferir que una tarea comprometida en Semana aparece automáticamente en el plan diario, ni que una tarea incluida en el plan diario forma parte de las tres del día.

## 2. Matriz acción → handler → persistencia → efecto

| Acción | Entrada / handler | Escritura y clave | Efectos / límites |
|---|---|---|---|
| Ver Hoy | `src/app/page.tsx` → `fetchPlanHoy`, `fetchKRsFocoSemanal`, `fetchTareas`, `fetchWigs`, `fetchWigTareas`, `usePropuestaRecuperacion` | Lecturas de planes diarios, tareas, KRs foco y metas | Hoy combina varias capas; no es propietario único de todas ellas. |
| Completar tarea desde Hoy | `toggleHecho` → `marcarHecha` → `marcarTareaYPlan` | RPC `marcar_tarea_y_plan(p_tarea_id,p_hecho)`; fallback actualiza `tareas` y luego `plan_diario_tareas` | Después intenta clonar recurrencia y sincronizar estado de meta. La clonación puede fallar sin revertir el marcado principal; se expone aviso global. |
| Reabrir tarea | `reabrirTarea` → `marcarTareaYPlan` | Misma RPC con `p_hecho=false`; fallback equivalente | Después sincroniza meta. |
| Generar/guardar plan diario | `guardarPlanDiarioSimple` | Inserta una nueva fila en `planes_diarios` con `num_generacion` creciente; añade bloques, filas en `plan_diario_tareas` y subtareas | Es una nueva generación/histórico, no un UPDATE de la generación anterior. La implementación contiene varias escrituras secuenciales; no asumir atomicidad global. |
| Añadir tarea a un plan | `anadirTareaAlPlan` | INSERT en `plan_diario_tareas` para `plan_diario_id`, con `tarea_id` opcional y `bloque_num` | Sincroniza número de bloques activos. La tarea libre no equivale a una tarea real de `tareas`. |
| Mover tarea entre bloques del día | `moverTareaABloque` | UPDATE de `plan_diario_tareas.bloque_num` filtrando por id de fila y `plan_diario_id` | Sincroniza bloques activos; no mueve el compromiso semanal. |
| Ver compromiso semanal | `fetchPlanSemanal` | SELECT de `plan_semanal_tareas` por `anio, semana_iso` | Semana ISO; ordenado por día y orden. |
| Asignar/mover tarea a día semanal | `asignarTareaADia` | UPSERT con conflicto `owner_id,anio,semana_iso,tarea_id` | Una tarea tiene una sola fila por semana: asignarla a otro día actualiza/sobrescribe su día anterior. |
| Quitar tarea de Semana | `quitarTareaDeSemana` | DELETE filtrado por `anio,semana_iso,tarea_id` | No elimina la tarea real ni el plan diario. Confirmar alcance owner/RLS en pruebas de integración. |
| Aplicar propuesta IA semanal | `aplicarPropuestaIA` | UPSERT batch con la misma clave `owner_id,anio,semana_iso,tarea_id` | No borra asignaciones no incluidas; sí puede mover al día propuesto una tarea ya asignada a otro día. Es una escritura, no una mera sugerencia. |
| Guardar las tres del día | `guardarTresDelDia` | DELETE del día por `anio,semana_iso,dia_semana`, después INSERT de hasta 3 filas en `ritual_tareas_dia` | Dos operaciones separadas: si falla INSERT después del DELETE, la selección previa puede quedar vacía. No es transacción demostrada. |
| Seleccionar WIGs de meta | `guardarWigsMeta` | Primero UPDATE de todas las metas actualmente `es_wig=true` a false/null; después UPDATE individual de cada seleccionada | Escrituras secuenciales y no atómicas como conjunto. El alcance real depende de RLS/owner. |
| Seleccionar foco semanal de KR | `marcarKrFocoSemanal` | RPC `toggle_kr_foco_semanal` con KR, año, semana y booleano | No confundir con WIG de meta, WIG de tarea ni las tres del día. |
| Guardar/cerrar bitácora | `guardarRitualSemanal` | UPSERT en `ritual_semanales`, conflicto `owner_id,anio,semana_iso` | Escribe decisiones normalizadas y `cerrado_en`; fallback omite `informe` si falta la columna de migration 0049. |
| Borrador/retomar ritual | `WizardRitual` → `leerDraft` / `serializarDraft` | localStorage `fooday.ritual-semanal.draft` | El borrador del navegador no equivale a decisiones persistidas. El componente contiene cinco pasos de trabajo (incluido reparto/tareas), aunque comentarios antiguos describen cuatro. |

## 3. Autoridad y reglas de sincronización

1. **Estado real de una tarea:** `tareas.estado`. El campo `plan_diario_tareas.hecho` es un reflejo/contador histórico para filas vinculadas, no un segundo estado de tarea.
2. **Completado/reabierto:** las pantallas deben llamar al caso de uso común `marcarHecha` / `reabrirTarea`; no escribir directamente `tareas.estado` y olvidar el reflejo del plan.
3. **Compromiso semanal:** `plan_semanal_tareas` es independiente del plan diario. No se elimina ni reescribe al completar una tarea, salvo que una regla explícita ya existente lo haga.
4. **Plan diario:** la generación más reciente de una fecha es la que se presenta como plan actual; generaciones anteriores conservan valor histórico. No reemplazar el historial con un upsert.
5. **Tres del día:** compromiso del ritual separado de la propuesta de planificación y del foco KR. La UI debe mostrar su procedencia y no fusionar listas.
6. **Propuestas IA:** presentar como propuestas hasta que la persona las acepte. En Semana, aceptar la propuesta ejecuta upserts que pueden cambiar el día de una tarea ya comprometida; la UI debe advertir/revisar conflictos antes de aplicar si se quiere evitar sobrescritura silenciosa.
7. **Ritual:** cambios en el borrador local no se presentan como guardados en servidor. Cada guardado de paso debe indicar qué datos persiste y qué queda pendiente.
8. **WIGs y tres del día:** las escrituras multi-paso tienen riesgo de estado parcial. No cambiar su UX ni añadir autosave hasta cubrir fallo intermedio y recuperación.

## 4. Casos de prueba mínimos exigidos

Los tests unitarios actuales de `semana.ts` y `ritualSemanal.ts` cubren reglas puras/normalización; no prueban las mutaciones anteriores contra Supabase. Los tests de `progreso-plan.test.mjs` ejercitan la RPC/transacción de progreso con Postgres cuando hay conexión, pero no cubren todos los caminos de UI.

Antes de cerrar la paridad del dominio se deben automatizar (con Postgres de test/fixtures aislados; nunca con datos reales de producción):

| Caso | Preparación | Acción | Aserciones |
|---|---|---|---|
| Mover compromiso semanal | Tarea asignada al lunes | Asignar la misma tarea al miércoles | Una fila para esa tarea/semana y día miércoles; no duplicado. |
| Aplicar propuesta IA con conflicto | Tarea comprometida lunes; propuesta la ubica jueves | Aplicar propuesta | Confirmar comportamiento de upsert actual y que UI advierte antes de mover. |
| Completar tarea planificada | Tarea vinculada a fila de plan | Marcar hecha desde Hoy y desde otra pantalla | `tareas.estado=hecha`; reflejo del plan `hecho=true`; no doble efecto inesperado. |
| Reabrir tarea planificada | Caso anterior completado | Reabrir | `tareas.estado=pendiente`; reflejo `hecho=false`. |
| Guardar tres del día | Selección previa de 2 | Guardar otra selección de hasta 3 | Selección exacta, orden correcto, sin filas duplicadas. |
| Fallo al insertar tres del día | Selección previa existente | Simular error tras DELETE y antes/durante INSERT | La UI informa error; se documenta y prueba recuperación. Hoy puede quedar vacía: es un riesgo conocido. |
| Guardar WIGs | WIGs previas y nueva selección | Guardar nueva selección | Máximo 3 y orden correcto; simular fallo intermedio y detectar estado parcial. |
| Cerrar/retomar ritual | Draft local con cambios no confirmados y decisiones ya guardadas por pasos | Cerrar navegador/recargar y retomar | Draft se restaura; no se confunde con datos persistidos; bitácora solo cambia al guardar/cerrar. |

## 5. Riesgos y decisiones

### Bloqueantes para una nueva UI de planificación

- No mostrar Plan diario, Semana y Tres del día como si fueran una única lista editable.
- No aplicar una propuesta IA en Semana sin explicar que puede mover asignaciones ya existentes.
- No introducir escrituras directas a tablas desde componentes nuevos; reutilizar casos de uso existentes.
- No declarar guardado el borrador del ritual antes de confirmar la escritura correspondiente.

### Mejoras posibles, fuera del alcance de este contrato

- Hacer atómicas las escrituras de `guardarTresDelDia` y `guardarWigsMeta` (requiere diseño, pruebas y posible RPC/migración; no hacerlo en este issue).
- Añadir flujo de confirmación de conflictos antes de aplicar propuesta IA.
- Evaluar si el plan diario necesita una operación atómica para cabecera, bloques, tareas y subtareas.
- Unificar visualmente calendarios/listas solo después de preservar sus semánticas.

## 6. Resultado y limitación

Este documento define el contrato observado en el código y hace explícitos los riesgos. **No certifica aún la aceptación completa del issue #138**: faltan pruebas de integración automatizadas para las mutaciones de Semana/Ritual y pruebas de fallo parcial. El issue debe permanecer abierto hasta que esos tests estén implementados y ejecutados en un entorno aislado.

## 7. Referencias de código

- `src/app/page.tsx`
- `src/app/plan-diario/page.tsx`
- `src/app/semana/page.tsx`
- `src/components/ritual/WizardRitual.tsx`
- `src/lib/queries.ts`
- `src/lib/mutations.ts`
- `src/lib/progreso-plan.test.mjs`
- `src/lib/semana.test.mjs`
- `src/lib/ritualSemanal.test.mjs`
- Migrations relacionadas: `0003_plan_diario_v2.sql`, `0006_plan_diario_v3.sql`, `0009_plan_semanal_tareas.sql`, `0033_kr_foco_semanal.sql`, `0042_progreso_plan_atomico.sql`, `0043_ritual_semanal_datos.sql`, `0045_ritual_tareas_dia.sql`, `0049_ritual_semanal_informe.sql`.
