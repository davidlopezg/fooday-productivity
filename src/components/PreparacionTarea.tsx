"use client";

// ============================================================================
// PreparacionTarea — la PREPARACIÓN NOCTURNA vista desde el detalle de la tarea.
//
// Issue #120 (asistente nocturno) / #132 (ver la preparación en el detalle).
//
// El flujo de n8n prepara las tareas que el usuario tiene bloqueadas en el
// calendario del día y deja el resultado en `task_preparations`,
// `preparation_steps` y `preparation_artifacts`. Aquí se pinta:
//
//   · el estado y el resumen de la preparación,
//   · lo que la IA ya hizo (pasos `responsible = 'ai'`),
//   · lo que falta hacer (pasos `responsible = 'human'`), marcable,
//   · los entregables (contenido reensamblado si el flujo lo troceó).
//
// La app solo LEE y marca pasos humanos: nunca llama al LLM (decisión D5).
// ============================================================================

import { useState, useTransition } from "react";
import { IconCheck, IconClipboardCheck, IconSparkles } from "@/components/icons";
import { fetchPreparacionDeTarea } from "@/lib/queries";
import { actualizarEstadoPasoPreparacion } from "@/lib/mutations";
import { useData } from "@/lib/useData";
import { errorMessage } from "@/lib/errors";
import {
  confianzaEnPorcentaje,
  etiquetaEstadoPreparacion,
  minutosHumanosPendientes,
  ordenarPasos,
  pasosHumanosPendientes,
  separarPasos,
  tonoEstadoPreparacion,
  type Preparacion,
  type PreparacionArtefacto,
  type PreparacionCompleta,
  type PreparacionPaso,
} from "@/lib/preparaciones";

function fechaLegible(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Etiqueta({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${className ?? ""}`}
    >
      {children}
    </span>
  );
}

function CabeceraPreparacion({ preparacion }: { preparacion: Preparacion }) {
  const confianza = confianzaEnPorcentaje(preparacion.confidence);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Etiqueta className={tonoEstadoPreparacion(preparacion.status)}>
        {etiquetaEstadoPreparacion(preparacion.status)}
      </Etiqueta>
      {confianza != null && (
        <Etiqueta className="border-border bg-muted text-muted-foreground">
          Confianza {confianza}%
        </Etiqueta>
      )}
      {preparacion.model_used && (
        <Etiqueta className="border-border bg-muted text-muted-foreground">
          {preparacion.model_used}
        </Etiqueta>
      )}
      <span className="text-[11px] text-muted-foreground">
        Preparada el {fechaLegible(preparacion.updated_at)}
      </span>
    </div>
  );
}

function PasoHumano({
  paso,
  onToggle,
  busy,
}: {
  paso: PreparacionPaso;
  onToggle: (paso: PreparacionPaso) => void;
  busy: boolean;
}) {
  const hecho = paso.status === "completed";
  return (
    <li className="flex gap-2">
      <button
        type="button"
        onClick={() => onToggle(paso)}
        disabled={busy}
        aria-pressed={hecho}
        aria-label={hecho ? `Marcar pendiente: ${paso.title}` : `Marcar hecho: ${paso.title}`}
        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
          hecho
            ? "border-emerald-500 bg-emerald-500 text-white"
            : "border-border hover:border-primary"
        } disabled:opacity-50`}
      >
        {hecho && <IconCheck className="h-3 w-3" />}
      </button>
      <div className="min-w-0 flex-1">
        <p
          className={`text-sm leading-snug ${
            hecho ? "text-muted-foreground line-through" : "text-foreground"
          }`}
        >
          {paso.title}
        </p>
        {paso.completion_criteria && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            Terminado cuando: {paso.completion_criteria}
          </p>
        )}
        {paso.estimated_minutes != null && (
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            ~{paso.estimated_minutes} min
          </p>
        )}
      </div>
    </li>
  );
}

function Entregable({ artefacto }: { artefacto: PreparacionArtefacto }) {
  const cuerpo =
    artefacto.contenido ||
    (artefacto.contenido_json
      ? JSON.stringify(artefacto.contenido_json, null, 2)
      : "");
  return (
    <details className="rounded-lg border border-border bg-background/40 px-3 py-2">
      <summary className="cursor-pointer text-sm font-medium text-foreground">
        {artefacto.name}
        <span className="ml-2 text-[11px] font-normal text-muted-foreground">
          {artefacto.artifact_type}
          {artefacto.partes_total > 1 ? ` · ${artefacto.partes_total} partes` : ""}
        </span>
      </summary>
      {cuerpo ? (
        <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">
          {cuerpo}
        </pre>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">Sin contenido.</p>
      )}
    </details>
  );
}

