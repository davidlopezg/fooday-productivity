"use client";

// ============================================================================
// PasoProyectos — paso 1 del ritual semanal (issue #88).
// ----------------------------------------------------------------------------
// POR QUÉ LOS PROYECTOS VAN PRIMERO
//   Un proyecto muerto arrastra sus metas: si el ritual empieza por las
//   metas, se elige una WIG de una meta que pronto no existe. La
//   estructura va antes que el foco.
//
// QUÉ ESCRIBE
//   · El estado del proyecto: vivo / en pausa / muerto (migration 0043).
//   · La SITUACIÓN: un evento de tipo 'situacion' en `proyecto_eventos`
//     (la misma capa de Escenarios que ya usa /escenarios).
//
// QUÉ NO HACE
//   No archiva nada por su cuenta y no inventa: el estado MEDIDO (avance,
//   bloqueadas) se muestra en read-only, tal cual está en /escenarios.
// ============================================================================

import Link from "next/link";
import type { DraftRitual } from "@/lib/ritual/draft";
import { estadoDeProyecto } from "@/lib/escenarios/hipotesis";
import type { Proyecto, Tarea } from "@/lib/types";

const ESTADOS: { valor: "vivo" | "pausado" | "muerto"; label: string }[] = [
  { valor: "vivo", label: "Vivo" },
  { valor: "pausado", label: "En pausa" },
  { valor: "muerto", label: "Muere" },
];

