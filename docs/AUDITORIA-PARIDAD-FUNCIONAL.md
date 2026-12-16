# Auditoría de paridad funcional — FOODAY Productivity

> Estado: auditoría estática de código, primera pasada detallada.  
> Base examinada: `main` en `ead810a77956f80c404919b563a5776176ce1037`.  
> Rama de trabajo: `product/ux-experience-blueprint`.  
> Alcance: rutas, páginas, componentes principales, capa de consultas/mutaciones, motores de planificación, módulos de ritual, pagos, agentes y migraciones relevantes.  
> No se han ejecutado pruebas contra una instancia real de Supabase ni recorridos E2E de navegador. Por tanto, este documento distingue evidencia de código de equivalencia funcional todavía no demostrada.

## 1. Conclusión ejecutiva

La cobertura de rutas es completa (42/42), pero la paridad funcional todavía **no está demostrada**. La aplicación no es solo un conjunto de pantallas CRUD: contiene varios motores de planificación, flujos con borradores, sincronización entre entidades, funciones transaccionales en PostgreSQL, historial y comportamiento específico de móvil/offline.

La propuesta de cinco áreas principales es viable como arquitectura de navegación, pero no se debe implementar como sustitución directa de las pantallas actuales. La estrategia segura es mantener las rutas y operaciones existentes, introducir las nuevas vistas como capas de composición y migrar por dominios con pruebas de paridad.

### Riesgos prioritarios detectados

1. **Hoy / planificación:** existen varios caminos relacionados pero distintos: la página Hoy usa el motor de recuperación (`PlanRecuperacion` y `usePropuestaRecuperacion`); `/plan-diario` conserva generación simple, edición manual por bloques y una propuesta shadow; `/semana` y el ritual mantienen compromisos. No está probado que todos compartan una única fuente de verdad ni que sus escrituras sean compatibles. Es el riesgo funcional más alto.
2. **Ritual semanal:** el wizard mantiene cinco pasos, borrador versionado, decisiones por tarea, foco de KRs, tres tareas por día, cobertura, temporizadores, generación de texto IA, informe e histórico. Una simplificación visual no puede saltarse sus decisiones ni sus escrituras.
3. **Pagos:** dominio independiente con pagos, movimientos, adjuntos, recurrencias, pagos parciales, anulaciones/deshacer, programación y RPC. No puede reducirse a una lista dentro de Hoy.
4. **Focus:** temporizador compartido mediante provider/store, sesiones persistidas, pre-flight, modo libre o asociado a tarea, descansos, pausa/reanudación/aborto/salto y post-focus. Integrarlo en Hoy no equivale a eliminar la pantalla Focus.
5. **Tareas:** además del CRUD hay recurrencia, subtareas, comentarios, adjuntos, deduplicación, sugerencias IA, clasificación, ordenación, estados de espera/bloqueo, historial y preparación de tarea.
6. **Agentes/IA:** chat contextual e histórico, centro de agentes, skills, asignaciones y propuestas con aceptar/rechazar. Las propuestas necesitan conservar revisión humana y trazabilidad.
7. **Plataforma:** autenticación, configuración de modelos/API, tema, ayuda contextual, sincronización/offline y permisos/RLS deben probarse transversalmente.

## 2. Cobertura de rutas

Contraste del árbol Git de `main`: 42 páginas `src/app/**/page.tsx`. La tabla de rutas de la especificación UX ya cubre las 42; esta sección añade las responsabilidades que se desprenden del código revisado.

