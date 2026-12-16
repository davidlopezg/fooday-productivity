"use client";

// Cierre de continuidad de una sesión de foco.
// El resumen se guarda como comentario estructurado en la tarea: no requiere
// una tabla nueva y queda junto al historial de trabajo de esa tarea.

import { useState } from "react";
import { usePomodoro } from "@/lib/pomodoroStore";
import { crearComentario, marcarTareaSubtareaHecha } from "@/lib/mutations";
import { fetchTareaById } from "@/lib/queries";
import { EditarModal } from "@/components/TareaModal";
import {
  IconBolt,
  IconCheck,
  IconClock,
  IconPlus,
  IconX,
} from "@/components/icons";
import { errorMessage } from "@/lib/errors";
import type { Tarea } from "@/lib/types";

type PostFocusPendiente = NonNullable<ReturnType<typeof usePomodoro>["postFocusPendiente"]>;

export function PostFocusDialog() {
  const { postFocusPendiente } = usePomodoro();
  if (!postFocusPendiente) return null;
  return (
    <PostFocusDialogContent
      key={postFocusPendiente.sesionId}
      pendiente={postFocusPendiente}
    />
  );
}

function PostFocusDialogContent({ pendiente }: { pendiente: PostFocusPendiente }) {
  const { resolverPostFocus } = usePomodoro();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tareaPadre, setTareaPadre] = useState<Tarea | null>(null);
  const [resultado, setResultado] = useState("");
  const [hallazgos, setHallazgos] = useState("");
  const [decisiones, setDecisiones] = useState("");
  const [bloqueos, setBloqueos] = useState("");
  const [siguientePaso, setSiguientePaso] = useState("");

  const tieneSubtarea = !!pendiente.subtareaDescripcion;

  async function handleGuardarContinuidad() {
    if (!pendiente || guardando) return;
    const campos: Array<[string, string]> = [
      ["Resultado conseguido", resultado],
      ["Qué he descubierto", hallazgos],
      ["Decisiones tomadas", decisiones],
      ["Bloqueos pendientes", bloqueos],
      ["Siguiente paso exacto", siguientePaso],
    ];
    const contenido = campos
      .filter(([, valor]) => valor.trim())
      .map(([titulo, valor]) => `**${titulo}:**\n${valor.trim()}`)
      .join("\n\n");
    if (!contenido) return;

    setGuardando(true);
    setError(null);
    try {
      await crearComentario({
        tarea_id: pendiente.tareaId,
        cuerpo: `🧭 **Continuidad de sesión de foco**\n\n${contenido}`,
      });
      resolverPostFocus("descansar");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setGuardando(false);
    }
  }

  async function handleMarcarHecha() {
    if (!pendiente || !tieneSubtarea || guardando) return;
    setError(null);
    setGuardando(true);
    try {
      await marcarTareaSubtareaHecha(
        pendiente.tareaId,
        pendiente.subtareaId,
        pendiente.subtareaDescripcion!,
      );
      resolverPostFocus("descansar");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setGuardando(false);
    }
  }

  async function handleAnadir() {
    if (!pendiente || guardando) return;
    setError(null);
    setGuardando(true);
    try {
      const t = await fetchTareaById(pendiente.tareaId);
      if (!t) throw new Error("No se encontró la tarea");
      setTareaPadre(t);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setGuardando(false);
    }
  }

  function handleCerrarEditor() {
    setTareaPadre(null);
    resolverPostFocus("descansar");
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-focus-title"
      >
        <div className="relative w-full max-w-lg overflow-hidden rounded-t-2xl border border-border bg-card shadow-xl sm:rounded-2xl">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-xl" aria-hidden>🎯</span>
              <div>
                <h2 id="post-focus-title" className="text-sm font-semibold">Foco terminado</h2>
                <p className="text-[11px] text-muted-foreground">Deja preparado el punto de reanudación.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => resolverPostFocus("cerrar")}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Cerrar"
            >
              <IconX className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[78dvh] space-y-3 overflow-y-auto p-4">
            <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Tarea</p>
              <p className="mt-0.5 font-medium">{pendiente.tareaTitulo}</p>
              {tieneSubtarea && (
                <>
                  <p className="mt-2 text-[10px] uppercase tracking-wide text-muted-foreground">Subtarea</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm">
                    <IconBolt className="h-3.5 w-3.5 text-violet-500" />
                    {pendiente.subtareaDescripcion}
                  </p>
                </>
              )}
            </div>

            <div className="space-y-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium">¿Qué has conseguido?</span>
                <textarea
                  rows={2}
                  value={resultado}
                  onChange={(e) => setResultado(e.target.value)}
                  placeholder="Un resultado concreto, aunque sea pequeño…"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium">¿Cuál es el siguiente paso exacto?</span>
                <textarea
                  rows={2}
                  value={siguientePaso}
                  onChange={(e) => setSiguientePaso(e.target.value)}
                  placeholder="Al retomar, empezaré por…"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </label>
              <details className="rounded-md border border-border px-3 py-2">
                <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
                  Añadir hallazgos, decisiones o bloqueos (opcional)
                </summary>
                <div className="mt-3 space-y-2">
                  <label className="block">
                    <span className="mb-1 block text-xs text-muted-foreground">¿Qué has descubierto?</span>
                    <textarea rows={2} value={hallazgos} onChange={(e) => setHallazgos(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-muted-foreground">¿Qué decisiones has tomado y por qué?</span>
                    <textarea rows={2} value={decisiones} onChange={(e) => setDecisiones(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-muted-foreground">¿Qué bloqueos quedan?</span>
                    <textarea rows={2} value={bloqueos} onChange={(e) => setBloqueos(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                  </label>
                </div>
              </details>
            </div>

            {error && (
              <p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-600 dark:text-red-400">{error}</p>
            )}

            <button
              type="button"
              onClick={() => void handleGuardarContinuidad()}
              disabled={guardando || ![resultado, hallazgos, decisiones, bloqueos, siguientePaso].some((v) => v.trim())}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              <IconCheck className="h-4 w-4" />
              {guardando ? "Guardando…" : "Guardar continuidad y descansar"}
            </button>

            {tieneSubtarea && (
              <button
                type="button"
                onClick={() => void handleMarcarHecha()}
                disabled={guardando}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-500/15 disabled:opacity-50 dark:text-emerald-300"
              >
                <IconCheck className="h-4 w-4" />
                Marcar subtarea como completada
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleAnadir()}
                disabled={guardando}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-accent disabled:opacity-50"
              >
                <IconPlus className="h-4 w-4" />
                Revisar / añadir pasos
              </button>
              <button
                type="button"
                onClick={() => resolverPostFocus("mas")}
                disabled={guardando}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-700 hover:bg-violet-500/15 disabled:opacity-50 dark:text-violet-300"
              >
                <IconClock className="h-4 w-4" />
                Necesito más tiempo
              </button>
            </div>

            <button
              type="button"
              onClick={() => resolverPostFocus("descansar")}
              disabled={guardando}
              className="block w-full text-center text-xs text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
            >
              Descansar sin guardar continuidad
            </button>
          </div>
        </div>
      </div>

      {tareaPadre && (
        <EditarModal
          tarea={tareaPadre}
          onClose={handleCerrarEditor}
          onChanged={handleCerrarEditor}
        />
      )}
    </>
  );
}
