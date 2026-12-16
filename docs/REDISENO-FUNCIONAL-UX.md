# Rediseño funcional — FOODAY Productivity

> **Estado:** propuesta de producto y UX. No es una especificación de implementación aprobada ni autoriza cambios en producción.  
> **Fecha:** 16 de diciembre de 2026  
> **Base revisada:** \`main\` · \`ead810a77956f80c404919b563a5776176ce1037\`  
> **Prototipo navegable:** [Abrir vista interactiva](https://rawcdn.githack.com/davidlopezg/fooday-productivity/01c46125623b7781bf6054ba31163f6bd31d61c9/prototypes/ux-v1/index.html) (vista estática con datos ficticios; el servicio externo puede mostrar una confirmación inicial).  
> **Código fuente:** [prototypes/ux-v1/index.html](../prototypes/ux-v1/index.html)

## 1. Objetivo

Hacer que FOODAY Productivity sea más fácil de utilizar sin perder la lógica de negocio que ya existe.

La aplicación debe ayudar a responder, en este orden:

1. ¿Qué merece mi atención?
2. ¿Qué acción concreta hago ahora?
3. ¿Qué tengo comprometido para el resto del día y de la semana?
4. ¿Qué debo revisar o cambiar?

El principio de diseño es **menos decisiones de navegación, menos conceptos visibles y un único flujo de trabajo**. La complejidad necesaria debe permanecer disponible, pero no exigir aprendizaje para las acciones cotidianas.

### No objetivos

- No reescribir Supabase ni sustituir el modelo de datos.
- No eliminar proyectos, áreas, metas, KRs, WIGs, tareas, pagos, rituales ni informes.
- No fusionar tablas que representan conceptos distintos.
- No permitir que la IA cambie tareas, prioridades o compromisos sin confirmación.
- No hacer una migración visual masiva en un solo PR.
- No cambiar ahora la arquitectura de agentes ni el runtime.

## 2. Diagnóstico de producto

El producto ha crecido por módulos. Las piezas funcionan como herramientas separadas, pero el usuario tiene que conocer demasiadas rutas y conceptos para combinarlas:

- El día se reparte entre Hoy, Plan diario, Semana, Calendario y Focus.
- Hay dos bandejas con conceptos próximos, aunque sus datos sean distintos.
- La jerarquía de foco incluye WIG de meta, WIG de KR del ciclo, foco semanal de KR, WIG de tarea, tres tareas del día y tarea principal.
- Hay varias entradas de IA, cada una con una función distinta.
- El menú muestra muchas rutas al mismo nivel, aunque no todas tengan la misma frecuencia.

El rediseño debe resolver primero la **arquitectura de experiencia**, no añadir otra capa funcional.

## 3. Principios que deben gobernar el diseño

1. **Una acción principal por contexto.** En Hoy, el usuario debe saber qué empezar sin comparar cinco paneles.
2. **Una sola puerta de entrada para organizar.** Las capturas, tareas sin clasificar y tareas esperando respuesta se presentan dentro de Bandeja, sin mezclar sus tablas ni sus reglas.
3. **La jerarquía se conserva; la jerga se oculta.** Proyecto, meta y resultado siguen diferenciados en el modelo. WIG y KR pueden aparecer como información avanzada o ayuda contextual, no como requisito para entender la pantalla.
4. **La semana define compromisos; el día facilita la ejecución.** El plan diario selecciona y ordena, no crea una segunda lista de compromisos contradictoria.
5. **La IA propone, la persona decide.** Las propuestas deben indicar el motivo y el efecto antes de aplicarse.
6. **Toda escritura debe ser comprensible.** Confirmación, guardado, error, recuperación y deshacer se comunican dentro de la aplicación.
7. **Primero móvil, también escritorio.** Acciones principales cómodas con el pulgar; vistas densas pueden ofrecer una alternativa de escritorio.
8. **No cambiar datos por simplificar etiquetas.** La nueva interfaz debe seguir hablando con las fuentes de verdad actuales.

## 4. Nueva arquitectura de navegación

La navegación principal tendrá cinco destinos. «Más» contendrá las herramientas avanzadas y de configuración. No se eliminan rutas en la primera fase: se reorganizan y se accede a ellas desde un lugar coherente.

| Destino principal | Qué resuelve | Rutas actuales que agrupa |
|---|---|---|
| **Hoy** | Empezar y ejecutar el día. | \`/\`, \`/focus\`; la experiencia diaria incorpora el contenido necesario de \`/plan-diario\`. |
| **Bandeja** | Capturar y organizar lo que llega. | \`/captura\`, \`/tareas\`, \`/tareas/inbox\`, \`/tareas/pendientes-respuesta\`. |
| **Dirección** | Mantener el rumbo y la estructura. | \`/norte\`, \`/areas\`, \`/proyectos\`, \`/escenarios\`, \`/metas\`, \`/krs\`, \`/metas/plan\`, \`/agente\`. |
| **Semana** | Revisar, comprometer y proteger tiempo. | \`/ritual-semanal\`, \`/semana\`, \`/calendario\`. |
| **Revisión** | Aprender y corregir el sistema. | \`/informes\`, \`/estatus\`, \`/dashboard-emocional\`, \`/dias-malos\`, \`/tareas/completadas\`, \`/ritual-semanal/historial\`, \`/plan-diario/historico\`. |
| **Más** | Herramientas menos frecuentes. | \`/agentes\`, \`/pagos\`, \`/matriz\`, \`/pipeline\`, \`/metas/agente\`, \`/metas/auditoria\`, \`/metodologia\`, \`/docs\`, \`/configuracion\`, además de vistas de detalle y formularios. |

### Comportamiento de navegación

- En móvil: barra inferior con Hoy, Bandeja, Dirección, Semana y Revisión; Más en la cabecera.
- En escritorio: menú lateral con esos mismos cinco destinos y un grupo secundario «Más».
- Las vistas hijas muestran una ruta de retorno y un título específico.
- Solo una entrada debe quedar activa. La coincidencia de rutas debe elegir la ruta más específica, no todas las que comparten prefijo.
- El menú debe indicar cantidades solo cuando ayuden a actuar: capturas por procesar, tareas esperando respuesta o propuestas de agente pendientes.
- El asistente contextual global no debe competir visualmente con el botón flotante de Focus. Ambos deben poder abrirse y cerrarse sin taparse.

## 5. Reglas de producto: resolver las contradicciones antes de programar

Esta es la parte más importante del rediseño. Hay varios mecanismos que pueden proponer qué hacer hoy. Necesitamos una regla explícita de autoridad.

### 5.1 Qué decide cada capa

| Capa | Decide | No debe hacer |
|---|---|---|
| Dirección / ciclo | Qué resultados importan a largo plazo. | Reordenar automáticamente el día. |
| Foco semanal | En qué resultados se invertirá tiempo esta semana. | Convertirse en otra lista de tareas duplicada. |
| Compromiso semanal | Qué tareas se han elegido para cada día; hasta tres compromisos diarios. | Ser sobrescrito silenciosamente por el planificador. |
| Calendario | Qué bloques horarios están protegidos y qué tarea ocupa un bloque. | Crear compromisos nuevos por su cuenta. |
| Plan diario / Modo Recuperación | Recomendar una tarea principal y una carga razonable según contexto y capacidad. | Marcar tareas hechas, descartar tareas o reescribir la semana sin permiso. |
| IA | Ayudar a redactar, clasificar, analizar y proponer. | Ejecutar escrituras sin una confirmación explícita. |

### 5.2 Regla de precedencia para Hoy

El plan visible del día debe componerse de estas fuentes, en este orden:

1. **Restricciones reales:** bloques fijos, compromisos ya protegidos y vencimientos relevantes. Se muestran como contexto o alertas, no se confunden con tareas.
2. **Compromisos elegidos:** las tareas que el usuario incluyó expresamente en las tres del día durante el ritual semanal.
3. **Recomendación de ejecución:** el motor determinista puede elegir cuál de los compromisos es la tarea principal y sugerir tareas secundarias según prioridad, fecha, KR y capacidad.
4. **Trabajo nuevo:** una captura o tarea recibida durante el día queda en una zona de «Añadir a hoy». No cambia el plan hasta que el usuario lo acepta o solicita recalcularlo.

Si una tarea semanal está bloqueada, vencida o deja de ser viable, Hoy debe explicar el conflicto y proponer alternativas. No debe ocultar el compromiso ni cambiarlo sin que el usuario lo sepa.

### 5.3 Papel del estado emocional

Mantener el check-in actual, pero ofrecer una entrada rápida y no intrusiva:

- Energía baja.
- Energía normal.
- Energía alta.

La evaluación detallada de las dimensiones emocionales seguirá disponible al ampliar el check-in. No debe ser un peaje obligatorio para empezar a trabajar.

El estado puede ajustar la carga recomendada, nunca cambiar por sí solo el estado de las tareas ni borrar compromisos.

### 5.4 Una sola propuesta efectiva

Hoy debe mostrar una única propuesta efectiva. No se deben presentar como planes competidores el Plan diario y el Modo Recuperación.

Para la primera implementación, conviene reutilizar el motor de selección determinista existente como base. La IA puede explicar, redactar o sugerir alternativas, pero no convertirse en un segundo motor que contradiga la selección.

Antes de implementarlo, hay que documentar con precisión qué campos se leen y cuáles se escriben en \`planes_diarios\`, \`plan_diario_tareas\`, \`plan_semanal_tareas\` y el feedback de recuperación. Si dos motores escriben el mismo concepto, hay que elegir un único dueño.

## 6. Flujos propuestos

### 6.1 Flujo diario

\`\`\`text
Abrir Hoy
  ├─ Ver prioridad principal y motivo
  ├─ Check-in rápido (opcional)
  ├─ Empezar Focus / abrir tarea
  ├─ Consultar hasta dos acciones secundarias
  ├─ Recibir una tarea nueva
  │    └─ Capturar → añadir a hoy (confirmación)
  └─ Cerrar el día / registrar resultado
\`\`\`

Reglas:
- Una tarea principal y hasta dos secundarias en el primer nivel visual.
- Mantenimiento, bienestar y alertas se muestran separados del trabajo prioritario.
- Focus arranca sobre la tarea seleccionada y utiliza el Pomodoro global ya existente.
- Al marcar una tarea como hecha, se actualizan sus reflejos del plan de forma coherente.
- El usuario puede cambiar la tarea principal sin rehacer toda la planificación.
- La vista detallada del plan y su histórico siguen disponibles.

### 6.2 Flujo de Bandeja

Una sola pantalla con vistas o pestañas:

- **Capturas:** texto libre, ideas, problemas y entradas pendientes de clasificar.
- **Tareas:** inventario y filtros de tareas.
- **Sin organizar:** tareas sin meta o sin resultado asignado.
- **Esperando:** tareas cuyo siguiente paso depende de una respuesta.

No se deben fusionar las entidades. Cada elemento conserva la acción adecuada: convertir captura, crear tarea, asignar proyecto/meta/resultado, crear pago, marcar respuesta recibida, archivar o descartar.

La clasificación automática puede proponer una categoría, pero debe permitir corregirla antes de aplicar cambios.

### 6.3 Flujo de Dirección

**Dirección es un área de trabajo completa, no una única pantalla-resumen.** La nueva portada sirve para entender el rumbo y llegar rápido al nivel adecuado. No sustituye los inventarios ni las herramientas especializadas que existen actualmente.

La jerarquía debe poder leerse de arriba abajo:

Área → Proyecto → Meta → Resultado medible → Tarea

La experiencia tendrá dos niveles:

1. **Resumen de Dirección:** visión global de áreas, proyectos activos, metas prioritarias, alertas y próximos resultados. Debe permitir entrar en cada entidad; no pretende mostrar ni editarlo todo.
2. **Espacios de trabajo completos:** inventarios y pantallas especializadas para Áreas, Proyectos, Metas, KRs, Planes, Escenarios y Auditoría. Deben conservar las operaciones y el nivel de detalle de sus pantallas actuales.

#### El inventario de Proyectos no se puede reducir a las tarjetas del resumen

La ruta actual /proyectos debe seguir disponible como una vista completa y accesible directamente desde Dirección. Como mínimo, hay que preservar:

- Listado de todos los proyectos, incluidos los archivados, con identificación clara de su estado.
- Alta de proyecto con nombre, color, descripción y asociación opcional a un área; edición posterior.
- Acceso directo a las tareas filtradas por proyecto.
- Contadores y progreso diferenciados: avance de metas (resultado) y avance de tareas (actividad). No mezclarlos en un único porcentaje.
- Metas hijas de cada proyecto, con su estado y orden de ejecución modificable.
- Exportación de cada proyecto a un informe con vista previa e impresión/guardado en PDF.
- Archivado con vista previa del alcance de la cascada sobre metas y tareas; operación de desarchivado y eliminación con explicación de sus efectos.
- Tratamiento visible de metas que no tienen proyecto, para que no queden ocultas ni se pierdan.
- Ayuda contextual y estados de carga, error y guardado.

Las tarjetas del resumen pueden mostrar una selección y un indicador compacto, pero siempre deben ofrecer **«Ver todos los proyectos»** y acceso a la ficha o a las acciones completas. No se debe esconder la exportación PDF ni las operaciones de gestión dentro de un menú difícil de descubrir.

#### Criterio general para el resto de Dirección

- **Áreas:** conservar el inventario, alta, edición, color, eliminación y visualización de proyectos asociados, incluidos los proyectos sin área.
- **Metas y KRs:** conservar sus inventarios, filtros, vistas de detalle, fases, periodos, medición, WIGs, planes, auditoría y ayudas IA con revisión antes de aplicar.
- **Planes y escenarios:** mantener sus flujos especializados, historial, análisis y persistencia; no convertirlos en simples indicadores del resumen.
- **Vínculos y datos huérfanos:** cualquier entidad sin padre asignado debe seguir siendo localizable y recuperable.

El área agrupa ámbitos de responsabilidad; el proyecto agrupa trabajo relacionado; la meta expresa un cambio que se quiere conseguir; el resultado medible explica cómo se sabrá si se consiguió; y la tarea es una acción concreta.

No se deben presentar todos los campos de todos los niveles al crear un elemento. El formulario comienza por lo mínimo y revela campos avanzados cuando aportan valor.

#### Alta y desarrollo de una meta: recorrido que debe seguir siendo visible

El resumen no crea una meta por arte de magia ni debe ocultar el recorrido actual:

1. Dirección → Metas → **Nueva meta**.
2. El formulario conserva título, descripción, estado, prioridad, área, ámbito personal/profesional, proyecto, tags, fecha de inicio, fecha objetivo y la posibilidad de bloquear esa fecha como crítica.
3. En «Clasificación y contexto» se mantienen el contexto y la situación actual que alimentan al agente.
4. El usuario puede guardar la meta manualmente o pedir que la IA genere una propuesta de plan.
5. La propuesta muestra KRs y tareas para revisar, ajustar y aplicar. No se aplica sin decisión del usuario.
6. Tras crearla, se abre el detalle de la meta: desde allí se editan sus datos, se añaden KRs a uno o varios periodos, se crean tareas para cada KR, se asignan tareas existentes, se ordenan elementos y se puede pedir a la IA ampliar un KR o el plan.

La nueva arquitectura debe mantener visibles los puntos de entrada «Nueva meta», «Agente», «Auditoría» y «Plan trimestral». No basta con mostrar metas existentes como nodos en un árbol. La pantalla de creación y el detalle siguen siendo espacios de trabajo completos.

### 6.4 Flujo semanal

Se propone convertir el ritual, la planificación de días y el calendario en un recorrido coherente:

1. **Revisar:** proyectos y metas vivas, pausadas o bloqueadas. Mantener la edición detallada como expansión.
2. **Elegir foco:** seleccionar hasta tres resultados de la semana. La distinción entre WIG de ciclo y foco semanal se explica al desplegar detalles.
3. **Comprometer:** seleccionar un inventario razonable de tareas y hasta tres compromisos por día.
4. **Proteger tiempo:** opcionalmente asignar tareas a bloques horarios en el calendario.

El ritual actual tiene cinco pasos y un borrador local. No se debe reemplazar hasta comprobar que todas sus decisiones y escrituras tienen un destino equivalente en el nuevo recorrido. La primera iteración puede conservar internamente los cinco pasos y simplificar solo la presentación.

### 6.6 Pagos — conservar el módulo financiero completo

Pagos se mantiene como espacio de trabajo propio dentro de «Más / Finanzas», con acceso visible desde la navegación global y, cuando proceda, avisos contextuales en Hoy. No se convierte en una lista secundaria de tareas.

El recorrido operativo que debe conservarse es:

1. Abrir **Pagos** y alternar entre «Este lunes», «Pendientes» e «Histórico», manteniendo búsqueda, importes acumulados, vencimientos y estados.
2. Elegir **Nuevo pago** para abrir el formulario. Mantener proveedor, concepto, categoría, importe total, fecha de emisión, vencimiento, método, prioridad, fecha programada y notas.
3. En el alta, permitir subir un PDF de factura; mostrar los datos detectados y avisos, y exigir revisión antes de aplicarlos al formulario.
4. Desde una obligación, poder marcar como pagada, registrar un pago parcial, editar, programar/desprogramar, anular, desanular o eliminar según su estado y permisos.
5. Mantener el historial de movimientos de pagos parciales y el saldo restante.
6. Mantener el gestor de reglas recurrentes: crear/editar reglas, generar pagos del mes y gestionar fechas de vigencia.
7. Mantener la sugerencia IA de programación para próximos lunes, con aplicación individual o múltiple solo tras decisión del usuario.

La nueva interfaz debe conservar las operaciones transaccionales y sus RPC actuales. Los botones no deben convertirse en acciones decorativas ni en accesos que terminen en una pantalla vacía.

### 6.5 Asistente y agentes

- Mantener un único punto de entrada visible para el asistente general.
- El asistente recibe contexto de la pantalla en la que se abre: tarea, meta, proyecto o semana.
- Sus capacidades principales se presentan como Pensar, Organizar y Ejecutar.
- El Centro de agentes permanece en Más, como consola avanzada.
- Las propuestas de agentes se revisan en una bandeja común, con explicación, cambios previstos y acciones de aceptar/rechazar.
- No se duplican asistentes flotantes ni botones de IA que hagan lo mismo.

## 7. Contrato de las cinco pantallas principales

### 7.1 Hoy — ejecutar

**Objetivo:** encontrar la siguiente acción útil en pocos segundos.

Orden visual:

1. Fecha y estado/capacidad del día.
2. Tarjeta de tarea principal, con razón de selección, tiempo estimado y acción «Empezar Focus».
3. Hasta dos tareas secundarias.
4. Preparación nocturna disponible y pasos humanos pendientes.
5. Captura rápida / añadir tarea al día.
6. Información secundaria plegada: pagos próximos, vencimientos, WIGs, indicadores y acceso al plan completo.

No mostrar todos los paneles estratégicos con la misma jerarquía visual.

### 7.2 Bandeja — vaciar y organizar

**Objetivo:** procesar lo que entra sin tener que decidir primero en qué pantalla hacerlo.

Elementos:
- Campo de captura rápida siempre visible.
- Pestañas Capturas, Tareas, Sin organizar y Esperando.
- Filtros y búsqueda compartidos cuando sean aplicables.
- Acciones contextuales por tipo de elemento.
- Contador de pendientes y estado vacío que indique el siguiente paso.

### 7.3 Dirección — mantener el rumbo sin perder herramientas

**Objetivo:** comprender el rumbo y, desde ahí, acceder a toda la gestión estratégica y de proyectos.

La portada de Dirección debe incluir:
- Resumen de áreas, proyectos activos y archivados relevantes, metas prioritarias y alertas.
- Jerarquía navegable de área → proyecto → meta → resultado medible → tarea.
- Indicadores que distingan progreso de metas y actividad de tareas.
- Acceso visible y directo a «Todos los proyectos», «Áreas», «Metas», «Todos los KRs», «Planes», «Escenarios» y «Auditoría».

Al entrar en «Todos los proyectos» se conserva una pantalla de inventario completa, no una versión simplificada del resumen. Debe mantener alta/edición, acceso a tareas por proyecto, indicadores separados de metas y tareas, orden de metas hijas, PDF con vista previa, archivado/eliminación con explicación de consecuencias y localización de metas sin proyecto.

Las capacidades avanzadas no se trasladan a un cajón genérico de «Más» si pertenecen al trabajo habitual de Dirección. Se organizan dentro de Dirección mediante subnavegación clara y rutas específicas. El resumen prioriza la lectura; las pantallas especializadas conservan la profundidad operativa.

### 7.4 Semana — decidir y proteger

**Objetivo:** elegir compromisos realistas y distribuirlos.

Elementos:
- Semana actual y navegación anterior/siguiente.
- Foco semanal de hasta tres resultados.
- Lista de tareas que entran en la semana.
- Tres compromisos por día como máximo en la vista principal.
- Vista de agenda por días en móvil y columnas en escritorio.
- Calendario de bloques horarios como segunda capa, no como otro plan rival.
- Estado del borrador y confirmación de guardado siempre visibles.

### 7.5 Revisión — aprender sin culpabilizar

**Objetivo:** distinguir actividad de progreso real.

Elementos:
- ¿Se realizó la tarea principal?
- ¿Qué resultados medibles avanzaron?
- Tareas completadas, pospuestas y bloqueadas.
- Tiempo de foco, hábitos y estado emocional como contexto.
- Tendencias semanales, no solo contadores acumulados.
- Días malos y mecanismos de recuperación sin lenguaje punitivo.

Los indicadores no deben premiar el volumen de tareas por encima de la consecución de resultados.

## 8. Lenguaje e interfaz

### Vocabulario recomendado

| Concepto interno | Etiqueta principal | Detalle opcional |
|---|---|---|
| WIG de meta | Meta prioritaria | WIG |
| WIG de KR del ciclo | Resultado clave del ciclo | KR / WIG del ciclo |
| Foco semanal de KR | Resultado de esta semana | Foco semanal |
| WIG de tarea | Acción prioritaria | WIG de tarea |
| Tres del día | Compromisos de hoy | — |
| Modo Recuperación | Ajustar carga de hoy | Motor de selección |
| Captura | Nota por procesar | Captura GTD |

No cambiar identificadores, enums ni columnas por modificar el lenguaje de la interfaz.

### Estados comunes que toda pantalla debe resolver

- Cargando: esqueleto estable, sin saltos de layout.
- Vacío: explicación breve y una siguiente acción.
- Guardando: control deshabilitado y feedback junto a la acción.
- Guardado: confirmación discreta y persistente el tiempo suficiente.
- Error: mensaje comprensible, conservar lo escrito y ofrecer reintento.
- Sin conexión: indicar si el dato está guardado localmente o no.
- Conflicto de datos: explicar qué versión prevalece y permitir revisar.
- Acción destructiva: diálogo propio, nombre del elemento, consecuencias y opción de cancelar; deshacer cuando sea viable.

## 9. Accesibilidad y móvil

- Objetivos táctiles recomendados de al menos 44 × 44 CSS px para las acciones principales.
- No depender exclusivamente del color para indicar estado o prioridad.
- Etiquetas asociadas a todos los controles.
- Orden de foco lógico, navegación por teclado y foco visible.
- Los diálogos deben devolver el foco al control que los abrió.
- En móvil, evitar tablas anchas como única representación.
- La barra inferior debe respetar safe areas y no tapar el último elemento desplazable.
- El drag & drop nunca debe ser el único modo de ordenar o asignar: ofrecer acciones alternativas.

## 10. Plan de implementación por incrementos

No se recomienda un PR de rediseño total. Cada fase debe poder desplegarse, probarse y revertirse por separado.

| Fase | Alcance | Resultado verificable |
|---|---|---|
| 0. Contrato de producto | Acordar jerarquía de datos, precedencia y términos. | Esta especificación corregida y aprobada. |
| 1. Navegación | Agrupar rutas, navegación móvil/escritorio y estado activo exacto. | Se llega a todas las funciones existentes sin perder rutas. |
| 2. Bandeja | Unificar la experiencia sin fusionar tablas. | Capturar y procesar cada tipo de entrada. |
| 3. Hoy | Una única propuesta efectiva, Focus y captura contextual. | No hay dos planes rivales ni escrituras silenciosas. |
| 4. Semana | Recorrido de revisión, foco, compromisos y agenda. | Las decisiones del ritual se conservan; borrador recuperable. |
| 5. Dirección y Revisión | Jerarquía legible y métricas centradas en resultados. | Se conserva trazabilidad meta → resultado → tarea. |
| 6. Calidad transversal | Errores, deshacer, guardados, accesibilidad y móvil. | Patrones consistentes en todas las rutas. |

### Puertas de calidad antes de cada PR

1. Identificar las rutas, componentes, tablas, RPC y campos afectados.
2. Documentar el comportamiento actual y el nuevo.
3. Añadir criterios de aceptación observables.
4. No mezclar cambios de UX con refactors amplios de lógica.
5. Ejecutar \`npm run typecheck\`, \`npm test\` y los checks de CI.
6. Probar escritorio y móvil; incluir prueba de navegación por teclado cuando corresponda.
7. Comprobar RLS y escrituras con el usuario propietario.
8. Verificar que se puede volver atrás sin pérdida de datos.
9. PR pequeño, capturas antes/después y lista de rutas probadas.

## 11. Criterios de aceptación globales

El rediseño se considera satisfactorio cuando:

- Un usuario puede abrir Hoy y empezar la tarea principal sin tener que visitar Plan diario, Semana y Focus para entender qué hacer.
- Una tarea nueva puede capturarse desde cualquier contexto y procesarse desde Bandeja.
- Una captura y una tarea sin organizar siguen siendo entidades distintas aunque aparezcan en la misma pantalla.
- Las tres tareas comprometidas para un día no son sustituidas silenciosamente por el planificador.
- Existe una sola propuesta efectiva del día y se puede explicar por qué ha elegido esa tarea.
- WIG/KR siguen siendo utilizables sin dominar la terminología.
- Las funciones actuales siguen accesibles, aunque estén en un segundo nivel.
- Cada operación actual tiene un punto de entrada reconocible y una ruta de destino documentada; incluye altas de metas, KRs, tareas y pagos, edición, adjuntos, recurrencias, pagos parciales, informes y herramientas IA.
- Ningún flujo se considera migrado solo porque su pantalla principal tenga una tarjeta equivalente: deben existir sus formularios, acciones, estados, confirmaciones, errores e historiales.
- Los errores de guardado no dependen de alertas nativas ni de la consola del navegador.
- El uso principal es cómodo en móvil sin depender de drag & drop.
- Ningún cambio de UX provoca pérdida o duplicación de datos.

## 12. Decisiones que requieren validación antes de la implementación

Estas decisiones se dejan explícitas para no codificar supuestos:

1. **Tres compromisos diarios:** confirmar si el límite de tres es un compromiso firme o una referencia flexible.
2. **Check-in emocional:** acordar qué campos se muestran en modo rápido y cuáles quedan en detalle.
3. **Pagos:** mantenerlos bajo Más o darles acceso contextual desde Hoy y Bandeja según vencimiento.
4. **Planificación diaria:** confirmar si el motor determinista de recuperación debe ser el único selector principal y qué papel queda para la generación IA actual.
5. **Ritual semanal:** decidir si se conserva el wizard de cinco pasos en la primera fase y solo se simplifica su navegación.

La implementación no debe empezar por las decisiones 4 y 5 hasta revisar sus escrituras y los casos de sincronización.

## 13. Archivos de esta propuesta

- \`docs/REDISENO-FUNCIONAL-UX.md\`: especificación funcional, navegación, reglas y fases.
- \`prototypes/ux-v1/index.html\`: prototipo navegable de cinco pantallas con datos ficticios. No conecta con Supabase ni escribe datos.

## 14. Inventario de conservación de la aplicación actual

> **Regla de alcance:** este rediseño cambia la organización y presentación, no elimina funcionalidades. Las rutas actuales se conservan durante la migración. Una ruta puede dejar de aparecer en el menú principal y pasar a una sección secundaria, pero no se elimina ni se sustituye su capacidad sin una decisión explícita y una prueba de equivalencia.

### 14.1 Correspondencia de todas las rutas actuales

Esta tabla se ha contrastado con el inventario de páginas de `src/app` en la rama `main` usada como base de esta propuesta.

| Ruta actual | Destino propuesto | Tratamiento |
|---|---|---|
| `/` | Hoy | Vista principal reorganizada |
| `/focus` | Hoy | Focus integrado; conservar temporizador y cierre de sesión |
| `/plan-diario` | Hoy | Integrar propuesta efectiva; conservar acceso al plan completo |
| `/plan-diario/detalle` | Hoy | Mantener detalle del plan |
| `/plan-diario/historico` | Revisión | Mantener histórico |
| `/captura` | Bandeja | Integrar captura rápida |
| `/tareas` | Bandeja | Mantener inventario, filtros y acciones |
| `/tareas/inbox` | Bandeja | Integrar como vista de tareas por organizar |
| `/tareas/pendientes-respuesta` | Bandeja | Mantener lista de seguimiento |
| `/tareas/completadas` | Revisión | Mantener histórico de completadas |
| `/norte` | Dirección | Mantener marco personal |
| `/areas` | Dirección | Mantener gestión de áreas |
| `/proyectos` | Dirección | Mantener gestión y detalle de proyectos |
| `/escenarios` | Dirección | Mantener análisis de escenarios |
| `/metas` | Dirección | Mantener metas |
| `/metas/nueva` | Dirección | Mantener creación |
| `/metas/detalle` | Dirección | Mantener detalle |
| `/metas/plan` | Dirección | Mantener planificación de metas |
| `/metas/agente` | Más → Herramientas de metas | Mantener agente |
| `/metas/auditoria` | Más → Herramientas de metas | Mantener auditoría |
| `/krs` | Dirección | Mantener resultados clave |
| `/agente` | Dirección | Acceso al asistente contextual |
| `/agentes` | Más → Agentes | Mantener centro de agentes |
| `/semana` | Semana | Mantener vista semanal |
| `/calendario` | Semana | Mantener calendario y bloques |
| `/ritual-semanal` | Semana | Mantener ritual y sus escrituras |
| `/ritual-semanal/historial` | Revisión | Mantener historial |
| `/ritual-semanal/informe` | Revisión | Mantener informe |
| `/informes` | Revisión | Mantener informes |
| `/estatus` | Revisión | Mantener estatus diario |
| `/estatus/nuevo` | Revisión | Mantener creación de estatus |
| `/estatus/editar` | Revisión | Mantener edición |
| `/estatus/ver` | Revisión | Mantener consulta |
| `/dashboard-emocional` | Revisión | Mantener dashboard emocional |
| `/dias-malos` | Revisión | Mantener herramientas de recuperación |
| `/pagos` | Más → Finanzas | Mantener pagos y sus operaciones |
| `/pipeline` | Más → Priorización | Mantener pipeline |
| `/matriz` | Más → Priorización | Mantener matriz Eisenhower |
| `/metodologia` | Más → Conocimiento | Mantener metodología |
| `/docs` | Más → Ayuda | Mantener documentación |
| `/configuracion` | Más → Configuración | Mantener configuración |
| `/login` | Acceso | Mantener autenticación; no es destino de navegación |

**Cobertura del inventario: 42 de 42 rutas actuales identificadas.** La tabla es un compromiso de conservación de rutas y capacidades, no significa que todas deban aparecer dentro del prototipo visual de cinco pantallas.

### 14.2 Capacidades transversales que no deben perderse

Además de las rutas, cualquier implementación deberá verificar expresamente que siguen funcionando:

- Tareas: creación, edición, borrado protegido, recurrencia, filtros, ordenación, comentarios, preparación de tarea, sugerencias y deduplicación.
- Planificación: compromisos semanales, tres del día, bloques de calendario, plan diario, detalle, histórico y recuperación.
- Focus: temporizador Pomodoro compartido, pre-flight, cierre/post-focus y asociación a la tarea activa.
- Dirección: áreas, proyectos, metas, KRs, WIGs, fases, planes, auditoría y exportación/informes de proyecto.
- Ritual: wizard completo, borradores, pasos, temporizadores, cobertura, informe e histórico.
- Bienestar: check-in y dimensiones emocionales, dashboard, hábitos, días malos y cierre cognitivo.
- Finanzas: pagos puntuales y recurrentes, pagos parciales, notificaciones, sugerencias, adjuntos/facturas y lectura de documentos.
- IA y agentes: chat, contexto, propuestas, sugerencias, centro de agentes y confirmación humana antes de escrituras.
- Plataforma: autenticación, permisos, configuración, ayuda, tema, PWA/offline y sincronización.

Esta lista es una guía de regresión funcional. Cada capacidad debe vincularse a su componente, servicio, tabla/RPC y prueba correspondiente antes de migrar su pantalla.

### 14.3 Puerta obligatoria de paridad antes de retirar una vista antigua

No se podrá retirar, redirigir ni ocultar definitivamente una ruta antigua hasta que:

1. Cada ruta y operación tenga un destino nuevo documentado.
2. Se hayan comprobado las operaciones de lectura y escritura, incluidos errores y permisos.
3. Los datos históricos sigan accesibles.
4. Existan pruebas automatizadas o una comprobación manual reproducible para los flujos críticos.
5. Se haya validado el flujo en móvil y escritorio.
6. El PR incluya una matriz de paridad con resultado por capacidad.

Si una función todavía no tiene sustituto equivalente, se conserva su acceso original en «Más» o en su ruta actual. **La simplificación del menú nunca será motivo suficiente para eliminar una función.**

