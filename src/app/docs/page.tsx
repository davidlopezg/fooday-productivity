"use client";



import Link from "next/link";

import { IconArrowLeft, IconCheck, IconTarget } from "@/components/icons";

import {

  FEATURES,

  GLOSARIO,

  HABITOS_RECURRENTES,

  PILARES,

  RITUALES,

} from "@/lib/metodologia/conocimiento";

import { PROTOCOLO_DIAS_MALOS } from "@/lib/diasMalos";



// ============================================================================

// /docs — Los 5 pilares que sustentan fooday·productivity.

// Esta es la "brújula" del sistema: cada pantalla de la app está pensada

// para reforzar uno o varios de estos principios. Si una feature no

// contribuye a ninguno, probablemente no debería existir.

//

// Los textos contextuales por pantalla viven en

// `src/components/HelpDrawer.tsx` (mapa AYUDA_POR_RUTA) — un solo sitio

// para mantener toda la metodología.

// ============================================================================





// ----------------------------------------------------------------------------

// Índice de features documentadas (para la sección "Meta · Índice" de abajo).

// Mantener en sincronía con /src/app/ — cualquier ruta nueva debe aparecer

// aquí con su propósito y la sección de la doc que la explica.

// ----------------------------------------------------------------------------



export default function DocsPage() {

  return (

    <div className="mx-auto max-w-3xl space-y-10">

      <Link

        href="/"

        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"

      >

        <IconArrowLeft className="h-4 w-4" />

        Volver a Hoy

      </Link>



      <header>

        <h1 className="text-3xl font-bold tracking-tight">

          Metodología · Los 5 pilares

        </h1>

        <p className="mt-3 text-base leading-relaxed text-muted-foreground">

          Para formar parte del reducido porcentaje de personas que logran

          concretar consistentemente todo lo que se proponen, la evidencia

          científica y las investigaciones sobre rendimiento, psicología y

          autorregulación demuestran que el éxito no proviene de la fuerza

          de voluntad bruta ni de estar ocupado constantemente, sino de

          estructurar <strong className="text-foreground">sistemas de enfoque,

          autorregulación y hábitos sostenibles</strong>.

        </p>

        <p className="mt-3 text-sm text-muted-foreground">

          Esta página resume los 5 pilares que sustentan cada pantalla de la

          app. Si una feature no contribuye a ninguno, no debería existir.

          Cada botón &quot;Por qué existe esto&quot; en las pantallas apunta aquí.

        </p>

      </header>



      {/* =====================================================================

          Glosario — Arquitectura explicada para humanos.

          La app tiene 4 capas (Proyecto → Meta → KR → Tarea/Hábito) que

          encajan como una casa. Esta sección existe para que David pueda

          volver aquí cuando dude qué es qué o cómo encaja. La metáfora es

          deliberadamente doméstica: si la entiendes en 30 segundos, la

          aplicación se vuelve autoexplicativa.

         ===================================================================== */}

      <section

        id="glosario"

        className="scroll-mt-20 rounded-2xl border-2 border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 to-teal-500/5 p-6 sm:p-8"

      >

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">

            Glosario · Arquitectura en 4 capas

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            🏠 La casa de tus objetivos (explicado sin jerga)

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            Tu vida tiene <strong className="text-foreground">casas grandes</strong>{" "}

            (proyectos). Cada casa tiene <strong className="text-foreground">habitaciones</strong>{" "}

            (metas) que tienen que estar terminadas. Cada habitación tiene{" "}

            <strong className="text-foreground">muebles medibles</strong> (KRs) que

            dicen “esta habitación está X% hecha”. Y para tener los

            muebles hay que <strong className="text-foreground">mover las manos</strong>{" "}

            (tareas), algunas de ellas repetidas (hábitos). El orden importa:

            no puedes decorar una habitación que no existe, ni montar un

            mueble que no has comprado.

          </p>

        </header>



                <ol className="mt-6 space-y-5 text-sm leading-relaxed">

          {GLOSARIO.map((g) => (

            <li key={g.titulo} className="rounded-xl border border-border bg-card p-4">

              <div className="flex items-center gap-2">

                <span className="text-2xl">{g.emoji}</span>

                <h3 className="text-base font-semibold">{g.titulo}</h3>

              </div>

              <p className="mt-2 text-muted-foreground">{g.cuerpo}</p>

              {g.tip && <p className="mt-2 text-xs text-muted-foreground">💡 {g.tip}</p>}

            </li>

          ))}

        </ol>



        <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm">

          <p className="font-semibold text-emerald-800 dark:text-emerald-200">

            🧠 ¿Cómo encaja esto con el botón &quot;IA&quot; de cada capa?

          </p>

          <ul className="mt-2 space-y-1.5 text-muted-foreground">

            <li>

              · <strong className="text-foreground">/agente</strong> (la entrada

              unificada): le cuentas un contexto y la IA decide si es

              <em> proyecto / meta / captura</em>, lo clasifica, propone la

              estructura completa (casa + habitaciones + mueble inicial por

              habitación) y en una segunda fase genera el plan entero

              (muebles + tareas + hábitos) por cada meta. Tú solo ejecutas.

            </li>

            <li>

              · <strong className="text-foreground">/metas/nueva</strong> y el{" "}

              <strong className="text-foreground">botón IA en EditarMetaModal</strong>:

              si ya tienes una meta (suelta o dentro de un proyecto), pulsas

              "✨ Generar plan con IA" y rellena los KRs + tareas + hábitos

              que faltan. El KR inicial se respeta si ya existía.

            </li>

            <li>

              · <strong className="text-foreground">Botón IA en cada KR</strong>{" "}

              (en /metas/detalle): si ya tienes un KR puesto y quieres

              afinarlo o regenerarle las tareas, este botón le pide a la IA

              solo las tareas/hábitos para ese KR concreto, sin tocar los

              demás. Útil cuando ajustas un KR a mano y el plan original ya

              no encaja.

            </li>

          </ul>

        </div>

      </section>



      {/* =====================================================================

          Meta · Cómo se mantiene este documento actualizado

          Regla de sincronización docs ↔ app + última actualización.

         ===================================================================== */}

      <section

        id="meta-mantenimiento"

        className="scroll-mt-20 rounded-2xl border-2 border-indigo-500/30 bg-gradient-to-br from-indigo-500/5 to-blue-500/5 p-6 sm:p-8"

      >

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">

            Meta · Mantenimiento

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            📌 Cómo se mantiene este documento actualizado

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            Esta página se actualiza{" "}

            <strong className="text-foreground">en la misma sesión</strong>{" "}

            en que se añade o modifica cualquier feature de la app. Si la doc

            no se actualiza, el trabajo no está terminado. Convención

            sincronizada con{" "}

            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">AGENTS.md</code>.

          </p>

        </header>



        <ol className="mt-5 space-y-2 text-sm leading-relaxed">

          <li className="flex gap-3 rounded-lg border border-indigo-500/20 bg-background/40 p-3">

            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-700 dark:text-indigo-300">

              1

            </span>

            <div>

              <strong className="text-foreground">Pantalla nueva</strong>{" "}

              <span className="text-muted-foreground">

                → añadir fila al índice de abajo y revisar si aplica a un

                ritual (diario / semanal / mensual).

              </span>

            </div>

          </li>

          <li className="flex gap-3 rounded-lg border border-indigo-500/20 bg-background/40 p-3">

            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-700 dark:text-indigo-300">

              2

            </span>

            <div>

              <strong className="text-foreground">Hábito nuevo</strong>{" "}

              <span className="text-muted-foreground">

                → actualizar{" "}

                <Link

                  href="/metodologia"

                  className="font-mono text-indigo-700 dark:text-indigo-300 underline-offset-4 hover:underline"

                >

                  /metodologia

                </Link>{" "}

                y Pilar 4 de{" "}

                <Link

                  href="/docs"

                  className="font-mono text-indigo-700 dark:text-indigo-300 underline-offset-4 hover:underline"

                >

                  /docs

                </Link>

                .

              </span>

            </div>

          </li>

          <li className="flex gap-3 rounded-lg border border-indigo-500/20 bg-background/40 p-3">

            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-700 dark:text-indigo-300">

              3

            </span>

            <div>

              <strong className="text-foreground">Regla de metodología</strong>{" "}

              <span className="text-muted-foreground">

                → actualizar el pilar correspondiente. Si contradice

                evidencia, revisar también el apéndice "Evidencia

                científica".

              </span>

            </div>

          </li>

          <li className="flex gap-3 rounded-lg border border-indigo-500/20 bg-background/40 p-3">

            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-700 dark:text-indigo-300">

              4

            </span>

            <div>

              <strong className="text-foreground">Cambio de nombre o comportamiento</strong>{" "}

              <span className="text-muted-foreground">

                → actualizar índice, rituales y HelpDrawer de la página

                afectada.

              </span>

            </div>

          </li>

          <li className="flex gap-3 rounded-lg border border-indigo-500/20 bg-background/40 p-3">

            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-700 dark:text-indigo-300">

              5

            </span>

            <div>

              <strong className="text-foreground">Cualquier cambio</strong>{" "}

              <span className="text-muted-foreground">

                → añadir entrada al "Registro de cambios" (abajo del todo)

                con fecha.

              </span>

            </div>

          </li>

        </ol>



        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-sm">

          <span className="font-semibold text-indigo-700 dark:text-indigo-300">

            Última actualización:

          </span>

          <span className="font-mono text-indigo-700 dark:text-indigo-300">

            2026-10-14

          </span>

          <span className="text-muted-foreground">

            — migration 0025: las metas pasan a tener rango real (fecha_inicio_meta + fecha_objetivo + fecha_fin_bloqueada). El planificador reparte los KRs como meses sueltos dentro del rango, no fuerza 4 trimestres. /metas/nueva con dos date inputs + checkbox 🔒 Fecha crítica. Helpers nuevos: parsearMesesDeRango() y ensurePeriodosMeses() (RPC ensure_periodos_meses).

          </span>

        </div>

      </section>



      {/* =====================================================================

          Meta · Índice de features documentadas

          Mapa: ruta → propósito → dónde se documenta.

         ===================================================================== */}

      <section

        id="meta-indice"

        className="scroll-mt-20 rounded-2xl border-2 border-slate-500/30 bg-gradient-to-br from-slate-500/5 to-zinc-500/5 p-6 sm:p-8"

      >

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">

            Meta · Índice

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            🗂️ Índice de features documentadas

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            Mapa completo de las 27 rutas de la app. Cada fila dice qué hace

            la pantalla y en qué sección de esta página (o de{" "}

            <Link

              href="/metodologia"

              className="font-mono text-slate-700 dark:text-slate-300 underline-offset-4 hover:underline"

            >

              /metodologia

            </Link>

            ) se explica el método que la sustenta. Si una fila solo dice

            "HelpDrawer", significa que no tiene sección dedicada en{" "}

            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/docs</code>{" "}

            y se explica en el cajón de ayuda de la propia pantalla.

          </p>

        </header>



        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-500/20">

          <table className="w-full min-w-[640px] text-sm">

            <thead className="bg-slate-500/10">

              <tr>

                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">

                  Ruta

                </th>

                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">

                  Propósito

                </th>

                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">

                  Documentado en

                </th>

              </tr>

            </thead>

            <tbody className="divide-y divide-border bg-background/40">

              {FEATURES.map((f) => (

                <tr key={f.ruta}>

                  <td className="px-3 py-2 font-mono font-medium">

                    {f.ruta === "/docs" ||

                    f.ruta === "/login" ||

                    f.ruta.startsWith("(") ? (

                      <span className="text-slate-700 dark:text-slate-300">

                        {f.ruta}

                      </span>

                    ) : (

                      <Link

                        href={f.ruta}

                        className="text-slate-700 dark:text-slate-300 underline-offset-4 hover:underline"

                      >

                        {f.ruta}

                      </Link>

                    )}

                  </td>

                  <td className="px-3 py-2 text-muted-foreground">

                    {f.proposito}

                  </td>

                  <td className="px-3 py-2 text-xs text-muted-foreground">

                    {f.docs}

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>



        <p className="mt-4 text-xs text-muted-foreground">

          <strong className="text-foreground">Leyenda:</strong>{" "}

          <span className="font-mono">Pilar X</span> = sección de los 5 pilares ·{" "}

          <span className="font-mono">Ritual X</span> = bloque "Rituales de uso" ·{" "}

          <span className="font-mono">Apéndice §…</span> = apéndice específico ·{" "}

          <span className="font-mono">HelpDrawer</span> = solo cajón de ayuda

          in-app.

        </p>

      </section>



      {/* =====================================================================

          Complemento · Marco Personal de Vida

          El documento de principios, límites y compromisos que vive en /norte

          (issue #83). Es la referencia que se relee cuando se pierde el rumbo.

          ===================================================================== */}

      <section

        id="marco-personal"

        className="scroll-mt-20 rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-primary/5 to-transparent p-6 sm:p-8"

      >

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">

            Complemento · Identidad y horizonte

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            🧭 Marco Personal de Vida

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            El <strong className="text-foreground">/norte</strong> guarda el

            propósito, los valores y la visión: el rumbo. Y guarda también el{" "}

            <strong className="text-foreground">Marco Personal de Vida</strong>:

            un documento personal de principios, límites y compromisos que dice

            qué NO quieres (movil, preocupación permanente, trabajar sin

            descanso, dispersarte, regalar tu tiempo, descuidar la salud,

            vivir solo para mejorar) y qué SÍ quieres (familia presente, vida

            intelectual, control de tu tiempo, tranquilidad económica,

            proyectos que aporten valor, salud, cosas sencillas, libertad y

            confianza personal).

          </p>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            No es una lista de exigencias ni una meta en la base de datos: es

            una{" "}

            <strong className="text-foreground">referencia estática</strong>{" "}

            (10 secciones numeradas) que se relee cuando aparecen obligaciones

            nuevas, cuando llega una oportunidad que no encaja o cuando se

            caen los hábitos. El texto vive en{" "}

            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

              src/lib/norte/marcoPersonal.ts

            </code>{" "}

            y se pinta en{" "}

            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

              src/app/norte/MarcoPersonal.tsx

            </code>

            .

          </p>

        </header>



        <h3 className="mt-6 text-base font-semibold">Cuándo se lee</h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          La página{" "}

          <Link

            href="/norte"

            className="font-mono text-slate-700 dark:text-slate-300 underline-offset-4 hover:underline"

          >

            /norte

          </Link>{" "}

          abre con un cuadro recordatorio que fija el ritmo de lectura. No se

          lee de un tirón: hay lecturas breves y una lectura profunda.

        </p>

        <div className="mt-3 overflow-x-auto rounded-lg border border-border">

          <table className="w-full text-left text-sm">

            <thead className="bg-muted/50">

              <tr>

                {["Cuándo", "Cuánto", "En qué momento", "Qué leer"].map((c) => (

                  <th

                    key={c}

                    className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"

                  >

                    {c}

                  </th>

                ))}

              </tr>

            </thead>

            <tbody>

              {[

                [

                  "Cada día",

                  "2 min",

                  "Al despertar, antes de mirar el móvil",

                  "El propósito (§1) y las prioridades del día (§5).",

                ],

                [

                  "Cada semana",

                  "15 min",

                  "Revisión semanal",

                  "Límites no negociables (§4) y señales de alerta (§7).",

                ],

                [

                  "Cada mes",

                  "30 min",

                  "Revisión mensual",

                  "Compromiso de 90 días (§8) y medición (§9).",

                ],

                [

                  "Cada trimestre",

                  "45 min",

                  "Revisión trimestral",

                  "El documento completo: ¿el Norte sigue siendo el tuyo?",

                ],

                [

                  "Antes de decidir",

                  "5 min",

                  "Antes de aceptar un proyecto, cliente o compromiso",

                  "Las 8 preguntas de §6 y los límites de §4.",

                ],

              ].map((fila) => (

                <tr key={fila[0]} className="border-t border-border">

                  {fila.map((celda, i) => (

                    <td

                      key={i}

                      className={`px-3 py-2 align-top leading-relaxed ${

                        i === 0

                          ? "font-medium text-foreground"

                          : "text-muted-foreground"

                      }`}

                    >

                      {celda}

                    </td>

                  ))}

                </tr>

              ))}

            </tbody>

          </table>

        </div>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

          El botón <strong className="text-foreground">«Marcar lectura de hoy»</strong>{" "}

          guarda solo la fecha en el navegador (localStorage): no escribe nada

          en la base de datos, pero permite que la propia página te diga si ya

          toca la revisión semanal, mensual o trimestral.

        </p>



        <h3 className="mt-6 text-base font-semibold">Cómo se relaciona con los pilares</h3>

        <ul className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">

          <li>

            <strong className="text-foreground">Pilar 2 (identidad y horizonte)</strong>

            : el propósito y los valores son la versión corta y editable del

            marco; el marco es la versión larga con los límites concretos y

            el compromiso de 90 días.

          </li>

          <li>

            <strong className="text-foreground">Pilar 1 (rituales)</strong>: el

            cuadro recordatorio convierte el documento en un ritual con

            frecuencia (diario, semanal, mensual, trimestral) en lugar de

            dejarlo como un texto que se lee una vez y se olvida.

          </li>

          <li>

            <strong className="text-foreground">Pilar 4 (energía y salud)</strong>:

            los límites sobre móvil, sueño, movimiento y descanso alimentan

            los hábitos y el dashboard emocional.

          </li>

        </ul>

      </section>



      {/* =====================================================================

          Complemento · Protocolo de días malos

          El plan de emergencia para los días en los que no se hace nada.

          ===================================================================== */}

      <section

        id="dias-malos"

        className="scroll-mt-20 rounded-2xl border-2 border-rose-500/30 bg-gradient-to-br from-rose-500/5 to-transparent p-6 sm:p-8"

      >

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">

            Complemento · Plan de emergencia

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            🛟 Protocolo para los días malos

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            Hay días en los que pasas la mañana mirando el móvil, aunque sabes

            perfectamente qué tienes pendiente. Lo peligroso no es el día: es

            la <strong className="text-foreground">espiral de culpa</strong>,

            que convierte un mal día en dos. Por eso existe{" "}

            <Link

              href="/dias-malos"

              className="font-mono text-slate-700 dark:text-slate-300 underline-offset-4 hover:underline"

            >

              /dias-malos

            </Link>

            : un protocolo de 6 pasos para{" "}

            <strong className="text-foreground">romper la inactividad</strong>,

            no para recuperarla.

          </p>

        </header>



        <ol className="mt-5 space-y-2 text-sm leading-relaxed">

          {PROTOCOLO_DIAS_MALOS.pasos.map((p) => (

            <li

              key={p.numero}

              className="flex gap-3 rounded-lg border border-border bg-background/60 p-3"

            >

              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-500/15 text-xs font-bold text-rose-700 dark:text-rose-300">

                {p.numero}

              </span>

              <span>

                <strong className="text-foreground">

                  {p.emoji} {p.titulo}.

                </strong>{" "}

                <span className="text-muted-foreground">{p.accion}</span>

              </span>

            </li>

          ))}

        </ol>



        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">

          Cierra con dos frases que son la clave del método:{" "}

          <strong className="text-foreground">

            «Hay días en los que tu objetivo será simplemente romper la

            inactividad. Eso también cuenta»

          </strong>{" "}

          y{" "}

          <em>

            si esta dificultad para empezar continúa afectando de forma

            importante a tu vida, merece la pena abordarla profesionalmente:

            no se asume que todo sea una cuestión de disciplina

          </em>

          . El checklist de cada día se guarda solo en el navegador

          (localStorage) y se reinicia al día siguiente: no se escribe nada

          en la base de datos, porque esto no es un dato del sistema, es un

          plan de emergencia.

        </p>



        <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground">

          <li>

            <strong className="text-foreground">Pilar 4 (energía y salud)</strong>:

            los pasos 1 y 2 (móvil fuera de la habitación, agua, caminar) son

            el suelo mínimo del día, por debajo del cual no hay trabajo que

            salga.

          </li>

          <li>

            <strong className="text-foreground">Pilar 5 (cierre y descanso)</strong>:

            el paso 6 («no intentes compensar las horas perdidas») es la regla

            que evita la espiral de culpa.

          </li>

        </ul>

      </section>



      {PILARES.map((p) => (

        <section

          key={p.num}

          className="rounded-2xl border border-border bg-card p-6 sm:p-8"

        >

          <header className="mb-4 flex items-start gap-4">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-2xl">

              {p.emoji}

            </div>

            <div>

              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">

                Pilar {p.num}

              </div>

              <h2 className="mt-0.5 text-xl font-bold tracking-tight">

                {p.titulo}

              </h2>

              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

                {p.resumen}

              </p>

            </div>

          </header>



          <div className="space-y-4">

            {p.puntos.map((pt, i) => (

              <article

                key={i}

                className="rounded-lg border border-border bg-background p-4"

              >

                <h3 className="flex items-center gap-2 text-sm font-semibold">

                  <IconCheck className="h-4 w-4 text-emerald-500" />

                  {pt.titulo}

                </h3>

                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

                  {pt.cuerpo}

                </p>

              </article>

            ))}

          </div>



          <AplicacionEnApp pilar={p.num} />

        </section>

      ))}



      <section className="rounded-2xl border-2 border-sky-500/30 bg-gradient-to-br from-sky-500/5 to-violet-500/5 p-6 sm:p-8">

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">

            Complemento · El flujo del foco

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            Del quarterly al daily: tres niveles, un selector cada uno

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            La app no te pide &quot;haz todo&quot;. Te pide{" "}

            <strong>una decisión por nivel</strong>, y cada decisión hace más

            fácil la siguiente. Así

            no acabas con 40 tareas en la agenda:{" "}

            <strong className="text-foreground">

              el trimestre dice QUÉ, la semana dice DÓNDE, el día dice QUÉ

              HACES AHORA

            </strong>

            .

          </p>

        </header>



        <ol className="mt-6 space-y-3">

          <li className="flex flex-wrap items-center gap-3 rounded-lg border border-violet-500/30 bg-background/70 p-4">

            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-sm font-bold text-violet-700 dark:text-violet-300">

              1

            </span>

            <div className="min-w-0 flex-1">

              <p className="text-sm font-semibold">

                🎯 3 metas WIG —{" "}

                <span className="font-normal text-muted-foreground">

                  el ciclo. Se revisan cada mes.

                </span>

              </p>

              <p className="mt-0.5 text-xs text-muted-foreground">

                Las 3 metas a las que dedicas atención desproporcionada.{" "}

                <span className="font-mono">/metas</span> · ✨ Sugerir 3 WIGs

              </p>

            </div>

          </li>

          <li className="flex flex-wrap items-center gap-3 rounded-lg border border-sky-500/30 bg-background/70 p-4">

            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-sm font-bold text-sky-700 dark:text-sky-300">

              2

            </span>

            <div className="min-w-0 flex-1">

              <p className="text-sm font-semibold">

                🎯 3 KRs de la semana —{" "}

                <span className="font-normal text-muted-foreground">

                  la semana. Se renueva cada domingo.

                </span>

              </p>

              <p className="mt-0.5 text-xs text-muted-foreground">

                En qué <em>resultados medibles</em> pones horas ahora.{" "}

                <span className="font-mono">/semana</span> · ✨ Sugerir 3 KRs

                (la IA elige por riesgo: los que van por debajo del ritmo y

                tienen menos días restantes)

              </p>

            </div>

          </li>

          <li className="flex flex-wrap items-center gap-3 rounded-lg border border-fuchsia-500/30 bg-background/70 p-4">

            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-fuchsia-500/20 text-sm font-bold text-fuchsia-700 dark:text-fuchsia-300">

              3

            </span>

            <div className="min-w-0 flex-1">

              <p className="text-sm font-semibold">

                🎯 3 tareas del día —{" "}

                <span className="font-normal text-muted-foreground">

                  el día. Se eligen cada mañana.

                </span>

              </p>

              <p className="mt-0.5 text-xs text-muted-foreground">

                Qué haces hoy, siempre empujando los KRs de la semana.{" "}

                <span className="font-mono">/semana</span> +{" "}

                <span className="font-mono">/plan-diario</span>

              </p>

            </div>

          </li>

        </ol>



        <div className="mt-5 rounded-lg border border-border bg-background/60 p-4">

          <p className="text-sm leading-relaxed text-muted-foreground">

            <strong className="text-foreground">

              ¿Y los trimestres? No se sustituyen.

            </strong>{" "}

            Son otro eje, perpendicular: el trimestre dice{" "}

            <em>cuándo se entrega</em> un KR, la semana dice{" "}

            <em>en qué estás trabajando ahora</em>. Por eso un KR solo entra

            en el foco semanal si su entrega está en marcha — así lo caducado

            y lo prematuro no te distraen. Si no eliges foco semanal, el día se

            planifica igual por compromiso y deadline:{" "}

            <strong className="text-foreground">nunca te bloquea</strong>.

          </p>

        </div>

      </section>



      <section className="rounded-2xl border-2 border-violet-500/30 bg-gradient-to-br from-violet-500/5 to-fuchsia-500/5 p-6 sm:p-8">

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">

            Complemento · Arquitectura

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            Cómo se implementa este sistema en la app

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            Los 5 pilares de arriba son la <strong className="text-foreground">base filosófica</strong> (por qué). Su implementación

            concreta — WIGs, GTD, Próxima Acción, dos inboxes — vive en una página aparte

            porque es más densa y operativa:

          </p>

        </header>

        <Link

          href="/metodologia"

          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-violet-500/30 bg-background/60 px-4 py-2 text-sm font-medium text-foreground underline-offset-4 hover:underline"

        >

          <IconTarget className="h-4 w-4 text-violet-500" />

          Ir a /metodologia — WIGs, GTD y Próxima Acción

        </Link>

      </section>



      {/* =====================================================================

          Apéndice · Evidencia científica sobre bloques de enfoque profundo

          Respaldo cuantitativo y experimental a los pilares 1, 3 y 5.

         ===================================================================== */}

      <section className="rounded-2xl border-2 border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 to-sky-500/5 p-6 sm:p-8">

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">

            Apéndice · Evidencia científica

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            Por qué ~4 horas de enfoque profundo superan a 16 horas de trabajo fragmentado

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            Aunque tus fuentes{" "}

            <strong>no contienen un estudio estadístico específico sobre el "1% de los autónomos más ricos del mundo"</strong>,

            sí ofrecen abundante evidencia científica (incluyendo experimentos de neurociencia,

            psicología del rendimiento y un metaanálisis cuantitativo masivo) que demuestra por

            qué trabajar en{" "}

            <strong>bloques reducidos de alta concentración (alrededor de 4 horas diarias)</strong>{" "}

            es inmensamente más efectivo y productivo que vivir estresado trabajando jornadas de

            16 horas [1-3].

          </p>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            A continuación se detallan los hallazgos clave extraídos de tus fuentes:

          </p>

        </header>



        <hr className="my-6 border-border" />



        {/* ── 1. Límite cognitivo ── */}

        <h3 className="text-base font-semibold">

          1. El límite cognitivo del cerebro (~4 horas de enfoque profundo)

        </h3>

        <ul className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />

            <span>

              <strong>Límite biológico de la concentración</strong>: Las investigaciones sobre

              rendimiento experto de K. Anders Ericsson revelan que la capacidad del cerebro para

              sostener un trabajo cognitivamente exigente (trabajo profundo) tiene un límite de{" "}

              <strong>máximo 4 horas diarias</strong> en personas altamente entrenadas (y

              alrededor de 1 hora en principiantes) [2, 4, 5]. Intentar forzar más horas de

              concentración intensa produce rendimientos decrecientes drásticos [4, 6].

            </span>

          </li>

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />

            <div>

              <strong>La fórmula del rendimiento de élite</strong>: La producción de alto valor

              no depende del tiempo total sentado, sino de la intensidad:

              <div className="my-3 rounded-lg border border-emerald-500/30 bg-background/80 px-4 py-3 text-center font-mono text-sm">

                <span className="font-semibold text-emerald-700 dark:text-emerald-300">

                  Trabajo de Alta Calidad Producido

                </span>

                {" = ("}

                <span className="font-semibold">Tiempo Invertido</span>

                {") × ("}

                <span className="font-semibold">Intensidad de Enfoque</span>

                {")"}

              </div>

              Un profesional que concentra su energía en 4 horas de enfoque total produce más y

              mejor resultado que quien diluye 16 horas en un estado de semi-distracción [7-9].

            </div>

          </li>

        </ul>



        {/* ── 2. Costo cognitivo ── */}

        <h3 className="mt-6 text-base font-semibold">

          2. El costo cognitivo de las jornadas de 16 horas (Trabajo superficial y disperso)

        </h3>

        <ul className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />

            <span>

              <strong>Residuo de atención</strong>: Los experimentos de la investigadora Sophie

              Leroy demuestran que al cambiar constantemente entre tareas o responder mensajes

              mientras se trabaja (típico de las jornadas de 16 horas saturadas de emails e

              interrupciones), la atención no se traslada de inmediato. Queda un{" "}

              <strong>"residuo de atención"</strong> pegado a la tarea anterior que degrada

              gravemente el rendimiento en la siguiente actividad [10-13].

            </span>

          </li>

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />

            <span>

              <strong>El "impuesto" del cambio de contexto</strong>: Shiftear continuamente entre

              tareas principales y tareas secundarias puede consumir hasta un{" "}

              <strong>40% del tiempo productivo</strong> en puras pérdidas de tracción mental

              [14].

            </span>

          </li>

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />

            <span>

              <strong>Estar ocupado no es producir valor</strong>: En el trabajo del conocimiento,

              la "ocupación visible" (<em>busyness as a proxy for productivity</em>) imita la

              productividad industrial de fábrica, pero genera muy poco valor real [15, 16].

              Además, agota la fuerza de voluntad, que funciona como un recurso biológico finito

              que se degrada con el uso continuo [17].

            </span>

          </li>

        </ul>



        {/* ── 3. Metaanálisis PLOS ONE ── */}

        <h3 className="mt-6 text-base font-semibold">

          3. Metaanálisis científico sobre gestión del tiempo y bienestar (PLOS ONE)

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Un metaanálisis de <strong>158 estudios científicos con 53,957 participantes</strong>{" "}

          (realizado por Aeon et al.) evaluó cuantitativamente el impacto de estructurar y

          proteger el tiempo [3, 18, 19]:

        </p>

        <ul className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />

            <span>

              <strong>Rendimiento laboral</strong>: Estructurar el día y proteger los bloques de

              enfoque se relaciona de forma sólida y positiva con un mejor rendimiento en el

              trabajo (<code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">r = 0.259</code>)

              y una reducción directa del estrés psicológico [20, 21].

            </span>

          </li>

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />

            <span>

              <strong>Impacto superior en el bienestar</strong>: La gestión estructurada del

              tiempo tiene un impacto <strong>aún más fuerte en la satisfacción con la vida</strong>

              {" "}(<code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">r = 0.426</code>)

              {" "}<strong>que en la sola productividad</strong> [22, 23]. Esto desmiente la idea de

              que trabajar hasta el agotamiento sea la vía para destacar, demostrando que la

              organización del tiempo protege contra el distrés psicológico y la ansiedad

              [21, 24, 25].

            </span>

          </li>

        </ul>



        {/* ── 4. Shutdown / Desconexión ── */}

        <h3 className="mt-6 text-base font-semibold">

          4. La necesidad de la desconexión total (<em>Shutdown</em>)

        </h3>

        <ul className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />

            <span>

              <strong>Teoría de Restauración de la Atención (ART)</strong>: La concentración

              requiere "atención dirigida", un recurso mental limitado [26]. Desconectar

              completamente del trabajo al final de la jornada permite que los centros de atención

              se recarguen, garantizando la energía mental para rendir al máximo al día siguiente

              [27-29].

            </span>

          </li>

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />

            <span>

              <strong>Efecto Zeigarnik y mente inconsciente</strong>: Desconectar mediante un plan

              explícito al final del día libera la carga cognitiva y permite que la mente

              inconsciente procese problemas complejos durante el descanso sin la interferencia

              del estrés [27, 30, 31].

            </span>

          </li>

        </ul>



        {/* ── 5. Casos de élite ── */}

        <h3 className="mt-6 text-base font-semibold">

          5. Resultados de élite documentados con bloques de enfoque

        </h3>

        <ul className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />

            <span>

              <strong>Casos académicos y profesionales de alto rendimiento</strong>: Casos

              documentados en la literatura académica —como el del profesor Adam Grant en Wharton o

              la investigadora Radhika Nagpal en Harvard— demuestran que fijar límites estrictos

              de horario y trabajar en bloques consolidados de trabajo profundo permitió{" "}

              <strong>duplicar y triplicar su producción de resultados de élite</strong> en

              comparación con colegas que trabajaban 12 o 16 horas diarias de forma fragmentada

              [1, 32-35].

            </span>

          </li>

        </ul>



        <hr className="my-6 border-border" />



        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4">

          <p className="text-sm font-medium leading-relaxed text-emerald-700 dark:text-emerald-300">

            🧠 ¿Quieres que analicemos cómo estructurar una rutina diaria de 4 bloques de

            enfoque adaptada específicamente a tu actividad como autónomo?

          </p>

        </div>

      </section>



      {/* =====================================================================

          Apéndice · Implementación práctica del Productivity Stack

          Cómo encajan las micro-tareas operativas con los bloques de foco.

         ===================================================================== */}

      <section className="rounded-2xl border-2 border-sky-500/30 bg-gradient-to-br from-sky-500/5 to-violet-500/5 p-6 sm:p-8">

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">

            Apéndice · Implementación práctica

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            El Productivity Stack: cómo encajan las micro-tareas con los bloques de foco

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            Integrar la alta concentración con las tareas operativas diarias es una de las

            mayores dudas al implementar este sistema. Las fuentes sobre rendimiento y gestión

            del tiempo ofrecen soluciones concretas para ambos casos:

          </p>

        </header>



        <hr className="my-6 border-border" />



        {/* ── 1. Loteado de micro-tareas ── */}

        <h3 className="text-base font-semibold">

          1. ¿Dónde van las 20 micro-tareas de 10 minutos? (Loteado de trabajo superficial)

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Si dispersas 20 micro-tareas de 10 minutos a lo largo del día intercalándolas con tus

          bloques de foco, tu cerebro nunca alcanzará la máxima concentración [1, 2]. Cada

          cambio de tarea genera <strong>"residuo de atención"</strong> (<em>attention residue</em>),

          haciendo que la mente siga procesando la tarea anterior y perdiendo hasta un{" "}

          <strong>40% del tiempo en puras pérdidas de tracción mental</strong> [2, 3].

        </p>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

          La estrategia respaldada por los investigadores para gestionar estas tareas es la

          siguiente:

        </p>

        <ul className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />

            <span>

              <strong>Agrupamiento en lotes (<em>Batching</em>)</strong>: En lugar de atender las

              tareas operativas a medida que surgen, agrúpalas todas en un sistema de captura

              externo (una lista de tareas o base de datos estilo GTD) para liberar tu mente de

              recordatorios constantes [4, 5].

            </span>

          </li>

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />

            <span>

              <strong>Bloques de trabajo superficial (<em>Task / Shallow Work Blocks</em>)</strong>:

              Reserva 1 o 2 bloques en tu calendario al día (por ejemplo, de 60 a 90 minutos al

              final de la mañana o de la tarde) dedicados <strong>exclusivamente a procesar esas

              micro-tareas en lote</strong> [6, 7]. Durante ese bloque operativo, ejecutas una

              tarea tras otra de forma continua [7].

            </span>

          </li>

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />

            <span>

              <strong>Presupuesto de trabajo superficial</strong>: La investigación sugiere

              definir un "presupuesto" diario para lo administrativo (habitualmente entre un{" "}

              <strong>30% y un 50% de tu jornada</strong>), protegiendo el resto del tiempo para

              tus 4 bloques de foco profundo [8, 9].

            </span>

          </li>

        </ul>



        {/* ── 2. Tarea incompleta ── */}

        <h3 className="mt-6 text-base font-semibold">

          2. ¿Qué hacer si la tarea requiere más tiempo y queda a medias?

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Dejar una tarea incompleta suele generar ansiedad debido al{" "}

          <strong>efecto Zeigarnik</strong>, que es la tendencia del cerebro a mantener "bucles

          abiertos" y seguir pensando en lo que no ha terminado [4, 10]. Sin embargo, la ciencia

          demuestra que <strong>no necesitas terminar la tarea para liberar tu mente</strong>,

          solo necesitas gestionarla correctamente [4, 11].

        </p>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

          Cuando se acaba el tiempo del bloque y la tarea no está terminada, debes aplicar estos

          tres pasos:

        </p>

        <ol className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-3">

            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-700 dark:text-sky-300">

              1

            </span>

            <span>

              <strong>Anotar la "siguiente acción física"</strong>: Antes de cerrar el bloque,

              escribe exactamente en qué punto te quedaste y cuál es la siguiente acción concreta

              que debes realizar para reanudarla [11, 12].

            </span>

          </li>

          <li className="flex gap-3">

            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-700 dark:text-sky-300">

              2

            </span>

            <span>

              <strong>Asignarle un nuevo bloque en el calendario</strong>: Los estudios de

              Masicampo y Baumeister demostraron que crear un plan concreto de cuándo se

              completará un objetivo pendiente elimina el efecto Zeigarnik y libera por completo

              la carga cognitiva del cerebro [4, 11].

            </span>

          </li>

          <li className="flex gap-3">

            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-700 dark:text-sky-300">

              3

            </span>

            <span>

              <strong>

                Usar bloques condicionales de desbordamiento (<em>Overflow Blocks</em>)

              </strong>

              : Al planificar tu agenda, es recomendable dejar bloques de amortiguación o

              desbordamiento al final de la jornada [13]. Si una tarea principal requiere más

              tiempo del previsto, usas el bloque de desbordamiento para continuarla sin alterar

              el resto de tus compromisos [13].

            </span>

          </li>

        </ol>



        {/* ── 3. Productivity Stack ── */}

        <h3 className="mt-6 text-base font-semibold">

          🧩 La combinación perfecta (El "Productivity Stack")

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Para que el sistema funcione sin fricción, las fuentes recomiendan conectar tres capas

          [5]:

        </p>

        <ol className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-3">

            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-700 dark:text-sky-300">

              1

            </span>

            <span>

              <strong>GTD (Base de datos)</strong>: Vacía tu cabeza y registra las 20

              micro-tareas [4, 5].

            </span>

          </li>

          <li className="flex gap-3">

            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-700 dark:text-sky-300">

              2

            </span>

            <span>

              <strong>Bloques de tiempo (Calendario)</strong>: Define cuándo harás los 4 bloques

              de foco y cuándo procesarás las tareas operativas [14]. La semana se puede{" "}

              <strong>descargar en PDF</strong> (botón «PDF» en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/calendario</code>

              ): la vista previa del documento con un apartado por día y los 4 bloques, que

              se guarda con el «Guardar como PDF» del navegador.

            </span>

          </li>

          <li className="flex gap-3">

            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-700 dark:text-sky-300">

              3

            </span>

            <span>

              <strong>Sprints / Pomodoro (Motor de ejecución)</strong>: Dentro de cada bloque,

              trabaja en sprints sin distracciones para mantener el ritmo sin agotarte [15, 16].

            </span>

          </li>

        </ol>

      </section>



      {/* =====================================================================

          Complemento · Aplicación sectorial

          Bucle de equilibrio para restaurantes de temporada: cómo proteger

          liquidez antes de amortizar deuda en negocios con ingresos

          estacionales. Apunta también desde /pagos.

         ===================================================================== */}

      <section

        id="bucle-equilibrio-temporada"

        className="scroll-mt-20 rounded-2xl border-2 border-amber-500/30 bg-gradient-to-br from-amber-500/5 to-orange-500/5 p-6 sm:p-8"

      >

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">

            Complemento · Aplicación sectorial

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            Bucle de equilibrio para restaurantes de temporada

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            En negocios con ingresos estacionales (hostelería, turismo,etc.) el{" "}

            <strong className="text-foreground">ahorro acumulado no es

            excedente libre</strong>: es el combustible que permite sobrevivir

            la temporada baja. Si lo gastas todo en amortizar de forma agresivo

            durante los meses flacos, desproteges el flujo de caja y ante el

            primer imprevisto (avería, subida de suministros, impuesto) te ves

            obligado a créditos caros o impagos — la espiral de deuda.

            Esta nota describe cómo reducir deuda de forma{" "}

            <strong className="text-foreground">estratégica</strong> sin

            desproteger el restaurante.

          </p>

        </header>



        <hr className="my-6 border-border" />



        {/* 1. Bucle de equilibrio */}

        <h3 className="text-base font-semibold">

          1. Divide el ahorro en dos bloques (bucle de equilibrio)

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Antes de destinar un solo euro a amortización anticipada, fija esta

          regla de dos bloques sobre tu ahorro:

        </p>

        <ul className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />

            <span>

              <strong className="font-bold text-amber-700 dark:text-amber-300">

                Bloque A — Colchón operativo de temporada baja.

              </strong>{" "}

              Calcula el déficit neto mensual (gastos fijos − ingresos

              estimados de temporada baja) y multiplica por el número de

              meses de temporada baja. <strong>No se toca para pagar

              deuda</strong>: es el bucle de equilibrio que absorbe los meses

              en negativo sin generar nuevos impagos.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />

            <span>

              <strong className="font-bold text-amber-700 dark:text-amber-300">

                Bloque B — Excedente real.

              </strong>{" "}

              Solo el dinero que sobra por encima del colchón operativo se

              considera disponible para amortización acelerada de deuda.

            </span>

          </li>

        </ul>



        {/* 2. Punto de apalancamiento */}

        <h3 className="mt-6 text-base font-semibold">

          2. Identifica el punto de apalancamiento (qué pagar y cuándo)

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Una vez identificado el excedente real, aplica el apalancamiento de

          mayor impacto:

        </p>

        <ul className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />

            <span>

              <strong className="font-bold text-amber-700 dark:text-amber-300">

                Timing.

              </strong>{" "}

              Protege la liquidez durante los meses en negativo. Las

              amortizaciones extraordinarias se hacen al final de la

              temporada alta (máxima certidumbre de caja) o de forma muy

              gradual en temporada baja, siempre con el colchón intacto.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />

            <span>

              <strong className="font-bold text-amber-700 dark:text-amber-300">

                Aparcamiento de deudas caras.

              </strong>{" "}

              Destina el excedente prioritariamente a las deudas con la{" "}

              <strong>TAE más alta</strong> (pólizas de crédito, préstamos

              personales, microcréditos): son las que tienen efecto

              multiplicador de coste.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />

            <span>

              <strong className="font-bold text-amber-700 dark:text-amber-300">

                Mantener los mínimos.

              </strong>{" "}

              En deudas baratas o a largo plazo (hipotecas, líneas con bajo

              interés), paga solo la cuota mínima obligatoria. No genera

              penalizaciones ni agota liquidez.

            </span>

          </li>

        </ul>



        {/* 3. Modelo mental */}

        <h3 className="mt-6 text-base font-semibold">

          3. Modelo mental (la base del iceberg)

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Ajusta la creencia profunda sobre qué priorizar en cada fase del

          año:

        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">

          <div className="rounded-lg border border-amber-500/30 bg-background/60 p-4">

            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">

              Temporada alta

            </p>

            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">

              El objetivo del sistema es{" "}

              <strong className="text-foreground">acumular liquidez</strong> y

              amortizar deuda con el excedente. Aquí se gana el año.

            </p>

          </div>

          <div className="rounded-lg border border-sky-500/30 bg-background/60 p-4">

            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">

              Temporada baja

            </p>

            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">

              La prioridad absoluta es la{" "}

              <strong className="text-foreground">estabilidad financiera</strong>{" "}

              y la preservación de la liquidez. No la velocidad de pago de

              la deuda.

            </p>

          </div>

        </div>



        <div className="mt-6 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">

          <p className="text-sm font-medium leading-relaxed text-amber-700 dark:text-amber-300">

            💡 Si quieres, calculamos juntos la estructura de costes fijos de

            tu restaurante para determinar exactamente de cuánto debe ser tu

            colchón de temporada baja antes de destinardinero a amortizar

            deudas.

          </p>

        </div>

      </section>



      {/* =====================================================================

          Complemento · Rituales de uso (chuleta diaria / semanal / mensual)

          Cuándo abrir cada pantalla y qué hábitos mantener para que el

          sistema no se rompa por desuso.

         ===================================================================== */}

      <section

        id="rituales-uso"

        className="scroll-mt-20 rounded-2xl border-2 border-rose-500/30 bg-gradient-to-br from-rose-500/5 to-pink-500/5 p-6 sm:p-8"

      >

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">

            Complemento · Rituales de uso

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            Cuándo usar cada pantalla (y qué hábitos no se rompen)

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            Esta app tiene más de 15 pantallas. Sin un orden, se te olvidan

            o las usas mal. Aquí está la chuleta:{" "}

            <strong className="text-foreground">qué abrir, cuándo y por qué</strong>.

            Si saltas un ritual, el sistema pierde valor acumulado: la

            información se desactualiza, el semáforo miente y el Estatus

            Diario deja de detectar patrones.

          </p>

        </header>



        <hr className="my-6 border-border" />



        {/* ── 1. Ritual diario ── */}

        <h3 className="text-base font-semibold">

          ☀️ 1. Ritual diario (todos los días, ~5 aperturas)

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Aperturas obligatorias del día. Si te saltas una, anótalo en el

          Estatus y compénsalo mañana — no improvises una rutina nueva.

        </p>



        <div className="mt-4 overflow-x-auto rounded-lg border border-rose-500/20">

          <table className="w-full min-w-[480px] text-sm">

            <thead className="bg-rose-500/10">

              <tr>

                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">

                  Cuándo

                </th>

                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">

                  Pantalla

                </th>

                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">

                  Qué hacer

                </th>

              </tr>

            </thead>

            <tbody className="divide-y divide-border bg-background/40">

              {RITUALES.diario.map((f) => (

                <tr key={f.cuando}>

                  <td className="px-3 py-2 font-medium">{f.cuando}</td>

                  <td className="px-3 py-2">

                    {f.pantallas.map((p, i) => (

                      <span key={p.texto}>

                        {i > 0 && " + "}

                        {p.ruta ? (

                          <Link

                            href={p.ruta}

                            className="font-mono text-rose-700 dark:text-rose-300 underline-offset-4 hover:underline"

                          >

                            {p.texto}

                          </Link>

                        ) : (

                          <span className="font-mono text-rose-700 dark:text-rose-300">

                            {p.texto}

                          </span>

                        )}

                      </span>

                    ))}

                  </td>

                  <td className="px-3 py-2 text-muted-foreground">{f.que}</td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>



        <hr className="my-6 border-border" />



        {/* ── 2. Ritual semanal ── */}

        <h3 className="text-base font-semibold">

          📅 2. Ritual semanal (1 acción por día, ~15-30 min total)

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Una sola cosa importante por día. No acumules todo en el domingo:

          satura.

        </p>



        <div className="mt-4 overflow-x-auto rounded-lg border border-rose-500/20">

          <table className="w-full min-w-[480px] text-sm">

            <thead className="bg-rose-500/10">

              <tr>

                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">

                  Día

                </th>

                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">

                  Pantalla

                </th>

                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">

                  Acción

                </th>

              </tr>

            </thead>

            <tbody className="divide-y divide-border bg-background/40">

              {RITUALES.semanal.map((f) => (

                <tr key={f.cuando}>

                  <td className="px-3 py-2 font-medium">{f.cuando}</td>

                  <td className="px-3 py-2">

                    {f.pantallas.map((p, i) => (

                      <span key={p.texto}>

                        {i > 0 && " + "}

                        {p.ruta ? (

                          <Link

                            href={p.ruta}

                            className="font-mono text-rose-700 dark:text-rose-300 underline-offset-4 hover:underline"

                          >

                            {p.texto}

                          </Link>

                        ) : (

                          <span className="font-mono text-rose-700 dark:text-rose-300">

                            {p.texto}

                          </span>

                        )}

                      </span>

                    ))}

                  </td>

                  <td className="px-3 py-2 text-muted-foreground">

                    <p>{f.que}</p>

                    {f.nota && <p className="mt-1.5 text-xs">{f.nota}</p>}

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>



        <hr className="my-6 border-border" />



        {/* ── 2.b. La capa de datos del ritual semanal (issue #87) ── */}

        <h3 className="text-base font-semibold">

          🗂️ 2.b. Lo que el ritual semanal ya puede escribir (la capa de datos)

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          El ritual semanal se hace en una hoja: una mañana de lunes se

          revisan metas y proyectos, se eligen tres WIGs, de ellas se eligen

          los KRs de la semana, y se elige el{" "}

          <strong className="text-foreground">inventario de tareas de la

          semana</strong> (unas diez, con su día). Desde la migration 0043, la app{" "}

          <strong className="text-foreground">ya puede representar (y

          guardar) cada una de esas decisiones</strong>, y desde el issue #88

          las recorre en la pantalla{" "}

          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

            /ritual-semanal

          </code>

          : un asistente de 5 pasos (proyectos → metas → 3 WIGs → KRs →

          tareas) con

          temporizador por paso y <strong>borrador reanudable</strong> (puedes

          parar a mitad y seguir: se guarda en tu navegador). Cada paso se

          escribe al pulsar «Guardar y continuar», así que rectificar no

          ensucia los datos.

        </p>

        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="text-rose-500">·</span>

            <span>

              <strong className="text-foreground">Proyecto: vivo / en pausa / muerto.</strong>{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                proyectos.estado

              </code>

              . Los proyectos van <strong>antes</strong> que las metas: un

              proyecto muerto arrastra sus metas y no debe competir por un

              WIG.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">·</span>

            <span>

              <strong className="text-foreground">Meta: pausa, fase y situación.</strong>{" "}

              El estado <code className="rounded bg-muted px-1.5 py-0.5 text-xs">pausada</code>{" "}

              (vuelve) es distinto de <em>archivada</em> (se cierra); la{" "}

              <strong className="text-foreground">fase</strong> sale del

              catálogo editable en{" "}

              <Link

                href="/configuracion"

                className="font-medium text-foreground underline underline-offset-4"

              >

                /configuracion

              </Link>{" "}

              (por defecto: exploración, construcción, lanzamiento,

              consolidación) y la{" "}

              <strong className="text-foreground">situación actual</strong>{" "}

              es el “Status Meta”: un texto que se escribe a mano y se guarda{" "}

              <strong>con historial</strong> ({" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                meta_situaciones

              </code>

              ), para que el valor anterior nunca se pierda. El semáforo que

              se ve en pantalla se deriva: no se guarda.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">·</span>

            <span>

              <strong className="text-foreground">Tarea: En espera ≠ Cancelada, y un

              objetivo de ~10 activas.</strong>{" "}

              Las activas son pendiente / en progreso / bloqueada.{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                en_espera

              </code>{" "}

              aparta la tarea del foco de la semana (vuelve),{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                cancelada

              </code>{" "}

              dice que no la harás. Ninguna de las dos cuenta como activa. Las{" "}

              <strong>~10 activas de la semana son un objetivo, no un tope</strong>:

              lo avisa la pantalla del ritual (issue #96) y{" "}

              <strong>la base de datos ya no lo impone</strong> (la migration

              0050 quita el trigger global de la 0043 y el tope de 3 por día

              de la 0045: ningún trigger bloquea ya activar tareas ni guardar

              las 3 del día, ni con un inventario heredado grande).

            </span>

          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">·</span>

            <span>

              <strong className="text-foreground">Bitácora semanal.</strong>{" "}

              Una fila por semana ISO (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">ritual_semanales</code>)

              con lo que se decidió: metas vivas, metas en pausa, WIGs de

              meta, KRs en foco y cuántas tareas activas quedaron. Es lo que

              permitirá comparar “la semana pasada con esta” en vez de

              fiarse de la memoria. Desde la migration 0049 esa fila guarda

              además el <strong>informe</strong> de la semana (el documento

              que se consulta en el historial y se descarga en PDF).

            </span>

          </li>

        </ul>



        <h3 className="mt-6 text-base font-semibold">

          🪜 2.c. Los 5 pasos del asistente (/ritual-semanal)

        </h3>

        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="text-rose-500">1.</span>

            <span>

              <strong className="text-foreground">Proyectos.</strong> ¿Vivo, en

              pausa o muere? + la <strong>situación</strong> de cada uno (un

              evento en la capa de Escenarios). La IA puede redactar el

              borrador, pero el texto lo escribes tú. Los proyectos van

              <strong> antes</strong> que las metas: un proyecto muerto

              arrastra las suyas.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">2.</span>

            <span>

              <strong className="text-foreground">Metas.</strong> ¿Viva, en

              pausa o muere? ¿En qué fase? ¿Bloqueada y por qué? Y la

              situación actual: el “Status Meta”, que se guarda{" "}

              <strong>con historial</strong>. El semáforo que ves es{" "}

              <strong>derivado</strong>: no se guarda, se calcula.{" "}

              <strong className="text-foreground">Qué metas aparecen:</strong>{" "}

              solo las de proyectos{" "}

              <strong className="text-foreground">vivos o en pausa</strong> (o

              las metas sueltas, sin proyecto). Las metas de un proyecto{" "}

              <strong className="text-foreground">muerto</strong> —o de un

              proyecto que ya no está disponible—{" "}

              <strong className="text-foreground">no aparecen</strong>: se

              listan aparte, una a una, con el motivo, para que sepas qué has

              dejado fuera y por qué.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">3.</span>

            <span>

              <strong className="text-foreground">Las 3 WIGs de meta.</strong>{" "}

              El orden es la prioridad (1-2-3). Con el botón «Continuar igual»

              repites las de la semana pasada en un clic. El tope de 3 lo

              impone la base de datos.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">4.</span>

            <span>

              <strong className="text-foreground">Los KRs de la semana, con

              las dos capas a la vista.</strong> ⭐ WIG del ciclo (el

              trimestre, máx 3) y 📅 foco de esta semana (máx 3, rota sola).

              La diferencia está explicada en la propia pantalla y un{" "}

              <strong>espejo</strong> los mantiene iguales por defecto. Los

              KRs cuya entrega no cae en esta semana salen deshabilitados y

              con el motivo: la base de datos los rechazaría.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">5.</span>

            <span>

              <strong className="text-foreground">Las tareas de la semana:</strong>

              el inventario que eliges aquí y{" "}

              <strong>su reparto por días</strong>. (a) El{" "}

              <strong>inventario</strong>: la lista corta de la semana. Las

              candidatas son las tareas de tus KRs en foco, las WIG de tarea y

              las críticas o urgentes —no el inventario entero—, más un

              buscador para añadir cualquier otra. Eliges el día de cada una y

              con eso la semana queda montada. Sobre cada tarea: Completar,{" "}

              <em>En espera</em> (la apartas, vuelve) o <em>Cancelada</em> (no

              la harás). Las ~10 activas son un{" "}

              <strong>objetivo, no un tope</strong>: la pantalla avisa y ya, y la

              base de datos no bloquea (issue #114; migration 0050). (b)

              La{" "}

              <strong>cobertura</strong>: de tus KRs en foco, cuáles se han

              quedado sin ninguna tarea en la semana (un KR en foco sin

              tareas es foco que no empuja nada). Se mide sobre lo que eliges

              aquí. (c) La rejilla de{" "}

              <strong>las 3 del día</strong>: de las tareas de la semana, con

              cuáles te comprometes cada día. Lo demás queda “de apoyo”. El

              tope de 3 por día lo eliges tú en la rejilla: la base de datos

              no lo impone (issue #114; migration 0050).

            </span>

          </li>

        </ul>



        <p className="mt-4 rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">

          <strong className="text-foreground">Cada semana queda guardada, y se

          puede bajar en PDF (issue #111).</strong> Lo que decides en el

          ritual se escribe en la bitácora semanal (una fila por semana ISO)

          y, con ella, el <strong>informe</strong> de esa semana: los

          proyectos que estaban{" "}

          <strong className="text-foreground">vivos</strong> con el{" "}

          <strong className="text-foreground">último contexto</strong> que

          añadiste en el ritual, las metas que decidiste trabajar (con su

          fase y su Status Meta), las <strong>3 WIGs</strong> de meta, los{" "}

          <strong className="text-foreground">KRs</strong> (marcando cuáles

          son WIG del ciclo y cuáles el foco de esa semana) y la{" "}

          <strong className="text-foreground">semana de lunes a

          domingo</strong> con las{" "}

          <strong className="text-foreground">3 tareas comprometidas</strong>{" "}

          de cada día. Se consulta en{" "}

          <Link href="/ritual-semanal/historial" className="underline underline-offset-4">

            /ritual-semanal/historial
          </Link>{" "}

          (una entrada por semana, con el detalle desplegable) y se{" "}

          <strong className="text-foreground">descarga en PDF</strong> desde{" "}

          <Link href="/ritual-semanal/informe" className="underline underline-offset-4">

            /ritual-semanal/informe
          </Link>{" "}

          (el botón «Guardar PDF» abre el diálogo de impresión del

          navegador, donde se elige «Guardar como PDF»). El informe se va

          guardando <strong className="text-foreground">a medida que

          avanzas</strong> en los pasos: no hace falta cerrar la semana para

          que quede registrada.

        </p>



        <p className="mt-4 rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">

          <strong className="text-foreground">La dirección: el ritual elige, /semana afina.</strong>{" "}

          El paso 5 es el que decide{" "}

          <strong className="text-foreground">qué tareas forman la semana y en

          qué día</strong>: se escribe en{" "}

          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">plan_semanal_tareas</code>

          .{" "}

          <Link href="/semana" className="underline underline-offset-4">

            /semana
          </Link>{" "}

          parte de ahí: mueve, arrastra y afina el reparto, y su backlog

          sigue siendo el sitio donde aparecen las tareas activas que no

          has puesto en la semana. El flujo nunca es al revés (issue #96).

        </p>



        <p className="mt-4 rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">

          <strong className="text-foreground">Días bloqueados en /semana.</strong>{" "}

          Los bloques fijos del negocio (producción, servicio, planificación,

          reunión) se muestran como tarjetas 🔒 y, en los días que están

          <strong>bloqueados</strong>, la columna no acepta tareas: el botón{" "}

          «+ Añadir tarea» queda deshabilitado y no se puede arrastrar nada

          ahí. Ahora mismo <strong>solo están bloqueados el jueves, el sábado

          y el domingo</strong>: el martes (compras) y el viernes (servicio)

          ya se pueden usar como cualquier otro día — el bloque fijo se sigue

          viendo como contexto, pero el día entero queda libre.

        </p>



        <p className="mt-4 rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">

          <strong className="text-foreground">Las 3 del día ≠ el WIG de

          tarea ≠ el plan diario.</strong> El WIG de tarea (🎯, máx 3 en toda

          la app) es la capa de <strong>ciclo</strong>: lo que importa a

          meses. El plan diario es la <strong>propuesta</strong> de la IA

          para hoy, y cambia con el estado de ánimo. Las 3 del día son tu{" "}

          <strong>compromiso</strong>: lo eliges tú el domingo y es lo que te

          sostiene. Las tres cosas se explican en la propia pantalla del

          ritual, que es donde se confunden.

        </p>



        <hr className="my-6 border-border" />



        {/* ── 2.c. La improductividad: ¿hiciste la principal? (issue #65) ── */}

        <h3 className="text-base font-semibold">

          📉 2.c. La improductividad: principal, secundarias o nada

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          El plan diario dice qué ibas a hacer hoy: la{" "}

          <strong className="text-foreground">primera tarea del plan</strong>{" "}

          es la <strong className="text-foreground">principal</strong> y las

          demás son <strong className="text-foreground">secundarias</strong>.

          La regla del producto es una sola:{" "}

          <strong className="text-foreground">

            todos los días hay que hacer aunque sea una principal

          </strong>

          . Un día en el que solo se hacen secundarias —o nada del plan— es un

          día improductivo, por mucho trabajo que se haya hecho ese día. Por

          eso el informe mide el plan, no el volumen.

        </p>

        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="text-rose-500">·</span>

            <span>

              <strong className="text-foreground">Con principal</strong>: se

              hizo la primera tarea del plan de ese día. Da igual que además

              se hicieran secundarias: la principal va primero.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">·</span>

            <span>

              <strong className="text-foreground">Solo secundarias</strong>:

              no se hizo la principal, pero sí alguna de las secundarias del

              plan. Es el día «ocupado pero sin avance»: el trabajo importa

              menos que la principal.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">·</span>

            <span>

              <strong className="text-foreground">En blanco</strong>: no se

              hizo ninguna tarea del plan.

            </span>

          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">·</span>

            <span>

              Los <strong className="text-foreground">días sin plan</strong>{" "}

              no cuentan ni en contra ni a favor: no había compromiso que

              cumplir. Si no hay plan, no hay día que juzgar.

            </span>

          </li>

        </ul>

        <p className="mt-4 rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">

          Dónde se ve: en{" "}

          <code className="rounded bg-muted px-1.5 py-0.5 text-[11px]">

            /informes

          </code>

          , bloque «Improductividad: ¿hiciste la principal?», con los cuatro

          contadores (con principal / solo secundarias / en blanco / días sin

          plan), el % de días con principal y el detalle día a día: fecha,

          estado, título de la principal y cuántas tareas se cerraron ese día.

          La lectura encaja en el ritual del{" "}

          <strong className="text-foreground">viernes</strong>: si el % de

          días con principal cae, el problema no es de esfuerzo, es de

          orden — se está empezando el día por las secundarias.

        </p>



        <hr className="my-6 border-border" />




                {/* ── 2.d. Lo que has cerrado: metas y KRs (issue #108) ── */}

        <h3 className="text-base font-semibold">

          🏁 2.d. Lo que has cerrado: metas y KRs

        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          El informe no solo mira el trabajo del día: también cuenta{" "}
          <strong className="text-foreground">lo que has cerrado</strong>. Y
          para que ese recuento diga la verdad, la fecha que usa es{" "}
          <strong className="text-foreground">la real de cierre</strong>, no
          la última modificación: si reabres y reeditás una meta que
          cerraste hace seis meses, el informe sigue diciendo que la
          cerraste hace seis meses. Las reglas de qué cuenta como cerrado
          son tres, y cada una se apoya en un dato de la base de datos (no en
          una interpretación de la app).

        </p>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">

          <li className="flex gap-2">

            <span className="text-rose-500">·</span>

            <span>

              <strong className="text-foreground">Una meta cuenta como
              cerrada</strong> cuando su estado es{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                completada
              </code>
              . La fecha la sella el propio{" "}
              <strong className="text-foreground">trigger</strong> de la base
              de datos, no la app: es el dato que no se puede mover sin
              abrir y volver a cerrar.

            </span>
          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">·</span>

            <span>

              <strong className="text-foreground">Una meta archivada se
              cuenta como RETIRADA</strong>, no como logro: archivar es decir
              «esto no lo voy a hacer». Aparece en la misma lista pero
              con su propia etiqueta, porque también es información que
              merecía verse: cuándo decidiste apartarla.

            </span>
          </li>

          <li className="flex gap-2">

            <span className="text-rose-500">·</span>

            <span>

              <strong className="text-foreground">Un KR cuenta como cerrado</strong>{" "}
              de tres maneras, y el informe dice cuál: (1) lo has marcado{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                completado
              </code>
              ; (2){" "}
              <strong className="text-foreground">tiene todas sus tareas
              hechas</strong>; (3){" "}
              <strong className="text-foreground">ha alcanzado su
              objetivo</strong> ({" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                valor_actual ≥ valor_objetivo
              </code>
              , que es lo que un OKR mide de verdad: el resultado, no las
              tareas). En la lista ves el motivo y cuántas de sus tareas
              están hechas.

            </span>
          </li>

        </ul>
        <p className="mt-4 rounded-lg border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">

          Dónde se ve: en{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
            /informes
          </code>
          , en los KPIs «Metas cerradas» y «OKRs (KRs) cerrados» y en las
          dos listas de cierres (cada una con su total histórico, para que
          un 0 en la ventana no se lea como «no has cerrado nada nunca»). El
          KPI de metas desglosa «X cerradas · Y retiradas». Es
          el resumen de la semana que se mira el{" "}
          <strong className="text-foreground">viernes</strong>: no solo qué
          hiciste cada día, sino qué cerraste.

        </p>



        <hr className="my-6 border-border" />




{/* ── 3. Ritual mensual ── */}

        <h3 className="text-base font-semibold">

          🗓️ 3. Ritual mensual (1 vez al mes, ~60-90 min)

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Reservar un bloque protegido el primer domingo del mes nuevo. No

          más de 90 min. Si se pasa, el ritual está mal dimensionado.

        </p>

                <ul className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">

          {RITUALES.mensual.map((f) => (

            <li key={f.cuando + f.que.slice(0, 24)} className="flex gap-2">

              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />

              <span>

                {f.pantallas.map((p, i) => (

                  <span key={p.texto}>

                    {i > 0 && " + "}

                    {p.ruta ? (

                      <Link

                        href={p.ruta}

                        className="font-mono text-rose-700 dark:text-rose-300 underline-offset-4 hover:underline"

                      >

                        {p.texto}

                      </Link>

                    ) : (

                      <span className="font-mono text-rose-700 dark:text-rose-300">

                        {p.texto}

                      </span>

                    )}

                  </span>

                ))}

                {f.pantallas.length > 0 && ": "}

                {f.que}

                {f.nota && (

                  <span className="mt-1 block text-xs">{f.nota}</span>

                )}

              </span>

            </li>

          ))}

        </ul>



        <hr className="my-6 border-border" />



        {/* ── 4. Hábitos recurrentes ── */}

        <h3 className="text-base font-semibold">

          🔁 4. Hábitos recurrentes (las 3 reglas que no se rompen)

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Si solo pudieras mantener 3 hábitos del sistema, que sean estos.

          Lo demás se puede recuperar; si rompes uno de estos, el sistema

          pierde coherencia.

        </p>



                <ol className="mt-3 space-y-3 text-sm">

          {HABITOS_RECURRENTES.map((h, i) => (

            <li

              key={h.titulo}

              className="flex gap-3 rounded-lg border border-rose-500/20 bg-background/40 p-4"

            >

              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-500/20 text-sm font-bold text-rose-700 dark:text-rose-300">

                {i + 1}

              </span>

              <div className="leading-relaxed">

                <strong className="text-foreground">{h.titulo}.</strong>{" "}

                <span className="text-muted-foreground">{h.cuerpo}</span>

              </div>

            </li>

          ))}

        </ol>



        <div className="mt-6 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">

          <p className="text-sm font-medium leading-relaxed text-rose-700 dark:text-rose-300">

            💡 ¿Quieres que te recuerde el ritual diario automáticamente al

            abrir la app cada mañana? Puedo añadir un mini-banner en la

            home (/) que muestre "Hoy toca: X" según el día de la semana.

          </p>

        </div>

      </section>



      {/* =====================================================================

          Complemento · El agente que conoce tu sistema

          El chat global: pregunta por tus datos reales desde cualquier

          pantalla. Explica qué ve, qué NO hace y por qué está así de

          constru ido (SPA estática → snapshot en el prompt).

         ===================================================================== */}

      <section

        id="agente-global"

        className="scroll-mt-20 rounded-2xl border-2 border-violet-500/30 bg-gradient-to-br from-violet-500/5 to-indigo-500/5 p-6 sm:p-8"

      >

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">

            Complemento · Agente global

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            💬 El agente que conoce tu sistema

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            Hay un botón flotante (abajo a la derecha, en{" "}

            <strong className="text-foreground">todas</strong> las pantallas)

            que abre un chat. No es un chatbot genérico:{" "}

            <strong className="text-foreground">

              ve el estado real de tu sistema

            </strong>{" "}

            —tus metas, sus KRs, tus proyectos, tus tareas, tu plan de hoy,

            el foco de la semana y tu Norte— y te responde con esos datos.

            Es la consulta que antes tenías que hacer abriendo cinco

            pantallas.

          </p>

        </header>



        <hr className="my-6 border-border" />



        {/* 1. Qué puede y qué no puede hacer */}

        <h3 className="text-base font-semibold">

          1. Qué hace y qué NO hace

        </h3>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">

          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm">

            <p className="font-semibold text-emerald-700 dark:text-emerald-300">

              ✅ Sí (solo lectura)

            </p>

            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">

              <li>Consultar metas, KRs, proyectos y tareas.</li>

              <li>Resumir el estado y decir qué está en riesgo.</li>

              <li>Proponer qué hacer hoy, con el plan ya generado.</li>

              <li>Enlazar las entidades que menciona (chips con enlace).</li>

            </ul>

          </div>

          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm">

            <p className="font-semibold text-amber-700 dark:text-amber-300">

              🚫 No (y no por descuido)

            </p>

            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">

              <li>No crea metas ni planes: eso es <code>/agente</code>.</li>

              <li>No completa ni reordena tareas.</li>

              <li>No inventa datos: si no está en el sistema, lo dice.</li>

            </ul>

          </div>

        </div>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

          La separación es deliberada:{" "}

          <strong className="text-foreground">

            consultar es de lectura, decidir es tuyo

          </strong>

          . Un agente que escribe sin revisión rompe la cadena de

          responsabilidad del sistema (la casa de 4 capas: proyecto → meta →

          KR → tarea). Por eso el chat no toca nada y{" "}

          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/agente</code>{" "}

          sigue siendo la puerta de entrada para{" "}

          <em>crear</em> estructura.

        </p>



        {/* 2. Las conversaciones se guardan */}

        <h3 className="mt-6 text-base font-semibold">

          2. Las conversaciones se guardan

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          Cada mensaje (tu pregunta y la respuesta) se guarda en Supabase

          (migration 0035:{" "}

          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

            agente_conversaciones

          </code>{" "}

          +{" "}

          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

            agente_mensajes

          </code>

          , con RLS propia: cada quien ve solo lo suyo). El botón{" "}

          <strong className="text-foreground">historial</strong>{" "}

          (⏱-icono en la cabecera del chat) lista las conversaciones, las

          abre y las borra. La conversación se titula sola con tu primera

          pregunta, así que no hay que ponerle nombre a mano.

        </p>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          <strong className="text-foreground">Por qué importa</strong>: una

          pregunta buena (“¿qué está en riesgo?”) reaparece cada semana. Si

          se pierde al cerrar la app, el ritual se pierde. Guardarla es lo

          que convierte el chat en una herramienta de revisión y no en un

          juguete de un día.

        </p>



        {/* 3. Lo que sabe: el manual del método */}

        <h3 className="mt-6 text-base font-semibold">

          3. Lo que sabe: el manual del método (no solo tus datos)

        </h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          No solo ve tus datos:{" "}

          <strong className="text-foreground">

            conoce el método de la app

          </strong>

          . Con cada mensaje recibe el <em>manual del sistema</em> —los 5

          pilares con sus puntos, el glosario de las 4 capas, los rituales

          (diario/semanal/mensual), las 3 reglas que no se rompen, la

          arquitectura (WIGs, GTD, Próxima Acción, los dos inboxes, los

          anti-patrones, el criterio de selección) y el índice de

          pantallas. Con eso puede:

        </p>

        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">

          <li>

            <strong className="text-foreground">Explicar el sistema</strong>:

            “¿qué es el KR de la semana?”, “¿por qué solo 3 WIGs?”, “¿qué

            hago el lunes?”.

          </li>

          <li>

            <strong className="text-foreground">

              Recomendar con tu criterio

            </strong>

            : cuando pregunta “¿qué hago hoy?”, la respuesta sale del

            ritual diario y del <em>criterio de selección</em> (riesgo

            financiero → compromiso inamovible → …), no del criterio

            genérico de la IA.

          </li>

          <li>

            <strong className="text-foreground">Citar la regla</strong> que

            aplica: “esto es el Pilar 2, KR de la semana”.

          </li>

        </ul>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

          Y lo importante:{" "}

          <strong className="text-foreground">

            el manual se construye desde los mismos datos que pintan{" "}

            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

              /docs

            </code>{" "}

            y{" "}

            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

              /metodologia

            </code>

          </strong>

          . No hay dos copias del método que se puedan desincronizar: si

          mañana cambias un pilar o un ritual, el agente lo sabe en la

          misma sesión, porque el texto sale de{" "}

          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

            src/lib/metodologia/conocimiento.ts

          </code>{" "}

          (fuente única) y las tres vistas —esta página, /metodologia y el

          prompt del agente— se actualizan a la vez.

        </p>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

          <strong className="text-foreground">

            El manual va en dos niveles, por una razón práctica:

          </strong>{" "}

          la IA tarda (es un modelo de razonamiento) y el prompt entero son

          ~55 KB. Así que las{" "}

          <strong className="text-foreground">

            preguntas de método

          </strong>{" "}

          (“¿qué es el KR de la semana?”, “¿por qué solo 3 WIGs?”) se

          llevan el manual completo y las{" "}

          <strong className="text-foreground">preguntas de datos</strong>{" "}

          (“¿qué hago hoy?”, “¿qué está en riesgo?”) se llevan el{" "}

          <em>resumen operativo</em> (mismo método, textos recortados: los

          pilares, las 4 capas, los rituales, el orden de selección y el

          índice de pantallas). La detección es por palabras clave, sin

          llamar a la IA: una llamada extra duplicaría la espera. Con eso

          el prompt baja de ~17k tokens a ~10k.

        </p>



        {/* 4. Cómo está construido (y por qué) */}

        <h3 className="mt-6 text-base font-semibold">

          4. Cómo funciona por dentro (y por qué así)

        </h3>

        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">

          <li>

            <strong className="text-foreground">Sin tool-calling.</strong>{" "}

            La app es una SPA estática (export, GitHub Pages): no hay route

            handlers ni backend donde implementar una herramienta. La única

            vía es darle a la IA el estado del sistema{" "}

            <em>dentro del prompt</em>.

          </li>

          <li>

            <strong className="text-foreground">Un snapshot, no un router.</strong>{" "}

            Antes de cada mensaje se arma un{" "}

            <em>snapshot de texto</em> con el estado real ({" "}

            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

              src/lib/agente/contexto.ts

            </code>{" "}

            ) y se manda entero. Se descartó la alternativa de “primero

            clasificar la pregunta y luego traer solo los datos

            necesarios”: duplica las llamadas a la IA y, si la

            clasificación falla, el agente responde “no tengo ese

            dato” cuando sí lo tenía. Con el snapshot completo, una sola

            llamada y cero falsos negativos.

          </li>

          <li>

            <strong className="text-foreground">

              Las referencias se validan, no se confían.

            </strong>{" "}

            Cuando el agente menciona una entidad escribe su id; el código

            lo extrae, lo contrasta con el catálogo real del snapshot y solo

            entonces lo pinta como chip con enlace. Un id inventado no llega

            a la interfaz.

          </li>

          <li>

            <strong className="text-foreground">Topes.</strong>{" "}

            Tareas, metas y KRs se recortan (300 / 60 / 8 por meta) para que

            el snapshot no crezca sin límite. Cuando hay recorte, el propio

            snapshot lo dice, para que el agente no afirme que “no hay más”.

          </li>

        </ul>



        <ul className="mt-3 grid gap-3 sm:grid-cols-2">

          <li className="rounded-lg border border-border bg-background/40 p-3 text-sm leading-relaxed text-muted-foreground">

            <strong className="text-foreground">La respuesta llega a trozos.</strong>{" "}

            El chat streamea: el texto se va escribiendo mientras la IA lo

            genera, en vez de aparecer de golpe tras un minuto de espera.

            Debajo de cada respuesta verás cuánto tardó ({" "}

            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

              tardó 32s

            </code>

            ), para distinguir si el cuello de botella es el modelo o tu

            conexión.

          </li>

          <li className="rounded-lg border border-border bg-background/40 p-3 text-sm leading-relaxed text-muted-foreground">

            <strong className="text-foreground">Si algo falla, se puede reintentar.</strong>{" "}

            El error es accionable (“no se pudo conectar…”, “pulsa

            Actualizar app…”) y hay un botón{" "}

            <strong className="text-foreground">Reintentar</strong> que no

            duplica tu pregunta en el historial.

          </li>

        </ul>



        <div className="mt-6 rounded-lg border border-violet-500/30 bg-violet-500/10 p-4 text-sm leading-relaxed text-violet-900 dark:text-violet-200">

          💡 <strong>Empieza por:</strong> “<em>¿qué está en riesgo ahora

          mismo?</em>”, “<em>resume mis metas y sus KRs</em>” o “<em>¿qué

          debería hacer hoy?</em>”. Si no tiene clave de IA configurada, el

          chat te avisa y te lleva a{" "}

          <code className="rounded bg-violet-500/20 px-1.5 py-0.5 text-xs">

            /configuracion

          </code>

          .

        </div>

      </section>



      <section className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-6">

        <h2 className="text-xl font-bold">Centro de agentes</h2>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          La pantalla <code className="rounded bg-muted px-1 py-0.5 text-xs">/agentes</code> reúne el trabajo con agentes en un lugar separado del gestor de tareas. Puedes configurar sus instrucciones y skills, conversar con un agente, asociar la conversación a un proyecto y asignar tareas existentes. Si el agente propone crear una tarea, la propuesta queda pendiente: solo se aplica cuando tú la confirmas. Así la IA ayuda a decidir y ejecutar, pero no modifica tu sistema a escondidas.

        </p>

      </section>



      {/* =====================================================================

          Ritual · La preparación nocturna

          El asistente que prepara la tarea antes de que la hagas (issue #120,
          #132). Es la parte "Rituales de uso" que ocurre mientras duermes.

         ===================================================================== */}

      <section

        id="preparacion-nocturna"

        className="scroll-mt-20 rounded-2xl border-2 border-violet-500/30 bg-gradient-to-br from-violet-500/5 to-indigo-500/5 p-6 sm:p-8"

      >

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">

            Ritual · Antes de empezar

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            🌙 La preparación nocturna

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            La app no espera a que te sientes a trabajar: cada noche, a las{" "}

            <strong className="text-foreground">00:05</strong> (hora de Madrid),

            un proceso automático <strong className="text-foreground">prepara

            las tareas que tienes bloqueadas en el calendario de ese día</strong>{" "}

            y deja el trabajo previo hecho: la investigación, los borradores, la

            tabla comparativa, el checklist. Cuando abres la tarea, ya está

            preparada.

          </p>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            La regla que lo gobierna es la del{" "}

            <strong className="text-foreground">Pilar 2</strong>:{" "}

            <em>la IA prepara, la persona decide</em>. El asistente nunca envía

            un correo, llama, paga ni modifica tu calendario. Todo eso queda

            como un paso humano, con su criterio de finalización y su tiempo

            estimado. Si falta información, la pide: no la inventa.

          </p>

        </header>

        <hr className="my-6 border-border" />

        <h3 className="text-base font-semibold">Dónde se ve</h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          En el <strong className="text-foreground">detalle de la tarea</strong>{" "}

          (el mismo modal que abres desde{" "}

          <code className="rounded bg-muted px-1 py-0.5 text-xs">/tareas</code>,{" "}

          <code className="rounded bg-muted px-1 py-0.5 text-xs">/calendario</code>{" "}

          y <code className="rounded bg-muted px-1 py-0.5 text-xs">/semana</code>),

          en el bloque <strong className="text-foreground">«Preparación

          nocturna»</strong>: el estado (lista / requiere revisión /

          bloqueada), el resumen, lo que ya está preparado, lo que te falta

          (marcable, con minutos) y los entregables completos.

        </p>

        <h3 className="mt-5 text-base font-semibold">Las tres reglas</h3>

        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">

          <li>

            <strong className="text-foreground">Solo las tareas del día, y solo

            las que has bloqueado.</strong> Si una tarea no tiene un bloque en{" "}

            <code className="rounded bg-muted px-1 py-0.5 text-xs">

              /calendario

            </code>{" "}

            para ese día, no se prepara: no se inventa trabajo que no has

           planificado.

          </li>

          <li>

            <strong className="text-foreground">No se repite trabajo.</strong>{" "}

            Si la tarea no ha cambiado desde la última preparación, se conserva

            la anterior. Si ha cambiado, se regenera, y una regeneración que

            falle <em>no</em> pisa una preparación buena: se conserva la que

            había.

          </li>

          <li>

            <strong className="text-foreground">Lo que falta también se

            escribe.</strong> Si el asistente no puede verificar algo (un

            precio, una oferta, un dato que necesita internet), lo declara y lo

            convierte en un paso humano con su motivo. La app muestra el

            estado <em>«Requiere revisión»</em> en lugar de fingir que está

            listo.

          </li>

        </ul>

        <h3 className="mt-5 text-base font-semibold">El contexto que recibe</h3>

        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">

          La preparación es tan buena como el contexto que recibe. El

          asistente lee de la tarea su título, descripción, notas, criterio de

          terminación, prioridad, esfuerzo, deadline, importe, etiquetas,

          ámbito y subtareas; y de su entorno, el proyecto, la meta (con su

          contexto y su situación actual), el área, los comentarios recientes,

          los adjuntos, tus preparaciones anteriores y tu perfil. Con esa

          materia prima el trabajo preparado es concreto; sin ella, es una

          plantilla (y por eso la app dice «requiere revisión» en vez de

          disimular).

        </p>

      </section>

      {/* =====================================================================

          Meta · Registro de cambios de esta página

          Historial manual, en orden inverso. No se borran entradas.

         ===================================================================== */}

      <section

        id="meta-changelog"

        className="scroll-mt-20 rounded-2xl border-2 border-teal-500/30 bg-gradient-to-br from-teal-500/5 to-cyan-500/5 p-6 sm:p-8"

      >

        <header>

          <div className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300">

            Meta · Registro de cambios

          </div>

          <h2 className="mt-1 text-2xl font-bold tracking-tight">

            📜 Registro de cambios de esta página

          </h2>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">

            Historial manual en orden inverso (lo más reciente arriba). Cada

            vez que se añade o modifica una sección, se anota aquí con la

            fecha. Para no perder el aprendizaje,{" "}

            <strong className="text-foreground">no se borran entradas</strong>:

            si una sección se renombra o se mueve, se anota la operación.

          </p>

        </header>



        <ul className="mt-5 space-y-3 text-sm leading-relaxed">
          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">2026-12-17</span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">Prototipo interactivo del rediseño del Plan Diario (issue #146).</strong>{" "}
              Nueva ruta <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/plan-diario/prototipo</code> para validar la jerarquía entre misión crítica y tareas complementarias. Permite cambiar la carga total, buscar y sustituir tareas, editarlas y crear otras desde el mismo contexto. Utiliza datos de ejemplo y no escribe en la base de datos; es una maqueta para recoger feedback antes de integrar el rediseño en el flujo real.
            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-12-09
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">
                Las etiquetas de cada tarea ya caben en la tarjeta del móvil.
              </strong>{" "}
              Issue #135: en{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                /tareas
              </code>{" "}
              , al adaptarse la pantalla al móvil, los chips de cada tarjeta
              (proyecto, meta, KR, estado, prioridad, tags) se salían por la
              derecha: no se ajustaban al ancho de la tarjeta. La causa era el
              mismo bug que ya se arregló en{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                /proyectos
              </code>{" "}
              (issue #45): los items flex tienen{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                min-width: auto
              </code>{" "}
              , así que el navegador les daba el ancho del texto entero y no
              podían encogerse. Ahora cada etiqueta lleva{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                max-w-full
              </code>{" "}
              +{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                min-w-0
              </code>{" "}
              y su texto se recorta con puntos suspensivos, así que ninguna
              etiqueta se sale de la tarjeta. El texto completo de cada chip
              sigue en su{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">title</code>
              . Sin cambios de datos ni de metodología.
            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-12-03
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">
                La preparación nocturna se ve en el detalle de la tarea.
              </strong>{" "}
              El asistente nocturno (issue #120) ya preparaba las tareas del
              día, pero la app no leía nada de lo que preparaba: había que
              pedirlo por SQL. Ahora el detalle de la tarea —el mismo modal de{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                /tareas
              </code>
              ,{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                /calendario
              </code>{" "}
              y{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                /semana
              </code>
              — tiene un bloque{" "}
              <strong className="text-foreground">«Preparación nocturna»</strong>:
              el estado (lista / requiere revisión / bloqueada), el resumen, lo
              que ya está preparado, lo que te falta (marcable, con minutos
              estimados) y los entregables completos. Nueva sección{" "}
              <strong className="text-foreground">«Ritual · La preparación
              nocturna»</strong> y FEATURES (fila{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                /tareas
              </code>
              ) actualizada.
            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-11-30
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">
                La semana del calendario se descarga en PDF.
              </strong>{" "}
              En{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                /calendario
              </code>{" "}
              hay un botón <strong>«PDF»</strong>: abre la vista previa del
              documento de la semana —un apartado por día (lunes a domingo)
              con los 4 bloques y lo que hay en cada uno: la tarea asignada,
              las micro-tareas del bloque de operativas o el bloque fijo del
              sistema— y el botón «Guardar PDF» usa el diálogo de imprimir
              del navegador (elija «Guardar como PDF»). Cero librerías
              externas: es el mismo truco que el informe del ritual semanal
              y el reporte de proyecto, con el CSS de impresión de{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                src/app/globals.css
              </code>{" "}
              en A4. Sirve para tener la semana en papel (o pegarla en una
              nota) sin que la app tenga que saber de PDFs. FEATURES (fila{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                /calendario
              </code>
              ) y la ayuda de la pantalla actualizadas.
            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-11-30
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">
                Martes y viernes dejan de estar bloqueados en /semana.
              </strong>{" "}
              Los bloques fijos del negocio (compras, producción, servicio,
              planificación, reunión) se marcan con{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                bloquea: true
              </code>{" "}
              y eso cerraba la columna del{" "}
              <strong>día entero</strong> en /semana: el botón «+ Añadir
              tarea» quedaba deshabilitado y no se podía arrastrar ninguna
              tarea a ese día. El martes tenía el bloque 🛒 «Compras · Sol
              de Nit» y el viernes los 🍽️ «Servicio · Sol de Nit», así que
              ambos días estaban cerrados. Ahora{" "}
              <strong>martes y viernes son días normales</strong>: se pueden
              añadir y arrastrar tareas, y el bloque fijo sigue apareciendo
              como contexto (🔒). Siguen bloqueados{" "}
              <strong>jueves, sábado y domingo</strong>. Sin migración ni
              cambios en la base de datos: el bloqueo vive en{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                src/lib/semana.ts
              </code>{" "}
              (constante{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                BLOQUES_FIJOS
              </code>
              ). Test nuevo:{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                src/lib/semana.test.mjs
              </code>
              . Actualizadas la sección del ritual semanal, la fila de{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                /semana
              </code>{" "}
              del índice de features y este registro.

            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-11-28
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">
                La base de datos ya no bloquea tus tareas (issue #114).
              </strong>{" "}
              Al activar una tarea (o al guardar el paso 5 del ritual semanal)
              salía el error «Cupo de tareas activas alcanzado (max 10s)» y
              nada se guardaba. Ese muro lo ponía un{" "}
              <strong>trigger de la base de datos</strong>, no la app:{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                trg_tareas_cupo_activas
              </code>{" "}
              (de la migration 0043) y{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                trg_ritual_tareas_dia_cap
              </code>{" "}
              (de la 0045, el de las 3 del día). Con el inventario acumulado
              (253 tareas activas) cualquier activación fallaba, aunque la
              tarea ya estuviera en tu lista. La migration 0046 ya había
              decidido que el cupo de 10 es orientativo, pero{" "}
              <strong>nunca se aplicó a la base de datos</strong>:{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                0050_sin_muros_de_tareas.sql
              </code>{" "}
              lo aplica de verdad y quita los dos triggers. Ahora{" "}
              <strong>la base de datos no decide ni avisa de nada</strong>{" "}
              sobre cuántas tareas tienes: los topes son orientación y los
              muestra la app (el contador X/10 del inventario y la rejilla de
              3 huecos de las 3 del día). Actualizadas la sección 2.c, la
              entrada del ritual semanal en el índice de features y la
              explicación del inventario en la página del método.
            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-11-28
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">
                El ritual semanal se guarda semana a semana y se descarga en
                PDF (issue #111).
              </strong>{" "}
              La bitácora (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">ritual_semanales</code>)
              solo guardaba{" "}
              <strong className="text-foreground">identificadores</strong> (metas
              vivas, WIGs, KRs en foco): con eso no se podía consultar una
              semana pasada ni bajar un PDF de la semana. Ahora, cada semana
              que haces el ritual queda registrada con su{" "}
              <strong className="text-foreground">informe</strong> (una
              columna <code className="rounded bg-muted px-1.5 py-0.5 text-xs">informe</code>{" "}
              en JSON, migration 0049) y hay dos pantallas nuevas:{" "}
              <Link href="/ritual-semanal/historial" className="underline underline-offset-4">
                /ritual-semanal/historial
              </Link>{" "}
              (una tarjeta por semana, con la cabecera, los recuentos y el
              detalle desplegable) y{" "}
              <Link href="/ritual-semanal/informe" className="underline underline-offset-4">
                /ritual-semanal/informe
              </Link>{" "}
              (el documento para{" "}
              <strong className="text-foreground">descargar en PDF</strong>:
              los proyectos vivos con el último contexto del ritual, las
              metas que se trabajaban, las 3 WIGs, los KRs y la semana de
              lunes a domingo con las 3 tareas de cada día). El informe se
              guarda <strong className="text-foreground">a medida que
              avanzas</strong> en los pasos, así que no hace falta cerrar la
              semana para que quede registrada. Si una semana se guardó{" "}
              <strong className="text-foreground">sin informe</strong> (o la
              base de datos todavía no tiene la migration 0049), el
              historial{" "}
              <strong className="text-foreground">no la deja en blanco</strong>:
              la reconstruye con los ids de la bitácora y los nombres de
              ahora, y avisa de que está reconstruida.
            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-11-28
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">
                El informe cuenta de verdad las metas y los KRs cerrados
                (issue #108).
              </strong>{" "}
              El informe <strong className="text-foreground">no contaba los
              KRs cerrados</strong>: la lectura de KRs no traía{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">updated_at</code>{" "}
              y el filtro por fecha no tenía con qué trabajar, así que el KPI
              «OKRs (KRs) cerrados» y su lista salían siempre a 0. Además,
              la fecha de cierre salía de{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">updated_at</code>{" "}
              (un proxy que se movía con cualquier edición posterior) y las
              metas <strong className="text-foreground">archivadas</strong>{" "}
              se mezclaban con las activas. Arreglo: (1) las{" "}
              <strong className="text-foreground">reglas de qué cuenta como
              cierre</strong> (una meta{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">completada</code>{" "}
              es un logro, una{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">archivada</code>{" "}
              es una retirada y se cuenta aparte; un KR cuenta si lo marcaste{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">completado</code>
              , si tiene{" "}
              <strong className="text-foreground">todas sus tareas hechas</strong>{" "}
              o si{" "}
              <strong className="text-foreground">alcanzó su objetivo</strong>
              ), cada una con su motivo visible; (2) nueva
              migration{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                0048_kr_fecha_cierre.sql
              </code>{" "}
              con{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                resultados_periodo.fecha_cierre
              </code>{" "}
              y su trigger (el equivalente de{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                metas.fecha_cierre
              </code>
              ), con degradación si la BD va por detrás (lee sin la columna y
              avisa); (2) la lógica de conteo vive en{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                src/lib/informes/cierres.ts
              </code>{" "}
              (módulo puro, con su test): metas y KRs cerrados por su fecha
              REAL de cierre, metas archivadas fuera de los recuentos y el
              ratio de tareas hechas de cada KR en la lista; (3) nueva
              sección 2.d de esta página («Lo que has cerrado: metas y KRs»)
              y FEATURES (fila /informes) actualizados. No cambia la
              metodología ni cómo se marca algo como cerrado: eso sigue
              siendo decisión tuya.
            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-11-27
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">
                La improductividad, contabilizada (issue #65).
              </strong>{" "}
              Nuevo bloque en{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/informes</code>:{" "}
              <strong className="text-foreground">
                «Improductividad: ¿hiciste la principal?»
              </strong>
              . La regla del producto —«siempre hay que hacer aunque sea una
              principal»— se mide contra el plan de cada día: la{" "}
              <strong className="text-foreground">primera tarea del plan</strong>{" "}
              es la principal y las demás son secundarias. Cada día con plan
              queda en uno de tres estados:{" "}
              <strong className="text-foreground">Con principal</strong> (se
              hizo la primera),{" "}
              <strong className="text-foreground">Solo secundarias</strong> (no
              se hizo la principal, pero sí alguna secundaria) o{" "}
              <strong className="text-foreground">En blanco</strong> (nada del
              plan). Arriba, cuatro contadores (con principal / solo
              secundarias / en blanco / días sin plan) y el % de días con
              principal; abajo, el detalle día a día con la fecha, el estado,
              el título de la principal y cuántas tareas se cerraron ese día
              (para ver el día «ocupado pero sin avance»). Los días SIN plan
              no cuentan: no había compromiso que cumplir. Sin migración: se
              leen{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">planes_diarios</code>{" "}
              y{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">plan_diario_tareas</code>
              , y si un día tiene varias generaciones del plan cuenta la
              última. La lógica vive en{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                src/lib/informes/improductividad.ts
              </code>{" "}
              (módulo puro, con su test). Nueva sección 2.c de esta página
              («La improductividad: principal, secundarias o nada») y FEATURES
              (fila /informes) y el ritual del viernes actualizados.
            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-11-26
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">
                Orden de ejecución en los tres niveles (issue #105).
              </strong>{" "}
              Nuevo punto del Pilar 2:{" "}
              <strong className="text-foreground">
                “El orden de ejecución: primero esto, después esto”
              </strong>
              . Antes el orden era implícito: las metas de un proyecto se veían
              por código, los KRs tenían un <code className="rounded bg-muted px-1.5 py-0.5 text-xs">orden</code>{" "}
              que nadie editaba y las tareas de un KR salían por fecha de
              creación. Ahora el orden es MANUAL y explícito en los cuatro
              niveles (proyecto → meta → KR → tarea → subtarea): en{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/proyectos</code>{" "}
              las metas de cada proyecto se reordenan arrastrándolas o con los
              botones ▲▼ (el número de posición se ve a la vista); en{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/detalle</code>{" "}
              los KRs de la meta y las tareas de cada KR; y las subtareas se
              ordenan en el editor de la tarea (también en el alta, que antes
              no dejaba moverlas). El planificador diario y la priorización
              RESPETAN ese orden: a igualdad de prioridad y deadline, va
              antes la tarea que va antes en él. Las metas sueltas (sin
              proyecto) no tienen orden, por decisión propia. Migration{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">0047</code>{" "}
              (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">metas.orden_ejecucion</code>,{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tareas.orden_ejecucion</code>). FEATURES
              actualizadas (filas /proyectos, /metas/detalle, /tareas,
              /plan-diario y /pipeline) y nota en /metodologia.
            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-11-26
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">
                Dentro de una meta, una tarea se abre con un clic (issue #99).
              </strong>{" "}
              En /metas/detalle, las tareas de cada KR eran texto plano: solo
              se podían marcar como hechas. Para ver o cambiar su
              descripción, su prioridad, su fecha o sus subtareas había que
              ir a /tareas y buscarlas allí. Ahora el título de cada tarea es
              un botón que abre su{" "}
              <strong className="text-foreground">detalle</strong> (el mismo
              modal de edición que en /tareas, con el mismo orden y el mismo
              filtrado por proyecto), y al guardar se recarga la meta. Sin
              migración: solo cambia lo que se ve. FEATURES (fila
              /metas/detalle) y la lista “Aplicación en la app” del Pilar 2
              actualizadas.
            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-11-26
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">
                En /tareas solo sale el panel de WIGs de TAREAS (issue #95).
              </strong>{" "}
              Arriba de la tabla de tareas se apilaban los tres paneles de
              foco (WIGs de META en violeta, “KRs en foco — esta semana” en
              celeste y WIGs de TAREAS en fucsia). Los dos primeros ya se
              ven en las pantallas donde se eligen: /metas, /krs, /semana y
              la home. En /tareas quedaban solo de decoración y empujaban
              hacia abajo la lista que es lo que se va a usar. Ahora, en esa
              pantalla,{" "}
              <strong className="text-foreground">
                el único panel de arriba es “WIGs — Tareas foco (máx 3)”
              </strong>
              : la capa de ejecución, la de las 3 tareas concretas a las
              que dedicas energía disproportionate ahora. Sin migración:
              solo cambia lo que se ve. FEATURES (filas /tareas, /metas y
              /krs), la sección “Dónde se ven y cómo se marcan en la app”
              del Pilar 2 y la lista “Aplicación en la app” actualizadas.
            </span>
          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-26
            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Las tareas de un KR ya no desaparecen de la lista (issue #98).

              </strong>{" "}

              Las tareas que viven dentro de un KR se veían en la tarjeta del

              KR (en /metas/detalle) pero no se encontraban en la lista de

              tareas: el filtro por defecto de /tareas es «Activas», y las

              completadas de un KR quedaban fuera —8 KRs tenían TODAS sus

              tareas completadas, así que en la lista no se veía ninguna—.

              Además el chip 🪟 de cada fila era un texto muerto: no había

              forma de llegar de la tarea a sus hermanas de KR. Ahora: (a) el

              chip 🪟 es un enlace a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/tareas?kr=&lt;id&gt;</code>{" "}

              y cada KR de /metas/detalle tiene su «ver en /tareas»; (b) hay

              un desplegable que filtra la lista por KR, y al filtrar por un

              KR se ven{" "}

              <strong className="text-foreground">TODOS sus estados</strong>{" "}

              (la vista del KR enseña también las completadas, y la lista

              tiene que enseñar lo mismo); (c) si el filtro activo esconde

              tareas, un aviso ámbar dice cuántas esconde y cuántas están

              dentro de un KR, con un botón para verlas. El filtro de la

              tabla se ha extraído a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/tareas/filtros.ts</code>{" "}

              (función pura, con test) para que la lista y el contador de

              «cuántas me faltan» usen{" "}

              <strong className="text-foreground">la misma regla</strong>. Sin

              migración: solo cambia lo que se ve. FEATURES (filas /tareas y

              /metas/detalle), la sección “Aplicación en la app” del Pilar 2,

              /metodologia y el HelpDrawer de /tareas actualizados.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-26
            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El paso 2 del ritual semanal solo te enseña las metas que

                compiten.
              </strong>{" "}

              El filtro ya existía, pero era invisible: el paso 1 marcaba un

              proyecto como muerto y el paso 2 solo decía{" "}

              <em>“N meta(s) están en proyectos que has marcado como muertos”</em>

              , sin decir cuáles. Y la frase mentía cuando el proyecto ya no

              estaba en la lista (archivado o borrado): esas metas se

              contaban como de proyectos muertos. Ahora: (a) el aviso{" "}

              <strong className="text-foreground">lista una a una las metas que

              no aparecen</strong> y el motivo (proyecto muerto en este ritual

              o proyecto no disponible); (b) las metas de un proyecto{" "}

              <strong className="text-foreground">en pausa</strong> se siguen

              revisando —pausa no es muerte: la meta puede volver— pero se

              marcan con el nombre del proyecto; (c) la regla de qué entra y

              qué no vive en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                src/lib/ritual/metasVisibles.ts

              </code>{" "}

              con su test. Sin migración: solo cambia lo que se ve. FEATURES y

              la sección 2.c de esta página actualizadas.

            </span>

          </li>


          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-26
            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El paso 5 del ritual semanal elige el inventario de la semana

                (y /semana lo afina).
              </strong>{" "}

              Issue #96: el paso 5 volcaba el inventario entero (unas 230

              tareas) para “elegir 10”, y las dos capas que vienen después

              (cobertura y 3 del día) se medían sobre lo que ya estaba

              repartido en /semana: el ritual asumía que venías *de* /semana.

              Ahora el{" "}

              <strong className="text-foreground">ritual elige la semana</strong>{" "}

              y /semana la afina. (a) Las{" "}

              <strong className="text-foreground">candidatas</strong> son las

              tareas de tus KRs en foco, las WIG de tarea y las críticas o

              urgentes —no las 230—, más un buscador para añadir cualquier

              otra; eliges el día de cada una y la semana queda repartida

              (se escribe en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">plan_semanal_tareas</code>).

              (b) La{" "}

              <strong className="text-foreground">cobertura</strong> se mide

              sobre lo elegido aquí, no sobre /semana. (c) Las{" "}

              <strong className="text-foreground">3 del día</strong> se eligen

              entre las tareas de la semana. Y las ~10 activas son un{" "}

              <strong className="text-foreground">objetivo, no un tope</strong>:{" "}

              la nueva migration{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">0046_cupo_tareas_orientativo.sql</code>{" "}

              quita el trigger global de la 0043, que además bloqueaba activar

              cualquier tarea con un inventario heredado grande. Sin tablas

              nuevas: el conjunto de la semana es{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">plan_semanal_tareas</code>

              . FEATURES y la sección 2.c de esta página actualizadas.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-26

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Nueva pantalla: /dias-malos, el protocolo de emergencia.

              </strong>{" "}

              Issue #86: hay días en los que no se hace nada y lo peligroso no

              es el día, sino la espiral de culpa. Ahora existe{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /dias-malos

              </code>{" "}

              con los 6 pasos del protocolo de recuperación (① interrumpe el

              ciclo · ② muévete · ③ reduce el trabajo · ④ empieza · ⑤ continúa

              si puedes · ⑥ recupera el día) y un checklist de HOY que se

              guarda en el navegador y se reinicia cada día: no se escribe

              nada en la base de datos, porque un plan de emergencia no es un

              dato del sistema. Cierra con «hay días en los que tu objetivo

              será simplemente romper la inactividad: eso también cuenta» y con

              la advertencia de que, si esta dificultad para empezar sigue

              afectando de forma importante a tu vida, merece la pena

              abordarla profesionalmente: no se asume que todo sea

              disciplina. Nueva sección “Complemento · Plan de emergencia” en

              esta misma página, fila nueva en el índice de features y una

              entrada en la chuleta del ritual diario (“cuando el día va

              mal”).

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-26

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El Estatus tiene REVISIÓN DIARIA: 9 afirmaciones + la mejora de

                mañana.

              </strong>{" "}

              Issue #85: el Estatus tenía hábitos, auditoría 20/80 y cierre

              cognitivo, pero no el checklist de cierre de día. Ahora, en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /estatus/nuevo

              </code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /estatus/editar

              </code>{" "}

              hay una sección “Revisión diaria” con 9 afirmaciones de sí / no

              / sin responder (Trabajo: he avanzado en mi tarea principal · he

              evitado abrir nuevos proyectos · he cerrado el trabajo a una

              hora razonable. Atención: he evitado el consumo automático del

              móvil · he trabajado sin interrupciones importantes. Vida

              personal: he dedicado tiempo de calidad a mi familia · he leído

              al menos 30 minutos · he caminado o hecho ejercicio · he tenido

              un momento de descanso real) y el campo “Una cosa que quiero

              mejorar mañana”. En{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /estatus/ver

              </code>{" "}

              se lee con el recuento (X de Y cumplidas) y los pendientes. Cada

              afirmación es una columna propia (migration 0044): “sin

              responder” (null) NO es “no lo hice” (false), porque el dato

              ausente y el incumplimiento son cosas distintas. La chuleta

              del ritual diario (final del día) y el cajón de ayuda de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /estatus

              </code>{" "}

              lo cuentan.
            </span>
          </li>
          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">
            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">
              2026-11-26
            </span>
            <span className="text-muted-foreground">
              <strong className="text-foreground">


                El ritual semanal tiene paso 5: las tareas (inventario,

                cobertura y las 3 del día).

              </strong>{" "}

              Issue #89: el ritual decidía QUÉ (proyectos, metas, WIGs, KRs)

              pero no llegaba a las tareas. Ahora el asistente tiene un{" "}

              <strong className="text-foreground">quinto paso</strong> con

              tres cosas: (a) el{" "}

              <strong className="text-foreground">inventario</strong> —

              Completar,{" "}

              <em>En espera</em> o <em>Cancelada</em>, con el contador de

              activas (X/10); el cupo lo impone un trigger de la base de

              datos (migration 0043), así que la pantalla solo informa y no

              puede mentir; (b) la{" "}

              <strong className="text-foreground">cobertura</strong> — de tus

              KRs en foco, cuáles se quedan sin ninguna tarea esta semana (un

              KR en foco sin tareas es foco que no empuja nada); el mismo

              aviso aparece en /semana; (c){" "}

              <strong className="text-foreground">las 3 del día</strong> —

              rejilla de 7 días × 3 huecos con las tareas ya repartidas en

              /semana: eliges con cuáles te comprometes y el resto queda “de

              apoyo”. Se guardan en la tabla nueva{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                ritual_tareas_dia

              </code>{" "}

              (migration 0045, con el tope de 3 por día impuesto por trigger)

              y se ven en /plan-diario como “Las 3 de hoy”. La diferencia con

              las otras dos capas (WIG de tarea = ciclo · plan diario =

              propuesta de la IA) está explicada en la propia pantalla, que es

              donde se confunden. La sección 2.c de esta página pasa a

              documentar los 5 pasos y la chuleta del ritual semanal (lunes)

              se actualiza.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-26

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El ritual semanal ya es una pantalla: /ritual-semanal.

              </strong>{" "}

              Issue #88: la capa de datos (#87) ya existía, pero las decisiones

              se tomaban fuera de la app. Ahora hay un asistente de 4 pasos:{" "}

              <strong className="text-foreground">proyectos → metas → 3 WIGs

              → KRs</strong>. Los proyectos van primero (estructura antes que

              foco); en el paso 2 la situación de cada meta es el “Status

              Meta” y se guarda con historial; en el paso 3 las 3 WIGs se

              eligen con orden = prioridad y con «Continuar igual» (pueden

              ser las mismas que la semana pasada); en el paso 4 los KRs

              muestran las DOS capas (⭐ WIG del ciclo y 📅 foco semanal) con

              la diferencia explicada y un espejo que las mantiene iguales

              por defecto (los KRs fuera de ventana salen deshabilitados con

              el motivo). El borrador se guarda en el navegador (se puede

              parar y seguir) y cada paso se escribe al pulsar «Guardar y

              continuar», nada antes. La IA solo redacta borradores de

              situación: proponer no es decidir. FEATURES incluye la nueva

              pantalla, el ritual semanal aparece en la chuleta de la sección

              “Cuándo usar cada pantalla” y se documentan los 4 pasos en la

              sección 2.c. El paso 5 (inventario de tareas con cupo de 10 y

              las 3 del día) es el issue #89.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-26

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El ritual semanal ya tiene dónde escribir (la capa de datos).

              </strong>{" "}

              Issue #87: el modelo solo/contemplaba el flujo de ejecución

              (hacer, descartar, archivar), así que el ritual semanal se

              hacía fuera de la app. La migration 0043 amplía el modelo:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                metas.estado

              </code>{" "}

              admite <em>pausada</em> (vuelve; no es archivar),{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                metas.fase

              </code>{" "}

              guarda la fase (catálogo editable en /configuracion) y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                metas.situacion_actual

              </code>{" "}

              —el “Status Meta”— se guarda{" "}

              <strong className="text-foreground">con historial</strong>{" "}

              en la tabla nueva <code className="rounded bg-muted px-1.5 py-0.5 text-xs">meta_situaciones</code>{" "}

              (el valor anterior nunca se pierde).{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                proyectos.estado

              </code>{" "}

              añade vivo/pausado/muerto (los proyectos van antes que las metas

              en el ritual).{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                tareas.estado

              </code>{" "}

              admite <em>en_espera</em> y <em>cancelada</em> (apartar ≠

              matar) y el <strong className="text-foreground">cupo de 10

              tareas activas lo impone un trigger de la BD</strong>, no la

              interfaz: ningún cliente ni ETL puede saltárselo. Se añade{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                ritual_semanales

              </code>{" "}

              (bitácora: una fila por semana ISO) y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                config_listas

              </code>{" "}

              (catálogos editables). Nueva sección “2.b. Lo que el ritual

              semanal ya puede escribir”, tres entradas nuevas en el

              glosario (pausa, Status Meta, En espera ≠ Cancelada) y la

              fila de /configuracion actualizada. La pantalla{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /ritual-semanal

              </code>{" "}

              que recorre el ritual en 4 pasos llega en los issues #88 y #89.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-26

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Nueva sección: el Marco Personal de Vida vive en /norte.

              </strong>{" "}

              Issue #83: la página{" "}

              <Link

                href="/norte"

                className="font-mono text-slate-700 dark:text-slate-300 underline-offset-4 hover:underline"

              >

                /norte

              </Link>{" "}

              abre con un{" "}

              <strong className="text-foreground">

                cuadro recordatorio de lectura

              </strong>{" "}

              (diaria 2 min · semanal 15 min · mensual 30 min · trimestral 45

              min · y antes de aceptar un compromiso) y debajo, el{" "}

              <strong className="text-foreground">

                Marco Personal de Vida

              </strong>

              : 10 secciones numeradas con los límites no negociables, las 8

              preguntas para decidir, las señales de alerta y el compromiso de

              90 días. El botón «Marcar lectura de hoy» guarda solo la fecha

              en el navegador (localStorage, sin base de datos). Texto en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                src/lib/norte/marcoPersonal.ts

              </code>

              , render en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                src/app/norte/MarcoPersonal.tsx

              </code>

              .



            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-24

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El contador del plan del día ya no puede quedar descuadrado.

              </strong>{" "}

              Issue #23: al cerrar una tarea se escribían{" "}

              <strong className="text-foreground">dos filas</strong> —el

              estado de la tarea ({""}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tareas.estado</code>

              ) y su casilla en el plan ({" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                plan_diario_tareas.hecho

              </code>

              )— en dos operaciones sueltas, sin transacción. Si la segunda

              fallaba (un corte de red justo después de la primera), la tarea

              quedaba tachada pero el contador del día seguía marcando la

              tarea como pendiente, y el histórico del plan mostraba un

              progreso que no correspondía con lo hecho (el mismo síntoma que

              se corrigió en el issue #6, pero por la vía del fallo de red).

              Ahora la nueva RPC{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                marcar_tarea_y_plan

              </code>{" "}

              (migration{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                0042_progreso_plan_atomico.sql

              </code>

              ) hace las dos escrituras{" "}

              <strong className="text-foreground">

                en la misma transacción de Postgres

              </strong>

              : o van las dos, o no va ninguna. Y como red de seguridad,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                reconciliar_plan_diario

              </code>{" "}

              alinea el plan con el estado real de las tareas cada vez que se

              lee (hoy, el detalle del plan y el histórico), por si algún

              dato antiguo quedó a medias. FEATURES actualizadas (filas{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /plan-diario/detalle

              </code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /plan-diario/historico

              </code>

              ) y la nota del ritual diario. Sin cambios de modelo ni de

              metodología: es un bug de consistencia, no una regla nueva.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-violet-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-violet-700 dark:text-violet-300 sm:text-sm">

              2026-11-24

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Al completar una tarea WIG, sale del panel de foco y libera

                su plaza.

              </strong>{" "}

              Issue #80: una tarea marcada como WIG (🎯) que luego marcabas

              como HECHA se quedaba en el panel{" "}

              <strong className="text-foreground">

                “WIGs — Tareas foco (máx 3)”

              </strong>{" "}

              (y en “Tareas Enormemente Importantes” de la home), tachada

              pero{" "}

              <strong className="text-foreground">ocupando una de las 3

              plazas</strong>

              : la RPC{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">toggle_tarea_wig</code>{" "}

              contaba{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">es_wig = true</code>{" "}

              sin mirar el estado, así que con 3 WIGs marcadas y una

              completada el contador decía 3/3 y no podías ascender otra

              tarea a WIG.{" "}

              <strong className="text-foreground">Ahora el foco es para lo

              que está vivo</strong>

              : al completar (o archivar) una tarea WIG, sale del panel y

              libera su plaza, y ya puedes promover la siguiente. La regla

              la pone la{" "}

              <strong className="text-foreground">base de datos</strong>{" "}

              con un trigger{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">BEFORE UPDATE</code>{" "}

              sobre{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">public.tareas</code>{" "}

              (migration 0041), no la app: así vale por todos los caminos que

              cierran una tarea (marcarla hecha, editarla, archivarla o

              archivar el proyecto entero). La migration también hace

              <em>backfill</em>: las tareas que ya estaban completadas y

              quedaban como WIG también salen. Reabrir una tarea{" "}

              <strong className="text-foreground">no</strong> la devuelve al

              panel: el foco se elige de nuevo a mano. FEATURES actualizada

              (filas{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/tareas</code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/</code>

              ), la sección “Aplicación en la app” del Pilar 2, un punto

              nuevo en la §3 de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metodologia</code>{" "}

              (“El foco solo cuenta lo que está vivo”) y este registro.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-violet-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-violet-700 dark:text-violet-300 sm:text-sm">

              2026-11-23

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Cada pantalla tiene su propio título en la pestaña.

              </strong>{" "}

              Issue #27: el layout raíz fijaba{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">metadata.title</code>{" "}

              con el valor estático{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">fooday·productivity</code>

              , así que las 37 rutas compartían el mismo título: las pestañas del

              navegador, el historial, los marcadores y el anuncio del lector

              de pantalla decían todos lo mismo. Ahora cada ruta define

              su título (un <code className="rounded bg-muted px-1 py-0.5 text-xs">layout.tsx</code>{" "}

              con <code className="rounded bg-muted px-1 py-0.5 text-xs">metadata</code>)

              y el layout raíz añade la marca con la plantilla{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">%s · fooday</code>.

              Título de ejemplo: <code className="rounded bg-muted px-1 py-0.5 text-xs">Tareas · fooday</code>,{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">Detalle de la meta · fooday</code>.{" "}

              También cada ruta lleva su propia descripción (el texto que

              leen los buscadores y los lectores de pantalla).

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-violet-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-violet-700 dark:text-violet-300 sm:text-sm">

              2026-11-23

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Crear y editar una tarea: los dos formularios igual — primero

                qué es, después dónde encaja — y la IA solo cuando la pides.

              </strong>{" "}

              Issue #75: el modal{" "}

              <strong className="text-foreground">“Nueva tarea”</strong>{" "}

              tenía los paneles en un orden que no ayudaba a pensar: la meta

              y el KR (lo más difícil de encajar) salían{" "}

              <em>antes</em> que el proyecto, y las subtareas y los adjuntos

              quedaban al final, medio escondidos. Y al pulsar{" "}

              <strong className="text-foreground">“Crear tarea”</strong> la IA

              se colaba sola: si no habías desglosado las subtareas, te las

              generaba al guardar (y te escribía el criterio de terminación),

              sin que hubieras pedido nada.{" "}

              <strong className="text-foreground">Ahora:</strong> (1) el

              orden es{" "}

              <strong className="text-foreground">

                título → descripción → 🎯 criterio de terminación → prioridad,

                estado, capa… → ámbito y tags → proyecto y recurrencia → meta y

                resultado clave → subtareas (desglose) → 📎 adjuntos

              </strong>

              ; (2){" "}

              <strong className="text-foreground">

                las metas se filtran por el proyecto elegido

              </strong>{" "}

              (si no hay proyecto, se ven todas, como antes): primero eliges

              la casa y solo te enseñan sus habitaciones; y (3){" "}

              <strong className="text-foreground">

                la IA ya no actúa por su cuenta

              </strong>

              : el desglose y el criterio de terminación se generan solo si

              pulsas su botón (que está{" "}

              <em>siempre visible</em>, no se esconde), de modo que{" "}

              <strong className="text-foreground">

                se puede crear una tarea entera sin IA

              </strong>

              . Y como los dos formularios hacen lo mismo,{" "}

              <strong className="text-foreground">

                editar una tarea que ya está en la tabla se ve igual que

                crearla

              </strong>

              : el modal{" "}

              <strong className="text-foreground">“Editar tarea”</strong>{" "}

              tenía el orden viejo y el proyecto bloqueado (readonly) cuando

              había meta; ahora el proyecto es el ancla, editable, y filtra

              las metas igual que en el alta. Sin migración y sin tocar la

              base de datos: el cambio es de orden, de filtrado y de cuándo se

              llama al modelo. FEATURES actualizada (fila{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/tareas</code>

              ), la sección “Aplicación en la app” de los pilares 2 y 4, el

              HelpDrawer de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/tareas</code>{" "}

              y este registro.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-violet-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-violet-700 dark:text-violet-300 sm:text-sm">

              2026-11-23

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El plan diario deja de ser de solo lectura.

              </strong>{" "}

              Issue #73: el plan del día se generaba y a partir de ahí no se

              podía tocar. La IA decidía cuántos bloques activaba según tu

              estado (🔴 → 1, 🟡 → 2-3, 🟢 → 3-4) y los bloques que dejaba

              fuera no tenían ninguna forma de activarse; la tarea que

              proponía solo se podía renombrar; y durante el día no había

              dónde meter una tarea nueva o una que ya tenías a medio hacer.{" "}

              <strong className="text-foreground">Ahora el plan es tuyo:</strong>{" "}

              (1) se pueden{" "}

              <strong className="text-foreground">añadir tareas</strong> a

              cualquier bloque —una nueva (se crea en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tareas</code>{" "}

              si ese título no existía) o{" "}

              <strong className="text-foreground">

                una de tus tareas pendientes

              </strong>{" "}

              con buscador—; (2) se pueden{" "}

              <strong className="text-foreground">activar los bloques</strong>{" "}

              desactivados; (3) la tarea propuesta se puede{" "}

              <strong className="text-foreground">

                renombrar, cambiar de tipo (profunda/rápida), sustituir por

                otra, mover de bloque, marcar como hecha o quitar del plan

              </strong>{" "}

              (quitar la del plan NO borra la tarea de tu base de datos); (4)

              un bloque puede llevar{" "}

              <strong className="text-foreground">varias tareas</strong>, y no

              hace falta regenerar el plan: si ya hay uno de hoy, la pantalla

              lo abre para seguir con él. Además el plan generado{" "}

              <strong className="text-foreground">avisa de que está guardado</strong>{" "}

              y enlaza a su ficha y al histórico, y el{" "}

              <strong className="text-foreground">quick-add va en columna</strong>{" "}

              en el móvil (antes el campo se comía el ancho y el botón

              quedaba aplastado). Y el{" "}

              <strong className="text-foreground">histórico</strong>{" "}

              arreglado: el selector de rango (7/30/90/365/todo){" "}

              <strong className="text-foreground">no recargaba</strong> —pulsarlo

              no cambiaba los datos— y la lectura psicológica y la reflexión

              salían siempre vacías porque no se pedían esas columnas. Además

              el guardado es ahora atómico: si fallan las filas del plan no

              queda una cabecera a medias en el histórico, y la generación

              reintenta si el número de generación está ocupado. Sin

              migración (la tabla ya admitía varias filas por bloque). FEATURES

              actualizadas (filas{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/plan-diario</code>

              ,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /plan-diario/detalle

              </code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /plan-diario/historico

              </code>

              ), la nota del ritual diario y el HelpDrawer de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/plan-diario</code>

              .

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-violet-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-violet-700 dark:text-violet-300 sm:text-sm">

              2026-11-20

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Nuevo centro de mando /agentes.</strong>{" "}

              Issue #66 añade una página nueva, separada de <code className="rounded bg-muted px-1 py-0.5 text-xs">/agente</code> y del chat global, para configurar agentes y skills compartidas, conversar con participantes, asociar el contexto a un proyecto, asignar tareas existentes y revisar propuestas. La regla es explícita: <strong className="text-foreground">ningún agente escribe de forma autónoma</strong>; una propuesta de tarea queda pendiente hasta que la persona la confirma. La nueva migration <code className="rounded bg-muted px-1 py-0.5 text-xs">0040_agentes_mvp.sql</code> añade las entidades propias del MVP con RLS por propietario e integridad entre relaciones. FEATURES incluye la nueva pantalla y este registro se actualiza en la misma sesión.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-14

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Los KRs tienen un nombre único y dicen en qué eje temporal

                viven.

              </strong>{" "}

              Issue #59: la capa de{" "}

              <strong className="text-foreground">

                KRs en foco de la semana

              </strong>{" "}

              (celeste) se llamaba{" "}

              <em>“KR’s Enormemente Importantes”</em> en la home, en /tareas

              y en /krs, y{" "}

              <em>“KRs en foco — esta semana (máx 3)”</em> en /semana: dos

              nombres para la misma capa. Peor: en /krs conviven los dos

              paneles de KR (el celeste de la semana y el violeta{" "}

              <em>“WIGs — KRs del ciclo (máx 3)”</em>), y “Enormemente

              Importantes” —que es la marca de las capas 4DX— hacía pensar que

              eran la misma cosa. Ahora: (1) el foco semanal se llama{" "}

              <strong className="text-foreground">

                “KRs en foco — esta semana (máx 3)”

              </strong>{" "}

              <strong className="text-foreground">

                igual en las cuatro páginas

              </strong>{" "}

              (home, /tareas, /krs y /semana) y (2) el WIG de KR del ciclo

              conserva su rótulo,{" "}

              <em>“WIGs — KRs del ciclo (máx 3)”</em>: cada capa dice en qué

              eje vive y “Enormemente Importantes” queda para las capas de

              meta y de tarea. Sin tocar lógica, modelo de datos ni

              migraciones: los caps siguen siendo los que impone la BD (

              <code className="rounded bg-muted px-1 py-0.5 text-xs">

                toggle_kr_wig

              </code>

              ,{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">

                toggle_kr_foco_semanal

              </code>

              ). FEATURES (filas{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/</code>,{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/tareas</code>

              ,{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/krs</code>

              ), la sección “Aplicación en la app” del Pilar 2,{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">

                /metodologia

              </code>{" "}

              §3 y §5, el HelpDrawer de{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/</code> y{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/krs</code>{" "}

              y este changelog actualizados en la misma sesión.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-14

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                /informes: por dónde va el trabajo (ámbito y área).

              </strong>{" "}

              Issue #51: dos secciones nuevas en{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/informes</code>{" "}

              que contestan la pregunta que el resto de la pantalla no hacía:{" "}

              <strong className="text-foreground">

                en qué se ha ido el trabajo

              </strong>

              . (1){" "}

              <strong className="text-foreground">“Por ámbito”</strong>:{" "}

              profesional / personal / sin clasificar, con nº y %; (2){" "}

              <strong className="text-foreground">

                “Por área de responsabilidad”

              </strong>

              : cada área con su color, nº y % (las tareas sin área van a “Sin

              área”). Ambas respetan el selector de 7/30/90/365 días y usan las

              mismas tareas que “Por proyecto” (sin subtareas y sin doble

              conteo).{" "}

              <strong className="text-foreground">

                Cuentan tareas, no minutos

              </strong>

              : el foco libre (un pomodoro sin tarea) no se puede atribuir a

              ningún ámbito, así que medirlo por tiempo daría un reparto

              incompleto. Sin migración ni queries nuevas:{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">

                tareas.ambito

              </code>{" "}

              (migration 0019) y{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">

                areas

              </code>{" "}

              ya venían en la carga de la pantalla. FEATURES actualizada (fila{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">

                /informes

              </code>

              ), ayuda de{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">

                /informes

              </code>{" "}

              actualizada y este changelog. No se cambian pilares ni rituales,

              ni la arquitectura de metas y tareas: son dos vistas nuevas

              dentro de una pantalla que ya existía.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-13

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                /krs ya no se rompe si la base de datos va por detrás.

              </strong>{" "}

              Issue #54: al fusionar el WIG de KR (migration 0038) la página

              /krs dejó de cargar con{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">

                column resultados_periodo.es_wig does not exist

              </code>

              , porque la migración estaba en el código pero no en la base de

              datos. Antes eso tumbaba la página ENTERA (el inventario de

              KRs, que es el corazón del sistema, quedaba inutilizable).

              Ahora la app DEGRADA: lee los KRs sin las columnas del WIG,

              avisa de qué migración falta y deshabilita el 🎯 (que no puede

              funcionar hasta que se aplique). Es el mismo patrón que ya

              usaba el Modo Recuperación con la migration 0034.

              <br />

              <br />

              <strong className="text-foreground">Causa de fondo.</strong>{" "}

              El despliegue (GitHub Pages) publica el código pero NO aplica

              las migraciones: eso es un paso manual. Está documentado en{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">

                docs/DESPLIEGUE.md

              </code>{" "}

              y hay que hacerlo ANTES de fusionar el PR que trae la

              migración. FEATURES (fila /krs), la sección “Aplicación en la

              app” y este changelog actualizados en la misma sesión.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-13

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El desplegable que filtra por proyecto ya cabe en el móvil.

              </strong>{" "}

              Issue #52: en{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/krs</code>{" "}

              el filtro de proyecto se salía de la pantalla en el teléfono.

              La causa era el propio{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">select</code>

              : el navegador le da el ancho de la opción más larga y, como

              elemento flex, no puede encogerse por debajo de ese ancho. Con

              nombres de proyecto largos, el desplegable se iba de la

              pantalla. Ahora los filtros (proyecto y estado) ocupan el ancho

              disponible en el móvil y vuelven a su tamaño natural en

              escritorio. Lo mismo se arregla en el filtro por proyecto de{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/metas</code>

              , que tenía la misma causa. Sin cambios de datos ni de

              metodología.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Los KRs también se pueden marcar como WIG (el 🎯 de las metas y

                las tareas).

              </strong>{" "}

              Issue #49: en la base de datos, cada KR ahora tiene las mismas

              columnas que las metas y las tareas —{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">es_wig</code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">wig_orden</code>{" "}

              (1-3)— y su RPC{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">toggle_kr_wig</code>,{" "}

              que rechaza el cuarto igual que las otras capas. En la página{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/krs</code>{" "}

              cada fila tiene ahora su botón 🎯 (marca “WIG #n” si lo es) y

              arriba hay un panel “WIGs — KRs del ciclo (máx 3)” con los KRs

              elegidos, su meta y su entrega. Es la capa que faltaba entre los

              WIGs de meta (violeta) y los WIGs de tarea (fucsia): el

              resultado MEDIBLE que manda.{" "}

              <strong className="text-foreground">No es lo mismo que el foco

              semanal</strong>{" "}

              (celeste): aquel dice dónde pones horas ESTA semana y rota solo;

              el WIG de KR es del ciclo y se queda hasta que lo quites. Por

              eso tienen color y cap distintos.

              <br />

              <br />

              <strong className="text-foreground">Implementación.</strong>{" "}

              Nueva migration{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">supabase/migrations/0038_kr_wig.sql</code>{" "}

              (columnas + índice único parcial + RPC), mutación{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">marcarKrWig</code>{" "}

              en <code className="rounded bg-muted px-1 py-0.5 text-xs">src/lib/mutations.ts</code>,{" "}

              consulta de{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">es_wig</code>/

              <code className="rounded bg-muted px-1 py-0.5 text-xs">wig_orden</code>{" "}

              en <code className="rounded bg-muted px-1 py-0.5 text-xs">fetchKrsOverview</code>{" "}

              y el panel nuevo{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">src/components/PanelWigKrs.tsx</code>.{" "}

              FEATURES (fila /krs), la sección “Aplicación en la app”,{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/metodologia</code>{" "}

              §3 (WIGs) y este changelog actualizados en la misma sesión.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                En /metas, el panel de WIGs muestra solo las 3 metas.

              </strong>{" "}

              Issue #47: el panel violeta de WIGs de /metas metía debajo los KRs

              de cada meta y quedaba enorme sin aportar nada —los KRs ya se

              consultan al abrir la meta—. Ahora el panel de /metas enseña

              únicamente las 3 metas WIG (con su orden, su contador de tareas y

              el botón de quitar); en /tareas el panel sigue con sus KRs,

              porque es la pantalla donde se ejecuta y hay que ver el KR que

              estás moviendo. El texto de cabecera del panel se adapta al

              contenido. Sin cambios de datos ni de metodología.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                En /krs, el panel de arriba es el de los KRs, no el de las metas.

              </strong>{" "}

              Issue #43: la página de KRs enseñaba el panel violeta de metas

              WIG —el mismo que hay en /metas y /tareas—, que no decía nada

              en una pantalla que inventaría KRs. Ahora enseña el panel

              celeste de “KR’s Enormemente Importantes”: los KRs en foco de

              la semana —los resultados medibles en los que pones horas

              ahora—, con su meta, su entrega y su progreso. Es el mismo panel

              y la misma query que la home y /tareas. Si la semana no tiene

              foco elegido, el panel se pinta igual con su estado vacío y

              enlaza a /semana.

              <br />

              <br />

              <strong className="text-foreground">Implementación.</strong>{" "}

              En{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">src/app/krs/page.tsx</code>{" "}

              se sustituye{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">PanelWigMetas</code>{" "}

              por{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">PanelFocoSemanaKRs</code>{" "}

              +{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">fetchKRsFocoSemanal</code>{" "}

              (misma query que la home). Sin migración. FEATURES (fila

              /krs), la sección “Aplicación en la app”, el HelpDrawer de /krs y

              este changelog actualizados en la misma sesión.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Las tarjetas de /proyectos ya se aguantan al ancho del móvil.

              </strong>{" "}

              Issue #45: en la versión móvil los paneles de proyectos se salían

              de la pantalla. La causa era el título del proyecto: con{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">truncate</code>{" "}

              pero sin{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">min-w-0</code>,{" "}

              el navegador le daba el ancho del texto entero y la tarjeta

              nunca podía encogerse. Ahora el título se recorta con puntos

              suspensivos, las barras de progreso pueden partirse en dos

              líneas y las metas sin proyecto también se cortan. Sin cambios

              de datos ni de metodología.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Los botones de cada tarjeta de proyecto, arriba y alineados a

                la derecha.

              </strong>{" "}

              En /proyectos, la fila de acciones de cada tarjeta (ver / editar /

              PDF / archivar / eliminar) ocupa ahora su propia fila arriba y se

              alinea a la derecha (issue #40), así se lee como el bloque de

              acciones de la esquina y no se confunde con el contenido de la

              tarjeta. El resto —nombre, descripción, contadores, barras y metas

              hijas— sigue a ancho completo debajo, que es lo que arregló el

              issue #36. FEATURES (fila /proyectos), la sección “Aplicación en

              la app” y este changelog actualizados en la misma sesión.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Las metas se completan solas, las tarjetas de proyecto ya no

                aprietan el texto y /krs enseña arriba los WIGs.

              </strong>{" "}

              Tres arreglos de la capa de resultados (issues #35, #36 y #37).

              (1) <strong className="text-foreground">La barra de metas de

              /proyectos avanza de verdad</strong>: el avance de cada meta se

              calcula desde el estado REAL de sus tareas (las directas y las

              de sus KRs) y, cuando terminas todas las tareas vivas de una

              meta, la meta pasa a “completada” sola; si reabres una, vuelve

              a “en progreso”. Antes el estado de una meta solo lo cambiaba

              el usuario a mano, así que la barra se quedaba en 0 para

              siempre aunque el trabajo estuviera hecho. (2){" "}

              <strong className="text-foreground">Las tarjetas de proyecto

              tienen dos alturas</strong>: los botones (ver / editar / PDF)

              van arriba a la izquierda y el resto —nombre, descripción,

              contadores, barras y metas hijas— ocupa el ancho completo de la

              tarjeta; antes la columna de botones de la derecha robaba el

              ancho al texto y lo dejaba partido en dos líneas. (3){" "}

              <strong className="text-foreground">/krs enseña arriba el panel

              de WIGs</strong> (máx 3): las metas marcadas como Enormemente

              Importantes que tienen KRs, con sus resultados y su entrega —

              el mismo panel que ya había en /metas y /tareas. Al inventariar

              KRs, lo primero es saber en cuál estás concentrando la energía.

              <br />

              <br />

              <strong className="text-foreground">Implementación.</strong>{" "}

              Módulo nuevo{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">src/lib/metas.ts</code>{" "}

              con la REGLA ÚNICA de “en qué estado debería estar una meta”

              (pura, sin BD, con 22 casos en{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">src/lib/metas.test.mjs</code>

              ), side-effects de sincronización en{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">marcarHecha</code>,{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">reabrirTarea</code>,{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">archivarTarea</code>,{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">desarchivarTarea</code>{" "}

              y <code className="rounded bg-muted px-1 py-0.5 text-xs">actualizarTarea</code>{" "}

              (no bloqueantes: si la BD falla, la tarea ya está guardada y

              el fallo se avisa por consola). Sin migración nueva. FEATURES

              (filas{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/proyectos</code>{" "}

              y <code className="rounded bg-muted px-1 py-0.5 text-xs">/krs</code>),

              HelpDrawer (nuevas entradas para{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/proyectos</code>{" "}

              y <code className="rounded bg-muted px-1 py-0.5 text-xs">/krs</code>)

              y este changelog actualizados en la misma sesión.

            </span>

          </li>



          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                La página Hoy: las tres capas se ven con nombre propio, las

                fechas ya no son NaN y el Modo Recuperación no se rompe.

              </strong>{" "}

              Cuatro arreglos en la home (issue #34): (1) el panel violeta se

              llama <strong className="text-foreground">“Metas Enormemente

              Importantes”</strong> (antes “Enormemente Importantes”, que no

              decía de qué capa hablaba); (2) la capa intermedia —los{" "}

              <strong className="text-foreground">KR’s Enormemente

              Importantes</strong>— se pinta SIEMPRE, también sin foco

              elegido, con un estado vacío que enlaza a /semana: antes, sin

              foco, el panel desaparecía y la cascada parecía saltarse un

              escalón; (3) el panel <strong className="text-foreground">“Tareas

              con fecha”</strong> ya no enseña “en NaNd” ni “Invalid Date”:

              <code className="rounded bg-muted px-1 py-0.5 text-xs">deadline</code>{" "}

              es una NOTA de texto libre (“esta semana”), no una fecha, así que

              ahora se ordena por <code className="rounded bg-muted px-1 py-0.5 text-xs">fecha_fin</code>{" "}

              (fecha real) y las que solo tienen nota van al final con su

              texto tal cual; (4) si la base de datos va por detrás del

              código (falta la migración 0034), el Modo Recuperación{" "}

              <strong className="text-foreground">degrada en vez de

              romperse</strong>: lee los bloqueos que sí existen, avisa en

              pantalla de qué falta y dice qué migración aplicar, en vez de

              dejar la página entera con “No se pudo calcular la propuesta”.

              <br />

              <br />

              <strong className="text-foreground">Implementación.</strong>{" "}

              Módulo nuevo{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">src/lib/fechas.ts</code>{" "}

              (una sola regla de qué es una fecha: valida YYYY-MM-DD y

              separa la fecha real de la nota) y{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">src/lib/supabase/esquema.ts</code>{" "}

              (detector de “la BD no tiene esto”). Sin migración nueva: la

              0034 sigue siendo la que hay que aplicar en el proyecto de

              Supabase. FEATURES (fila <code className="rounded bg-muted px-1 py-0.5 text-xs">/</code>),

              Pilar 2 (“Aplicación en la app”), HelpDrawer de{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/</code>,{" "}

              <code className="rounded bg-muted px-1 py-0.5 text-xs">/metodologia</code>{" "}

              §5 (“Diseño de la página Hoy”) y este changelog actualizados en

              la misma sesión.

            </span>

          </li>



          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Anular un pago ya pagado ya no borra ese dinero, y se puede

                deshacer.

              </strong>{" "}

              Anular un pago (factura errónea, importe 0) funcionaba también

              sobre pagos <em>parciales</em>: ponía el estado en “anulado” sin

              mirar lo ya pagado, ese importe dejaba de sumar en los totales y

              <strong className="text-foreground">no había ninguna forma de

              atrás</strong>. Ahora: (1) antes de anular, si ya has pagado algo,

              el aviso lo dice y recuerda que puedes deshacerlo; (2) el menú

              del pago anulado tiene <strong className="text-foreground">

                “↩︎ Deshacer anulación”

              </strong>

              , que borra los movimientos registrados y devuelve el pago a

              pendiente con el importe pagado a 0 (RPC{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                pagos.deshacer_anulacion

              </code>

              , migración 0037). El dinero que salió de la cuenta sigue

              visible, y si te arrepientes del annulamiento, se corrige en un

              clic.

            </span>

          </li>



          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Los 43 controles que solo funcionaban con el ratón ya funcionan

                con el teclado.

              </strong>{" "}

              Los fondos de los modales y los menús eran{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                div

              </code>{" "}

              con un manejador de clic: el lector de pantalla los anunciaba como

              elementos pulsables sin poder activarlos, y el usuario de teclado

              no tenía forma de cerrarlos. Ahora el fondo es una capa{" "}

              <strong className="text-foreground">decorativa</strong> (

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                aria-hidden

              </code>

              ) y el cierre sigue funcionando igual: el diálogo conserva su

              botón de cerrar y Escape. Afectaba a los 3 popover de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /calendario

              </code>

              , los modales de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /semana

              </code>

              ,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /metas

              </code>

              ,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /tareas

              </code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/pagos</code>

              , el panel de ayuda y el diálogo de fin de pomodoro. Además, el

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                {"<dialog>"}

              </code>{" "}

              nativo de pagos deja de llevar el manejador de clic encima (la

              capa decorativa interior hace el mismo trabajo). Sin cambios de

              aspecto: el fondo sigue cerrando al pulsar fuera.

            </span>

          </li>



          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                La app ya no te roba el foco al abrir una pantalla.

              </strong>{" "}

              Nueve campos tenían <code className="rounded bg-muted px-1.5 py-0.5 text-xs">autoFocus</code>:

              al entrar en la pantalla (o al abrir un modal) el cursor saltaba

              solo a ese campo. En escritorio es un atajo cómodo; en el móvil

              abre el teclado y tapa media pantalla, y con lector de pantalla

              interrumpe la lectura del contenido para empezar por un campo que

              el usuario no había pedido. Afectaba a los buscadores de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/semana</code> y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/calendario</code>,

              a los modales de tarea, editar meta y pago parcial, y a los

              formularios de <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/plan-diario</code> y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/krs</code>.

              Se elimina el foco automático en los 9: el usuario decide dónde

              empieza a escribir. Sin cambios de aspecto ni de lógica.

            </span>

          </li>



          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">



                Los 18 campos de formulario que estaban “sin nombre” ya se

                anuncian bien.

              </strong>{" "}

              En 8 pantallas y modales había campos con su etiqueta visible en

              el formulario pero <em>sin asociar</em> al campo correspondiente

              (faltaba <code className="rounded bg-muted px-1.5 py-0.5 text-xs">htmlFor</code> +{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">id</code>

              ). El usuario veía “Nombre” encima del campo y lo entendía, pero

              con lector de pantalla el campo se anunciaba <em>sin nombre</em>,

              así que no se sabía qué escribir. El mismo patrón afectaba a los

              checkboxes de “Fecha crítica” (

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/agente</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/agente</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code>

              ), donde el aviso de la fecha límite quedaba fuera de la etiqueta.

              Corregidos los 18 casos en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/areas</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/proyectos</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/plan-diario</code>,

              el modal de editar proyecto y el de pago parcial. FEATURES

              actualizadas (accesibilidad en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/areas</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/proyectos</code> y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code>

              ). Solo se añadieron atributos de asociación y nombres accesibles:

              sin cambiar el texto visible ni la disposición.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El histórico del plan diario ya cuenta lo que hiciste.

              </strong>{" "}

              El plan guarda su propio contador ({" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                plan_diario_tareas.hecho

              </code>

              ) para que el histórico pueda decir “hiciste 3 de 5”. Pero una

              tarea del plan vinculada a una tarea real se completaba desde{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /tareas

              </code>

              ,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /plan-diario

              </code>{" "}

              o el widget del día, y ninguno de esos sitios conocía la fila del

              plan: el contador se quedaba en 0 y el histórico del ritual

              diario ({" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /plan-diario/historico

              </code>

              ) decía siempre “0 / N”, hicieras lo que hicieras. Ahora{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                marcarHecha

              </code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                reabrirTarea

              </code>{" "}

              sincronizan las filas del plan, así que el contador sube al

              cerrar y baja al reabrir. Y las tareas{" "}

              <strong className="text-foreground">libres</strong> del plan (las

              que propone la IA, sin tarea real detrás) tienen por fin su

              casilla en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /plan-diario/detalle

              </code>

              : antes no había forma de cerrarlas. FEATURES actualizada (fila{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /plan-diario/detalle

              </code>

              ). Sin cambios de modelo ni de metodología.

            </span>

          </li>



          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Los controles de la app se pueden pulsar con el dedo.

              </strong>{" "}

              La app se usa en el móvil, pero había{" "}

              <strong className="text-foreground">

                58 botones, enlaces-acción e iconos pulsables por debajo de 32 px

              </strong>{" "}

              de alto —11 por debajo de 24 px, el mínimo de WCAG 2.2 · 2.5.8

              (nivel AA)—. El más pequeño medía 22 px: con el dedo se falla, y

              el toque errado marca una tarea hecha o borra algo sin querer.

              Es la corrección más amplia de toda la auditoría (27 archivos),

              pero también la más mecánica: todos los controles ganan un{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                min-h-10

              </code>{" "}

              (40 px de área táctil, por encima del mínimo) con{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                inline-flex items-center justify-center

              </code>

              , sin cambiar el tamaño visual: en escritorio se ven igual,

              en el móvil se aciertan. El transcriptor quedó sin casos. Anotado

              en FEATURES (fila{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /tareas

              </code>

              , con su campo de accesibilidad). Sin cambios de modelo ni de

              metodología: es una corrección de implementación.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Regla de progreso de las subtareas: el progreso ya no se cuenta

                dos veces.

              </strong>{" "}

              Una tarea desglosada en subtareas podía marcarse como{" "}

              <em>hecha</em> dejando subtareas pendientes, y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/informes</code>{" "}

              sumaba el trabajo dos veces: la tarea cerrada pesa 1 y{" "}

              <strong className="text-foreground">

                cada subtarea hecha pesa 1/3

              </strong>

              , así que una tarea con sus 3 subtareas cerradas marcaba 2 en el

              heatmap y en el chart de barras. La regla que queda escrita (y

              aplicada) es:{" "}

              <strong className="text-foreground">

                una subtarea cuenta como progreso mientras su tarea siga

                ABIERTA

              </strong>

              ; cuando cierras la tarea, su progreso ya lo representa la tarea

              completa (1) y las subtareas dejan de sumar. Cerrar una tarea{" "}

              <strong className="text-foreground">

                no

              </strong>{" "}

              cierra sus subtareas (quedan como pendientes y se retoman al

              reabrir la tarea): marcar como hecho algo que no se ha hecho

              falsearía el registro, y bloquear el cierre añadiría fricción

              al ritual. El KPI{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                Subtareas hechas

              </code>{" "}

              no cambia (es un contador de actividad, no de progreso): ahora

              lo dice su pie. FEATURES actualizadas (filas{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /tareas

              </code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /informes

              </code>

              ) y ritual semanal actualizado. Sin cambios en el modelo de

              datos ni en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /metodologia

              </code>

              : no afecta a WIGs, GTD, Próxima Acción ni los dos inboxes.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Las tareas recurrentes ya no pierden su clasificación al

                clonarse.

              </strong>{" "}

              Al marcar una tarea recurrente como hecha, la copia para la

              siguiente fecha se creaba sin{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                ambito

              </code>

              , sin{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tags</code>{" "}

              y sin{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                fecha_fin

              </code>

              : la copia se quedaba “sin clasificar” (y salía del inbox

              personal/profesional al que pertenecía), perdía sus etiquetas y

              no aparecía en “Vencen hoy” el día que le tocaba. Ahora la

              clonación (migración 0036) hereda las tres. El{" "}

              <strong className="text-foreground">KR no se hereda</strong>{" "}

              a propósito: un KR pertenece a un trimestre, así que la

              ocurrencia siguiente debe reasignarse al KR del periodo que le

              toque, y queda en la bandeja de la meta (el grupo “con meta sin

              resultado” de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /tareas/inbox

              </code>

              ). FEATURES actualizada (fila{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /tareas

              </code>

              ). Sin cambios en el modelo de datos más allá de la función de

              clonación, ni en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /metodologia

              </code>

              : no afecta a WIGs, GTD, Próxima Acción ni los dos inboxes (al

              contrario: ahora las recurrentes los respetan).

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-03

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                /metas: buscador de texto y filtro por proyecto.

              </strong>{" "}

              La tabla de metas ya se leía de un vistazo, pero con 15+ filas

              hacia falta poder{" "}

              <strong className="text-foreground">encontrar</strong> una sin

              recorrerla a ojo. Ahora, encima de la tabla:{" "}

              <strong className="text-foreground">buscador</strong> (mira en

              título, código, descripción, tags, títulos de KR y nombre de

              proyecto; varias palabras = AND, así que “sol meta” acota más

              que “sol o meta”) y{" "}

              <strong className="text-foreground">

                filtro por proyecto

              </strong>{" "}

              (incluye “Sin proyecto”, que es donde caen las metas huérfanas

              que la sección ámbar de /proyectos avisa de que se están

              perdiendo). Con contador “N de M” para ver que el filtro está

              actuando. Los filtros se combinan con los de antes (ámbito y

              tags) y hay un botón “limpiar”. FEATURES actualizada (fila{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /metas

              </code>

              ). No cambia ni el modelo de datos ni la metodología: es

              lectura, no escritura.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-03

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                /metas pasa de tarjetas a TABLA, y /tareas muestra la cascada

                de foco encima de la tabla.

              </strong>{" "}

              Dos cambios de{" "}

              <strong className="text-foreground">diseño</strong> pedidos por

              David, los dos con la misma intención:{" "}

              <em>más operativo</em>. (1){" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /metas

              </code>{" "}

              era un mosaico de tarjetas: cada meta ocupaba media pantalla, así

              que con 15 metas solo veías 4 a la vez y comparar era

              imposible. Ahora es{" "}

              <strong className="text-foreground">una tabla</strong>: una fila

              por meta con columnas Meta (código, título, descripción, tags) ·

              Estado · Ámbito · Proyecto (con su color) · KRs (con su periodo

              de entrega y el valor actual frente al objetivo) · Progreso

              (barra + % + tareas hechas/total) · Plazo (fecha objetivo, con

              🔒 si es crítica) · Acciones (🎯 WIG, editar, archivar,

              eliminar). Se comparan 15 metas de un vistazo y por COLUMNA; en

              móvil pasa a filas compactas (misma estrategia que la tabla de

              /tareas). El botón Eliminar sigue mostrando el preview de

              impacto antes de borrar. (2){" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /tareas

              </code>{" "}

              tenía la tabla de tareas y el panel de WIGs-tarea, pero no las

              capas de arriba: ahora,{" "}

              <strong className="text-foreground">

                encima de la tabla se ve la cascada completa

              </strong>

              , igual que en la home — WIGs de META con sus KRs (violeta) →

              KRs en foco de la semana (celeste) → WIGs de TAREAS (fucsia).

              Está así porque al ejecutar hay que saber en qué{" "}

              <em>resultado medible</em> se está poniendo el esfuerzo, no solo

              qué tarea: los tres eslabones (meta → KR → tarea) tienen que

              estar a la vista a la vez. Para no duplicar markup, el panel de

              KRs del foco semanal se extrajo a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                src/components/PanelFocoSemanaKRs.tsx

              </code>{" "}

              (lo usan la home y /tareas) y el de WIGs de meta + KRs a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                src/components/PanelWigMetas.tsx

              </code>{" "}

              (lo usan /metas y /tareas). FEATURES actualizadas (filas{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /metas

              </code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /tareas

              </code>

              ). No cambian los pilares, los rituales ni el modelo de datos:

              cambia cómo se ve y se lee la misma información.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-11-03

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Los KRs por fin tienen su tabla global, y la home muestra las

                TRES capas de WIG.

              </strong>{" "}

              Dos cambios de un solo tiro.{" "}

              <strong className="text-foreground">

                (1) Nueva pantalla <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/krs</code>

              </strong>

              : una tabla con{" "}

              <em>todos</em> los Key Results del sistema — una fila por KR

              con la <strong className="text-foreground">META a la que

              pertenece</strong> y el{" "}

              <strong className="text-foreground">PROYECTO</strong> resueltos,

              más la entrega (trimestre/mes), el estado, el{" "}

              <em>valor actual editable</em> (el único dato escribible de la

              pantalla) y el progreso de tareas. Filtros por texto, por

              proyecto y por estado. Hasta ahora los KRs solo se veían

              colgando de cada meta ({"/metas/detalle"}) o por columnas de

              trimestre ({"/metas/plan"}): faltaba el inventario completo, que

              es lo que responde a «¿cuántos resultados tengo y de qué

              son?». Sin migración: solo lee.{" "}

              <strong className="text-foreground">

                (2) La home (

                <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/</code>

                ) completa la cascada

              </strong>{" "}

              : ahora se ven los tres niveles de foco en el mismo sitio —

              WIGs de <em>meta</em> (violeta) → KRs en foco de la{" "}

              <em>semana</em> (celeste, el mismo foco que se elige en{" "}

              {"/semana"}) → WIGs de <em>tarea</em> (fucsia). Antes el

              escalón intermedio faltaba en la home: se veía la meta y la

              tarea, pero no el resultado medible que las une. Eso es

              exactamente la arquitectura de 4 capas (proyecto → meta → KR →

              tarea) hecha visible en el sitio donde se empieza el día.

              <em>Sin cambios de metodología ni rituales</em>: es una vista

              más de lo que ya existía, no una capa nueva.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-30

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El chat va más rápido: manual en dos niveles + streaming.

              </strong>{" "}

              Con todo el método en el prompt, cada mensaje eran ~17k tokens

              y la IA (MiniMax-M3 es un modelo de{" "}

              <strong className="text-foreground">razonamiento</strong>)

              tardaba{" "}

              <em>muchísimo</em>. Tres cambios, de mayor a menor impacto:{" "}

              (1){" "}

              <strong className="text-foreground">

                STREAMING: la respuesta se ve llegar

              </strong>{" "}

              en vez de aparecer de golpe tras un minuto de espera (nueva

              función{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                llamarLLMStream

              </code>{" "}

              en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                src/lib/llm.ts

              </code>

              , con extractor incremental del JSON{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                {"{"}"respuesta": …{"}"}

              </code>{" "}

              que llega a trozos; si el servidor no streamea, cae al formato

              normal sin cambiar el resultado); (2){" "}

              <strong className="text-foreground">

                el manual va en dos niveles

              </strong>

              : las preguntas de MÉTODO (heurística de palabras clave, sin

              llamada extra) se llevan el manual completo (~36 KB) y las de

              DATOS un resumen operativo del{" "}

              <em>mismo</em> método (pilares, 4 capas, rituales, orden de

              selección, índice de pantallas) —todo construido desde el

              módulo compartido, no escrito a mano; (3) el snapshot se

              aligera: 150 tareas (priorizadas) en formato compacto, 120

              KRs en total, descripciones a 140 caracteres. El prompt pasa

              de ~55 KB a ~30 KB. Además, cada respuesta muestra cuánto

              tardó (“tardó 32s”) para distinguir si el cuello de botella

              es el modelo o la red. Tests nuevos (5) del extractor de

              streaming y (6) de los dos niveles del manual. No cambia el

              método: el agente sigue conociendo todo el manual, pero solo lo

              gasta cuando la pregunta lo necesita.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-30

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El chat del agente fallaba en móvil: “Failed to fetch” y

                Sinatra.

              </strong>{" "}

              El manual del método se cargaba con{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                import()

              </code>{" "}

              diferido (para no meter 36 KB en el bundle de todas las

              páginas). En la práctica eso era un error:{" "}

              <strong className="text-foreground">

                el primer mensaje tenía que descargar un chunk extra por la

                red

              </strong>{" "}

              y, con una conexión móvil mala, esa descarga fallaba con un

              críptico{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                TypeError: Failed to fetch

              </code>{" "}

              —además de añadir segundos de espera antes de pedirle nada a

              la IA.{" "}

              <strong className="text-foreground">Tres arreglos</strong>:{" "}

              (1) el manual se importa{" "}

              <strong className="text-foreground">estático</strong>{" "}

              (0 peticiones extra; +56 KB en el bundle, +19 KB gzip, sobre

              1 MB que ya carga la app: asumible frente a un fallo

              irrecuperable); (2){" "}

              <strong className="text-foreground">

                el service worker ya no rompe la app

              </strong>{" "}

              —la rama de assets hasheados (cache-first) no tenía{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                try/catch

              </code>

              , así que un fallo de red del SW se convertía en el{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                Failed to fetch

              </code>{" "}

              que veía el usuario; ahora devuelve un 503 explícito y

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                {" "}

                CACHE_VERSION

              </code>{" "}

              sube a v4; (3){" "}

              <strong className="text-foreground">la UI cuenta el tiempo</strong>

              : el bubble de “Consultando tu sistema…” muestra los segundos

              y avisa de que el prompt es grande (la IA manda el sistema

              entero + el manual), y si algo falla aparece un botón{" "}

              <strong className="text-foreground">Reintentar</strong> que no

              duplica tu mensaje en el historial. Además, el snapshot baja

              de 300 a 200 tareas (priorizadas) y las descripciones se

              recortan a 140 caracteres: el prompt se va de ~80 KB a

              ~55 KB. No cambia el método ni los rituales: cambia cómo se

              entrega el mismo conocimiento.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-30

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                El agente conoce TODO el método de la app (y ya no hay dos

                copias del método).

              </strong>{" "}

              Hasta ahora el método (los 5 pilares, el glosario, los

              rituales, la arquitectura WIG/GTD/Próxima Acción) vivía{" "}

              <strong className="text-foreground">dentro del JSX</strong> de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /docs

              </code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /metodologia

              </code>

              . Eso hacía dos cosas malas: era{" "}

              <em>imposible</em> dárselo a la IA (un componente de React no

              es un prompt) y, al no haber fuente única, cualquier cambio

              del método se tenía que hacer en dos sitios.{" "}

              <strong className="text-foreground">

                Ahora el método vive como DATOS

              </strong>{" "}

              en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                src/lib/metodologia/conocimiento.ts

              </code>{" "}

              (fuente única): los 5 pilares, el glosario de las 4 capas, los

              rituales diario/semanal/mensual, las 3 reglas que no se

              rompen, la arquitectura (problema, lag vs lead, WIGs, GTD,

              Próxima Acción, los dos inboxes, anti-patrones, pendientes de

              respuesta, criterio de selección) y el índice de pantallas.{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /docs

              </code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /metodologia

              </code>{" "}

              los pintan desde ahí (el texto es el mismo, byte a byte) y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                src/lib/agente/manual.ts

              </code>{" "}

              lo convierte en un{" "}

              <strong className="text-foreground">

                MANUAL en texto que va en el system prompt del chat

              </strong>{" "}

              (~36 KB, cargado con{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                import()

              </code>{" "}

              diferido para que no pese en el bundle de todas las

              páginas). Con eso el agente: (a) explica el sistema (“¿qué es

              el KR de la semana?”, “¿qué hago el lunes?”), (b){" "}

              <strong className="text-foreground">

                recomienda con el criterio de la app

              </strong>{" "}

              y no con el genérico de la IA —a “¿qué hago hoy?” responde

              con el ritual diario y el criterio de selección (riesgo

              financiero → compromiso inamovible → …)— y (c) cita la regla

              que aplica. Y si mañana cambias un pilar, el agente lo sabe

              en la misma sesión: no hay dos copias del método que se

              puedan desincronizar. Tests nuevos (9) que comprueban que el

              manual sale del módulo compartido y que no se dispara de

              tamaño. FEATURES actualizado (fila{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                (global)

              </code>

              ) y sección nueva §3 en “El agente que conoce tu sistema”.

              No cambian los pilares ni los rituales: cambia{" "}

              <strong className="text-foreground">dónde</strong> viven, no

              <strong className="text-foreground">qué</strong> dicen.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-30

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Chat del agente en toda la app (migration 0035).

              </strong>{" "}

              Botón flotante (abajo a la derecha) presente en{" "}

              <strong className="text-foreground">todas</strong> las

              pantallas: se abre un chat donde preguntas por tus datos

              reales y te responde con el estado real del sistema — metas,

              KRs, proyectos, tareas, plan de hoy, foco semanal y Norte.

              Antes esto solo se podía consultar abriendo cinco pantallas;

              ahora se pregunta.{" "}

              <strong className="text-foreground">Solo lectura</strong>:

              no crea ni modifica nada (escribir sigue siendo cosa de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                /agente

              </code>

              , que tiene su revisión humana).{" "}

              <strong className="text-foreground">

                Las conversaciones se guardan

              </strong>{" "}

              en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                agente_conversaciones

              </code>{" "}

              +{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                agente_mensajes

              </code>{" "}

              (RLS propia, cascade al borrar) y se retoman desde el botón

              de historial; la conversación se titula sola con la primera

              pregunta.{" "}

              <strong className="text-foreground">

                Sin tool-calling

              </strong>{" "}

              —la app es una SPA estática (export), no hay backend donde

              vivir una tool—, así que el estado real se le da a la IA como{" "}

              <em>snapshot de texto</em> en el prompt ({" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                src/lib/agente/contexto.ts

              </code>

              ): una sola llamada por mensaje, sin router previo (un router

              duplicaría las llamadas y añadiría falsos negativos del tipo

              “no tengo ese dato” cuando sí lo había). Las referencias que

              cita el agente (proyecto / meta / KR / tarea) se validan

              contra el catálogo real del snapshot antes de pintarse como

              chips con enlace, así que ningún id inventado llega a la

              interfaz. Topes: 300 tareas / 60 metas / 8 KRs por meta, y el

              propio snapshot avisa cuando recorta. Nueva sección{" "}

              <strong className="text-foreground">

                “Complemento · El agente que conoce tu sistema”

              </strong>

              , fila nueva en el índice de features ({" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">

                (global)

              </code>

              ) y dos filas nuevas en los rituales (diario: “¿qué hago

              hoy?”; domingo: “¿qué está en riesgo?”). No se cambian

              pilares ni la arquitectura de metas/tareas: el chat es una capa

              de consulta encima, no una capa más de escritura.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-01-14

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                7 correcciones al motor de selección tras verlo con datos

                reales.

              </strong>{" "}

              El Modo sombra se probó contra las tareas y pagos reales: el

              criterio acierta en lo importante (la tarea principal propuesta

              fue la correcta: la factura de suministros que enlaza con un

              pago vencido de 350 €), pero la primera versión tenía siete

              defectos. <strong className="text-foreground">1) “1 min”

              inventado</strong>:{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">tareas.esfuerzo</code>{" "}

              es texto libre y a veces contiene un “1” que no son minutos (un

              nº de factura). Decir “1 min” era mentira, así que ahora el

              tiempo estimado sólo se acepta si hay subtareas con

              <code className="rounded bg-muted px-1.5 py-1 text-xs">tiempo_estimado_min</code>{" "}

              o si el texto menciona la unidad; si no, dice “sin estimar”.

              <strong className="text-foreground">2) Pagos vencidos

              ahogando los urgentes</strong>: 15 avisos, de “hace 95 días” a

              “hace 7 días”, todos igual de visibles. Ahora los vencidos hace

              más de 30 días se muestran como un resumen con el total, y al

              desplegarlo salen{" "}

              <em>uno a uno</em> — porque son obligaciones distintas (tres

              TGSS de 480 € son tres pagos) y no se fusiona ni se descarta

              ninguno.{" "}

              <strong className="text-foreground">3) Etiqueta del motivo

              incorrecta</strong>: decía siempre “concepto coincidente”

              aunque lo que hubiera coincidido fuera el importe (la señal más

              fuerte).{" "}

              <strong className="text-foreground">4) El estado real del pago

              no se miraba</strong>: el motor leía{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">estado</code>{" "}

              (crudo) en vez de{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">estado_efectivo</code>{" "}

              (calculado por la vista), que es lo que ve el usuario en

              /pagos. Por eso los pagos vencidos hace meses parecían

              “pendientes”.{" "}

              <strong className="text-foreground">5) No se elegía el peor

              pago</strong>: entre dos deudas vencidas ahora gana la de{" "}

              <em>mayor importe</em>, no la primera que aparece.{" "}

              <strong className="text-foreground">6) La carga era demasiado

              severa</strong>: “Sí, todo me arrastra” se traducía a carga

              mínima y el sistema se quedaba con{" "}

              <em>una sola tarea</em>. Pero arrastrar no es estar agotado:

              ahora hay tres niveles de carga (alta / media / mínima) y el

              corte severo queda reservado para “Agotado” y para un semáforo

              rojo ya guardado.{" "}

              <strong className="text-foreground">7) 47 descartables

              idénticos</strong>: ahora se agrupan por categoría (hábitos y

              recordatorios / tareas con fecha / trabajo sin objetivo / otras)

              y se muestran sus títulos, que es la información valiosa; no se

              pierde ninguna. También se documenta que una tarea importante

              ya vencida{" "}

              <em>entra</em> en el plan (antes sólo salía como aviso:

              avisar de algo que no vas a hacer es contradecirse).{" "}

              <strong className="text-foreground">

                Segunda ronda: 3 correcciones más tras una segunda prueba con

                datos reales

              </strong>

              .{" "}

              <strong className="text-foreground">8) La misma obligación

              ocupaba dos huecos</strong>: si una tarea enlaza con dos

              pagos (p. ej. una fianza de 700 € y otra de 1.000 €), el

              índice elegía el primero que encontraba, no el más caro, y la

              tarea secundaria podía repetir la misma deuda que la

              principal. Ahora gana el de{" "}

              <em>mayor importe pendiente</em> y{" "}

              <strong className="text-foreground">nada repite pago</strong>{" "}

              en el plan: una obligación, un hueco.{" "}

              <strong className="text-foreground">9) El motivo decía

              “vencido” cuando el pago no lo estaba</strong>: la tarea

              enlazaba con un pago que vence dentro de 20 días y el motivo

              lo llamaba “pago vencido”. Un aviso falso es peor que no

              avisar, así que el estado real del pago va{" "}

              <em>dentro</em> del texto (“vence en 20 días”, “vence hoy”,

              “vencido hace N días”), no fuera.{" "}

              <strong className="text-foreground">10) Etiqueta del

              matching imprecisa</strong>: decía “concepto coincidente”

              cuando lo que coincidía era el proveedor (o ambos), y no

              decía{" "}

              <em>cuál</em> de los dos signals había coincidido. Ahora:

              “importe coincidente” o “proveedor o concepto coincidente”.

              Cubierto por 85 tests (67 del motor + 18 del Modo sombra), con

              un bloque dedicado a cada bug corregido. FEATURES y este

              changelog actualizados. No se cambian pilares ni rituales: son

              correcciones de criterio dentro de una vista que ya existía.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-01-14

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Modo sombra en /plan-diario: “¿Qué propondría el sistema?” (Fase

                3 del Modo Recuperación).

              </strong>{" "}

              Nuevo botón en{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">

                /plan-diario

              </code>{" "}

              que muestra la propuesta del motor de selección determinista{" "}

              <strong className="text-foreground">sin escribir nada en la base

              de datos</strong>. Muestra 1 tarea principal, hasta 2 secundarias,

              un mantenimiento opcional, el tiempo personal protegido y los

              avisos de riesgo, cada una con{" "}

              <strong className="text-foreground">el motivo en texto plano</strong>{" "}

              (“vence mañana”, “hay un pago vencido relacionado”), y además{" "}

              <strong className="text-foreground">la compara con el plan que ya

              tienes hoy</strong> (cuántas coinciden, cuántas sugiere el sistema

              y cuáles son solo tuyas). Detalles de implementación: la

              capacidad se deriva del semáforo que la app ya calcula

              (<code className="rounded bg-muted px-1.5 py-1 text-xs">verde/amarillo/rojo</code>)

              y, si aún no hay plan, se estima desde los 5 selects del estado

              emocional —{" "}

              <strong className="text-foreground">nunca por defecto en

              verde</strong>, porque eso llenaría el día; un pago vencido

              aparece como aviso{" "}

              <strong className="text-foreground">aunque la carga esté

              mínima</strong> (ajustar la carga y ocultar un riesgo son cosas

              distintas); y las tareas recurrentes quedan fuera porque son

              hábitos, no tareas del día.{" "}

              <strong className="text-foreground">Por qué en sombra</strong>:{" "}

              un sistema automático que elige mal genera más problemas que

              tener que decidir a mano. Esta fase es de observación: la

              propuesta se recalcula al entrar,{" "}

              <em>no toca estados, ni fechas, ni descarta nada</em>, y el

              motor es el mismo que usará la fase siguiente, así que lo que

              ves hoy es exactamente lo que se guardará mañana. Cubierto por 17

              tests en{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">

                src/lib/recuperacion/shadow.test.mjs

              </code>

              . FEATURES actualizado (fila{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">

                /plan-diario

              </code>

              ) y este changelog. No se cambian pilares ni rituales: es una

              vista nueva dentro de una pantalla que ya existía.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-01-14

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Motor determinista de selección del día (Fase 1 del Modo

                Recuperación).

              </strong>{" "}

              Nuevo módulo puro{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">src/lib/recuperacion/seleccion.ts</code>{" "}

              que decide <strong className="text-foreground">qué tareas entran

              hoy y por qué</strong>, sin IA y sin tocar la base de datos. No

              es una pantalla todavía: es el criterio de selección que la

              alimentará. Sus reglas, por orden de peso:{" "}

              <strong className="text-foreground">1) riesgo financiero</strong>{" "}

              (tarea vinculada a un pago vencido o próximo —{" "}

              <em>por delante del resto, porque una deuda vencida tiene

              consecuencias más graves que cualquier otro compromiso</em>),{" "}

              <strong className="text-foreground">2) compromiso inamovible</strong>{" "}

              (fecha dura + WIG/meta/capa),{" "}

              <strong className="text-foreground">3) riesgo operativo</strong>{" "}

              (importante y vence pronto),{" "}

              <strong className="text-foreground">4) ingresos</strong> (solo

              con el tag explícito{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">ingresos</code>{" "}

              — nunca se infieren),{" "}

              <strong className="text-foreground">5) importante no urgente</strong>,{" "}

              <strong className="text-foreground">6) mantenimiento</strong>{" "}

              (gestión acotada: ≤15 min o ≤45 min sin fecha próxima) y{" "}

              <strong className="text-foreground">7) bienestar</strong>{" "}

              (ámbito personal: va a su propia sección y <em>no</em> se

              descarta — el tiempo de descanso no es tiempo improductivo); lo

              que no entra por ninguna de las ocho reglas queda como{" "}

              <strong className="text-foreground">candidata a descartar,

              aplazar o delegar</strong> en la revisión semanal. Cada

              selección lleva su{" "}

              <strong className="text-foreground">motivo en texto plano</strong>{" "}

              (“vence mañana”, “hay un pago vencido relacionado”), nunca una

              puntuación opaca. La{" "}

              <strong className="text-foreground">capacidad del usuario

              ajusta la carga, no silencia los riesgos</strong>: con el

              semáforo en rojo el plan se queda en una tarea principal, pero un

              pago vencido sigue apareciendo como aviso. Ajustar la carga y

              ocultar un riesgo son cosas distintas, y la segunda es

              exactamente lo que el sistema debe evitar. Detalles de

              implementación: el tiempo estimado se toma de{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">tareas_subtareas.tiempo_estimado_min</code>{" "}

              (numérico y ya persistido) y no de{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">tareas.esfuerzo</code>{" "}

              (texto libre, no fiable); la relación pago↔tarea se resuelve por

              texto porque <em>no existe FK entre</em>{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">pagos.pagos</code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">public.tareas</code>{" "}

              (importe coincidente o proveedor/concepto coincidente), y solo

              se exige <em>una</em> señal para no generar falsos positivos; las

              recurrentes se excluyen del plan porque son hábitos, no tareas

              del día. Cubierto por 50 tests en{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">seleccion.test.mjs</code>{" "}

              (incluidos el runner general y la suite completa), entre ellos

              el invariante de que <em>ninguna tarea aparece dos veces</em> en

              el plan.{" "}

              <strong className="text-foreground">Nota de diseño</strong>: no

              se han añadido campos de prioridad nuevos (nada de P1–P5) ni

              tablas nuevas: todo se deriva de{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">tareas</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">metas</code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-1 text-xs">pagos</code>.{" "}

              FEATURES y este changelog actualizados. No se cambian pilares ni

              rituales: esta fase no introduce ninguna pantalla nueva.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-28

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Barras de progreso por proyecto (/proyectos).

              </strong>{" "}

              Cada proyecto muestra ahora <strong className="text-foreground">

              dos barras</strong>, porque miden cosas distintas y confundirlas

              sería el error clásico:{" "}

              <strong className="text-foreground">la de METAS</strong> (con el

              color del proyecto) es el{" "}

              <em>avance real</em> — un proyecto es un contenedor de{" "}

              <em>resultados</em>, así que lo mide cuántas metas hijas están

              completadas; y{" "}

              <strong className="text-foreground">la de TAREAS</strong> es el{" "}

              <em>esfuerzo operativo</em> — cuántas tareas están cerradas, que

              sirve para ver si hay movimiento pero no para declarar el

              proyecto terminado. Si el proyecto no tiene metas, no se muestra

              la barra de metas (no hay nada que medir todavía). Ambas llevan

              su contador{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">hechas/total</code>{" "}

              y su porcentaje. Detalle de coherencia: las metas{" "}

              <em>archivadas</em> ahora quedan fuera tanto del listado “Metas

              hijas” como del cálculo del progreso, de modo que el contador y

              la barra hablan siempre de lo mismo (antes el listado las

              incluía y el cálculo las excluía: dos fuentes de verdad que

              podían discrepar).{" "}

              <strong className="text-foreground">Nota de diseño</strong>: no se

              han añadido “WIGs de proyecto”. El proyecto ya está dentro del

              WIG de la meta (una meta{" "}

              <em>vive dentro</em> de un proyecto), así que un WIG de proyecto

              sería pedir la misma decisión dos veces y rompería el cap de 3

              (“energía de foco es un recurso finito”). Lo que sí aporta el

              proyecto es <em>visibilidad</em> del reparto del foco, y eso lo

              dan las barras. FEATURES actualizado (fila{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/proyectos</code>)

              y este changelog. No se cambian pilares, rituales ni reglas de

              metodología: es una mejora de visibilidad dentro de una pantalla

              que ya existía.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-28

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Las tarjetas de /metas muestran su proyecto y sus KRs.

              </strong>{" "}

              Antes solo se veía el <em>número</em> de KRs de cada meta, sin

              saber cuáles eran ni de qué proyecto se trataba. Ahora cada

              tarjeta lleva (a) un chip con el{" "}

              <strong className="text-foreground">proyecto</strong> al que

              pertenece la meta, con su color (migration 0024), y (b) un bloque

              desplegable “Ver los N KRs” con el <strong className="text-foreground">

              título de cada KR, su trimestre de entrega y su objetivo

              numérico</strong>. Para poder mostrarlo,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">fetchMetasConProgreso()</code>{" "}

              ahora trae los <strong className="text-foreground">periodos reales

              de cada KR</strong> (vía{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">kr_periodos</code>)

              y los KRs llegan ordenados por su campo{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">orden</code>.

              De paso se corrige un bug latente: el contador de trimestres de la

              tarjeta se calculaba sobre un{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">periodo</code>{" "}

              <em>placeholder</em> (siempre vacío), así que{" "}

              <strong className="text-foreground">siempre contaba 1

              trimestre</strong> aunque la meta tuviera KRs repartidos en

              varios; ahora cuenta los periodos reales, y un KR que vive en

              Q1 y Q2 cuenta como 2. Detalle de implementación: el bloque de

              KRs se ha puesto <strong className="text-foreground">

              fuera del enlace que abre el detalle de la meta</strong> — un{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">&lt;details&gt;</code>{" "}

              dentro de un <code className="rounded bg-muted px-1.5 py-0.5 text-xs">&lt;a&gt;</code>{" "}

              es HTML inválido y el click navegaría en vez de desplegar.

              FEATURES actualizado (fila <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code>)

              y este changelog. No se cambian pilares, rituales ni reglas de

              metodología: es una mejora de visibilidad dentro de una pantalla

              que ya existía.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-28

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Bug: el listado de metas (y 5 rutas más) salía vacío.

              </strong>{" "}

              La migration 0028 eliminó la columna{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">resultados_periodo.periodo_id</code>{" "}

              (ahora vive en la tabla puente{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">kr_periodos</code>), pero{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">fetchMetasConProgreso()</code>{" "}

              seguía pidiendo esa columna en su{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.select()</code>

              . PostgREST devolvía 400 (<em>column does not exist</em>), la función

              lanzaba y la página se quedaba con <code className="rounded bg-muted px-1.5 py-0.5 text-xs">metas = []</code>{" "}

              → listado vacío <strong className="text-foreground">sin ningún mensaje

              de error</strong>. El comentario de la función incluso decía lo

              contrario (“la tabla ya no tiene{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">periodo_id</code>”)

              mientras el código la pedía: por eso TypeScript no lo detectaba

              (el <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.select()</code>{" "}

              es un string). Arreglado en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/queries.ts</code>.

              El mismo fallo afectaba a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/auditoria</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/tareas</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/tareas/inbox</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/informes</code> y el{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">TareaModal</code>{" "}

              (al editar cualquier tarea) — 7 rutas en total. Además:{" "}

              <strong className="text-foreground">/metas ahora muestra el error</strong>{" "}

              si la carga falla (antes se limitaba a pintar “0 metas”, lo que

              hacía el fallo indistinguible de “no tienes metas”), y se ha añadido

              el test de regresión{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/schema-queries.test.mjs</code>,

              que lee las migraciones, extrae las columnas eliminadas y verifica

              que <em>ninguna</em> query del código las pida — así este tipo de

              fallo (típico de cada migración) no puede volver a colarse

              silenciosamente. FEATURES y los rituales no cambian: no se ha

              añadido ni modificado ninguna pantalla, hábito ni regla de

              metodología, solo se arregla una carga que estaba rota.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-28

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">

                Nueva capa: “🎯 3 KRs de la semana” (migration 0033).

              </strong>{" "}

              Hasta ahora la cascada documentada saltaba de la meta a la tarea: el

              KR se medía en trimestres pero <em>nada</em> decía en qué KRs

              ponías horas esta semana, y la planificación semanal filtraba por{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">prioridad = &apos;critica&apos;</code>{" "}

              (un corte ciego que ignoraba metas y KRs). Se añade la capa

              intermedia, que es <strong className="text-foreground">ortogonal al

              trimestre, no sustitutiva</strong>:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">kr_periodos</code>{" "}

              sigue siendo la ventana de MEDICIÓN (“cuándo se entrega”) y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">kr_foco_semanal</code>{" "}

              es la de EJECUCIÓN (“dónde pongo horas”). Consecuencias: (a) el cap

              de 3 es <em>por semana</em>, así que el foco rota solo cada semana; (b)

              la <strong className="text-foreground">regla de contención</strong>{" "}

              (un KR solo entra si alguno de sus periodos contiene la semana

              actual) la aplica la RPC{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">toggle_kr_foco_semanal</code>{" "}

              en BD — lo caducado y lo prematuro quedan fuera solos; (c) la IA

              elige por <strong className="text-foreground">riesgo real</strong>{" "}

              (los KRs que van por debajo del ritmo esperado y tienen menos días

              restantes), con cobertura suave (no más de 2 de la misma meta) y

              siempre con confirmación humana; (d) la propuesta IA de tareas de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/semana</code>{" "}

              ahora prioriza las ancladas al foco y el prompt de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/plan-diario</code>{" "}

              recibe los KRs de la semana para anclar los bloques del día. Si no

              hay foco elegido, el día se planifica igual por compromiso y

              deadline: el foco semanal <em>nunca</em> bloquea.{" "}

              <strong className="text-foreground">Documentación actualizada en

              la misma sesión</strong> (AGENTS.md): este registro, el índice{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">FEATURES</code>{" "}

              (filas <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/semana</code> y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/plan-diario</code>),{" "}

              el Pilar 2 (nuevo punto “El KR de la semana”), el bloque visual

              “Del quarterly al daily: tres niveles, un selector cada uno”, el

              ritual semanal del domingo, y en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metodologia</code>{" "}

              la §3 (de “dos capas de WIGs” a tres, con el detalle de los dos

              ejes temporales), el §7 (diagrama de 6 → 7 capas, nueva capa “KRs en

              foco de la semana”) y el §8 (ejemplo completo). Archivos nuevos:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/components/PanelFocoKRs.tsx</code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/sugerirKRsSemanaIA.ts</code>

              .

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-29

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">El perfil del usuario sale de los prompts (migration 0032).</strong>{" "}

              El contexto personal (“David”, familia “María y Abril (5 años)”, restricciones

              alimentarias, TDAH/cervicales, negocio del restaurante) estaba escrito{" "}

              <strong className="text-foreground">dentro de las plantillas de prompt</strong> de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">plan.ts</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">planSimple.ts</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">iaSugerencias.ts</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">sugerirMatrizIA.ts</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">sugerirPagosIA.ts</code> y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">analizarEscenariosIA.ts</code> —134 ocurrencias. Eso obligaba a tocar el código para cambiarlo y{" "}

              <strong className="text-foreground">no había forma de testear qué se le manda a la IA</strong>. Ahora vive en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">configuracion.perfil / familia / restricciones / contexto_negocio</code>{" "}

              (columnas nuevas, RLS ya existente), es editable en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/configuracion</code> y se inyecta con{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">bloquePerfil()</code>{" "}

              (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/perfilIA.ts</code>).{" "}

              <strong className="text-foreground">Cero cambios de comportamiento</strong>:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">DEFAULT_PERFIL_IA</code> contiene

              literalmente los textos que estaban hardcodeados, y campo vacío = default, así que

              quien no toque nada recibe prompts idénticos a los de antes (fijado con tests).{" "}

              De paso se{" "}

              <strong className="text-foreground">elimina una duplicación real</strong>:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">DEFAULT_PROMPT_PAGOS</code> estaba

              copiado en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">configStore.tsx</code> y en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">sugerirPagosIA.ts</code> (el comentario

              lo justificaba por una “dependencia circular” que no existía; ya se habían desincronizado).{" "}

              <strong className="text-foreground">FEATURES actualizado</strong> (fila{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/configuracion</code>).

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-29

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Ya hay tests que se ejecutan (y CI que los ejecuta).</strong>{" "}

              Existían 7 ficheros <code className="rounded bg-muted px-1.5 py-0.5 text-xs">*.test.mjs</code> pero{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">package.json</code> no tenía script{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">test</code>: nadie los corría nunca, y 3 de

              los 7 no(arrancaban (importaban <code className="rounded bg-muted px-1.5 py-0.5 text-xs">./plan.ts</code>, que usa el

              alias <code className="rounded bg-muted px-1.5 py-0.5 text-xs">@/…</code> y parameter properties que el

              type-stripping de Node no soporta). Arreglado sin dependencias nuevas:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">scripts/test-alias.mjs</code> resuelve{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">@/…</code> y las rutas relativas sin

              extensión, y <code className="rounded bg-muted px-1.5 py-0.5 text-xs">scripts/run-tests.mjs</code> agrega

              un único veredicto. Nuevo <code className="rounded bg-muted px-1.5 py-0.5 text-xs">npm test</code> (8

              ficheros, 106 aserciones) y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">npm run typecheck</code>, ambos en el

              workflow <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.github/workflows/test.yml</code>.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-29

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Fuera 4 tablas muertas (migration 0030).</strong>{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">public.okrs</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">public.key_results</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">public.hitos</code> y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">public.planes_semanales</code>{" "}

              se crearon en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">0001_init.sql</code> y las

              sustituyeron <code className="rounded bg-muted px-1.5 py-0.5 text-xs">resultados_periodo</code> (0015/0028) y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">plan_semanal_tareas</code> (0009). Tenían{" "}

              <strong className="text-foreground">0 referencias en el código</strong>. Eran la causa de que el

              esquema tuviera{" "}

              <strong className="text-foreground">tres modelos de KR simultáneos</strong>{" "}

              (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">okrs</code> /{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">key_results</code> /{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">resultados_periodo</code>). La migración es

              idempotente y verificada replayando la cadena completa contra Postgres.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-29

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Fuera el segundo sistema de migraciones.</strong>{" "}

              Había 9 ficheros <code className="rounded bg-muted px-1.5 py-0.5 text-xs">supabase/APLICAR-*.sql</code>{" "}

              para pegar a mano en el SQL Editor, que duplicaban migraciones ya versionadas y se habían

              desincronizado. Antes de borrarlos se verificó sentencia por sentencia que no había SQL

              único,{" "}

              <strong className="text-foreground">salvo en APLICAR-0024</strong>: el KR “Alimentación consciente” de

              M8101 y 9 tareas <code className="rounded bg-muted px-1.5 py-0.5 text-xs">N8101-*</code> con sus vínculos

              KR no existían en ningún otro sitio. Se rescató como{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">0031_seed_m8101_kr_y_tareas.sql</code>{" "}

              (verificado 1:1, 25 sentencias) para no perder datos. También se{" "}

              <strong className="text-foreground">corregió un bug real de documentación</strong>:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">eliminarMeta()</code> documentaba que los KRs

              quedaban huérfanos (SET NULL) cuando la FK real es{" "}

              <strong className="text-foreground">ON DELETE CASCADE</strong> — borrarla elimina los KRs. Los

              números duplicados 0027/0028 <strong className="text-foreground">no se renumeran</strong> a propósito

              (rompería el tracking de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">supabase_migrations</code> en producción); queda

              documentado en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">supabase/migrations/README.md</code>.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-28

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Fix raíz: un proyecto ya no muestra 0 tareas.</strong>{" "}

              Una tarea puede colgar de <strong className="text-foreground">tres</strong> sitios:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tareas.proyecto_id</code> (directa),{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tareas.meta_id</code> (dentro de una meta) o{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tareas.resultado_periodo_id</code> (dentro de un KR).{" "}

              Las tareas que viven <strong className="text-foreground">dentro de un KR de una meta</strong> llevan{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">meta_id</code> pero{" "}

              <strong className="text-foreground">NO</strong>{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">proyecto_id</code>. Contar o filtrar solo por{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tareas.proyecto_id</code> devolvía{" "}

              <strong className="text-foreground">0 tareas</strong> en todos los proyectos cuyas tareas están en los KRs de sus metas (justo lo que pasó en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/escenarios</code>). Se afectados{" "}

              <strong className="text-foreground">6 sitios</strong>: el estado medido de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/escenarios</code>, el contador y el PDF de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/proyectos</code>, el filtro{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">?proyecto=</code> de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/tareas</code>, y la distribución por proyecto de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/informes</code>.{" "}

              <strong className="text-foreground">Fix de raíz, no síntoma por síntoma</strong>: nuevo módulo{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/proyectos.ts</code> con{" "}

              <strong className="text-foreground">la regla en un solo sitio</strong> —{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">proyectoEfectivoDeTarea()</code> /{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tareasDeProyecto()</code> /{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tareasPorProyectoEfectivo()</code>. La regla es la que{" "}

              <strong className="text-foreground">ya usaba</strong> el breadcrumb de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">TasksTable</code> desde siempre (si la tarea tiene meta, manda el proyecto de la meta; si no, el{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">proyecto_id</code> directo) — ahora es la única implementación y todas las pantallas quedan alineadas.{" "}

              Test: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">node src/lib/proyectos.test.mjs</code> (11 casos).{" "}

              <strong className="text-foreground">Sin migración</strong> (es lógica de lectura, no de esquema).{" "}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-27

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Nueva pantalla /escenarios: contexto, estado, situación e hipótesis por proyecto.</strong>{" "}

              Capa por encima del ritual (no lo reemplaza) que recoge la idea de

              “un proyecto es vivo, suceden cosas”. Las 3 dimensiones van

              <strong className="text-foreground">separadas y sin solaparse</strong>:{" "}

              <em>Contexto</em> = el pasado (cronología append-only de hechos, cada uno tipado como contexto/estado/situación),{" "}

              <em>Estado</em> = el presente <strong className="text-foreground">medido</strong> (se calcula de las tareas en cada render: total, hechas, abiertas, bloqueadas, vencidas, % avance y próximo vencimiento — no es una tabla, porque una tabla de estado se pudre),{" "}

              <em>Situación</em> = el presente <strong className="text-foreground">interpretado</strong> (nota manual + la lectura que devuelve la IA). El botón{' '}

              <strong className="text-foreground">“✨ Analizar escenarios”</strong> pide a la IA los escenarios del proyecto agrupados por categoría (riesgos / oportunidades / puntos ciegos / wildcard), cada uno con probabilidad (dato secundario), estrategia accionable, justificación e indicador de validación; el más probable sale destacado, y se guarda el <strong className="text-foreground">historial</strong> de todos los análisis (la lectura cambia con los nuevos hechos). El prompt está adaptado de{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">fooday-intelligence-core/agents/agente-generador-hipotesis.md</code>. Nueva migration{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">0029</code> (2 tablas: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">proyecto_eventos</code> y{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">proyecto_analisis</code>), nuevo módulo IA{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/escenarios/analizarEscenariosIA.ts</code> y helper compartido de llamada al LLM{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/llm.ts</code>. La fricción se mantiene baja:{' '}

              <strong className="text-foreground">un solo punto de entrada</strong> (la lista de proyectos) y el ritual semanal del domingo enlaza a{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/escenarios</code> desde{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/semana</code> — no añade pasos. Enlace en el sidebar (Estrategia) y fila nueva en el{' '}

              <strong className="text-foreground">ritual semanal</strong> (domingo, tras planificar).{' '}

              <strong className="text-foreground">FEATURES actualizado</strong> (fila{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/escenarios</code>).{' '}

              <em className="text-muted-foreground">Migración ya versionada: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">supabase/migrations/0029_escenarios_proyecto.sql</code> (se aplica con <code className="rounded bg-muted px-1.5 py-0.5 text-xs">npx supabase db push</code>).</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-26

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Proyectos: botón Editar + fix de &ldquo;tabla vacía&rdquo; al pulsar &ldquo;ver&rdquo; + sección &ldquo;metas sin proyecto&rdquo;.</strong>{" "}

              Tres cambios relacionados con <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/proyectos</code>:

              <em> (1)</em> cada card de proyecto gana un botón{' '}

              <strong className="text-foreground">Editar</strong> (icono lápiz) que abre un modal ligero con nombre, color, descripción y área (mismos campos que el formulario de creación, precargados con los valores actuales). Al guardar llama a{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">actualizarProyecto</code> ya existente y recarga la lista. Implementación: nuevo componente{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/components/EditarProyectoModal.tsx</code>.{' '}

              <em>(2)</em> al pulsar &ldquo;ver&rdquo; (que navega a <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/tareas?proyecto=X</code>) el filtro de estado por defecto era &ldquo;activas&rdquo; y descartaba las tareas hechas/archivadas del proyecto, dejando la tabla vacía en cualquier proyecto ya cerrado o arrastrado en cascada. Fix mínimo: si la URL trae <code className="rounded bg-muted px-1.5 py-0.5 text-xs">?proyecto=X</code>, el filtro se inicializa a &ldquo;todas&rdquo; para que la vista del proyecto sea completa. Sin migración ni cambio en mutaciones (la query de proyecto a tareas ya estaba bien; era solo la preselección de estado en el cliente).{' '}

              <em>(3)</em> abajo del grid de proyectos aparece ahora una sección ámbar{' '}

              <strong className="text-foreground">&ldquo;⚠️ N metas sin proyecto&rdquo;</strong> con las metas huérfanas (aquellas con <code className="rounded bg-muted px-1.5 py-0.5 text-xs">proyecto_id = null</code>, permitido por migration 0024). Las metas con estado <code className="rounded bg-muted px-1.5 py-0.5 text-xs">archivada</code> se ocultan (no son accionables y solo contaminarían la vista); si todas las huérfanas están archivadas la sección no se muestra, y si hay mezcla aparece un paréntesis <em>&ldquo;(N archivadas ocultas)&rdquo;</em>. Cada meta huérfana se muestra como chip con su dot de color por estado + link a{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/detalle?id=…</code>. El patrón es simétrico al que ya tiene <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/areas</code> para los proyectos sin área.{' '}

              <em>(4)</em> nueva acción <strong className="text-foreground">Eliminar meta</strong> en la card de cada meta en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code> (esquina superior derecha, junto a Editar/WIG/Archivar). El confirm muestra preview del impacto: KRs que quedarán huérfanos + tareas (activas y hechas/archivadas) que se desvincularán + liberación del slot de WIG si lo tenía. Nueva mutación{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">eliminarMeta(id)</code> en{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/mutations.ts</code> que aprovecha el{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ON DELETE SET NULL</code> de{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tareas.meta_id</code> y el{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ON DELETE CASCADE</code> de{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">okrs.meta_id</code> /{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">hitos.meta_id</code> de migration 0001: las tareas <strong>no se borran</strong>, solo se desvinculan; KRs e hitos se borran. Confirm recuerda explícitamente &ldquo;💡 si quieres dejarla de lado pero recuperarla, usa Archivar&rdquo; para que Archivar siga siendo el camino reversible por defecto.{' '}

              <strong className="text-foreground">FEATURES actualizado</strong>{" "}

              (fila <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/proyectos</code>).{' '}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales. Es una mejora de UX en una pantalla de gestión existente.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-blue-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-blue-700 dark:text-blue-300 sm:text-sm">

              2026-10-15

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Reordenado el menú Estrategia + nueva página /areas.</strong>{" "}

              Bloque "Estrategia" del sidebar pasa a (en este orden):

              <strong className="text-foreground"> 1. Norte · 2. Áreas · 3. Proyectos · 4. Metas · 5. Agente · 6. Plan trimestral</strong>.

              Las áreas son las áreas de responsabilidad (ya existían en BD, tabla{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">areas</code>{" "}

              migration 0001) y ahora tienen página propia{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/areas</code>{" "}

              estilo /proyectos con CRUD (crear/editar/eliminar + color) +

              listado de proyectos hijos por área + sección "⚠️ proyectos sin área"

              para que David no pierda los huérfanos. Mutaciones nuevas en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/mutations.ts</code>:

              <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">crearArea()</code>,

              <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">eliminarArea()</code>{" "}

              (el update de nombre/color va inline en la página; podría

              convertirse en helper dedicado si se reusa). Icono nuevo{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">IconLayers</code>{" "}

              añadido al final de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/components/icons.tsx</code>.

              <strong className="text-foreground"> Sin migración nueva</strong>:

              la tabla <code className="rounded bg-muted px-1.5 py-0.5 text-xs">areas</code> ya

              tenía políticas RLS (own_insert/own_update/own_delete) y las FKs{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ON DELETE SET NULL</code>,

              así que eliminar un área no rompe proyectos (pasan a "Sin área")

              ni metas ni tareas. FEATURES actualizado (nueva fila /areas bajo

              "Identidad y horizonte"). Sidebar reordenado (bloque 2).

              Regla de sincronización AGENTS.md cumplida en esta sesión.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-blue-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-blue-700 dark:text-blue-300 sm:text-sm">

              2026-10-15

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">/matriz — vista 2D Eisenhower con drag &amp; drop + IA “Sugerir redistribución”.</strong>{" "}

              Nueva página <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/matriz</code>{" "}

              (debajo de “Prioridad” en el sidebar, bloque Ejecución) que

              distribuye las tareas activas en 4 cuadrantes calculados en

              JS desde <code className="rounded bg-muted px-1.5 py-0.5 text-xs">fecha_fin</code>{" "}

              + <code className="rounded bg-muted px-1.5 py-0.5 text-xs">meta.es_wig</code>.

              <strong className="text-foreground"> Sin migración.</strong> La

              clasificación (urgencia × importancia → cuadrante) vive en

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/tareas/matriz.ts</code>; el

              grid 2×2 con drag &amp; drop en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/components/tareas/MatrizEisenhower.tsx</code>{" "}

              (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">@dnd-kit/core</code>, ya

              instalado). El drop reasigna{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">prioridad</code>{" "}

              según el cuadrante destino (Q1→critica, Q2→alta, Q3→media, Q4→baja).

              <br />

              <br />

              <strong className="text-foreground">Botón IA.</strong>{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/tareas/sugerirMatrizIA.ts</code>{" "}

              (patrón <code className="rounded bg-muted px-1.5 py-0.5 text-xs">sugerirPagosIA</code>;

              JSON estricto, saneador que valida Q1..Q4).{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">SugerirMatrizModal</code>{" "}

              con revisión por fila (override del cuadrante), checkbox para

              excluir y batch apply. Mutación nueva{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">aplicarPrioridadesTareas()</code>{" "}

              en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/mutations.ts</code>{" "}

              (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">Promise.allSettled</code>,

              pasa por <code className="rounded bg-muted px-1.5 py-0.5 text-xs">actualizarTarea</code>{" "}

              para mantener el invariante de RLS).

              <br />

              <br />

              <strong className="text-foreground">UX.</strong>{" "}

              Filtros “solo WIGs-meta” y “solo con fecha”. HelpDrawer

              específico. Si la prioridad manual no coincide con el cuadrante

              calculado, las cards llevan un puntito violeta junto al título.

              Sincronizado con FEATURES y Aplicación pilar 4.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-violet-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-violet-700 dark:text-violet-300 sm:text-sm">

              2026-10-15

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Botón IA “✨ Sugerir pagos” en /pagos (migration 0027) + prompt editable en /configuracion.</strong>{" "}

              Nuevo botón en la cabecera de /pagos que llama a la IA con los

              pagos activos y devuelve sugerencias de programación para los

              próximos 6 lunes. Modal de revisión (estilo SugerirWigsModal):

              cada fila muestra el pago actual + fecha sugerida + importe sugerido

              + motivo + checkbox. El usuario marca qué aplicar y pulsa

              “Aplicar N marcadas”. La IA <strong className="text-foreground">solo sugiere</strong>;

              tú decides. Aplica únicamente cambios en

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">fecha_pago_programada</code>{" "}

              + pone estado <code className="rounded bg-muted px-1.5 py-0.5 text-xs">programado</code>;

              NO registra pagos parciales (para eso está el flujo normal).

              <br />

              <br />

              <strong className="text-foreground">Prompt editable.</strong>{" "}

              Nueva columna

              <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">prompt_pagos TEXT</code>{" "}

              en la tabla <code className="rounded bg-muted px-1.5 py-0.5 text-xs">configuracion</code>{" "}

              (migration 0027). Nueva sección “Prompt de pagos (IA)” en

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/configuracion</code>{" "}

              con textarea monoespaciado, botón “Restaurar ejemplo” y contador

              de chars. El prompt por defecto es snowball + ingresos

              viernes/sábado + anticipar vencimientos al lunes anterior.

              Si está vacío en BD, la app usa

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">DEFAULT_PROMPT_PAGOS</code>{" "}

              en runtime (exportado tanto de

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">configStore.tsx</code>{" "}

              como de

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">sugerirPagosIA.ts</code>;

              si lo cambias, cambia los dos sitios).

              <br />

              <br />

              <strong className="text-foreground">Implementación.</strong>{" "}

              Archivos nuevos: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">supabase/migrations/0027_configuracion_prompt_pagos.sql</code>,

              <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/pagos/sugerirPagosIA.ts</code>{" "}

              (buildPrompt + sanear + JSON estricto, mismo patrón que

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">motorPriorizacion.ts</code>),

              <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">src/components/pagos/SugerirPagosModal.tsx</code>{" "}

              (revisión + checkboxes + per-row apply + batch apply).

              Mutación nueva: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">aplicarSugerenciasPagos()</code>{" "}

              en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/pagos/mutations.ts</code>{" "}

              (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">Promise.allSettled</code> con

              conteo de aplicadas vs fallidas por RLS).

              <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">configStore.tsx</code>{" "}

              extendido para hacer upsert del <code className="rounded bg-muted px-1.5 py-0.5 text-xs">prompt_pagos</code>{" "}

              (RLS existente aplica). Actualizado FEATURES (fila

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/pagos</code>),

              Aplicación en la app (pilar 3 · Tiempo), este changelog y

              sincronizado con <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metodologia</code>{" "}

              §Apéndice Bucle de equilibrio.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-emerald-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 sm:text-sm">

              2026-10-15

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Banner mental arriba de /tareas/pendientes-respuesta: «No te preocupes de lo que está pendiente de los demás».</strong>{" "}

              Reframe psicológico (estoico/Covey) sin lógica ni BD: emerald+teal,

              cita a Covey («círculo de influencia vs preocupación») y Epicteto

              («preocúpate solo de lo que depende de ti»). Refuerza la regla

              operativa del panel («el panel debería ser pequeño, tu única acción

              posible es el follow-up») con la regla mental («si hoy no toca,

              déjalo aquí — el panel te lo recordará cuando lleve demasiado

              tiempo esperando»).

              <br />

              <br />

              <strong className="text-foreground">Implementación.</strong>{" "}

              Un único{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">&lt;aside role=&quot;note&quot;&gt;</code>{" "}

              encima del título en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/app/tareas/pendientes-respuesta/page.tsx</code>.

              Cero cambio en BD, queries, mutaciones ni estado. Solo JSX + texto.

              Actualizado Pilar 4 («Pendientes de respuesta: lo que NO depende de

              ti»), Aplicación en la app (pilar 4), fila del índice de features

              (FEATURES) y este changelog. Sincronización equivalente en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metodologia</code>{" "}

              §8.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-amber-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-amber-700 dark:text-amber-300 sm:text-sm">

              2026-10-15

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">/Hoy: nuevo panel ‘Tareas con fecha’ entre los WIGs-tareas y el Plan de hoy.</strong>{" "}

              Panel ámbar que lista las tareas con{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">estado=&apos;pendiente&apos;</code>{" "}

              que tengan{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">deadline</code> o{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">fecha_fin</code>, ordenadas

              <strong className="text-foreground"> ascendente</strong> por fecha: las vencidas

              arriba del todo (badge rojo “retrasada Xd”), después HOY (badge ámbar),

              después futuras. Cada fila tiene un ☐ para marcar hecha{" "}

              <strong className="text-foreground">inline</strong> (optimista: la fila se

              oculta al instante; si falla, revierte y muestra el error). Si hay más de 8,

              sale un enlace “+N más con fecha en /tareas” al final del panel. Si no hay

              tareas pendientes con fecha, el panel no se pinta (no contamina la pantalla).

              <br />

              <br />

              <strong className="text-foreground">Implementación.</strong>{" "}

              Reutiliza el listado{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">data.pendientes</code>{" "}

              que ya carga <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/</code>{" "}

              desde <code className="rounded bg-muted px-1.5 py-0.5 text-xs">fetchTareas(&apos;pendiente&apos;)</code>:

              cero fetch nuevo, cero cambio en queries.ts. Estado local para el check

              optimista (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">ocultas: Set&lt;string&gt;</code>)

              + reload del fetch global al confirmar. <strong className="text-foreground">FEATURES actualizado</strong>{" "}

              (fila <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/</code>, propósito ampliado)

              y HelpDrawer de <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/</code>{" "}

              con un item nuevo en el Pilar 3 (Tiempo).

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-violet-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-violet-700 dark:text-violet-300 sm:text-sm">

              2026-10-14

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Botones IA puntuales: extraer tareas de un email/contexto (/tareas/inbox) y sugerir 3 siguientes acciones (/tareas).</strong>{" "}

              Dos botones nuevos que siguen el mismo principio del botón

              ya existente “Sugerir 3 WIGs” en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code>:

              la IA <strong className="text-foreground">solo sugiere</strong>,

              tú editas y confirmas; nunca escribe en la BD sin tu OK.

              <br />

              <br />

              <strong className="text-foreground">(1) /tareas/inbox — “Sugerir tareas con IA”.</strong>{" "}

              Nuevo panel violeta con un <code className="rounded bg-muted px-1.5 py-0.5 text-xs">textarea</code>{" "}

              para pegar un email, un mensaje o un contexto. El botón “Sugerir

              tareas” llama a la IA, que devuelve 1–8 sugerencias de tareas

              accionables (título, descripción opcional, prioridad, motivo

              corto y, si encaja, asociación a un proyecto existente).

              Antes de añadirlas al inbox se muestran en un modal con cada

              fila editable: checkbox para descartar, input para el título,

              textarea para la descripción y select para la prioridad. Solo al

              pulsar “Añadir N tareas” se persisten (vía{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">crearTarea()</code>).

              Si fallan algunas, las que se crearon se quedan y las que no

              se reintentan desde el formulario.

              <br />

              <br />

              <strong className="text-foreground">(2) /tareas — “Sugerir 3 siguientes acciones”.</strong>{" "}

              Nuevo botón en la cabecera, junto al HelpDrawer. Mira{" "}

              <strong className="text-foreground">TODA</strong> la lista

              abierta (tareas con{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">estado ≠ &apos;hecha&apos; ∧ &apos;archivada&apos;</code>{" "}

              — incluye inbox, tareas con meta y tareas sueltas) y los{" "}

              <strong className="text-foreground">argumentos</strong> de cada

              una: meta + código, KR, prioridad, deadline, ámbito, tags,

              si es WIG y días que lleva abierta. Pasa también los WIGs

              activos (ancla al foco del ciclo) y los proyectos activos (por

              si la IA quiere sugerir asociación). El prompt pide 3

              acciones concretas para hoy/mañana, con razón mirando esos

              argumentos. Mismo modal de revisión que (1) — la IA sugiere,

              tú editas y confirmas.

              <br />

              <br />

              <strong className="text-foreground">Implementación.</strong>{" "}

              Nuevo módulo{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/iaSugerencias.ts</code>{" "}

              con dos funciones puras:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">sugerirTareasDesdeContextoIA()</code>{" "}

              y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">sugerirProximasAccionesIA()</code>.

              Reutilizan el parser robusto de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">llm-parser.ts</code>{" "}

              (sin Zod — coherente con el resto del proyecto) y el helper

              de timeout de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ai-timeout.ts</code>.

              El provider, modelo y API key se leen de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">useConfig()</code>{" "}

              (mismo flujo que el resto de botones IA). Nuevo componente

              reutilizable{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/components/SugerenciasTareasModal.tsx</code>{" "}

              que sirve a los dos botones (DRY).{" "}

              <strong className="text-foreground">FEATURES actualizado</strong>{" "}

              (filas <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/tareas/inbox</code>{" "}

              y <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/tareas</code>) y

              HelpDrawer de ambas rutas con el item correspondiente.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-13

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Tareas: flag ⏳ “pendiente de respuesta” + panel /tareas/pendientes-respuesta.</strong>{" "}

              Migration 0026. Dos cambios relacionados con el

              “Waiting For” de GTD: (1) las tareas admiten un flag binario

              <code className="mx-1 rounded bg-muted px-1 py-0.5 text-xs">pendiente_respuesta</code>{" "}

              (con timestamp

              <code className="mx-1 rounded bg-muted px-1 py-0.5 text-xs">pendiente_respuesta_at</code>{" "}

              para ordenar por antigüedad). El flag es un ATRIBUTO SEMÁNTICO

              independiente de <code className="rounded bg-muted px-1 py-0.5 text-xs">estado</code>:

              la tarea puede estar pendiente, en_progreso o hecha; el flag solo

              dice “mi próximo paso depende de que alguien me conteste”. Toggle

              con icono de reloj ⏳ al lado de la diana 🎯 de WIG en cada fila

              de /tareas. (2) Nueva página{" "}

              <Link href="/tareas/pendientes-respuesta" className="font-medium text-foreground underline underline-offset-4">

                /tareas/pendientes-respuesta

              </Link>{" "}

              con todas las que tienen el flag activo, ordenadas por

              antigüedad (las más viejas primero — lo que más probablemente

              se te ha caído del radar). Métricas: total esperando + cuántas

              hechas con flag activo (= probablemente ya respondieron, falta

              destildar) + cuál es la más antigua. Botón

              “✓ Respuesta recibida” para destildar en un click. Entrada

              nueva en el sidebar (Ejecución) con icono de reloj. FEATURES

              actualizado (filas /tareas y /tareas/pendientes-respuesta).{" "}

              <em className="text-muted-foreground">Sin cambios de rituales.

              Es un nuevo patrón arquitectónico: lo que NO depende de ti

              se gestiona aparte para no contaminar la lista principal.

              Sección “Pendientes de respuesta” añadida al Pilar 4, y nueva

              SECCIÓN 8 en /metodologia (“Lo que NO depende de ti: panel

              de pendientes de respuesta”).</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-24

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Exportar proyecto a PDF desde /proyectos.</strong>{" "}

              Cada card de proyecto tiene ahora un botón{' '}

              <strong className="text-foreground">“PDF”</strong> con icono de archivo que abre un modal de <strong className="text-foreground">vista previa</strong> con el documento estructurado:{" "}

              <em>(1) portada con nombre, área, color, totales y fecha de generación;</em>{' '}

              <em>(2) contexto general: descripción, estado (activo/archivado), color, totales;</em>{' '}

              <em>(3) metas hijas con sus KRs (resultados_periodo) y las tareas dentro de cada KR;</em>{' '}

              <em>(4) tareas no recurrentes del proyecto;</em>{' '}

              <em>(5) tareas recurrentes.</em>{' '}Las secciones 4 y 5 listan{' '}

              <strong className="text-foreground">todas las tareas</strong>, hechas y no hechas (las hechas aparecen tachadas para distinguirlas a simple vista), ordenadas por estado y luego por fecha de creación. El modal tiene un botón{" "}

              <strong className="text-foreground">“Imprimir / Guardar PDF”</strong> que dispara el diálogo nativo del navegador (doble{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">requestAnimationFrame</code> para evitar problemas de timing); el usuario elige “Guardar como PDF” en el desplegable de destino. Cero librerías externas (sin jsPDF ni html2canvas), todo CSS nativo:{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">@media print</code> en{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">globals.css</code> oculta el chrome del modal (toolbar, backdrop, scroll) y deja solo el reporte en formato A4. Implementación: nuevo componente{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ProyectoReport</code> + componente modal{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ReporteModal</code> dentro de{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/app/proyectos/page.tsx</code> + helper{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">cargarDatosProyectoParaReporte</code> en{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/exportarProyecto.ts</code> que hace 6 queries en paralelo (proyecto, metas del proyecto, todos los resultados_periodo, periodos, todas las tareas del proyecto, áreas) y las agrupa en cliente. FEATURES actualizado (fila /proyectos).{' '}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales. Es una nueva capacidad: el humano puede “ver el proyecto entero de un vistazo” y exportarlo a PDF sin abrir cada sección de la app.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-23

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Botón "✨ Generar tareas con IA" dentro de cada KR en /metas/detalle.</strong>{" "}

              Hasta ahora el único flujo de generación por IA regeneraba el plan entero (KRs + tareas + hábitos). Si un KR ya estaba creado pero sin tareas, o si querías ampliarlo, no había botón granular: o regenerabas todo, o escribías las tareas a mano. Ahora cada tarjeta de KR tiene su propio botón{' '}

              <strong className="text-foreground">"Generar tareas con IA"</strong> que llama a un nuevo helper{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">generarTareasParaKrIA</code> en{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/plan.ts</code>. Ese helper: (1) pide a la IA SOLO las tareas de ese KR, con la meta, la métrica, la unidad temporal y el contexto del proyecto padre (mismo que el plan completo); (2) le pasa la lista de tareas ya existentes para que no repita ninguna; (3) deduplica de nuevo en el cliente (case-insensitive, trim); (4) materializa cada tarea con{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">crearTareaConIA</code> +{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">setRecurrencia</code> (mismos helpers que el apply del plan completo — sin reinventar nada). Reutiliza el pipeline robusto:{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">llamarLLM</code> +{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">extraerJSON</code> +{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">saneKrsFromParsed</code>, con nuevo esquema{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ESQUEMA_TAREAS_KR</code> que valida la estructura de respuesta. Estado local en la tarjeta: muestra progreso ("Generando…", "Creando N tareas…", "Listo: N tareas") y errores inline. Si la IA no propone tareas nuevas, se lo decimos al usuario en vez de presentar un éxito vacío. El contexto del proyecto se calcula una sola vez en el componente padre (useMemo) y se comparte con el botón "Generar plan completo", evitando duplicación de código.{" "}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-22

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Fix raíz: unidades_disponibles en /metas/detalle y single-source-of-truth en generarPlanMetaIA.</strong>{" "}

              El bug{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">raw_krs=9, saneados=0</code>{" "}

              se reproducía en{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/detalle</code> porque esa página llamaba a{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">generarPlanMetaIA</code> sin pasar{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">unidades_disponibles</code>. Solución: (1) nuevo helper

              reutilizable <code className="rounded bg-muted px-1.5 py-0.5 text-xs">construirUnidadesParaPlan</code> en{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/plan.ts</code> — meses del rango si hay fechas, 4

              trimestres si no. (2) <code className="rounded bg-muted px-1.5 py-0.5 text-xs">generarPlanMetaIA</code> ahora

              siempre deriva las unidades internamente si el caller no las pasa, garantizando que el prompt y el saneador usen

              EXACTAMENTE la misma lista. (3) <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/detalle</code>{" "}

              y <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/agente</code> usan el helper compartido (DRY).

              Bonus: log mejorado cuando <code className="rounded bg-muted px-1.5 py-0.5 text-xs">saneados=0</code> muestra

              unidades pedidas vs aceptadas (causa clara), y las funciones lanzan error si la IA no devolvió KRs válidos

              en vez de presentar un plan vacío como éxito.{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">contexto_proyecto</code>{" "}

              se pasa también desde la página de detalle cuando la meta pertenece a un proyecto (sin inventar asociaciones).{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/sw.js</code> v2→v3: no cachea navegaciones con

              query params y devuelve 504 explícito en offline en vez de{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">Response.error()</code> críptico.{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">configStore</code>: logs con{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">code/message/details/hint</code> de Supabase (sin

              filtrar API key) y detección de RLS bloqueante (upsert con 0 filas). Tests nuevos:{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">plan-unidades.test.mjs</code> (15 casos) +{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">llm-retry.test.mjs</code> (8 casos) +{' '}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">configStore.test.mjs</code> (4 casos).{' '}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-21

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Refactor: parser y validación LLM + contexto de proyecto + dedupe de tareas.</strong>{" "}

              Tres bloques: (1) nuevo módulo{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/llm-parser.ts</code>{" "}

              centraliza la extracción del JSON de la respuesta del LLM

              (limpieza de <code className="rounded bg-muted px-1.5 py-0.5 text-xs">&lt;think&gt;</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">```</code>, razonamiento,

              balanceo de llaves sin regex frágiles) y añade un

              validador de esquema manual (sin dependencias) con{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ESQUEMA_PLAN_META</code>{" "}

              y <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ESQUEMA_CLASIFICADOR</code>.{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">llamarLLM</code> usa este

              parser y valida contra esquema cuando se le pasa uno.

              Si la validación falla, lanza{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">LLMSchemaError</code> con

              qué campo falló. (2) el agente pasa el contexto del

              proyecto padre a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">generarPlanMetaIA</code>{" "}

              (nombre, descripción, área). Esto evita que la IA

              malinterprete palabras ambiguas: “local” en un proyecto

              de pizzería = local comercial para pizzería, no un bar

              genérico. (3) dedupe de tareas por título normalizado en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">aplicarKrsYTareasEnMeta</code>:

              si una tarea con el mismo título ya existe, no se crea

              de nuevo. Protege contra reintentos. Tests:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">src/lib/llm-parser.test.mjs</code>,{" "}

              31 casos — 31/31 pasan.{" "}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-rose-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-rose-700 dark:text-rose-300 sm:text-sm">

              2026-10-20

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Bugfix: timeout IA 45s→90s + detección de plan vacío (éxito falso).</strong>{" "}

              Síntoma: David vio en consola <code className="rounded bg-muted px-1.5 py-0.5 text-xs">[Agente] ❌ plan falló para "...": La IA no respondió a tiempo (más de 87s, prompt de 4159 chars)</code>{" "}

              en 2 de 4 metas, y las otras 2 marcaban <code className="rounded bg-muted px-1.5 py-0.5 text-xs">✅ 0 KRs + 0 KRs + 0 tareas</code>{" "}

              — éxito falso porque la IA devolvía <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{"{krs: []}"}</code> y

              el motor no lanzaba error. Dos fixes: (a){" "}

              <strong className="text-foreground">ai-timeout.ts</strong>: base

              45s→90s, ratio 1s/100ch→1.5s/100ch, max 180s→240s. Para

              prompts de 4-5KB ahora se permite hasta 153s en vez de 87s.

              (b) <strong className="text-foreground">/agente</strong>:

              tras llamar a <code className="rounded bg-muted px-1.5 py-0.5 text-xs">generarPlanMetaIA</code>,

              si <code className="rounded bg-muted px-1.5 py-0.5 text-xs">plan.krs.length === 0</code>{" "}

              Y la meta no tenía KRs previos, marcamos el plan como

              fallido (error explícito en el panel diagnóstico) en vez

              de reportar <code className="rounded bg-muted px-1.5 py-0.5 text-xs">0 KRs</code>{" "}

              como si fuera un éxito. Esto permite distinguir “la IA no

              generó nada” de “la meta ya estaba bien y no hacía falta

              añadir más”. Si David ve el plan vacío persistente, lo

              lógico es reintentar la generación clicando otra vez en

              Aplicar (las metas ya están creadas, así que la fase 2 se

              vuelve a intentar sola).{" "}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-rose-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-rose-700 dark:text-rose-300 sm:text-sm">

              2026-10-19

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Bugfix reloj desincronizado (PGRST303 / JWT issued at future).</strong>{" "}

              Síntoma: David reportó que el agente creaba las metas pero

              no generaba las tareas ni los hábitos. Causa raíz: el

              reloj de su dispositivo estaba adelantado respecto al

              servidor PostgREST; los JWT que se firman localmente

              aparecen como del futuro y Supabase los rechaza con{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">PGRST303</code>{" "}

              (RLS evalúa <code className="rounded bg-muted px-1.5 py-0.5 text-xs">auth.uid()</code>{" "}

              = null). Resultado: las queries de lectura fallaban en

              todas las pantallas y los inserts de la fase 2 (plan

              completo) se abortaban silenciosamente en el catch del

              bucle. Solución: nuevo store global{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/clockSkew.ts</code>{" "}

              que detecta PGRST303 / JWT future / clock skew en

              cualquier error de <code className="rounded bg-muted px-1.5 py-0.5 text-xs">useData</code>{" "}

              y reporta un banner sticky arriba de toda la app

              (AppShell) con la solución. Además, el panel de

              diagnóstico del agente muestra un banner ámbar específico

              si el flujo de aplicar detectó el problema (motivo

              exacto, no genérico). La solución real sigue siendo

              arreglar el reloj del dispositivo: <strong className="text-foreground">ajustes

              → fecha y hora → automático</strong>. FEATURES

              actualizado (fila /agente, propósito ampliado con

              mención del clock skew).{" "}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-18

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">/docs: glosario “la casa de tus objetivos” + /metas/detalle: botón ✨ Generar plan con IA.</strong>{" "}

              Dos cambios: (1) nueva sección <strong className="text-foreground">“Glosario · Arquitectura en 4 capas”</strong> al

              principio de <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/docs</code> con

              la metáfora casa/habitación/mueble/tarea/hábito explicada sin

              jerga, más una subsección que aclara cómo encaja el botón IA

              de cada capa (/agente → /metas/nueva+EditarMetaModal → KR

              concreto). (2) el botón <strong className="text-foreground">“✨ Generar plan con

              IA”</strong> ya estaba en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code> y en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">EditarMetaModal</code>,

              pero faltaba en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/detalle</code>{" "}

              — que es donde David más tiempo pasa mirando una meta ya

              creada. Ahora al pulsar genera KRs+tareas+hábitos para esa

              meta concreta, respeta KRs existentes (no duplica, les añade

              tareas) y respeta el rango real (migration 0025) si lo

              tiene. FEATURES actualizado (fila /metas/detalle añadida).{" "}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales. La

              respuesta a “cómo creo las tareas a partir de la meta” ahora es

              obvia: agente → botón IA en la meta.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-17

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">/metas: botón archivar en cada card + filtro "🗄️ Archivadas".</strong>{" "}

              Antes la única forma de archivar una meta era entrar a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">EditarMetaModal</code>{" "}

              y cambiar el estado. Ahora cada card de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code>{" "}

              tiene un tercer botón (icono de archivador) al lado del

              lápiz y de la WIG. Pulsarlo archiva la meta (estado

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs"> archivada</code>); la

              meta desaparece del listado por defecto y aparece en el

              nuevo filtro “🗄️ Archivadas” de la barra de ámbito. La

              meta archivada deja de contar para WIGs (3/3 libres

              otra vez) pero sus KRs y tareas NO se archivan

              automáticamente — eso se hace desde sus propias pantallas

              (consistente con el principio de “arrastrar la cascada es

              decisión humana, no implícita”). El confirm avisa del

              alcance (“tus N KRs y M tareas NO se archivan

              automáticamente — hazlo desde sus pantallas si quieres”).

              FEATURES actualizado (fila /metas).{" "}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-16

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Plan completo en /agente + archivado en cascada en /proyectos.</strong>{" "}

              Tres cambios alineados con la regla “plan entero o nada”: (1){" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/agente</code>{" "}

              ahora genera el plan completo (KRs + tareas + hábitos) en una

              segunda fase automática, una llamada a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">generarPlanMetaIA</code>{" "}

              por meta (reutiliza el motor ya testeado de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code> y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">EditarMetaModal</code>), con{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">saltarExistentes=true</code>{" "}

              para no duplicar el KR inicial. Si una meta falla, las otras

              siguen; el panel diagnóstico del árbitro (sesiones

              anteriores) lista por meta cuántas KRs+tareas se generaron

              y el motivo del fallo si lo hubo. Spinner en el botón

              Aplicar muestra “Generando plan para meta N/M…”. Resumen

              final en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">sessionStorage</code>{" "}

              para que el detalle de la primera meta lo muestre como

              banner. (2){" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/proyectos</code>{" "}

              archiva en cascada: al archivar un proyecto se archivan

              sus metas hijas + las tareas de esas metas + las tareas

              asignadas directamente al proyecto. La función nueva{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">archivarProyectoEnCascada</code>{" "}

              (en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">mutations.ts</code>)

              respeta metas/tareas ya completadas o hechas (no se

              revierte el progreso) y devuelve el conteo para que la UI

              lo muestre en el confirm. (3) Tanto archivar como

              eliminar tienen confirm con preview de impacto (“esto

              arrastrará N metas y M tareas”). Eliminar sigue con{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ON DELETE SET NULL</code>{" "}

              de la FK (las metas quedan huérfanas pero vivas, no se

              borra nada físicamente). FEATURES actualizado (filas

              /agente y /proyectos).{" "}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales. El

              proyecto, la meta, los KRs y las tareas siguen siendo las 4 capas del modelo;

              ahora el agente las crea todas en una sola transacción y el ciclo de vida del

              proyecto es coherente (archivar arrastra, eliminar avisa).</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-15

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">/proyectos: card del proyecto ahora lista las metas hijas (migration 0024).</strong>{" "}

              Antes la página <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/proyectos</code>{" "}

              solo mostraba el conteo de tareas por proyecto. Si el agente creaba un proyecto con 4

              metas hijas (caso real: “Renegociar el alquiler de Sol de Nit”), las metas vivían en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code> como cards sueltas sin

              agrupación visible — el humano tenía que recordar qué metas colgaban de qué proyecto.

              Ahora cada card de <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/proyectos</code>{" "}

              lista sus metas hijas con: dot de estado (sin empezar / en progreso / bloqueada /

              completada / archivada), código + título clicable a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/detalle</code>{" "}

              y marcador de WIG si la meta está marcada como foco. Implementación: una query

              adicional a <code className="rounded bg-muted px-1.5 py-0.5 text-xs">fetchMetas()</code> y

              agrupación en cliente por <code className="rounded bg-muted px-1.5 py-0.5 text-xs">proyecto_id</code>{" "}

              (las metas sin proyecto se ignoran aquí). FEATURES actualizado (fila /proyectos).{" "}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-14

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Migración 0025: rango real en las metas (fin del sesgo a 4 trimestres).</strong>{" "}

              Los tres huecos que veías en el planificador —(1) propuesta cerrada a Q1–Q4 aunque estuviéramos en Q4; (2) metas pequeñas de 2 semanas infladas a 4 trimestres, metas grandes de 6+ meses comprimidas; (3) imposibilidad de bloquear una fecha como dura— quedan cerrados con dos date inputs reales en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code>{" "}

              (inicio con default hoy, límite opcional) y un checkbox “🔒 Fecha crítica”. El motor del planificador (en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/plan.ts</code>

              ) trabaja ahora con <em>unidades de tiempo</em> (trimestre <em>o</em> mes), no solo trimestres: si la meta cabe en un mes devuelve 1 mes; si dura 8 meses devuelve 8. El campo libre{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">plazo</code>{" "}

              (texto) se conserva por compat pero ya no es la fuente de verdad. Migration nueva:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">0025_metas_fecha_inicio_fin_bloqueada.sql</code>{" "}

              añade <code className="rounded bg-muted px-1.5 py-0.5 text-xs">metas.fecha_inicio_meta</code>{" "}

              (date) y <code className="rounded bg-muted px-1.5 py-0.5 text-xs">metas.fecha_fin_bloqueada</code>{" "}

              (bool default false), más la RPC{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ensure_periodos_meses(anio, mes_inicio, mes_fin)</code>{" "}

              que crea periodos mensuales idempotentemente. Helpers exportados nuevos:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">parsearMesesDeRango()</code>{" "}

              y <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ensurePeriodosMeses()</code>{" "}

              (mutations). El tipo <code className="rounded bg-muted px-1.5 py-0.5 text-xs">KrGenerado</code>{" "}

              sustituye <code className="rounded bg-muted px-1.5 py-0.5 text-xs">trimestre</code>{" "}

              fijo por <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{`{ unidad_tiempo: 'trimestre' | 'mes', trimestre?: 1..4, mes?: 1..12 }`}</code>; el viejo{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">trimestres_usados</code>{" "}

              pasa a <code className="rounded bg-muted px-1.5 py-0.5 text-xs">unidades_usadas: Array&lt;{`{unidad, numero}`}&gt;</code>. Los tres callers de <code className="rounded bg-muted px-1.5 py-0.5 text-xs">aplicarKrsYTareasEnMeta()</code>{" "}

              (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/agente</code> y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">EditarMetaModal</code>) ya están migrados: limpian periodos, construyen un <code className="rounded bg-muted px-1.5 py-0.5 text-xs">Map&lt;"trimestre:N"|"mes:N", {`{id, tipo}`}&gt;</code> y materializan el plan de forma uniforme. El preview{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">PlanMetaGeneradoPreview</code>{" "}

              pinta la etiqueta de unidad correcta (Q1 o “Mayo 2026”). Prompt del planificador reescrito para soportar meses, hard constraint y múltiples unidades; cuando <code className="rounded bg-muted px-1.5 py-0.5 text-xs">fecha_fin_bloqueada</code>, añade la línea “NINGÚN KR puede planificar trabajo después de la fecha límite”. FEATURES actualizado (fila /metas/nueva con la nueva propuesta + hard constraint) y Pilar 2 reescrito (“Alcance temporal: rango real [inicio, fin]”) explicando por qué dejar de forzar 4 trimestres. Lo que sigue fuera de scope: botón “🔄 regenerar este KR” (sesión 2), calendario de disponibilidad (Abril, festivos), reajustar plan completo con histórico. Esta entrada es la única obligatoria de AGENTS.md.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-13

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Agente unificado en /agente + auditoría de metas en /metas/auditoria + migration 0024.</strong>{" "}

              Cuatro cambios: (1) la entrada oficial del agente pasa a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/agente</code>{" "}

              (atajo: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">Sidebar</code>{" "}

              → bloque 2 y botón en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code>).

              La IA CLASIFICA primero la idea en

              {" "}<strong className="text-foreground">proyecto</strong> /{" "}

              <strong className="text-foreground">meta</strong> /{" "}

              <strong className="text-foreground">captura</strong>{" "}

              y propone la estructura adecuada (proyecto + N metas hijas

              con su KR inicial y fecha objetivo, o meta sola, o

              “déjalo en el inbox”). El humano revisa y aplica. /metas/agente

              sigue existiendo como atajo para “crear meta directamente”; (2)

              nueva página{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/auditoria</code>{" "}

              con tabla semáforo por meta (área, proyecto, fecha objetivo,

              contexto, situación actual, KRs) ordenada por “más huecos primero”.

              Click en cualquier ❌ abre el editor rápido; (3) migration{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">0024_metas_proyecto_contexto.sql</code>{" "}

              añade <code className="rounded bg-muted px-1.5 py-0.5 text-xs">metas.proyecto_id</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">metas.fecha_objetivo</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">metas.contexto</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">metas.situacion_actual</code>{" "}

              y <code className="rounded bg-muted px-1.5 py-0.5 text-xs">proyectos.area_id</code>;

              (4) el editor de meta y el alta de proyecto exponen los

              nuevos campos (los 4 de meta van en un bloque plegable

              “Clasificación y contexto” para no saturar).{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">FEATURES</code>{" "}

              actualizado con 2 filas (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">/agente</code> y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/auditoria</code>) y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/agente</code>{" "}

              reetiquetado como atajo. <code className="rounded bg-muted px-1.5 py-0.5 text-xs">AGENTS.md</code>{" "}

              no se toca (regla de sincronización: la regla “docs ↔ app

              sincronizadas” ya cubre este caso).

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">/informes: subtareas cuentan + chart tareas/subtareas por día/semana.</strong>{" "}

              Tres cambios en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/informes</code>

              : (1) nueva query{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">fetchSubtareasHechas(dias)</code>{" "}

              en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/queries.ts</code>{" "}

              que trae las subtareas con <code className="rounded bg-muted px-1.5 py-0.5 text-xs">hecho = true</code>{" "}

              y <code className="rounded bg-muted px-1.5 py-0.5 text-xs">updated_at</code>{" "}

              en la ventana (trigger <code className="rounded bg-muted px-1.5 py-0.5 text-xs">set_updated_at</code>{" "}

              como proxy, mismo patrón que metas/KRs); (2) nueva KPI “Subtareas hechas” en violeta, heatmap “Actividad por día” que suma tareas + subtareas/3 (una subtarea pesa ⅓ de tarea) y racha que ya no se rompe cuando solo se cierran subtareas — los días con micro-progreso dejan de verse vacíos; (3) nuevo chart “Tareas y subtareas por día/semana” con barras apiladas (verde = tareas, violeta = subtareas), granularidad diaria para 7/30/90 días y semanal (lunes a domingo) para 1 año. El grid de KPIs pasa a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">xl:grid-cols-7</code>{" "}

              para acomodar la nueva tarjeta. <code className="rounded bg-muted px-1.5 py-0.5 text-xs">HelpDrawer</code>{" "}

              añade un ítem “Subtareas también cuentan como progreso” en la ruta. Actualizado el índice de features (FEATURES) y este changelog.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-11

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Botón IA “Generar plan” respeta el campo plazo.</strong>{" "}

              El botón “✨ Generar plan con IA” en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code>{" "}

              y en el editor rápido de meta (lápiz desde{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code>{" "}

              y <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/detalle</code>)

              ahora interpreta el campo libre{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">plazo</code>{" "}

              y SOLO genera KRs en los trimestres que implica. Formatos aceptados:

              {" "}<code className="rounded bg-muted px-1.5 py-0.5 text-xs">Q3</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">Q3 2026</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">2026-Q3</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">Q1-Q3</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">Q1, Q3</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">fin de 2026</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">trimestre 3</code>…

              Si está vacío, fallback a los 4 trimestres. La lógica vive en la nueva función exportada{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">parsearTrimestresDePlazo()</code>{" "}

              en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/plan.ts</code>{" "}

              y se aplica también al{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/agente</code>{" "}

              (la IA propone el <code className="rounded bg-muted px-1.5 py-0.5 text-xs">meta_plazo</code> y los KRs del plan se filtran a ese plazo). Se ha añadido un hint visual en el input de plazo con los formatos soportados. Pilar 2 (“Metas específicas”) ahora incluye un punto nuevo sobre “Alcance temporal: campo plazo”, su “Cómo se aplica en la app” menciona el filtrado por plazo, y el índice FEATURES actualiza la fila de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code>.

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metodologia</code>{" "}

              §3 menciona también la regla plazo → trimestres en su aplicación de WIGs.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-rose-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-rose-700 dark:text-rose-300 sm:text-sm">

              2026-10-11

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Bugfix por toda la app (8 bugs).</strong>{" "}

              Sin cambios de UX: todo arregla comportamiento incorrecto.

              (1) El widget de la home <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/pagos</code> consultaba

              el DOMINGO en vez del lunes en husos UTC+ (España) porque{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">setHours(0,0,0,0) + toISOString().slice(0,10)</code>{" "}

              cruza a UTC; ahora se usa <code className="rounded bg-muted px-1.5 py-0.5 text-xs">localYMD()</code> de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/semana.ts</code>. Mismo bug en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">PagosLista</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">PagoFormModal</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">PagosNotificaciones</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">inicioDeSemana()</code> de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/informes</code>, el filtro{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">hoy()</code> de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/pomodoroStore</code>, el{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">default fecha</code> de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">registrarPago</code>, los{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">HOY</code> de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/estatus</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/estatus/nuevo</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/plan-diario</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/plan-diario/historico</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/pipeline</code>, las queries de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/queries.ts</code> y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/pagos/queries.ts</code> y la recurrencia{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">siguienteFechaRecurrencia()</code> en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/mutations.ts</code>. (2) El pomodoro

              <strong> duplicaba sesiones</strong>: cerrar el{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">PostFocusDialog</code> dejaba{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">endAt=0</code> y al pulsar Reanudar se

              llamaba a <code className="rounded bg-muted px-1.5 py-0.5 text-xs">onFaseTerminada()</code> (que graba

              sesión); ahora reanuda con la duración de la fase. (3){" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">elegirMicroAccion</code> criterio 1 era

              código muerto (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">racha === 0</code> justo

              cuando <code className="rounded bg-muted px-1.5 py-0.5 text-xs">rota</code> es true); añadido{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">rachaPrevia</code> a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">RachaHabito</code> y el criterio 1 ya

              dispara de verdad. (4){" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">parsearTrimestresDePlazo()</code> perdía

              trimestres en plural/listas:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">"2º y 3º trimestre" → [3]</code> (Q2

              silenciado) y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">"trimestres 2 y 3" → [1,2,3,4]</code>; ahora

              acumula ordinales y soporta plural/listas. (5) Parser de PDF: la etiqueta{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">"De"</code> casaba dentro de "Desde:" y

              metía <code className="rounded bg-muted px-1.5 py-0.5 text-xs">"sde: mi banco"</code> como proveedor

              (añadido <code className="rounded bg-muted px-1.5 py-0.5 text-xs">\b…\b</code>); además{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">extraerTextoPDF</code> ya detecta saltos de

              línea por coordenada Y cuando los PDFs no marcan{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">hasEOL</code>. (6) ~11 mutaciones de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/mutations.ts</code> ignoraban el{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">error</code> de Supabase y mentían a la UI

              (RLS/red): <code className="rounded bg-muted px-1.5 py-0.5 text-xs">marcarHecha</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">reabrirTarea</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">archivar/desarchivar/eliminarTarea</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">crearCaptura</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">marcarSubtareaHecha</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">marcarTareaPlanHecha</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">guardarNotasPlan</code>,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">actualizar/eliminarBorrador</code> — ahora

              todas lanzan error. (7) <code className="rounded bg-muted px-1.5 py-0.5 text-xs">configStore</code>{" "}

              podía borrar la API key local si el upsert best-effort de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">save()</code> fallaba: el remoto con{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">key: null</code> pisaba local; ahora solo

              sobrescribe si el remoto trae key o no tenemos local. (8) Menores: flash de tema en dark (ahora hay

              un script inline en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">layout.tsx</code> que

              aplica la clase <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.dark</code> antes del primer

              paint) y <code className="rounded bg-muted px-1.5 py-0.5 text-xs">useData</code> ya marca{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">loading: true</code> al recargar por cambio

              de deps (antes pintaba datos viejos como frescos).{" "}

              <em className="text-muted-foreground">No se han añadido/modificado pantallas, hábitos, rituales

              ni reglas de metodología, así que el índice FEATURES y los rituales no cambian. Esta entrada es

              la única actualización obligatoria del AGENTS.md.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-rose-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-rose-700 dark:text-rose-300 sm:text-sm">

              2026-10-12

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Bugfix /agente: hipótesis JWT transitorio como causa raíz + panel diagnóstico visible sin DevTools.</strong>{" "}

              Síntoma original (2026-10-11) sigue: con un proyecto de 4 metas hijas el bucle persistía solo 1

              y redirigía al detalle. El árbitro de la sesión anterior NO lo resolvió. Nueva hipótesis

              (no confirmada todavía, pero altamente probable): el JWT está cerca de expirar cuando David

              pulsa <em>Aplicar</em>, el 1º INSERT pasa con el token viejo aún válido,{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">autoRefreshToken</code> se dispara

              entre INSERTs, y los siguientes fallan con RLS (<code className="rounded bg-muted px-1.5 py-0.5 text-xs">owner_id = auth.uid()</code>{" "}

              devuelve <code className="rounded bg-muted px-1.5 py-0.5 text-xs">null</code> durante el

              refresh). Mitigación: (a) antes del bucle, <strong className="text-foreground">forzar{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">supabase.auth.getSession()</code></strong>{" "}

              para serializar el refresh y garantizar sesión estable; (b) entre INSERTs,{" "}

              <strong className="text-foreground">backoff de 50&nbsp;ms</strong> (cede el event loop para

              que el refresh se complete); (c) si el gap sigue, el panel rojo/ámbar del árbitro (sesión

              anterior) ahora muestra el mensaje de error de Supabase exacto — David puede copiarlo y

              mandarlo sin abrir DevTools. FEATURES actualizado (fila /agente, propósito ampliado).{" "}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales. Si la hipótesis

              es correcta, el bug queda cerrado; si no, el panel de diagnóstico nos dará la causa real en el

              próximo intento de David.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-rose-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-rose-700 dark:text-rose-300 sm:text-sm">

              2026-10-11

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Bugfix /agente: aplicar solo persistía 1 meta de N + árbitro adversarial.</strong>{" "}

              Síntoma: con un proyecto de 4 metas hijas (caso real: “Renegociar el alquiler de Sol de Nit”),

              al pulsar <em>Aplicar</em> solo quedaba guardada la primera y la app redirigía al detalle de esa,

              dando la falsa sensación de éxito. Causa exacta no aislada todavía (el bucle tenía{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">try/catch</code> por meta y las mutaciones

              son correctas, así que sospechamos un throw no catalogado del propio cliente Supabase o un lock

              transitorio de RLS). Solución adoptada, alineada con la regla del proyecto

              &ldquo;100% generado por el agente debe quedar guardado&rdquo;: (a) bucle con{" "}

              <strong className="text-foreground">2 pases</strong> — pase 1 crea todas las metas en serie, pase

              2 reintenta UNA vez las que no se pudieron crear; (b) cada intento se loguea con prefix{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">[Agente]</code>{" "}

              para diagnóstico sin DevTools; (c) un{" "}

              <strong className="text-foreground">árbitro adversarial</strong> al final compara

              esperadas vs creadas y, si hay gap, NO redirige — muestra panel rojo con los nombres de las

              metas que faltan y el motivo exacto del fallo; (d) si todo OK redirige; si hay KR fallido (sin

              periodo resoluble) pero todas las metas creadas, muestra panel ámbar con la lista. FEATURES

              actualizado (fila /agente, propósito ampliado).{" "}

              <em className="text-muted-foreground">Sin cambios de metodología ni rituales.</em>

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-10

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">/informes: metas y OKRs cerrados + comparación con plan vs sin plan.</strong>{" "}

              Tres bloques nuevos al final de{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/informes</code>:

              (1) dos KPIs en violeta — “Metas cerradas” y “OKRs (KRs)

              cerrados” — que respetan el selector de ventana (7/30/90/365);

              (2) dos secciones con listas de metas y KRs cuyo{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">estado = &apos;completada&apos;/&apos;completado&apos;</code>{" "}

              y cuyo <code className="rounded bg-muted px-1.5 py-0.5 text-xs">updated_at</code>{" "}

              cae en la ventana (el trigger{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">set_updated_at</code>{" "}

              se dispara al cerrar); (3) “Plan trimestral: ¿cuántas metas

              tienen KRs?” — barras comparativas con % de metas con al

              menos un <code className="rounded bg-muted px-1.5 py-0.5 text-xs">resultados_periodo</code>{" "}

              vs metas aspiracionales sin KRs, y desplegable con el

              listado de las que faltan para animar a materializar el plan

              (botón ✨ Generar plan con IA en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code>).

              Actualizado el índice de features (FEATURES) y este changelog.

              Añadidos los campos opcionales{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">updated_at?</code>

              /<code className="rounded bg-muted px-1.5 py-0.5 text-xs">created_at?</code>{" "}

              en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">Meta</code>{" "}

              y <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ResultadoPeriodo</code>{" "}

              (las queries ya hacían <code className="rounded bg-muted px-1.5 py-0.5 text-xs">select(&quot;*&quot;)</code>

              , solo faltaba tiparlos).

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-09

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Botón IA en EditarMetaModal.</strong>{" "}

              El botón “✨ Generar plan con IA” que ya existía en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code>{" "}

              ahora también aparece en el editor rápido de cada meta (el modal

              que se abre desde el lápiz de <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code>{" "}

              y desde <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/detalle</code>).

              Materializa el plan sobre la meta ya existente: crea los KRs que

              falten en cada trimestre y suma las tareas al KR correspondiente

              (los trimestres que ya tengan KR se respetan). Por contrato, la

              meta <strong className="text-foreground">no se marca como

              completada</strong>. Refactor menor: la lógica de aplicar plan

              vive ahora en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">aplicarKrsYTareasEnMeta()</code>{" "}

              en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/lib/plan.ts</code>{" "}

              y la comparten ambos flujos.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-08

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Panel WIGs en /tareas.</strong>{" "}

              Nuevo componente{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">PanelWigTareas</code>{" "}

              que muestra, encima de la tabla de tareas, las 1–3 tareas marcadas

              como Enormemente Importantes (cap independiente del panel de

              metas). Mismo patrón que{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">PanelWig</code>{" "}

              en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code>:

              contador N/3, lista con título/ámbito/prioridad y botón Quitar.

              El backend (RPC{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">toggle_tarea_wig</code>{" "}

              + columnas <code className="rounded bg-muted px-1.5 py-0.5 text-xs">es_wig</code>/

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">wig_orden</code>) ya

              existía; solo faltaba el panel en esta pantalla. Actualizado

              índice de features, FEATURES de /docs y metodología §3

              (“Dónde se ven y cómo se marcan en la app”).

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2026-10-07

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Tres funciones IA nuevas + UX hábitos.</strong>{" "}

              (1) <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/nueva</code> ahora tiene un botón "✨ Generar plan con IA" que propone KRs por trimestre + tareas (incluyendo recurrencia) usando el contexto del título+descripción. (2) <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas</code>{" "}

              tiene un botón "✨ Sugerir 3 WIGs" que devuelve texto (no escribe en BD) y un botón "Agente" que lleva a la nueva ruta. (3) Nueva ruta{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/agente</code>: textarea libre donde David cuenta qué quiere conseguir, la IA devuelve meta+descripción+plan, el usuario revisa y aplica. Nuevo componente <code className="rounded bg-muted px-1.5 py-0.5 text-xs">RecurrenciaChip</code>{" "}

              que distingue visualmente hábitos de tareas puntuales en TasksTable y /metas/detalle. Cada tarjeta de meta ahora muestra un badge "📊 N KRs · M trimestres".

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2025-10-07

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Selector de meta y KR en CrearModal/EditarModal.</strong>{" "}

              Las tareas ahora se asignan a su meta y KR (resultado del trimestre)

              directamente al crear/editar, sin tener que pasar por{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/tareas/inbox</code>.

              La derivación meta_id desde KR está centralizada en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">crearTarea</code> y{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">actualizarTarea</code>{" "}

              (mismo invariante que el chokepoint{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">asignarTareaResultado</code>).

              El inbox queda como triaje residual. Corregida también la fila

              Lag/Lead en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metodologia</code>{" "}

              (antes mencionaba <code className="rounded bg-muted px-1.5 py-0.5 text-xs">okrs</code>/

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">key_results</code>, ahora

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">metas</code>+

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">periodos</code>+

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">resultados_periodo</code>).

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2025-10-07

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Sistema de sincronización docs ↔ app.</strong>{" "}

              Añadidos 3 bloques meta: "Cómo se mantiene este documento

              actualizado" (regla de sincronización), "Índice de features

              documentadas" (mapa de las 27 rutas) y este "Registro de

              cambios". Regla equivalente añadida a{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">AGENTS.md</code>.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2025-10-07

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Pasada retro del índice.</strong>{" "}

              Las 27 rutas existentes quedan indexadas con su propósito y la

              sección de la doc donde se explican. Pantallas sin sección

              dedicada (proyectos, configuración, login, sub-rutas) marcadas

              como "HelpDrawer" o "sub-ruta".

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-teal-500/20 bg-background/40 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-teal-700 dark:text-teal-300 sm:text-sm">

              2025-10-07

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Añadido bloque "Rituales de uso".</strong>{" "}

              Nuevo bloque con ritual diario (5 micro-acciones), ritual

              semanal (1 acción por día, lunes{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/pagos</code>{" "}

              marcado como estricto), ritual mensual (revisión profunda de

              OKR) y 3 hábitos innegociables.

            </span>

          </li>

          <li className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">

            <span className="shrink-0 font-mono text-xs font-bold text-amber-700 dark:text-amber-400 sm:text-sm">

              2025-10-15

            </span>

            <span className="text-muted-foreground">

              <strong className="text-foreground">Migration 0028 — KR separado del trimestre.</strong>{" "}

              Bug histórico: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">unique(meta_id, periodo_id)</code> en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">resultados_periodo</code>{" "}

              forzaba “1 KR por trimestre”. David reportaba “solo puedo poner

              un KR por meta”. Refactor: la tabla{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">resultados_periodo</code>{" "}

              ahora modela el KR (sin trimestre). La asignación a 1..N

              trimestres/meses se hace en la nueva tabla puente{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">kr_periodos</code>.{" "}

              <strong className="text-foreground">Ya puedes tener N KRs por meta, y cada KR puede vivir en varios trimestres.</strong>{" "}

              Tareas siguen en <code className="rounded bg-muted px-1.5 py-0.5 text-xs">tareas.resultado_periodo_id</code>{" "}

              apuntando al KR (la columna se mantiene; el nombre es legacy).

              UI: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/detalle</code>{" "}

              permite seleccionar 1..N trimestres al añadir un KR;{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/metas/plan</code>{" "}

              muestra todos los KRs de cada trimestre (puede haber varios).

              IA: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">aplicarKrsYTareasEnMeta</code>{" "}

              ahora deduplica por TÍTULO del KR (no por trimestre). Seed nuevo:{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">001b_seed_metas_2026_kr.sql</code>{" "}

              (sustituye al 001 legacy, que queda documentado como

              pre-0028). <strong className="text-foreground">Acción manual</strong>:{" "}

              <strong className="text-foreground">ninguna</strong> — la migración ya está

              versionada en{" "}

              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">supabase/migrations/0028_kr_separado_de_trimestre.sql</code>{" "}

              y se aplica con <code className="rounded bg-muted px-1.5 py-0.5 text-xs">npx supabase db push</code>.

            </span>

          </li>

        </ul>

      </section>



      <footer className="rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">

        ¿Falta algo? Cada botón &quot;Por qué existe esto&quot; en las pantallas de la

        app apunta a esta página. La metodología no es dogma: si algo no

        te funciona, ajústalo — pero registra el cambio para no perder el

        aprendizaje.

      </footer>

    </div>

  );

}



function AplicacionEnApp({ pilar }: { pilar: 1 | 2 | 3 | 4 | 5 }) {

  const items: Record<number, string[]> = {

    1: [

      "Pre-flight checklist antes de cada pomodoro (/focus)",

      "PomodoroWidget flotante que protege el foco en cualquier ruta",

      "Tiempo × Intensidad: minutos de foco rastreados en /informes",

    ],

    2: [

      "Scorecard de KRs con proyección lineal (/metas/plan)",

      "Tabla global de KRs (/krs): una fila por Key Result con su META, su PROYECTO, su entrega y su progreso — el inventario completo del sistema en una pantalla, con el valor actual editable en línea. Encima, el panel de KRs (máx 3): los KRs en foco de la semana —en los que pones horas ahora—, con su meta, su entrega y su progreso; el mismo panel que en la home y en /semana",

      "WIGs de KR (/krs, issue #49): cada fila de la tabla de KRs lleva el mismo botón 🎯 que tienen las metas y las tareas, para marcar el KR como Enormemente Importante del ciclo; arriba, el panel “WIGs — KRs del ciclo (máx 3)” con su contador. Es la capa que faltaba entre los WIGs de meta (violeta) y los WIGs de tarea (fucsia): el resultado MEDIBLE que manda. El cap de 3 lo impone la BD (RPC toggle_kr_wig, migration 0038). No es lo mismo que el foco semanal (celeste, “KRs en foco — esta semana (máx 3)”): ese dice dónde pones horas ESTA semana y rota solo",

      "Tres capas de foco en la home (/): WIGs de META (violeta, “Metas Enormemente Importantes”) → KRs en foco de la semana (celeste, “KRs en foco — esta semana (máx 3)”, el foco de /semana) → WIGs de TAREA (fucsia, “Tareas Enormemente Importantes”). La cascada meta → KR → tarea completa, visible de un vistazo. El panel de KRs se pinta siempre: si la semana no tiene foco elegido, lo dice y enlaza a /semana en vez de desaparecer",

      "Cada capa dice en qué eje temporal vive (issue #59): el foco semanal se llama “KRs en foco — esta semana (máx 3)” IGUAL en la home, en /krs y en /semana, y el WIG de KR del ciclo se llama “WIGs — KRs del ciclo (máx 3)”. Antes la capa semanal se llamaba “KR’s Enormemente Importantes” en tres páginas y “KRs en foco — esta semana” en /semana, y el nombre “Enormemente Importantes” (la marca de las capas 4DX de meta y tarea) se confundía con el WIG de KR del ciclo, que vive justo debajo en /krs",

      "Las tareas de un KR se ven en las DOS pantallas (issue #98): en /metas/detalle, dentro de la tarjeta del KR, y en /tareas, con el filtro por KR (el chip 🪟 de cada fila es un enlace a /tareas?kr=<id> y cada KR tiene su “ver en /tareas”). Con el filtro por KR se ven TODOS sus estados, porque la vista del KR enseña también las completadas y con el filtro «Activas» no aparecían: parecían perdidas. Si el filtro activo esconde tareas, un aviso ámbar dice cuántas esconde y cuántas están dentro de un KR",
      "Desde dentro de la meta, una tarea se abre con un clic (issue #99): el título de cada tarea de un KR es un botón que abre su detalle (el mismo modal de edición que en /tareas: descripción, criterio de terminación, prioridad, estado, ámbito, tags, proyecto, meta/KR, subtareas, adjuntos y comentarios). Antes era texto plano: dentro de la meta no había forma de abrir una tarea, solo de marcarla hecha",
      "Plan Diario adaptativo: captura las cinco dimensiones del estado, recomienda 1/2/3 tareas según capacidad y mantiene una sola tarea crítica; por la tarde, solo tareas secundarias o de menor exigencia",

      "Estados de meta (sin_empezar → en_progreso → completada) con feedback visible — y el estado se DERIVA del trabajo: al completar todas las tareas vivas de una meta, la meta se completa sola (y al reabrir una, vuelve a en progreso). La barra de metas de /proyectos se mueve con ese estado real",

      "Tarjetas de proyecto en dos alturas (/proyectos): los botones van arriba en su propia fila, alineados a la derecha, y el resto del contenido a ancho completo, para que el texto de la tarjeta no se apriete",

      "Las tarjetas de /proyectos caben en el móvil (issue #45): el título se recorta con puntos suspensivos, las barras de progreso pueden partirse en dos líneas y las metas sin proyecto también se cortan, así que ningún panel se sale de la pantalla en el teléfono",

      "Los filtros de /krs y /metas caben en el móvil (issue #52): el desplegable de proyecto ya no se dimensiona con la opción más larga (que lo sacaba de la pantalla en el teléfono), sino que ocupa el ancho disponible en móvil y vuelve a su tamaño natural en escritorio",
      "Las etiquetas de cada tarea caben en la tarjeta del móvil (issue #135): en /tareas, los chips de proyecto, meta y KR (y los de estado, prioridad, tags) se ajustan al ancho de la tarjeta y se recortan con puntos suspensivos en vez de salirse por la derecha. El texto completo sigue en el tooltip de cada chip",

      "/krs aguanta que la base de datos vaya por detrás (issue #54): si falta la migration 0038 (la del WIG de KR), los KRs se leen igual, sale un aviso diciendo qué migración falta y el botón 🎯 queda deshabilitado en vez de tumbar la página entera",

      "Botón IA “Generar plan con IA” en /metas/nueva y EditarMetaModal: filtra KRs por el campo plazo (Q3, Q1-Q3, fin de 2026…) y dentro de cada KR anota las tareas y hábitos necesarios para cumplirlo",

      "Escenarios de proyecto (/escenarios): cronología + estado medido + lectura de la situación, y los escenarios con su estrategia generados bajo demanda (migration 0029)",

      "Panel “🎯 3 KRs de la semana” en /semana (migration 0033): la capa intermedia entre la meta y la tarea. ✨ Sugerir 3 KRs por IA elige por riesgo real (los que van por debajo del ritmo y tienen menos días restantes). Solo entran KRs con entrega en marcha (regla de contención en BD). El trimestre sigue mandando en la entrega; la semana manda en el esfuerzo",

      "El panel de WIGs de /metas muestra solo las 3 metas WIG, sin los KRs debajo (issue #47): se quedaba enorme sin aportar nada y los KRs ya se consultan al abrir la meta. En /tareas sale SOLO el panel de WIGs de TAREAS (fucsia, issue #95): antes esa pantalla repetía arriba las capas de META y de KRs, que ya se ven en /metas, /krs, /semana y en la home. /tareas es la capa de ejecución: se ejecuta la tarea, no se elige el foco",

      "Al crear o EDITAR una tarea, las metas que se ofrecen están FILTRADAS por el proyecto elegido (issue #75): primero eliges el proyecto y luego solo ves sus metas (si no hay proyecto, se ven todas). El proyecto es el ancla y sigue editable: si la meta elegida deja de encajar, se limpian la meta y su KR. La tarea hereda el proyecto de su meta: proyecto → meta → KR → tarea",

      "WIGs de TAREA = foco vivo (issue #80): al completar o archivar una tarea WIG, sale del panel “WIGs — Tareas foco (máx 3)” y libera su plaza de las 3, para que al terminar una ya puedas promover la siguiente. Lo aplica la base de datos con un trigger (migration 0041), no la app: vale por todos los caminos que cierran una tarea (marcarla hecha, editarla, archivarla, archivar el proyecto entero). Reabrirla NO la devuelve al panel: el foco se elige de nuevo a mano",

    ],

    3: [

      "Time-blocking con 4 bloques fijos por día (/calendario)",

      "Auditoría 20/80 en el Estatus Diario",

      "Motor de priorización con IA que devuelve 1 sola acción (<45 min)",

      "Botón IA “✨ Sugerir pagos” en /pagos (migration 0027): analiza los pagos activos y propone programación para los próximos 6 lunes con el prompt editable en /configuracion. Snowball + ingresos viernes/sábado por defecto",

    ],

    4: [

      "9 hábitos diarios con score 0-100 y racha (/estatus)",

      "Captura / Inbox para vaciar la cabeza (/captura)",

      "Micro-acción priorizada para mañana basada en patrón semanal",

      "Banner mental arriba de /tareas/pendientes-respuesta: «no te preocupes de lo que está pendiente de los demás» (reframe estoico/Covey, sin lógica)",

      "Matriz Eisenhower 2D en /m (/matriz) con drag & drop entre cuadrantes y botón IA «Sugerir redistribución» — clasificación urgencia × importancia calculada en JS desde fecha_fin + meta.es_wig, sin migración",

      "Alta de tarea sin sorpresas (modales «Nueva tarea» y «Editar tarea», issue #75): los DOS formularios van igual, de lo que DEFINE la tarea (título → descripción → 🎯 criterio de terminación) a lo que la ENCAJA (prioridad/estado/capa → ámbito y tags → proyecto y recurrencia → meta y KR → subtareas → adjuntos). Abrir una tarea que ya está en la tabla se ve igual que crear una nueva. La IA NUNCA actúa sola: el desglose y el criterio de terminación solo se generan si pulsas su botón, así que se puede crear una tarea entera sin IA",

    ],

    5: [

      "Límite de 4 bloques/día en el calendario (señal visual)",

      "Cierre cognitivo de 5 preguntas en el Estatus Diario",

      "Dashboard emocional que detecta semanas en rojo antes de quebrar",

    ],

  };

  const ejemplos = items[pilar] ?? [];

  return (

    <div className="mt-5 rounded-lg border border-violet-500/20 bg-violet-500/5 p-4">

      <h4 className="text-xs font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">

        Cómo se aplica en fooday·productivity

      </h4>

      <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">

        {ejemplos.map((ej, i) => (

          <li key={i} className="flex gap-2">

            <span className="text-violet-500">·</span>

            <span>{ej}</span>

          </li>

        ))}

      </ul>

    </div>

  );

}