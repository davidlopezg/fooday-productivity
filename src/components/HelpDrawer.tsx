"use client";

// ============================================================================
// HelpDrawer — Panel de ayuda contextual por sección.
// Click en el icono (i) → drawer con los puntos relevantes de la sección
// según la metodología de los 5 pilares (Deep Work, Metas, Tiempo,
// Hábitos, Descanso).
//
// Uso:
//   <HelpDrawer title="..." items={AYUDA_POR_RUTA["/ruta"]?.items ?? []} />
//
// `AYUDA_POR_RUTA` centraliza los textos para que la metodología viva en
// un solo sitio. Si cambias algo aquí, todas las pantallas lo reflejan.
// ============================================================================

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { IconHelp, IconX } from "@/components/icons";

export type HelpItem = {
  titulo: string;
  cuerpo: string;
  /** Pilar al que se vincula (1-5). Aparece como tag. */
  pilar?: 1 | 2 | 3 | 4 | 5;
  /** Bloque estructurado opcional (tablas, listas, código...). Se renderiza
   *  tras `cuerpo` dentro del mismo artículo. Útil para ejemplos plantillas
   que no caben en un solo párrafo. */
  extra?: ReactNode;
};

const ETIQUETAS_PILAR: Record<NonNullable<HelpItem["pilar"]>, string> = {
  1: "🧠 Deep Work",
  2: "🎯 Metas",
  3: "⏱ Tiempo",
  4: "🔁 Hábitos",
  5: "🌙 Descanso",
};

// ============================================================================
// Mapa de ayuda por ruta — un solo sitio para toda la metodología.
// Cada entrada contiene los items que el drawer de esa ruta debe mostrar.
// ============================================================================
export const AYUDA_POR_RUTA: Record<
  string,
  { pilares: number[]; items: HelpItem[] }