export function PasoProyectos({
  proyectos,
  tareasPorProyecto,
  hoy,
  draft,
  onChange,
  onRedactar,
  redactando,
  proyectosFocoPrevios,
}: {
  proyectos: Proyecto[];
  tareasPorProyecto: Map<string, Tarea[]>;
  hoy: string;
  draft: DraftRitual;
  onChange: (d: DraftRitual) => void;
  onRedactar: (proyectoId: string) => void;
  redactando: string | null;
  proyectosFocoPrevios: string[];
}) {
  const elegidos = draft.proyectosWig;
  const completos = elegidos.length >= 3;

  function alternarProyecto(id: string) {
    if (elegidos.includes(id)) {
      onChange({ ...draft, proyectosWig: elegidos.filter((x) => x !== id) });
      return;
    }
    if (completos) return;
    onChange({ ...draft, proyectosWig: [...elegidos, id] });
  }

  function moverProyecto(id: string, delta: number) {
    const i = elegidos.indexOf(id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= elegidos.length) return;
    const copia = [...elegidos];
    [copia[i], copia[j]] = [copia[j], copia[i]];
    onChange({ ...draft, proyectosWig: copia });
  }

  if (proyectos.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        No hay proyectos activos. Si tienes metas sueltas, puedes seguir en el
        paso 2.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-xl border-2 border-violet-500/35 bg-violet-500/5 p-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold">Foco estratégico · proyectos</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Selecciona hasta 3 proyectos. El orden determina la prioridad y limita las metas que competirán en la siguiente fase.
            </p>
          </div>
          <span className="rounded-full bg-violet-500/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-violet-700 dark:text-violet-300">
            {elegidos.length}/3
          </span>
        </header>
        {proyectosFocoPrevios.length > 0 && (
          <button
            type="button"
            onClick={() => onChange({ ...draft, proyectosWig: proyectosFocoPrevios.filter((id) => proyectos.some((p) => p.id === id && (draft.proyectos[p.id]?.estado ?? p.estado ?? "vivo") === "vivo")).slice(0, 3) })}
            className="mt-3 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent"
          >
            ↺ Continuar con los proyectos de la semana pasada
          </button>
        )}
        {elegidos.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-violet-500/30 bg-background/60 px-3 py-3 text-xs text-muted-foreground">
            Todavía no has seleccionado proyectos. Marca los que serán tu foco estratégico esta semana.
          </p>
        ) : (
          <ol className="mt-3 space-y-1.5">
            {elegidos.map((id, i) => {
              const proyecto = proyectos.find((p) => p.id === id);
              return (
                <li key={id} className="flex items-center gap-2 rounded-lg border border-violet-500/25 bg-background px-2.5 py-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/15 text-xs font-bold text-violet-700 dark:text-violet-300">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{proyecto?.nombre ?? "Proyecto no disponible"}</span>
                  <button type="button" onClick={() => moverProyecto(id, -1)} disabled={i === 0} aria-label={`Subir ${proyecto?.nombre ?? "proyecto"}`} className="rounded border border-border px-2 py-1 text-xs disabled:opacity-30">↑</button>
                  <button type="button" onClick={() => moverProyecto(id, 1)} disabled={i === elegidos.length - 1} aria-label={`Bajar ${proyecto?.nombre ?? "proyecto"}`} className="rounded border border-border px-2 py-1 text-xs disabled:opacity-30">↓</button>
                  <button type="button" onClick={() => alternarProyecto(id)} className="rounded border border-border px-2 py-1 text-xs text-muted-foreground hover:text-foreground">Quitar</button>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <ul className="space-y-3">
      {proyectos.map((p) => {
        const tareas = tareasPorProyecto.get(p.id) ?? [];
        const medido = estadoDeProyecto(tareas, hoy);
        const d = draft.proyectos[p.id] ?? {};
        const estado = d.estado ?? p.estado ?? "vivo";
        const posicionFoco = elegidos.indexOf(p.id);

        return (
          <li key={p.id} className="rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{p.nombre}</p>
                <button
                  type="button"
                  onClick={() => alternarProyecto(p.id)}
                  disabled={posicionFoco < 0 && (completos || estado !== "vivo")}
                  className={`mt-1 rounded-md border px-2.5 py-1 text-[11px] font-medium disabled:cursor-not-allowed disabled:opacity-40 ${
                    posicionFoco >= 0
                      ? "border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300"
                      : "border-border bg-background text-muted-foreground hover:bg-accent"
                  }`}
                >
                  {posicionFoco >= 0 ? `✓ Foco estratégico ${posicionFoco + 1}` : estado !== "vivo" ? "Proyecto no activo" : "Añadir al foco estratégico"}
                </button>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Estado MEDIDO (no se escribe): {medido.avance}% ·{" "}
                  {medido.hechas}/{medido.total} hechas · {medido.bloqueadas}{" "}
                  bloqueadas
                  {medido.vencidas > 0 && ` · ${medido.vencidas} vencidas`}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                {ESTADOS.map((e) => (
                  <button
                    key={e.valor}
                    type="button"
                    aria-pressed={estado === e.valor}
                    onClick={() =>
                      onChange({
                        ...draft,
                        proyectos: {
                          ...draft.proyectos,
                          [p.id]: { ...d, estado: e.valor },
                        },
                        proyectosWig: e.valor === "vivo"
                          ? draft.proyectosWig
                          : draft.proyectosWig.filter((id) => id !== p.id),
                      })
                    }
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                      estado === e.valor
                        ? e.valor === "vivo"
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : e.valor === "pausado"
                            ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                            : "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300"
                        : "border-border bg-background text-muted-foreground hover:bg-accent"
                    }`}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="mt-3 block text-[11px] font-medium text-muted-foreground">
              Situación actual (qué pasa con este proyecto)
            </label>
            <textarea
              value={d.situacion ?? ""}
              onChange={(e) =>
                onChange({
                  ...draft,
                  proyectos: {
                    ...draft.proyectos,
                    [p.id]: { ...d, situacion: e.target.value },
                  },
                })
              }
              rows={2}
              placeholder="p. ej. esperando la respuesta del cliente; la parte técnica está hecha"
              className="mt-1 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
            />

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onRedactar(p.id)}
                disabled={redactando === p.id}
                className="rounded-md border border-violet-500/40 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-700 disabled:opacity-50 dark:text-violet-300"
              >
                {redactando === p.id ? "✍️ Redactando…" : "✍️ Redactar con IA"}
              </button>
              <span className="text-[11px] text-muted-foreground">
                (la IA propone; el texto es tuyo)
              </span>
              <span className="ml-auto flex flex-wrap gap-2 text-[11px]">
                <Link
                  href={`/escenarios`}
                  className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Escenarios
                </Link>
                <Link
                  href={`/metas?proyecto=${p.id}`}
                  className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Metas
                </Link>
                <Link
                  href={`/tareas?proyecto=${p.id}`}
                  className="text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Tareas
                </Link>
              </span>
            </div>
          </li>
        );
      })}
      </ul>
    </div>
  );
}
