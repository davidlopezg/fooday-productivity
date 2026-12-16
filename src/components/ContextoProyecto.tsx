"use client";

import { useMemo, useState } from "react";
import { crearEventoProyecto, eliminarEventoProyecto } from "@/lib/mutations";
import { fetchProyectosEventos } from "@/lib/queries";
import { localYMD } from "@/lib/semana";
import { useData } from "@/lib/useData";
import type { ProyectoEvento, TipoEventoProyecto } from "@/lib/types";
import { IconTrash } from "@/components/icons";

const TIPOS: Array<{ value: TipoEventoProyecto; label: string }> = [
  { value: "contexto", label: "Decisión / contexto" },
  { value: "estado", label: "Hecho / avance" },
  { value: "situacion", label: "Situación actual" },
];

function fechaCorta(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00`);
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
}

/** Cronología del proyecto: conserva decisiones y cambios sin mezclarlos
 * con la descripción permanente del proyecto. */
export function ContextoProyecto({ proyectoId }: { proyectoId: string }) {
  const { data, loading, error, reload } = useData<ProyectoEvento[]>(
    fetchProyectosEventos,
    [],
  );
  const eventos = useMemo(
    () => data
      .filter((e) => e.proyecto_id === proyectoId)
      .slice()
      .sort((a, b) => b.ocurrido_en.localeCompare(a.ocurrido_en) || b.created_at.localeCompare(a.created_at)),
    [data, proyectoId],
  );
  const [tipo, setTipo] = useState<TipoEventoProyecto>("contexto");
  const [texto, setTexto] = useState("");
  const [fecha, setFecha] = useState(localYMD(new Date()));
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);

  async function guardar() {
    if (!texto.trim() || guardando) return;
    setGuardando(true);
    setErrorGuardar(null);
    try {
      await crearEventoProyecto({
        proyecto_id: proyectoId,
        tipo,
        texto: texto.trim(),
        ocurrido_en: fecha,
      });
      setTexto("");
      await reload();
    } catch (e) {
      setErrorGuardar(e instanceof Error ? e.message : "No se pudo guardar el evento.");
    } finally {
      setGuardando(false);
    }
  }

  async function borrar(evento: ProyectoEvento) {
    if (!confirm("¿Eliminar este apunte de la cronología?")) return;
    try {
      await eliminarEventoProyecto(evento.id);
      await reload();
    } catch (e) {
      setErrorGuardar(e instanceof Error ? e.message : "No se pudo eliminar.");
    }
  }

  const field = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring";

  return (
    <section className="rounded-lg border border-border bg-muted/20 p-3">
      <div className="mb-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Memoria y cronología</h3>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Añade hechos, decisiones y cambios relevantes. La descripción de arriba conserva el contexto estable; aquí queda la evolución del proyecto.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-[1fr,150px]">
        <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoEventoProyecto)} className={field}>
          {TIPOS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={field} />
      </div>
      <textarea
        rows={2}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="¿Qué ha ocurrido, qué has decidido o qué ha cambiado?"
        className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
      {error && <p className="mt-2 text-[11px] text-red-600 dark:text-red-400">{error}</p>}
      {errorGuardar && <p className="mt-2 text-[11px] text-red-600 dark:text-red-400">{errorGuardar}</p>}
      <div className="mt-2 flex justify-end">
        <button type="button" onClick={() => void guardar()} disabled={guardando || !texto.trim()} className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent disabled:opacity-50">
          {guardando ? "Guardando…" : "Añadir a la cronología"}
        </button>
      </div>

      <div className="mt-3 space-y-2">
        {loading && eventos.length === 0 && <p className="text-xs text-muted-foreground">Cargando cronología…</p>}
        {error && <p className="text-xs text-red-600 dark:text-red-400">No se pudo cargar la cronología.</p>}
        {!loading && eventos.length === 0 && <p className="text-xs text-muted-foreground">Todavía no hay apuntes. No hace falta rellenarlo todo ahora.</p>}
        {eventos.slice(0, 8).map((evento) => (
          <article key={evento.id} className="rounded-md border border-border bg-background px-3 py-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {TIPOS.find((t) => t.value === evento.tipo)?.label ?? evento.tipo} · {fechaCorta(evento.ocurrido_en)}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">{evento.texto}</p>
              </div>
              <button type="button" onClick={() => void borrar(evento)} className="shrink-0 rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label="Eliminar apunte">
                <IconTrash className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        ))}
        {eventos.length > 8 && <p className="text-center text-[10px] text-muted-foreground">Mostrando los 8 apuntes más recientes.</p>}
      </div>
    </section>
  );
}