> = {
  "/": {
    pilares: [1, 2, 5],
    items: [
      {
        titulo: "Tu día, en una sola pantalla",
        cuerpo:
          "El semáforo resume tu estado emocional; el plan de hoy lista las 3-4 tareas críticas; el contador de capturas te avisa si tu inbox se está saturando. Todo está aquí para que abras UNA pantalla y sepas por dónde empezar.",
        pilar: 1,
      },
      {
        titulo: "Si el plan está vacío, no hay brújula",
        cuerpo:
          "Sin metas concretas para hoy, el cerebro opera en piloto automático y entra en modo reactivo (responder mensajes, hacer lo fácil). Por eso /plan diario es la pantalla del mediodía: lo que escribas ahí guía el resto del día.",
        pilar: 2,
      },
      {
        titulo: "Tres capas de foco: meta → KR → tarea",
        cuerpo:
          "El panel violeta son los WIGs de METAS (‘Metas Enormemente Importantes’: qué resultados quieres). El panel celeste son los KRs en FOCO DE LA SEMANA (‘KRs en foco — esta semana (máx 3)’: en qué resultados medibles pones horas AHORA — se eligen en /semana; si esta semana no has elegido ninguno, el panel te lo dice y te lleva allí). El panel fucsia son los WIGs de TAREAS (‘Tareas Enormemente Importantes’: qué 3 tareas concretas los sostienen). Ojo: la capa celeste ROTA cada semana; el WIG de KR del ciclo (‘WIGs — KRs del ciclo (máx 3)’, que vive en /krs) es otra cosa y se queda hasta que lo quites. Si los WIGs-metas no avanzan, mira primero las tareas; si las tareas avanzan pero los KRs no, el problema es la medición.",
        pilar: 2,
      },
      {
        titulo: "📅 Panel ‘Tareas con fecha’",
        cuerpo:
          "Entre los WIGs-tareas y el Plan de hoy hay un panel ámbar con las tareas pendientes que tienen fecha, ordenadas de la más urgente a la más lejana (vencidas arriba, luego HOY, luego futuras). La fecha real es la de ‘Fecha finalización’; el ‘Deadline’ es una nota de texto libre (‘esta semana’): esas tareas van al final del panel, con su nota tal cual. Pulsa el ☐ para marcarla hecha sin navegar a /tareas. Si la lista no aparece, es que no tienes tareas pendientes con fecha: date un paseo por /tareas y ponles fecha a las críticas.",
        pilar: 3,
      },
    ],
  },
  "/captura": {
    pilares: [4],
    items: [
      {
        titulo: "Esto existe por el efecto Zeigarnik",
        cuerpo:
          "Tu cerebro NO deja en paz las tareas no terminadas: las mantiene activas ocupando atención hasta que las anotas. Capturar es vaciar la cabeza para liberar el cortex prefrontal. Regla: si lleva más de 15 segundos en tu cabeza, va aquí.",
        pilar: 4,
      },
      {
        titulo: "El inbox NO es la lista de tareas",
        cuerpo:
          "Es el parking temporal. Procesarlas (clasificarlas en tarea / problema / idea) debe hacerse en menos de 24h, idealmente al final de cada mañana o al iniciar el día siguiente. Si se acumulan más de 15, vuelve a procesarlas antes de añadir nuevas.",
        pilar: 4,
      },
      {
        titulo: "No confundir con /tareas/inbox",
        cuerpo:
          "/captura es el inbox de pensamiento suelto (cualquier texto: tareas, ideas, problemas, pagos). /tareas/inbox es distinto: solo contiene tareas (filas de la tabla) que aún no están vinculadas al plan trimestral.",
        pilar: 4,
      },
    ],
  },
  "/tareas/inbox": {
    pilares: [2, 4],
    items: [
      {
        titulo: "Conceptualmente hay DOS inboxes distintos",
        cuerpo:
          "/captura es el inbox de pensamiento suelto (efecto Zeigarnik): cualquier cosa que se te ocurra va como texto libre, sin estructura previa. ESTE inbox (/tareas/inbox) es distinto: solo contiene tareas (filas de la tabla tareas) que o no tienen meta asignada, o tienen meta pero ningún trimestre concreto. Es el triaje de tareas antes de meterlas en el plan trimestral.",
        pilar: 4,
      },
      {
        titulo: "Cuándo usarlo",
        cuerpo:
          "Cuando tengas tareas 'huérfanas' (sin meta) o tareas de una meta que aún no has repartido por trimestres. Procesarlas es meterlas en algún resultado_periodo o dejarlas como sueltas a propósito. La regla: este inbox debería estar cerca de cero. Si crece semana tras semana, tienes más trabajo del que tu plan puede ejecutar — replantéate prioridades.",
        pilar: 2,
      },
      {
        titulo: "✨ Sugerir tareas con IA (pegar email/contexto)",
        cuerpo:
          "El botón ‘Sugerir tareas’ lee el texto que pegues (un email, un mensaje, notas mentales) y extrae las acciones concretas que tienes pendientes. Antes de añadir nada al inbox te muestra las propuestas editables: puedes cambiar títulos, descripciones y prioridades, descartar las que no quieras y solo entonces confirmar. La IA no escribe en la BD sin tu OK.",
        pilar: 2,
      },
    ],
  },
  "/tareas/pendientes-respuesta": {
    pilares: [4],
    items: [
      {
        titulo: "Es un panel de seguimiento, no un nuevo inbox",
        cuerpo:
          "Las tareas aquí siguen siendo tareas de /tareas (no se mueven a otra tabla). Lo que cambia es que tienen el flag ⏳ 'pendiente de respuesta' activo: la tarea existe, pero tu próximo paso depende de que alguien te conteste. Úsalo para evitar que se te 'caigan' del radar los follow-ups que dejaste a medias.",
        pilar: 4,
      },
      {
        titulo: "Orden: lo más antiguo primero",
        cuerpo:
          "El panel ordena por antigüedad del flag (lo que más tiempo lleva esperando primero). Lo que más tiempo lleva esperando es lo que más probablemente se ha enfriado: un follow-up corto basta para reavivarlo. Ataca de arriba abajo.",
        pilar: 3,
      },
      {
        titulo: "Cuando llega la respuesta, destilda el flag",
        cuerpo:
          "Pulsa el botón '✓ Respuesta recibida' en cada fila. El flag se quita, la tarea sale del panel y vuelve a /tareas como una tarea más. Si la tarea ya está hecha pero el flag sigue activo, probablemente significa 'ya hice lo que tocaba, solo me falta cerrar el bucle' — destildar es la señal de que el bucle se cerró.",
        pilar: 4,
      },
    ],
  },
  "/metas": {
    pilares: [2],
    items: [
      {
        titulo: "Enfoque en lo Enormemente Importante (WIG)",
        cuerpo:
          "Solo un pequeño número de metas de alto impacto a la vez — idealmente 1 a 3. La simplicidad en el número de objetivos permite concentrar la energía con la intensidad suficiente para generar resultados reales. Usa la diana 🎯 para ascender una meta a WIG. Si intentas sostener 10 metas 'importantes' a la vez, no sostienes ninguna.",
        pilar: 2,
      },
      {
        titulo: "Personal vs profesional: dos ámbitos, un solo tú",
        cuerpo:
          "Clasificar por ámbito te permite ver si estás descuidando una esfera (típico: todo profesional, nada personal, y a los 3 meses el cuerpo pasa factura). Filtra por ámbito para ver el balance. La meta de salud y la de familia compiten con la de negocio por tu energía: el panel WIG te obliga a elegir.",
        pilar: 2,
      },
      {
        titulo: "Cada meta debe tener Key Results medibles",
        cuerpo:
          "Una meta sin KR medible es un deseo. El Scorecard de /metas/plan te dice si vas en línea, por encima o por debajo del ritmo esperado para el trimestre. Si una meta no aparece en el scorecard, plantéate archivarla.",
        pilar: 2,
      },
    ],
  },
  "/krs": {
    pilares: [2],
    items: [
      {
        titulo: "El inventario completo de resultados",
        cuerpo:
          "Una fila por Key Result de TODAS tus metas, con la meta a la que pertenece, el proyecto, la entrega (trimestre/mes) y el progreso. Es la foto del sistema en un vistazo: si un KR no aparece aquí, no está medido.",
        pilar: 2,
      },
      {
        titulo: "Un KR sin entrega no se entrega nunca",
        cuerpo:
          "La columna «Entrega» es el trimestre o mes donde el resultado debe estar cerrado. Un KR marcado «sin entrega» está huérfano: no aparece en /metas/plan ni en el scorecard. Asígnale un periodo desde el detalle de la meta.",
        pilar: 2,
      },
      {
        titulo: "Actualiza el valor actual en el sitio",
        cuerpo:
          "Pulsa el número de la columna «Actual / objetivo» y escríbelo. Es el dato con el que se calcula el scorecard y la proyección del trimestre: si no lo actualizas, el sistema no puede decirte si vas en línea.",
        pilar: 2,
      },
      {
        titulo: "Encima: los KRs que estás moviendo",
        cuerpo:
          "El panel celeste de arriba son los KRs en foco de la semana (‘KRs en foco — esta semana (máx 3)’): los resultados medibles en los que pones horas AHORA (máx 3), con su meta, su entrega y su progreso. Es el mismo panel que hay en la home, en /tareas y en /semana: al inventariar KRs, lo primero es saber en cuál estás concentrando la energía. Si esta semana no has elegido el foco, el panel te lo dice y te lleva a /semana.",
        pilar: 2,
      },
      {
        titulo: "La diana 🎯: el KR que más importa del ciclo",
        cuerpo:
          "Cada fila tiene su propia diana, igual que las metas y las tareas: al pulsarla, ese KR pasa a ser Enormemente Importante (máx 3, el límite lo pone la base de datos). El panel violeta de arriba —‘WIGs — KRs del ciclo (máx 3)’— lista los que has elegido, con su meta y su entrega. Ojo: esto NO es el foco de la semana (el panel celeste). El WIG es del ciclo y se queda hasta que lo quites; el foco semanal dice dónde pones horas ESTA semana y rota solo.",
        pilar: 2,
      },
    ],
  },
  "/metas/plan": {
    pilares: [2, 3],
    items: [
      {
        titulo: "El scorecard es tu punto de referencia",
        cuerpo:
          "Por cada KR verás: progreso actual vs esperado y una proyección al ritmo actual. ⚠️ Por debajo del ritmo = actúa esta semana. 🚀 Por encima = replantéate si el objetivo era demasiado fácil (subir el listón).",
        pilar: 2,
      },
      {
        titulo: "Los trimestres son ciclos de revisión",
        cuerpo:
          "No esperes al final para mirar el scorecard. Si llevas 6 semanas en ⚠️, el objetivo trimestral no se va a cumplir — ajusta el plan o el objetivo antes de que sea demasiado tarde.",
        pilar: 3,
      },
    ],
  },
  "/tareas": {
    pilares: [1, 2, 3],
    items: [
      {
        titulo: "Esta es tu lista, no tu plan",
        cuerpo:
          "El listado de tareas es la materia prima. El plan real está en /calendario (qué harás a qué hora) y en /plan-diario (qué harás hoy). Si la lista crece sin asignar bloques, vuelves al modo reactivo.",
        pilar: 1,
      },
      {
        titulo: "WIGs también sobre tareas (máx 3)",
        cuerpo:
          "Además de los WIGs de /metas, las tareas concretas que los ejecutan pueden ascender a WIG con la diana 🎯. Cap independiente de 3. Es la capa de ejecución: si no avanzan estas 3 tareas, tus WIGs de metas no avanzan.",
        pilar: 2,
      },
      {
        titulo: "Personal vs profesional",
        cuerpo:
          "Marca cada tarea como 👤 Personal o 💼 Profesional. Sirve para ver el balance (filtra por ámbito) y para que el plan diario sepa qué energía va a cada esfera. Sin clasificar = limbo.",
        pilar: 2,
      },
      {
        titulo: "Tags para agrupar, no para archivar",
        cuerpo:
          "Usa tags (#salud, #familia, #sol-de-nit) para filtrar y agrupar tareas transversales. Los chips bajo la barra de filtros son AND con el resto de filtros.",
        pilar: 3,
      },
      {
        titulo: "⏳ Pendiente de respuesta",
        cuerpo:
          "El icono de reloj (junto a la diana 🎯 de WIG) marca la tarea como 'esperando respuesta externa'. La tarea sigue viviendo aquí, pero también aparece en /tareas/pendientes-respuesta ordenada por antigüedad. Úsalo para emails mandados, OKs pendientes, llamadas que dejaste apuntadas… cuando llega la respuesta, destildas.",
        pilar: 4,
      },
      {
        titulo: "Auditoría 20/80: máximo 3 críticas por día",
        cuerpo:
          "Si tienes más de 3 tareas marcadas como 'crítica', ninguna lo es realmente. Resérvalo para lo que la sociedad rompe si no se hace hoy. El resto son 'altas' o 'medias'.",
        pilar: 3,
      },
      {
        titulo: "✨ Sugerir 3 siguientes acciones con IA",
        cuerpo:
          "El botón ‘Sugerir 3 siguientes acciones’ mira TODA tu lista abierta (no completadas — incluye inbox, tareas con meta y tareas sin asignar) y los argumentos de cada una (meta, KR, deadline, prioridad, ámbito, tags, WIG) y propone 3 acciones concretas para mañana. Como en el resto de flujos IA: solo sugiere, tú editas y confirmas.",
        pilar: 2,
      },
      {
        titulo: "El chip 🪟 te lleva a las tareas de su KR",
        cuerpo:
          "Las tareas que viven dentro de un KR se ven en la tarjeta del KR (en /metas/detalle) y también en esta lista. El chip 🪟 de cada fila es un enlace a la lista filtrada por ese KR, y el desplegable 🪟 filtra por resultado clave: al filtrar por un KR se ven TODOS sus estados, incluidas las completadas —que con el filtro ‘Activas’ quedaban escondidas y parecían perdidas—. Si el filtro activo esconde tareas, el aviso ámbar te dice cuántas son y cuántas están dentro de un KR.",
        pilar: 2,
      },
      {
        titulo: "Crear o editar una tarea: la IA solo si la llamas",
        cuerpo:
          "En los modales ‘Nueva tarea’ y ‘Editar tarea’ el orden es el mismo: de lo que define la tarea (título, descripción, criterio de terminación) a lo que la encaja (prioridad, ámbito, proyecto, meta/KR, subtareas, adjuntos). El proyecto es el ancla: filtra las metas que te ofrecen (si no eliges ninguno, se ven todas) y si la meta elegida deja de encajar se limpia con su KR. Y la IA no se cuela: al guardar NO se desglosa ni se escribe el criterio de terminación por su cuenta. Esos botones (‘Desgranar con IA’, ‘Generar con IA’) están siempre a la vista y solo hacen algo si los pulsas.",
        pilar: 2,
      },
    ],
  },
  "/focus": {
    pilares: [1, 5],
    items: [
      {
        titulo: "Pre-flight = ritual de entrada",
        cuerpo:
          "El checklist de 3 preguntas antes de iniciar (silenciar móvil, cerrar email, definir criterio de éxito) es la palanca más rentable que puedes tocar. Un pomodoro que empieza con notificaciones activas pierde el 40% de su intensidad.",
        pilar: 1,
      },
      {
        titulo: "Tu límite diario es 1-4h, no 8h",
        cuerpo:
          "Más allá de 4h de foco profundo tu rendimiento cae en picado. Mejor 4 pomodoros reales que 8 a medias. El descanso largo (15 min cada 4 pomodoros) es para que el cerebro descanse, no es opcional.",
        pilar: 5,
      },
    ],
  },
  "/calendario": {
    pilares: [3, 1],
    items: [
      {
        titulo: "Ejemplo: jornada tipo de 8h con el Productivity Stack",
        cuerpo:
          "Plantilla de referencia para una jornada real aplicando la pila de productividad (GTD como base de datos externa para vaciar la mente, Time Blocking en el calendario para defender el enfoque y Pomodoro para sprints). Úsala como guía al diseñar tus bloques del día en /calendario.",
        pilar: 1,
        extra: (
          <div className="space-y-4">
            {/* === Tabla de estructura === */}
            <div>
              <h4 className="mb-2 text-sm font-semibold">
                📅 Estructura de la Jornada Diaria Tipo
              </h4>
              <div className="overflow-x-auto rounded-md border border-border bg-background">
                <table className="w-full min-w-[640px] text-xs">
                  <thead className="bg-muted/50 text-foreground">
                    <tr>
                      <th className="px-2 py-1.5 text-left font-semibold">Horario</th>
                      <th className="px-2 py-1.5 text-left font-semibold">Bloque / Actividad</th>
                      <th className="px-2 py-1.5 text-left font-semibold">Método</th>
                      <th className="px-2 py-1.5 text-left font-semibold">Función Principal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      {
                        h: "08:30 - 09:00",
                        a: "Claridad y Planificación",
                        m: "GTD + Time Blocking",
                        f: "Vaciar la mente de compromisos y definir los bloques del día [1, 2].",
                        fuerte: true,
                      },
                      {
                        h: "09:00 - 10:30",
                        a: "BLOQUE DE FOCO 1",
                        m: "Deep Work / Sprints",
                        f: "Avance en la meta principal del 20% (sin email ni mensajes) [3, 4].",
                        fuerte: true,
                      },
                      {
                        h: "10:30 - 10:45",
                        a: "Descanso Activo",
                        m: "Pausa de recarga",
                        f: "Caminar o despejarse sin pantallas para restaurar la atención [4, 5].",
                        italica: true,
                      },
                      {
                        h: "10:45 - 12:15",
                        a: "BLOQUE DE FOCO 2",
                        m: "Deep Work / Sprints",
                        f: "Segunda sesión de creación o resolución de problemas complejos [6, 7].",
                        fuerte: true,
                      },
                      {
                        h: "12:15 - 13:15",
                        a: "Bloque Operativo 1 (Loteado)",
                        m: "Batching / Shallow Work",
                        f: "Procesar en lote las micro-tareas (emails, llamadas, mensajes) [2, 3].",
                        fuerte: true,
                      },
                      {
                        h: "13:15 - 14:30",
                        a: "Almuerzo y Descanso",
                        m: "Desconexión Total",
                        f: "Pausa prolongada para recuperar la energía cognitiva [5, 8].",
                        italica: true,
                      },
                      {
                        h: "14:30 - 16:00",
                        a: "BLOQUE DE FOCO 3",
                        m: "Deep Work / Sprints",
                        f: "Tercer bloque de alta prioridad (entregables o proyectos clave) [6, 9].",
                        fuerte: true,
                      },
                      {
                        h: "16:00 - 16:15",
                        a: "Descanso Activo",
                        m: "Pausa breve",
                        f: "Estiramiento y desconexión rápida de la pantalla [5].",
                        italica: true,
                      },
                      {
                        h: "16:15 - 17:15",
                        a: "BLOQUE DE FOCO 4 / Desbordamiento",
                        m: "Overflow Block",
                        f: "Cuarto bloque de foco o tiempo de amortiguación si una tarea previa se alargó [10].",
                        fuerte: true,
                      },
                      {
                        h: "17:15 - 18:00",
                        a: "Bloque Operativo 2 (Cierre)",
                        m: "Batching / Tareas cortas",
                        f: "Resolver facturación, solicitudes administrativas o gestiones finales [2].",
                        fuerte: true,
                      },
                      {
                        h: "18:00 - 18:15",
                        a: "Ritual de Cierre (Shutdown)",
                        m: "GTD + Shutdown Ritual",
                        f: "Anotar la siguiente acción de lo incompleto, organizar mañana y desconectar [11, 12].",
                        fuerte: true,
                      },
                    ].map((row, i) => (
                      <tr key={i} className="border-t border-border align-top">
                        <td className="px-2 py-1.5 font-mono">
                          {row.fuerte ? <strong>{row.h}</strong> : <em>{row.h}</em>}
                        </td>
                        <td className="px-2 py-1.5">
                          {row.fuerte ? <strong>{row.a}</strong> : <em>{row.a}</em>}
                        </td>
                        <td className="px-2 py-1.5">{row.m}</td>
                        <td className="px-2 py-1.5">{row.f}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* === Cómo gestionar los detalles en la práctica === */}
            <div>
              <h4 className="mb-2 text-sm font-semibold">
                🔑 Cómo gestionar los detalles en la práctica
              </h4>
              <ol className="space-y-3">
                  <li>
                      <strong>Gestión de las 20 micro-tareas de 10 minutos</strong>:
                      <ul className="mt-1 space-y-1 pl-4">
                          <li className="flex gap-1.5">
                            <span>•</span>
                            <span>
                              Cuando surja una micro-tarea durante un bloque de foco
                              (ej. enviar una factura, responder un mensaje no
                              urgente), <strong>no la ejecutes de inmediato</strong>.
                            </span>
                          </li>
                          <li className="flex gap-1.5">
                            <span>•</span>
                            <span>
                              Anótala en tu lista de captura externa (GTD) en menos de
                              5 segundos para liberar tu memoria de trabajo y evitar
                              el residuo de atención [13, 14].
                            </span>
                          </li>
                          <li className="flex gap-1.5">
                            <span>•</span>
                            <span>
                              En los <strong>Bloques Operativos (12:15 y 17:15)</strong>,
                              abres esa lista y ejecutas las micro-tareas en lote de
                              forma continua, evitando la pérdida de hasta un{" "}
                              <strong>40% de tiempo</strong> causada por cambiar de
                              contexto constantemente [2, 3, 15].
                            </span>
                          </li>
                      </ul>
                  </li>
                  <li>
                      <strong>Qué hacer si una tarea queda a medias al terminar el bloque</strong>:
                      <ul className="mt-1 space-y-1 pl-4">
                          <li className="flex gap-1.5">
                            <span>•</span>
                            <span>
                              Si el tiempo asignado a una tarea principal concluye y
                              no has terminado, puedes usar el{" "}
                              <strong>Bloque 4 como tiempo de desbordamiento</strong>{" "}
                              (<em>Overflow Block</em>) [10].
                            </span>
                          </li>
                          <li className="flex gap-1.5">
                            <span>•</span>
                            <span>
                              Si la tarea debe continuar al día siguiente, aplica la
                              regla de la <strong>siguiente acción física</strong>:
                              escribe una nota explícita indicando en qué punto
                              exacto te quedaste y cuál es el primer paso concreto
                              para reanudar (ej.: <em>“Redactar la sección de
                              conclusiones del informe”</em>) [12, 16].
                            </span>
                          </li>
                          <li className="flex gap-1.5">
                            <span>•</span>
                            <span>
                              Asigna en tu agenda el bloque del día siguiente en que
                              la completarás. Las investigaciones demuestran que
                              definir un plan concreto para una tarea pendiente
                              elimina el <strong>efecto Zeigarnik</strong>, liberando
                              al cerebro de rumiar sobre pendientes durante su
                              tiempo libre [12, 17].
                            </span>
                          </li>
                      </ul>
                  </li>
                  <li>
                      <strong>El Ritual de Cierre (<em>Shutdown Ritual</em>) de las 18:00</strong>:
                      <ul className="mt-1 space-y-1 pl-4">
                          <li className="flex gap-1.5">
                            <span>•</span>
                            <span>
                              Revisa la bandeja de entrada para verificar que no
                              queden emergencias críticas [18].
                            </span>
                          </li>
                          <li className="flex gap-1.5">
                            <span>•</span>
                            <span>
                              Revisa que todos los pendientes y compromisos nuevos
                              estén registrados en tu sistema [11, 18].
                            </span>
                          </li>
                          <li className="flex gap-1.5">
                            <span>•</span>
                            <span>
                              Verifica la agenda del día siguiente y deja trazados
                              los bloques de tiempo [2, 18].
                            </span>
                          </li>
                          <li className="flex gap-1.5">
                            <span>•</span>
                            <span>
                              Emplea una frase explícita de cierre (como{" "}
                              <em>“Desconexión completada”</em>) para señalarle al
                              cerebro que es seguro liberar los pensamientos
                              laborales hasta la mañana siguiente [11, 17].
                            </span>
                          </li>
                      </ul>
                  </li>
                </ol>
            </div>

            {/* === Pregunta de cierre === */}
            <div className="rounded-md border border-sky-500/30 bg-sky-500/10 p-3">
              <p className="text-xs font-medium leading-relaxed text-sky-700 dark:text-sky-300">
                🛠️ ¿Quieres que adaptemos este horario a tus horas de mayor energía
                natural (mañanas o tardes) o prefieres convertir esta plantilla en
                un documento de guía diario?
              </p>
            </div>
          </div>
        ),
      },
      {
        titulo: "Time-blocking: la palanca anti-cambio de contexto",
        cuerpo:
          "Asignar una tarea concreta a un bloque horario concreto (en lugar de 'hoy intento hacer X') reduce la pérdida de productividad por cambio de contexto hasta un 40%. La UI te recuerda si asignas más de 4 bloques/día.",
        pilar: 3,
      },
      {
        titulo: "Empieza el día desde el calendario, no desde la lista",
        cuerpo:
          "Cuando abras el día, mira primero /calendario: '¿qué toca en el bloque 1?'. Luego ve a /focus con esa tarea, completa el pre-flight y arranca. La lista de tareas (/tareas) es para inventario, no para ejecutar.",
        pilar: 1,
      },
      {
        titulo: "Descargar la semana en PDF",
        cuerpo:
          "El botón «PDF» abre la vista previa del documento de la semana (un apartado por día con los 4 bloques y lo que hay en cada uno) y el botón «Guardar PDF» usa el diálogo de imprimir del navegador: elige «Guardar como PDF». Cero librerías: es el mismo truco que el informe del ritual semanal.",
        pilar: 3,
      },
    ],
  },
  "/semana": {
    pilares: [2, 3],
    items: [
      {
        titulo: "🎯 Los 3 KRs de la semana: la capa que faltaba",
        cuerpo:
          "Antes el salto documentado era meta → tarea: el trimestre te decía QUÉ medir, pero nada te decía en qué KRs poner horas AHORA, y la semana se planificaba por 'prioridad crítica' sin mirar tus metas. Este panel (máx 3) es esa capa intermedia. ✨ Sugerir 3 KRs deja que la IA elija por riesgo real: los KRs que van por debajo del ritmo esperado y tienen menos días restantes. Tú confirmas.",
        pilar: 2,
      },
      {
        titulo: "El trimestre no se sustituye: son dos ejes",
        cuerpo:
          "El trimestre dice CUÁNDO SE ENTREGA un KR (su compromiso). La semana dice DÓNDE PONGO HORAS (tu esfuerzo). Por eso solo entran en el foco KRs cuya entrega está en marcha: lo caducado y lo prematuro quedan fuera solos. Y si no eliges foco, el día se planifica igual por compromiso y deadline — nunca te bloquea.",
        pilar: 2,
      },
      {
        titulo: "El orden del ritual del domingo",
        cuerpo:
          "1) Elige los 3 KRs de la semana (aquí arriba). 2) Arrastra las tareas a los días — la propuesta IA ya prioriza las ancladas a esos KRs. 3) En /plan-diario, el plan del día se ancla a los mismos KRs. Si te saltas el paso 1, la semana se vuelve una lista de tareas sin detrás.",
        pilar: 3,
      },
    ],
  },
  "/plan-diario": {
    pilares: [1, 3, 5],
    items: [
      {
        titulo: "El día se ancla a los KRs de la semana",
        cuerpo:
          "Si esta semana elegiste 3 KRs en /semana, el planificador los recibe y prefiere las tareas que empujan esos resultados medibles. Si no hay foco elegido, el día se planifica por compromiso y deadline — funciona, pero no empuja tus metas.",
        pilar: 2,
      },
      {
        titulo: "El estado emocional NO es opcional",
        cuerpo:
          "Tu cerebro gasta energía distinta según cómo te has despertado. Si estás en rojo, mejor hacer solo 1-2 bloques de foco profundo en lugar de los 4 planificados. La honestidad emocional es la única forma de que el plan funcione.",
        pilar: 5,
      },
      {
        titulo: "El plan es tuyo: se puede editar",
        cuerpo:
          "La IA propone, tú dispones. Con el plan ya generado puedes AÑADIR una tarea a cualquier bloque (una nueva o una de tus tareas pendientes, con buscador), ACTIVAR los bloques que la IA dejó desactivados, renombrar la tarea que te propone, cambiarle el tipo (profunda o rápida), sustituirla por otra, moverla de bloque, marcarla como hecha o quitarla del plan. Si ya tienes un plan de hoy, la pantalla te lo abre para seguir con él: no hay que regenerarlo. Quitar una tarea del plan NO borra la tarea de tu base de datos: solo deja de estar en el plan de hoy.",
        pilar: 1,
      },
      {
        titulo: "Máximo 4 bloques críticos",
        cuerpo:
          "La auditoría del Estatus Diario te recordará cada noche si hiciste más de 3 críticas. Si pasa, la planificación de mañana debe bajar a la mitad. La sostenibilidad gana a la heroicidad.",
        pilar: 3,
      },
      {
        titulo: "“¿Qué propondría el sistema?” — Modo sombra",
        cuerpo:
          "Es un botón que abre la propuesta del motor de selección: qué tarea sería la principal, cuáles las secundarias, cuál el mantenimiento y qué riesgos hay, todo con el motivo por escrito (“vence mañana”, “hay un pago vencido relacionado”). NO escribe nada: no cambia estados, ni fechas, ni descarta tareas. Es una fase de observación para comprobar si el criterio acierta antes de que automatice. Y como la selección es determinista (sin IA, sin caja negra), lo que ves hoy es exactamente lo mismo que verás mañana con los mismos datos.",
        pilar: 4,
      },
      {
        titulo: "Por qué el sistema no te esconde los riesgos",
        cuerpo:
          "La carga del día se adapta a tu estado (verde = plan completo, amarillo = menos, rojo = solo lo imprescindible), pero un pago vencido o una tarea vencida siguen apareciendo aunque estés en rojo. Bajar la carga y ocultar un problema son cosas distintas: la primera te cuida, la segunda te deja a medias.",
        pilar: 5,
      },
    ],
  },
  "/estatus": {
    pilares: [4, 5],
    items: [
      {
        titulo: "El cierre cognitivo es el shutdown ritual",
        cuerpo:
          "Las 5 preguntas del cierre (¿qué conseguí? ¿qué queda abierto? ¿qué decisiones tomé? ¿qué me sigue ocupando? ¿cuál es el primer problema de mañana?) son tu ritual de desconexión. Sin él, tu cerebro sigue 'trabajando' mientras duermes.",
        pilar: 5,
      },
      {
        titulo: "Los hábitos son la base, no la guinda",
        cuerpo:
          "Los 9 hábitos no son 'el bonus', son el suelo sobre el que se construye todo lo demás. Sin ellos (sueño, comida, movimiento, vaciado mental), los bloques de foco se desmoronan. Revisa el score al final de cada semana.",
        pilar: 4,
      },
      {
        titulo: "La revisión diaria: un checklist, no un texto",
        cuerpo:
          "Las 9 afirmaciones del cierre (Trabajo · Atención · Vida personal) se responden con sí / no / sin responder. «Sin responder» no es «no lo hice»: si no lo marcas, el día queda incompleto a propósito. La mejora de mañana es una sola frase: es la que te vas a leer al día siguiente.",
        pilar: 5,
      },
    ],
  },
  "/dias-malos": {
    pilares: [4, 5],
    items: [
      {
        titulo: "El objetivo de hoy es romper la inactividad",
        cuerpo:
          "En un día malo, el objetivo no es recuperar las horas perdidas: es hacer algo. Por eso el paso 3 pide una acción de 10 minutos (no la tarea entera) y el paso 5 dice «si consigues trabajar 10 minutos, intenta otros 20» — pero sin exigir nada más. «Eso también cuenta».",
        pilar: 4,
      },
      {
        titulo: "La culpa es el enemigo, no el día",
        cuerpo:
          "El paso 6 (recupera el día: no intentes compensar) existe para cortar la espiral. Si el día va mal y además te castigas, mañana empieza peor: el protocolo es un plan de emergencia, no un examen.",
        pilar: 5,
      },
      {
        titulo: "Esto no es solo disciplina",
        cuerpo:
          "Si la dificultad para empezar sigue afectando de forma importante a tu vida, merece la pena abordarla profesionalmente, además de cambiar los hábitos. La app no lo diagnostica: solo te lo recuerda.",
        pilar: 4,
      },
    ],
  },
  "/pipeline": {
    pilares: [3],
    items: [
      {
        titulo: "Esto NO es para hacer TODO, es para elegir UNA",
        cuerpo:
          "El motor de priorización con IA te devuelve una sola acción concreta (<45 min). El resto del tablero es inventario. Si te pasas el día moviendo tarjetas entre columnas sin hacerlas, el sistema no está cumpliendo su función.",
        pilar: 3,
      },
    ],
  },
  "/proyectos": {
    pilares: [2],
    items: [
      {
        titulo: "Dos barras: dos cosas distintas",
        cuerpo:
          "La barra de METAS (con el color del proyecto) es el avance real: un proyecto es un contenedor de RESULTADOS, así que lo mide el avance de sus metas hijas. La barra de TAREAS es el esfuerzo operativo: cuántas de sus tareas están cerradas. Verlas moverse por separado es la información; ver una sola barra mezclando las dos es ruido.",
        pilar: 2,
      },
      {
        titulo: "Las metas se completan solas",
        cuerpo:
          "El avance de cada meta se calcula desde el estado real de sus tareas (las directas y las de sus KRs). Cuando terminas todas las tareas vivas de una meta, la meta pasa a «completada» y la barra del proyecto avanza. Si reabres una tarea, la meta vuelve a «en progreso»: el registro no miente en ninguna dirección.",
        pilar: 2,
      },
      {
        titulo: "Orden de ejecución",
        cuerpo:
          "Las metas hijas de cada proyecto se ven en el orden en que hay que ejecutarlas. Para cambiarlo: arrastra la meta con el asa de la izquierda o usa los botones ▲▼. El número de posición se ve junto a cada meta. Ese orden lo respeta el planificador diario: a igualdad de prioridad, va antes la meta que va antes.",
        pilar: 2,
      },
      {
        titulo: "Archivar en cascada es reversible",
        cuerpo:
          "El botón de archivar arrastra metas y tareas, y antes te enseña exactamente cuántos son. Si te arrepentiste, vuelve a archivar el proyecto y se desarchiva todo (las filas NO se borran: se desvinculan).",
        pilar: 2,
      },
    ],
  },
  "/informes": {
    pilares: [1, 2, 4, 5],
    items: [
      {
        titulo: "Mide lo que importa: foco profundo y hábitos",
        cuerpo:
          "La racha, los minutos de foco y el heatmap son las métricas que predicen resultados a 90 días. No mires el número de tareas hechas — un día con 2 críticas hechas vale más que uno con 12 tareas marcadas a medias.",
        pilar: 1,
      },
      {
        titulo: "Subtareas también cuentan como progreso",
        cuerpo:
          "El heatmap y la racha suman tareas + subtareas (una subtarea pesa ⅓ de tarea). Si un día solo cierras micro-pasos de una tarea grande, el día no se queda en blanco en el calendario. Las KPs y el gráfico “Tareas y subtareas por día/semana” lo dejan explícito: barra verde = tareas, barra violeta = subtareas.",
        pilar: 1,
      },
      {
        titulo: "El score de hábitos es tu suelo diario",
        cuerpo:
          "Si el score 7d está cayendo semana tras semana, no estás en modo sostenible: estás en modo heroicidad, que dura 3-4 semanas antes de quebrar. Mejor bajar el plan que romperte.",
        pilar: 4,
      },
      {
        titulo: "Por dónde va el trabajo: ámbito y área",
        cuerpo:
          "“Por ámbito” y “Por área” reparten las tareas completadas de la ventana: cuánto es trabajo y cuánto es vida, y en qué responsabilidad cae cada cosa. Cuentan TASAS, no minutos: el foco libre (un pomodoro sin tarea) no se puede atribuir a nadie. Si casi todo cae en “Sin clasificar” o “Sin área”, el problema no es de trabajo: es de clasificación (ámbitos y áreas sin poner al crear la tarea).",
        pilar: 1,
      },
      {
        titulo: "Metas y OKRs cerrados: la auditoría mensual",
        cuerpo:
          "“Con plan vs sin plan” mide madurez OKR: una meta sin Key Results no se mide, solo se desea. Si el grueso de tus metas está en “sin plan”, el cuello de botella no es de ejecución, es de diseño — vuelve a /metas y materializa los KRs (botón ✨ Generar plan con IA) antes de pedirte más foco.",
        pilar: 2,
      },
      {
        titulo: "Lo que has cerrado: metas y KRs",
        cuerpo:
          "Las metas y los KRs cerrados se cuentan con su fecha REAL de cierre, no con la última modificación: reeditar algo que ya cerraste no lo devuelve a la ventana de los últimos días. Una meta «completada» es un logro; una «archivada» se cuenta aparte como RETIRADA (no es un logro, pero se ve cuándo la apartaste). Y un KR cuenta como cerrado si lo marcaste completado, si tiene TODAS sus tareas hechas o si ya alcanzó su objetivo — en la lista ves el motivo y cuántas tareas están hechas de cada uno.",
        pilar: 2,
      },
      {
        titulo: "Improductividad: ¿hiciste la principal?",
        cuerpo:
          "Cada día se mide contra tu plan: la primera tarea del plan es la PRINCIPAL y las demás son secundarias. La regla es hacer una principal todos los días, aunque solo sea una: un día en el que solo hiciste secundarias (o nada del plan) es un día improductivo, por mucho trabajo que se haya hecho. Los días sin plan no cuentan.",
        pilar: 1,
      },
    ],
  },
  "/matriz": {
    pilares: [4],
    items: [
      {
        titulo: "Por qué una matriz 2D y no solo prioridad",
        cuerpo:
          "Pipeline (/pipeline) ordena las tareas en una dimensión: prioridad (1D). La matriz Eisenhower añade la segunda dimensión: urgencia (cuándo vence). Una tarea puede ser muy urgente pero poco importante (Q3: delegar), o muy importante pero lejos en el tiempo (Q2: planificar). El campo `prioridad` no captura las dos — esta vista sí.",
      },
      {
        titulo: "Cómo se calculan los cuadrantes",
        cuerpo:
          "Urgencia = fecha_fin / deadline (objetiva). Importancia = ¿la tarea es WIG? → ¿su meta es WIG? → ¿tiene meta activa? → huérfana. Cuadrante derivado: Q1 hacer YA, Q2 planificar, Q3 delegar, Q4 eliminar. Si la prioridad manual no coincide, verás un puntito violeta junto al título.",
        pilar: 4,
      },
      {
        titulo: "Arrastra entre cuadrantes",
        cuerpo:
          "Cada drop reasigna la `prioridad` de la tarea al valor del cuadrante destino (Q1→critica, Q2→alta, Q3→media, Q4→baja). Si sueltas en el mismo cuadrante, no se hace nada. Es una edición rápida: para cambios finos usa el modal de edición de la tarea.",
      },
      {
        titulo: "IA: sugiere redistribución",
        cuerpo:
          "El botón '✨ Sugerir redistribución' analiza todas las tareas activas y propone mover solo las que considera desubicadas. Modal de revisión con checkboxes, override por fila, batch apply. La IA solo sugiere; tú decides.",
        pilar: 2,
      },
    ],
  },
  "/pagos": {
    // Sin `pilares` aquí: el contenido enlazado vive en /docs (modelo
    // financiero), no encaja con los 5 pilares de productividad personal.
    pilares: [],
    items: [
      {
        titulo: "Esta pantalla ejecuta, no decide cuánto amortizar",
        cuerpo:
          "El cuadro de mando y los chips 'Activa/Cancelada' te dicen cuánto debes y a quién. La regla sobre CUÁNDO amortizar anticipadamente (bucle de equilibrio, TAE alta primero, mínimos en deudas baratas) vive en la metodología, no aquí:",
        extra: (
          <Link
            href="/docs#bucle-equilibrio-temporada"
            className="inline-flex items-center justify-center min-h-10 gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-accent"
          >
            → Bucle de equilibrio para restaurantes de temporada
          </Link>
        ),
      },
    ],
  },
};