| Dominio propuesto | Rutas actuales | Responsabilidades funcionales que deben mantenerse |
|---|---|---|
| Hoy | `/`, `/focus`, `/plan-diario`, `/plan-diario/detalle` | Recomendación/recuperación, plan manual por bloques, check-in/capacidad, tareas del día, Focus, pagos urgentes contextuales, notas e histórico accesible. |
| Bandeja | `/captura`, `/tareas`, `/tareas/inbox`, `/tareas/pendientes-respuesta` | Capturas tipadas, convertir/procesar/eliminar, tareas inventario, inbox de tareas, sugerencias y deduplicación IA, pendientes de respuesta. |
| Dirección | `/norte`, `/areas`, `/proyectos`, `/escenarios`, `/metas`, `/metas/nueva`, `/metas/detalle`, `/metas/plan`, `/metas/agente`, `/metas/auditoria`, `/krs`, `/agente` | Marco personal; CRUD de áreas/proyectos/metas/KRs; escenarios; planes trimestrales; fases; WIGs; auditoría; generación IA y aplicación revisada. |
| Semana | `/semana`, `/calendario`, `/ritual-semanal` | Foco semanal, selección y asignación por día, compromisos diarios, bloques horarios, wizard de cinco pasos, borrador y cierre semanal. |
| Revisión | `/plan-diario/historico`, `/tareas/completadas`, `/ritual-semanal/historial`, `/ritual-semanal/informe`, `/informes`, `/estatus`, `/estatus/nuevo`, `/estatus/editar`, `/estatus/ver`, `/dashboard-emocional`, `/dias-malos` | Históricos, reabrir tareas, informes imprimibles, estatus diario, hábitos, comidas, auditoría 20/80, cierre cognitivo, evolución emocional y recuperación. |
| Más | `/pagos`, `/pipeline`, `/matriz`, `/agentes`, `/metodologia`, `/docs`, `/configuracion` | Finanzas, priorización, centro de agentes, conocimiento, documentación y configuración avanzada. |
| Acceso | `/login` | Autenticación. |

## 3. Matriz de paridad funcional

Estados:
- **Conservar:** existe una capacidad concreta en el diseño destino, pero aún debe probarse su equivalencia.
- **Pendiente de especificar:** el destino es demasiado genérico o no define aún las acciones/estados.
- **Riesgo alto:** hay varias fuentes de verdad, escrituras o procesos transaccionales que hacen peligrosa una migración visual sin contrato técnico.

