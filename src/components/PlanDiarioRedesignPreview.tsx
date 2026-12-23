"use client";

import { useEffect, useMemo, useState } from "react";
import { CrearModal, EditarModal } from "@/components/TareaModal";
import { fetchTareas } from "@/lib/queries";
import { useData } from "@/lib/useData";
import type { EstadoEmocional } from "@/lib/plan";
import type { PropuestaShadow } from "@/lib/recuperacion/shadow";
import {
  fetchMisionRecuperacion,
  guardarPlanRecuperacionDia,
  fetchTareasComplementariasRecuperacion,
} from "@/lib/recuperacion/mision";
import { localYMD } from "@/lib/semana";
import type { Tarea } from "@/lib/types";

type Props = {
  estado: EstadoEmocional;
  onEstadoChange: (key: keyof EstadoEmocional, value: string) => void;
  estadoConfirmado: boolean;
  onConfirmar: () => void;
  propuesta: PropuestaShadow | null;
  cargando: boolean;
  error: string | null;
  aviso?: string | null;
  onCambio: () => void;
  onBack: () => void;
};

const PREGUNTAS = [
  ["despertar", "¿Cómo te has despertado?", ["Con energía", "Cansado pero estable", "Agotado", "Ansioso"]],
  ["mente", "¿Cómo está tu mente?", ["Relativamente clara", "Acelerada", "Nublada", "Oscura"]],
  ["cuerpo", "¿Cómo habita tu cuerpo?", ["Liviano", "Tenso", "Dolorido", "Me cuesta habitarlo"]],
  ["rueda", "¿Rueda del ratón?", ["No, estoy presente", "Un poco", "Sí, todo me arrastra", "Totalmente sobrepasado"]],
  ["necesidad", "¿Qué necesitas hoy?", ["Calma", "Claridad", "Contención", "Esperanza", "Nada"]],
] as const;