export function HelpDrawer({
  title,
  items,
}: {
  title: string;
  items: HelpItem[];
}) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        aria-label={`Ayuda sobre ${title}`}
      >
        <IconHelp className="h-3.5 w-3.5" />
        Por qué existe esto
      </button>

      {abierto && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          {/* Backdrop decorativo: cierra al pulsar fuera. El panel tiene su
              propio botón de cerrar y Escape. */}
          <div
            className="absolute inset-0"
            aria-hidden="true"
            onClick={() => setAbierto(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Ayuda: ${title}`}
            className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-card shadow-2xl"
          >
            <header className="sticky top-0 flex items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight">
                  {title}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Por qué esto forma parte del sistema
                </p>
              </div>
              <button
                onClick={() => setAbierto(false)}
                className="rounded-md p-1.5 hover:bg-accent"
                aria-label="Cerrar"
              >
                <IconX className="h-4 w-4" />
              </button>
            </header>

            <div className="space-y-4 p-5">
              {items.map((item, i) => (
                <article
                  key={i}
                  className="rounded-lg border border-border bg-background p-3"
                >
                  <header className="mb-1.5 flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold">{item.titulo}</h3>
                    {item.pilar && (
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {ETIQUETAS_PILAR[item.pilar]}
                      </span>
                    )}
                  </header>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.cuerpo}
                  </p>
                  {item.extra && (
                    <div className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {item.extra}
                    </div>
                  )}
                </article>
              ))}
            </div>

            <footer className="sticky bottom-0 border-t border-border bg-card px-5 py-3 text-center">
              <a
                href="/docs"
                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
              >
                Ver los 5 pilares completos →
              </a>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}