| Capacidad actual | Evidencia en código / persistencia | Destino propuesto | Estado | Condición de paridad |
|---|---|---|---|---|
| Captura rápida y clasificación | `/captura`; `crearCaptura`, `marcarCapturaProcesada`, `eliminarCaptura`; ramas tarea/pago/problema/reflexión | Bandeja | Conservar | Probar cada rama, destino, re-procesado y eliminación. No confundir captura con tarea. |
| CRUD y estados de tarea | `/tareas`, `TasksTable`, `TareaModal`, `mutations.ts` | Bandeja | Conservar | Crear/editar/completar/reabrir/archivar/eliminar; permisos y errores; preservar filtros/orden. |
| Subtareas y criterio de terminación | `tareas_subtareas`; `desgranarTarea`, `reemplazarSubtareasTarea`, toggles | Bandeja / detalle tarea | Pendiente de especificar | Probar orden, completado parcial, regeneración IA y borrado/reemplazo. |
| Recurrencia de tareas | `RecurrenciaChip`, `RecurrenceWarning`, migración 0012/0036 | Bandeja / detalle tarea | Pendiente de especificar | Mantener reglas de generación y clasificación heredada. |
| Comentarios y adjuntos de tarea | `ComentariosTarea`, `tarea_adjuntos`, consultas de adjuntos | Bandeja / detalle tarea | Pendiente de especificar | Mantener carga, descarga, permisos, recuento y referencias. |
| Inbox, deduplicación y sugerencias IA | `/tareas/inbox`, `DedupeModal`, `SugerenciasTareasModal`, `iaSugerencias` | Bandeja | Conservar | Propuesta editable antes de aplicar; no duplicar ni mutar sin aceptación. |
| Pendientes de respuesta | `/tareas/pendientes-respuesta`, mutación `setPendienteRespuesta` | Bandeja | Conservar | Mantener filtro, fecha/estado de espera y retorno a flujo activo. |
| Tres compromisos por día | `PasoTareas`, `RejillaTresPorDia`, `CAP_TRES_DEL_DIA=3`, migraciones 0045/0046 | Semana → Hoy | Riesgo alto | Resolver límite/cupo; mantener decisiones y escrituras por día; explicar conflictos. |
| Foco semanal de KRs | `/semana`, `PanelFocoKRs`, `sugerirKRsSemanaIA` | Semana / Dirección | Conservar | Mantener selección, sugerencia, aplicación y trazabilidad del KR. |
| Calendario de bloques | `/calendario`, `calendario_bloques`, upsert/limpiar/asignar/quitar | Semana | Conservar | Mantener cuatro bloques, navegación semanal, buscar/asignar/cambiar/limpiar e iniciar foco. |
| Plan diario manual | `/plan-diario`; añadir/sustituir/quitar/mover tareas, bloques, notas | Hoy | Riesgo alto | No sustituir por una tarjeta de recomendación; conservar edición manual y plan libre. |
| Generación de plan simple | `generarPlanSimple`, selección y saneamiento de propuestas | Hoy | Riesgo alto | Documentar entradas/salidas, regeneración, descarte y persistencia. |
| Motor recuperación | `PlanRecuperacion`, `usePropuestaRecuperacion`, `seleccion.ts`, feedback | Hoy | Riesgo alto | Una única autoridad de selección acordada; preservar explicación, aceptación, aplazamiento, bloqueo y feedback. |
| Propuesta shadow | `PlanShadow`, `recuperacion/shadow.ts` en `/plan-diario` | Hoy (detalle) | Pendiente de especificar | Definir si se retira, queda como diagnóstico o se integra; nunca ocultar discrepancias. |
| Plan diario histórico/detalle | `/plan-diario/detalle`, `/plan-diario/historico`; consultas y exportación Markdown | Revisión | Conservar | Mantener consulta, notas, estado de tareas, descarga e histórico por fecha. |
| Focus/Pomodoro | `/focus`, `PomodoroProvider`, `pomodoro_sesiones` | Hoy + vista Focus secundaria | Riesgo alto | Preservar timer global, duración, fases, pausa/reanudar/abortar/saltar, sonido/notificaciones y sesión persistida. |
| Pre-flight y post-focus | `PreFlightChecklist`, `PostFocusDialog` | Hoy / Focus | Pendiente de especificar | Mantener checklist, asociación a tarea/subtarea y cierre/feedback post sesión. |
| Preparación de tarea | `PreparacionTarea`, `preparaciones.ts`, migraciones 0051/0052 | Hoy / detalle tarea | Conservar | Mantener runs, pasos IA/humanos, artefactos, logs, settings y RPC; mostrar pasos humanos pendientes. |
| Ritual semanal (5 pasos) | `WizardRitual`, PasoProyectos/Metas/WigMetas/Krs/Tareas, draft v3 | Semana | Riesgo alto | Mantener borrador recuperable, navegación, temporizadores, decisiones, cobertura, IA, cierre e informe. |
| Historial/informe ritual | rutas historial/informe, `ritual/informe.ts` | Revisión | Conservar | Mantener históricos y documento imprimible/descargable. |
| Áreas y proyectos | /areas, /proyectos; CRUD, conteos, asociaciones, edición modal, archivado en cascada, exportación ProyectoReport/PDF, orden de metas hijas y vínculos a tareas | Dirección → inventarios completos | Pendiente de verificar paridad | Conservar el inventario de activos y archivados, alta/edición, tareas filtradas, progreso separado de metas y tareas, orden de ejecución, PDF, archivado/eliminación con sus efectos explicados y metas huérfanas. No sustituir por tarjetas de resumen. |
| Metas, KRs, WIGs, fases y planes | `/metas`, `/metas/nueva`, `/metas/detalle`, `/krs`, `/metas/plan`, `/metas/agente`, `/metas/auditoria`; formularios, filtros, edición, generadores IA, KRs y tareas por periodo | Dirección → inventarios y detalle completos | Pendiente de verificar paridad | Conservar alta manual/IA, revisión y aplicación de planes, edición, KRs de uno o varios periodos, ordenación, alta/asignación de tareas por KR, WIG, auditoría y agentes. |
| Escenarios | `/escenarios`, `escenarios/*` | Dirección | Pendiente de especificar | Mantener hipótesis, análisis, comparaciones y persistencia. |
| Estatus diario / hábitos | `EstatusForm`, `/estatus/**`, `estatusRevision`, `estatus.ts` | Revisión | Conservar | Una entrada por día, editar/ver/eliminar, comidas, score, rachas, auditoría, cierre y patrones. |
| Dashboard emocional / días malos | queries emocionales, `diasMalos.ts`, páginas dedicadas | Revisión | Pendiente de especificar | Definir indicadores, filtros, acciones de recuperación y acceso a históricos. |
| Pagos puntuales y recurrentes | `/pagos`, `PagosLista`, `PagoFormModal`, `RecurrentesManager`; tabs Este lunes/Pendientes/Histórico, búsqueda, formulario y generación recurrente | Más → Finanzas | Riesgo alto | Mantener alta/edición, todos los campos, PDF de factura, estados, programación, reglas, generar mes, sugerencia IA y navegación entre vistas. |
| Pagos parciales y movimientos | modal parcial, RPC `registrar_pago`, tabla movimientos | Más → Finanzas | Riesgo alto | Probar saldo restante, historial, importes/fechas y atomicidad. |
| Anular/deshacer pagos | `anularPago`, `desanularPago`, RPC `deshacer_anulacion` | Más → Finanzas | Riesgo alto | Mantener reversibilidad y auditoría; no sustituir por borrado. |
| Facturas/adjuntos y extracción PDF | `SubirFactura`, `parser-pdf.ts`, storage/pagos.adjuntos | Más → Finanzas | Riesgo alto | Mantener carga, extracción, revisión humana, adjuntos y políticas de storage. |
| Sugerencias IA de pagos | `sugerirPagosIA`, modal y aplicación | Más → Finanzas | Pendiente de especificar | Mantener selección individual/masiva y confirmación. |
| Chat contextual | `AgentChat`, contexto, historial y store | Asistente único | Conservar | Preservar contexto por pantalla, conversaciones, borrar/abrir y envío. |
| Centro de agentes | `/agentes`, `agentes/mvp.ts` | Más → Agentes | Conservar | Mantener agentes, skills, asignaciones, participantes, propuestas, aceptar/rechazar y actividad. |
| Agente planificador | `/agente`, `/metas/agente`, generación y aplicación de planes | Dirección / Asistente | Pendiente de especificar | Conservar los dos flujos hasta probar que su semántica puede unificarse. |
| Pipeline / matriz | `/pipeline`, `/matriz`, motor priorización y drag/drop | Más → Priorización | Conservar | Mantener filtros, secuenciación, drag/drop alternativo, propuesta IA y aplicación. |
| Autenticación y RLS | Supabase client, policies por owner_id, configuración | Transversal | Riesgo alto | Pruebas de usuario propietario y aislamiento; no basta con que las rutas carguen. |
| Offline/PWA/sincronización | configuración Next/Capacitor y runtime; no se ha hecho recorrido E2E | Transversal | Pendiente de verificar | Comprobar lectura offline, colas, conflictos, reconexión y estados reales de guardado. |
| Ayuda, tema y configuración | `HelpDrawer`, `ThemeToggle`, `configStore`, `/configuracion` | Más / transversal | Conservar | Mantener ayuda contextual, tema, configuración IA y validación de credenciales. |