export function PreparacionTarea({ tareaId }: { tareaId: string }) {
  const { data, loading, error, reload, setData } = useData<PreparacionCompleta | null>(
    async () => fetchPreparacionDeTarea(tareaId),
    null,
    [tareaId],
  );

  const [guardando, setGuardando] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function alternarPaso(paso: PreparacionPaso) {
    const siguiente = paso.status === "completed" ? "pending" : "completed";
    setGuardando(paso.id);
    try {
      await actualizarEstadoPasoPreparacion(paso.id, siguiente);
      // Reflejo optimista: el paso cambia ya, sin esperar otra lectura.
      setData((prev) =>
        prev
          ? {
              ...prev,
              pasos: prev.pasos.map((p) =>
                p.id === paso.id ? { ...p, status: siguiente } : p,
              ),
            }
          : prev,
      );
    } catch (e) {
      console.warn("[PreparacionTarea] no se pudo marcar el paso:", errorMessage(e));
    } finally {
      setGuardando(null);
    }
  }

  function encabezado() {
    return (
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <IconSparkles className="h-4 w-4" />
        Preparación nocturna
      </h3>
    );
  }

  if (loading && !data) {
    return (
      <section className="rounded-xl border border-border bg-muted/30 p-4">
        {encabezado()}
        <p className="mt-2 text-xs text-muted-foreground">Cargando…</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="rounded-xl border border-border bg-muted/30 p-4">
        {encabezado()}
        <p className="mt-2 text-xs text-red-600 dark:text-red-400">
          No se pudo leer la preparación: {error}
        </p>
        <button
          type="button"
          onClick={reload}
          className="mt-2 rounded-md border border-border px-3 py-1 text-xs font-medium hover:bg-accent"
        >
          Reintentar
        </button>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="rounded-xl border border-dashed border-border bg-muted/20 p-4">
        {encabezado()}
        <p className="mt-1 text-xs text-muted-foreground">
          Esta tarea todavía no se ha preparado. El asistente prepara cada noche
          las tareas que tengas bloqueadas en el calendario del día siguiente.
        </p>
      </section>
    );
  }

  const { preparacion, pasos, artefactos } = data;
  const { ia, humanos } = separarPasos(pasos);
  const pendientes = pasosHumanosPendientes(pasos);
  const minutos = minutosHumanosPendientes(pasos);

  return (
    <section className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
      <header className="space-y-2">
        {encabezado()}
        <CabeceraPreparacion preparacion={preparacion} />
      </header>

      {preparacion.preparation_summary && (
        <p className="text-sm leading-relaxed text-foreground">
          {preparacion.preparation_summary}
        </p>
      )}

      {ia.length > 0 && (
        <div>
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Ya preparado
          </h4>
          <ul className="space-y-1">
            {ia.map((p) => (
              <li key={p.id} className="flex gap-2 text-sm text-foreground">
                <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="leading-snug">{p.title}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {humanos.length > 0 && (
        <div>
          <h4 className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <IconClipboardCheck className="h-3.5 w-3.5" />
            Te falta
            {pendientes.length > 0 && (
              <span className="font-normal normal-case tracking-normal">
                ({pendientes.length} pasos{minutos > 0 ? ` · ~${minutos} min` : ""})
              </span>
            )}
          </h4>
          <ul className="space-y-2">
            {ordenarPasos(humanos).map((p) => (
              <PasoHumano
                key={p.id}
                paso={p}
                onToggle={alternarPaso}
                busy={guardando === p.id}
              />
            ))}
          </ul>
        </div>
      )}

      {artefactos.length > 0 && (
        <div>
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Entregables
          </h4>
          <div className="space-y-2">
            {artefactos.map((a) => (
              <Entregable key={a.id} artefacto={a} />
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => startTransition(() => reload())}
        className="text-[11px] text-muted-foreground underline-offset-2 hover:underline"
      >
        Actualizar
      </button>
    </section>
  );
}