export default function PlanDiarioRedesignPreview({
  estado, onEstadoChange, estadoConfirmado, onConfirmar, propuesta,
  cargando, error, aviso, onCambio, onBack,
}: Props) {
  const hoy = localYMD(new Date());
  const tareasQ = useData<Tarea[]>(() => fetchTareas(), []);
  const tareas = tareasQ.data;
  const recargarTareas = () => { tareasQ.reload(); onCambio(); };
  const [misionManualId, setMisionManualId] = useState<string | null>(null);
  const [complementarias, setComplementarias] = useState<string[]>([]);
  const [totalOverride, setTotalOverride] = useState<number | null>(null);
  const [picker, setPicker] = useState<"mission" | number | null>(null);
  const [query, setQuery] = useState("");
  const [creandoTarea, setCreandoTarea] = useState(false);
  const [editandoTarea, setEditandoTarea] = useState<Tarea | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [cargandoSeleccion, setCargandoSeleccion] = useState(true);
  const [errorSeleccion, setErrorSeleccion] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  const tareasActivas = useMemo(
    () => tareas.filter((t) => t.estado === "pendiente" || t.estado === "en_progreso"),
    [tareas],
  );
  const tareasPorId = useMemo(() => new Map(tareasActivas.map((t) => [t.id, t])), [tareasActivas]);
  const capacidad = propuesta?.capacidad;
  const sugeridaId = propuesta?.resultado.principal?.tarea.id ?? null;
  const misionId = misionManualId ?? sugeridaId;
  const mision = (misionId ? tareasPorId.get(misionId) : undefined)
    ?? (propuesta?.resultado.principal?.tarea.id === misionId ? propuesta.resultado.principal.tarea : null);
  const recomendada = capacidad === "rojo" ? 1 : capacidad === "amarillo" ? 2 : 4;
  const total = totalOverride ?? recomendada;
  const seleccionBase = complementarias.length > 0
    ? complementarias
    : (propuesta?.resultado.secundarias.map((s) => s.tarea.id) ?? []);
  const seleccionadas = seleccionBase.filter((id) => id !== misionId && tareasPorId.has(id)).slice(0, Math.max(0, total - 1));
  const tareasComplementarias = seleccionadas.map((id) => tareasPorId.get(id)).filter((t): t is Tarea => !!t);
  const capacidadLabel = capacidad === "rojo" ? "Capacidad reducida"
    : capacidad === "amarillo" ? "Capacidad moderada"
      : capacidad === "verde" ? "Capacidad amplia" : "Pendiente de análisis";

  useEffect(() => {
    let vigente = true;
    Promise.all([fetchMisionRecuperacion(hoy), fetchTareasComplementariasRecuperacion(hoy)])
      .then(([misionGuardada, tareasGuardadas]) => {
        if (!vigente) return;
        setMisionManualId(misionGuardada);
        setComplementarias(tareasGuardadas);
        setErrorSeleccion(null);
      })
      .catch((e) => {
        if (vigente) setErrorSeleccion(e instanceof Error ? e.message : "No se pudo recuperar la selección guardada.");
      })
      .finally(() => { if (vigente) setCargandoSeleccion(false); });
    return () => { vigente = false; };
  }, [hoy]);

  function abrirSelector(target: "mission" | number) {
    setPicker(target);
    setQuery("");
  }

  function elegirTarea(id: string) {
    if (picker === "mission") {
      setMisionManualId(id === sugeridaId ? null : id);
      setComplementarias((actuales) => actuales.filter((actual) => actual !== id));
    } else if (typeof picker === "number") {
      setComplementarias((actuales) => {
        const siguientes = [...(actuales.length ? actuales : seleccionadas)];
        if (picker >= siguientes.length) siguientes.push(id);
        else siguientes[picker] = id;
        return [...new Set(siguientes.filter((actual) => actual !== misionId))].slice(0, 3);
      });
    }
    setPicker(null);
    setQuery("");
    setGuardado(false);
  }

  function cambiarTotal(next: number) {
    setTotalOverride(next);
    setComplementarias((actuales) => {
      const siguientes = (actuales.length ? actuales : seleccionadas).filter((id) => id !== misionId).slice(0, next - 1);
      const usados = new Set([misionId, ...siguientes]);
      for (const tarea of tareasActivas) {
        if (siguientes.length >=
next - 1) break;
        if (!usados.has(tarea.id)) {
          siguientes.push(tarea.id);
          usados.add(tarea.id);
        }
      }
      return siguientes;
    });
    setGuardado(false);
  }

  async function guardarPlan() {
    if (guardando) return;
    setGuardando(true);
    setErrorSeleccion(null);
    try {
      const ids = seleccionadas.slice(0, Math.max(0, total - 1));
      await guardarPlanRecuperacionDia(hoy, misionManualId, ids);
      setComplementarias(ids);
      setGuardado(true);
      recargarTareas();
    } catch (e) {
      setErrorSeleccion(e instanceof Error ? e.message : "No se pudo guardar el plan.");
    } finally {
      setGuardando(false);
    }
  }

  const termino = query.trim().toLocaleLowerCase("es");
  const disponibles = tareasActivas.filter((t) =>
    t.id !== misionId && !seleccionadas.includes(t.id)
    && (!termino || [t.titulo, t.descripcion ?? "", t.prioridad ?? ""].join(" ").toLocaleLowerCase("es").includes(termino)),
  );
  const objetivoSelector = picker === "mission" ? "Elegir misión crítica" : "Elegir tarea complementaria";

  return (
    <main className="min-h-screen bg-background px-4 py-6 text-foreground sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground">← Volver a la pantalla actual</button>
          <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-[11px] font-semibold text-sky-800 dark:text-sky-200">PLAN DIARIO</span>
        </div>
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">FOODAY · Planificación adaptativa</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Hoy, con intención.</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">Primero decides cuánto puedes asumir. Después eliges qué merece ocupar ese espacio. La propuesta orienta; la decisión sigue siendo tuya.</p>
        </header>

        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Antes de planificar</p>
            <h2 className="text-lg font-semibold">¿Cómo estás hoy?</h2>
            <p className="text-sm text-muted-foreground">La propuesta aparece después de confirmar tus cinco respuestas.</p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2
">
            {PREGUNTAS.map(([key, label, options]) => (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button type="button" onClick={() => setEditandoTarea(mision)} className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted">Editar tarea</button>
                      <button type="button" onClick={() => abrirSelector("mission")} className="rounded-lg border border-amber-600/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-500/20 dark:text-amber-200">Cambiar misión</button>
                      {misionManualId && <button type="button" onClick={() => { setMisionManualId(null); setGuardado(false); }} className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted">Volver a sugerencia</button>}
                    </div>
                  </>
                ) : <div className="mt-3"><p className="text-sm text-muted-foreground">{misionManualId ? "La misión guardada ya no está disponible." : "No hay una sugerencia disponible. Puedes elegir una tarea activa."}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => abrirSelector("mission")} className="rounded-lg border border-amber-600/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200">Elegir misión crítica</button>{misionManualId && <button type="button" onClick={() => { setMisionManualId(null); setGuardado(false); }} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold">Volver a sugerencia</button>}</div></div>}
              </article>
            </section>

            {total > 1 && (
              <section className="space-y-3">
                <div><p className="text-xs font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">02 · Lo que acompaña</p><h2 className="text-xl font-semibold">Tareas complementarias ({tareasComplementarias.length} de {total - 1})</h2><p className="text-sm text-muted-foreground">Elige tareas de apoyo que quepan en la capacidad que has decidido asumir.</p></div>
                <div className="space-y-2">

       {seleccionadas.map((id, index) => {
                    const tarea = tareasPorId.get(id);
                    if (!tarea) return null;
                    return <article key={id} className="rounded-xl border border-border bg-card p-4">
                      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Complementaria · {index + 1}</p><h3 className="mt-1 font-semibold leading-snug">{tarea.titulo}</h3><p className="mt-1 text-sm text-muted-foreground">{tarea.descripcion || "Sin descripción adicional."}</p></div><button type="button" onClick={() => setEditandoTarea(tarea)} className="shrink-0 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted">Editar</button></div>
                      <button type="button" onClick={() => abrirSelector(index)} className="mt-3 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted">Buscar / sustituir</button>
                    </article>;
                  })}
                </div>
                {seleccionadas.length < total - 1 && <button type="button" onClick={() => abrirSelector(seleccionadas.length)} className="w-full rounded-xl border border-dashed border-sky-500/50 bg-sky-500/5 px-4 py-3 text-sm font-semibold text-sky-800 hover:bg-sky-500/10 dark:text-sky-200">+ Añadir tarea complementaria</button>}
              </section>
            )}

            <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              {errorSeleccion && <p role="alert" className="mb-3 text-sm text-red-600">{errorSeleccion}</p>}
              {cargandoSeleccion && <p className="mb-3 text-xs text-muted-foreground">Recuperando tu selección guardada…</p>}
              {guardado && <p className="mb-3 text-sm text-emerald-700 dark:text-emerald-300">Plan diario guardado. Se recuperará cuando vuelvas a abrir esta pantalla.</p>}
              <button type="button" onClick={guardarPlan} disabled={guardando || cargandoSeleccion || !mision} className="h-11 w-full rounded-lg bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-50">{guardando ? "Guardando…" : "Guardar mi plan de hoy"}</button>
              <p className="mt-2 text-center text-xs text-muted-foreground">La selección guarda referencias a tareas existentes; no cambia su prioridad ni su estado.</p>
            </section>
          </>
        )}

        {picker !== null && (
          <section className="rounded-2xl border border-sky-500/40 bg-card p-4 shadow-lg sm:p-5">
            <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">Selector d
e tareas reales</p><h2 className="mt-1 text-lg font-semibold">{objetivoSelector}</h2></div><button type="button" onClick={() => setPicker(null)} className="rounded-md border border-border px-3 py-1.5 text-xs">Cerrar</button></div>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nombre, descripción o prioridad…" className="mt-4 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm" />
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
              {disponibles.map((tarea) => <button key={tarea.id} type="button" onClick={() => elegirTarea(tarea.id)} className="block w-full rounded-lg border border-border p-3 text-left hover:bg-muted"><span className="block text-sm font-semibold">{tarea.titulo}</span><span className="mt-1 block text-xs text-muted-foreground">{tarea.descripcion || tarea.estado}</span></button>)}
              {disponibles.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No hay tareas activas que coincidan con la búsqueda.</p>}
            </div>
            <button type="button" onClick={() => setCreandoTarea(true)} className="mt-3 h-10 w-full rounded-lg border border-dashed border-sky-500/50 text-sm font-semibold text-sky-800 dark:text-sky-200">+ Crear tarea nueva</button>
          </section>
        )}

        {creandoTarea && <CrearModal onClose={() => setCreandoTarea(false)} onChanged={recargarTareas} onCreated={async (id) => { recargarTareas(); elegirTarea(id); setCreandoTarea(false); }} />}
        {editandoTarea && <EditarModal tarea={editandoTarea} onClose={() => setEditandoTarea(null)} onChanged={() => { setEditandoTarea(null); recargarTareas(); }} />}
      </div>
    </main>
  );
}