## 4. Hallazgos técnicos que afectan al diseño

### 4.1 Planificación: no declarar todavía un único motor

La página principal importa `PlanRecuperacion` y `usePropuestaRecuperacion`. La página `/plan-diario` importa `generarPlanSimple`, `PlanShadow`, selección de tareas candidatas y operaciones de edición manual. `/semana` gestiona compromisos y foco semanal, mientras el ritual aplica decisiones y selección diaria.

Por tanto, el texto de producto «una única propuesta efectiva» es una buena dirección, pero todavía no es un contrato de implementación. Antes de tocarlo hay que producir un mapa de:
- campos leídos/escritos por cada flujo;
- tablas y RPC que modifica;
- qué significa aceptar, regenerar, sustituir, posponer y completar;
- cómo se sincronizan tareas fuente, filas del plan y compromisos del ritual;
- qué pasa con planes históricos y feedback.

### 4.1.1 Dirección: el inventario de proyectos tiene más profundidad de la que muestra el prototipo v1

La revisión de src/app/proyectos/page.tsx confirma que la vista actual contiene operaciones que no aparecen en la tarjeta-resumen de la maqueta. La paridad mínima debe incluir:

- Listado de proyectos y marca de archivado; no limitar el inventario a los proyectos destacados.
- Crear proyecto (nombre, color, descripción y área opcional) y editarlo mediante EditarProyectoModal.
- Acceso directo a /tareas?proyecto={id}.
- Conteos de tareas activas/hechas/totales y dos progresos distintos: metas hijas (resultado) y tareas (actividad).
- Metas hijas con estado y orden de ejecución persistido mediante reordenarMetasDeProyecto y ListaOrdenable.
- Vista previa del informe ProyectoReport y acción «Imprimir / Guardar PDF», usando cargarDatosProyectoParaReporte.
- Archivado en cascada sobre metas y tareas, con recuento previo del impacto.
- Eliminación del proyecto con explicación de que metas y tareas se desvinculan y permanecen; no deben desaparecer por accidente.
- Sección de metas sin proyecto y ayuda contextual de la ruta.

**Matiz que requiere prueba:** en el código inspeccionado, archivar ejecuta archivarProyectoEnCascada(p.id, true), mientras que desarchivar llama a archivarProyecto(p.id, false) únicamente sobre el proyecto. Por tanto, no se debe describir la operación como una reversión completa de la cascada hasta comprobar el comportamiento de metas y tareas archivadas. Es un criterio de aceptación explícito.

