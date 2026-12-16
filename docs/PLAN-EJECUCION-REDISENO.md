# Plan de ejecución del rediseño integral — FOODAY Productivity

> Estado: plan de trabajo propuesto; no autoriza cambios en producción ni fusiones.
> Base funcional de referencia: `main` en `0dfaf4df5d4ef8257b62e8634de7a5d887b98b11` (16-12-2026).
> Documentos de partida: `REDISENO-FUNCIONAL-UX.md` y `AUDITORIA-PARIDAD-FUNCIONAL.md`.

## 1. Decisión de alcance

No se hará una reescritura ni una auditoría línea por línea antes de empezar. Se conservará la lógica de negocio, consultas, mutaciones, autenticación, permisos, datos y rutas actuales. El rediseño cambiará progresivamente la capa de experiencia y composición.

La aplicación nueva debe ser completa en navegación y capacidades, pero no exige reconstruir desde cero cada pantalla. Cuando una pantalla existente siga siendo funcional y no tenga aún una nueva composición, permanecerá accesible desde «Más» o desde el detalle correspondiente.

## 2. Inventario de referencia

La inspección del árbol Git de `main` en la base indicada encontró:

- 42 rutas con `page.tsx` bajo `src/app`.
- 43 archivos de test con sufijos `.test.*` o `.spec.*` dentro del árbol de código/runtime.
- Capas diferenciadas de UI, consultas/mutaciones, motores de dominio, migraciones Supabase y runtime de agentes.
- Dominios funcionales: Hoy/planificación, Captura y tareas, Dirección (áreas/proyectos/metas/KRs/WIGs/escenarios), Semana/Calendario/Ritual, Focus, Pagos, Revisión/Bienestar, Pipeline/Matriz, Agentes/IA, Configuración/Autenticación y capacidades de plataforma (PWA/Capacitor/offline).

La auditoría de paridad existente ya enumera las 42 rutas y contiene una matriz detallada de capacidades. **No se duplicará esa documentación.** Sí debe actualizarse su SHA de referencia y marcar qué conclusiones proceden de lectura estática y cuáles han sido probadas.

## 3. Riesgos que sí bloquean o condicionan el trabajo

### P0 — Contrato de planificación

Cerrar el issue #138 antes de cambiar escrituras o presentar Hoy/Semana/Ritual como una única lista. Se debe distinguir propuesta, compromiso, asignación, plan diario y ejecución; identificar handlers, queries, mutaciones, RPC, tablas y efectos secundarios; añadir pruebas dirigidas a los conflictos de mayor riesgo.

No se unifican tablas ni motores como parte de este trabajo.

### P1 — Dominios con operaciones sensibles

Pagos, Focus, tareas y agentes deben conservar sus operaciones y flujos completos. Si aún no se rediseñan, se mantienen las pantallas actuales enlazadas; no se simulan ni se sustituyen por tarjetas-resumen.

### P1 — Plataforma transversal

Mantener autenticación, RLS, configuración, tema, ayuda, PWA/Capacitor y comportamiento responsive. No cambiar claves, políticas, migraciones ni datos para facilitar la vista previa.

## 4. Orden de ejecución

1. **Base visual y navegación:** nueva estructura responsive, navegación principal y «Más»; todas las rutas actuales siguen accesibles.
2. **Hoy:** integrar lectura y acciones existentes; resolver el contrato P0 de planificación antes de cambiar escrituras.
3. **Bandeja:** capturas, inventario de tareas, inbox, pendientes de respuesta, subtareas, recurrencia, comentarios y adjuntos.
4. **Dirección:** Norte, áreas, proyectos, metas, KRs/WIGs, escenarios y planes; conservar formularios, jerarquías, filtros, orden y operaciones IA con aprobación.
5. **Semana y Focus:** compromisos, calendario, ritual de cinco pasos, temporizador global y sesiones.
6. **Revisión:** históricos, informes, estatus, hábitos y vistas emocionales.
7. **Más:** Pagos, Pipeline/Matriz, Centro de agentes, metodología, documentación y configuración. Las pantallas existentes se conservan hasta que su sustitución supere la puerta de paridad.

Se puede trabajar en paralelo en el shell y en dominios que no dependan del contrato P0, siempre que no se alteren sus escrituras.

## 5. Puerta de paridad por módulo

Un módulo se considera migrado cuando:

- Todas sus rutas y acciones actuales tienen destino visible y accesible.
- Se conservan formularios, filtros, estados, historial, adjuntos, exportaciones y acciones secundarias que correspondan.
- La nueva UI reutiliza los casos de uso existentes o documenta y prueba cualquier cambio aprobado.
- Las escrituras muestran estado de guardado y errores; no hay mutaciones implícitas ni decisiones de IA sin confirmación.
- Pasan typecheck y tests relevantes; las operaciones críticas tienen test automatizado o protocolo manual repetible.
- Se prueba al menos un recorrido completo con la cuenta de preview y en escritorio/móvil cuando aplique.
- La ruta original permanece disponible hasta que la equivalencia esté verificada.

Estados permitidos en la matriz: **Pendiente**, **En construcción**, **Paridad verificada**, **Bloqueado**. «Se ve bien» no es un estado de aceptación.

## 6. Criterio de finalización del proyecto

El rediseño puede proponerse para merge cuando:

1. Las 42 rutas actuales están representadas o accesibles desde la nueva navegación, sin rutas huérfanas.
2. Todas las capacidades P0/P1 tienen paridad verificada; las P2 están conservadas y accesibles aunque mantengan temporalmente la UI original.
3. No hay regresiones conocidas en operaciones, permisos, persistencia, relaciones ni automatizaciones.
4. CI, typecheck y tests relevantes pasan.
5. La preview se ha recorrido con datos reales de Supabase sin modificar datos reales durante pruebas no autorizadas.
6. Existe una comparación final de capacidades presentes antes/después y un plan de reversión.

## 7. Fuera de alcance

- Auditoría exhaustiva de cada línea o componente antes de construir.
- Reescritura de Supabase, migraciones, RLS o modelo de datos.
- Unificación de motores o tablas por motivos visuales.
- Retirada de rutas antiguas antes de verificar paridad.
- Cambios en producción o merge automático.

## 8. Próxima acción concreta

Resolver el issue #138 como único bloqueo funcional P0 de la primera experiencia Hoy/Semana/Ritual. En paralelo, se puede preparar el shell visual y la navegación sin tocar el contrato de datos. Después se construye Hoy como primera vertical slice real, no otro prototipo desconectado.