El prototipo v1 es una demostración visual de la navegación, no una réplica ejecutable de todas las pantallas. Incluye recorridos representativos de Proyectos, alta de Meta con revisión de plan IA y alta de Pago con tabs; los formularios actúan solo localmente y sus datos son ficticios. No conecta a Supabase, no procesa PDF ni llama a la IA real. Esa omisión es una limitación del prototipo, no una decisión de producto ni una autorización para retirar funciones.

### 4.1.2 Metas: alta, planificación y detalle no son una sola pantalla

La inspección de `/metas`, `/metas/nueva` y `/metas/detalle` confirma tres recorridos distintos que deben conservarse:

- **Inventario `/metas`:** filtros por ámbito (personal/profesional/archivadas), búsqueda por título/código/descripción/tags/KRs/proyecto, filtro por proyecto, tags, panel de WIGs, sugerencia IA de tres WIGs, acceso a Agente, Auditoría, Inbox, Plan trimestral y alta.
- **Alta `/metas/nueva`:** título y descripción; estado y prioridad; área y ámbito; fecha de inicio y fecha objetivo con opción de fecha crítica bloqueada; tags; proyecto, contexto y situación actual. Permite guardar manualmente o generar con IA una propuesta de KRs/tareas; la aplicación del plan revisado crea la meta y materializa sus resultados/tareas.
- **Detalle `/metas/detalle?id=…`:** edición de meta; progreso; generación/ampliación de plan con IA; KRs por uno o varios periodos; ordenación de KRs y tareas; creación de tareas dentro del KR; asignación de tareas existentes; generación IA de tareas para un KR; edición y seguimiento de tareas; archivo e histórico asociado.

El rediseño debe conservar estos tres niveles y sus enlaces entre sí. Un resumen de metas sin altas, formularios, editor de KRs, tareas e IA no alcanza paridad.

### 4.1.3 Pagos: alta y operaciones financieras

La ruta `/pagos` monta `PagosLista`, que contiene tres vistas («Este lunes», «Pendientes», «Histórico»), búsqueda, cuadro de mando de deuda viva/liquidada, botón Nuevo pago, gestor de reglas recurrentes y sugerencia IA de programación. El alta usa `PagoFormModal` y `SubirFactura`:

- El formulario incluye proveedor, concepto, categoría, importe, fecha de emisión, vencimiento, método, prioridad, programación y notas.
- El PDF puede analizarse para detectar proveedor/concepto/importe/fechas; el usuario revisa el resultado y pulsa «Aplicar al formulario».
- Las tarjetas admiten pago completo, pago parcial, desprogramar/reprogramar, editar, anular, desanular y eliminar, según estado. El pago parcial conserva los movimientos anteriores.
- `RecurrentesManager` permite crear/editar reglas, generar pagos del mes y controlar vigencia.
- La sugerencia IA propone fechas para pagos activos y permite aplicar una a una o varias seleccionadas.

No se puede declarar paridad si solo aparece un enlace «Pagos» o una cifra de deuda. Hay que preservar el módulo y las operaciones transaccionales que lo sustentan.

### 4.2 Escrituras atómicas y funciones PostgreSQL

Se han localizado escrituras mediante RPC en varias áreas:
- sincronización de tarea y plan: `marcar_tarea_y_plan`;
- pagos: `registrar_pago`, `refresh_vencidos`, `reprogramar_siguiente_lunes`, `generar_recurrentes`, `deshacer_anulacion`;
- preparación: funciones `prep_*` de contexto y guardado;
- ritual: tablas específicas y triggers de límite/consistencia.

La nueva UX debe invocar las mismas operaciones de dominio o sustitutos con paridad demostrada. No debe reimplementar estas secuencias como varias llamadas independientes desde el navegador.

### 4.3 RLS y almacenamiento

La migración de pagos declara políticas de propietario para pagos, recurrentes, movimientos y adjuntos, además de políticas de Storage. La migración del ritual declara políticas por owner_id en sus tablas. La migración de preparación crea políticas de propietario para sus tablas. La paridad exige probar usuario autenticado, propietario correcto y rechazo de acceso cruzado.

### 4.4 Borradores y procesos reanudables

El ritual tiene draft versionado (v3) y decisiones persistibles. Preparaciones tiene runs, pasos, artefactos y logs. No son simplemente modales; deben conservar reanudación, estados parciales y responsables humanos/IA.

## 5. Cobertura de tests encontrada

El repositorio contiene tests unitarios para varias piezas críticas:
- selección/feedback/revisión/shadow de recuperación;
- ritual: borrador, cobertura, informe, metas visibles, semana y situación IA;
- bloques de plan y progreso atómico;
- Pomodoro (la cobertura del store debe verificarse aparte);
- pagos: parser PDF;
- preparación: esquema, RPC, ensamblado;
- filtros de tareas, orden, proyectos, metas, KRs, estatus y agentes.

**Límite:** la presencia de tests de módulos no demuestra que las páginas, escrituras reales, políticas RLS, flujos de navegador o móvil estén cubiertos. No se ha ejecutado CI ni los tests en esta auditoría.

## 6. Issues recomendados para cerrar las brechas

Orden sugerido; no crear tickets duplicados si ya existe uno equivalente.

1. **P0 — Contrato de autoridad de planificación Hoy/Semana/Ritual.** Mapear motores, escrituras, sincronización y estados. Criterio: una matriz de campos/tablas/RPC y pruebas de no sobrescritura silenciosa de compromisos.
2. **P0 — Paridad transaccional del dominio Pagos.** Matriz de operaciones CRUD, pagos parciales, movimientos, recurrencias, anulación/deshacer, facturas, storage y RLS.
3. **P0 — Paridad del ritual semanal.** Matriz por paso, borrador, decisiones, timers, cobertura, guardado/cierre, informe e histórico.
4. **P1 — Contrato de Focus global.** Definir el ownership del Pomodoro provider, tarea activa, pre-flight, post-focus y navegación entre vistas.
5. **P1 — Paridad de tareas y Bandeja.** Matriz por acción/estado: captura vs tarea, subtareas, recurrencia, comentarios, adjuntos, dedupe, sugerencias y pendientes de respuesta.
6. **P1 — Paridad de agentes e IA.** Flujos de chat, contexto, skills, asignaciones, propuestas, aprobación y trazabilidad.
7. **P1 — Paridad de Dirección y planificación de metas.** Contrastar cada ruta especializada y mantener el inventario completo de proyectos: CRUD, tareas filtradas, contadores y progresos diferenciados, orden de metas hijas, PDF, archivado en cascada, eliminación sin pérdida de metas/tareas y entidades sin padre. Verificar también áreas, metas, KRs/WIG/fases, escenarios, auditoría, planes y sus exportaciones.
8. **P1 — Paridad de Revisión y bienestar.** Estatus, hábitos, comidas, dashboard emocional, días malos, informes e históricos.
9. **P1 — Pruebas de RLS, offline, sincronización y responsive.** Pruebas reproducibles en escritorio/móvil y recuperación de errores.
10. **P2 — Inventario de UX transversal.** Ayuda contextual, tema, configuración, accesibilidad, estados de error/vacío/cargando y confirmaciones/deshacer.

## 7. Puerta de migración por dominio

Una capacidad solo puede declararse **paridad verificada** cuando:
- Se ha inventariado cada acción visible, no solo cada ruta.
- Están documentados los puntos de entrada: dónde se inicia la acción desde la navegación, lista, detalle, tarjeta o menú contextual.
- Se ha probado el recorrido completo (alta/edición/aplicación/confirmación/errores/historial cuando aplique).
1. Se conoce su pantalla, componente y handler actual.
2. Se conocen query/mutation, tabla, RPC, storage y políticas que usa.
3. Se documentan precondiciones, resultado, errores y efectos secundarios.
4. La nueva vista ejecuta el mismo caso de uso y conserva datos/histórico.
5. Hay test automatizado o protocolo manual repetible.
6. Se prueba con permisos reales en móvil y escritorio.
7. La ruta antigua permanece disponible hasta que la verificación pase.

## 8. Qué falta para cerrar esta auditoría

Esta primera pasada es una auditoría estática de una selección amplia y representativa de páginas/módulos. Para declarar cobertura completa todavía hay que:
- revisar individualmente los handlers de las 42 páginas restantes/no profundizadas y los componentes auxiliares que importan;
- cruzar todas las funciones de `queries.ts` y `mutations.ts` con las tablas/RPC/migraciones;
- inspeccionar los tests existentes y asociarlos a cada fila de la matriz;
- ejecutar typecheck/tests/CI y recorridos E2E con usuario real;
- validar responsive/offline y RLS contra el entorno de Supabase.

Hasta completar esos pasos, no se debe marcar ninguna función como «equivalencia probada» ni retirar rutas antiguas.
