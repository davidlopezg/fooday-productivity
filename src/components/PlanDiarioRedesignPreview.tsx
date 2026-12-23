"use client";

import { useEffect, useMemo, useState } from "react";
import { CrearModal, EditarModal } from "@/components/TareaModal";
import { fetchTareas } from "@/lib/queries";
import { useData } from "@/lib/useData";
import { PlanRecuperacion } from "@/components/PlanRecuperacion";
import type { EstadoEmocional } from "@/lib/plan";
import type { PropuestaShadow } from "@/lib/recuperacion/shadow";
import {
  fetchMisionRecuperacion,
  guardarPlanRecuperacionDia,
  fetchTareasComplementariasRecuperacion,
} from "@/lib/recuperacion/mision";
import { localYMD } from "@/lib/semana";
import {
  fetchCheckinDiario, guardarCheckinDiario, guardarPlanDiario,
  fetchCierrePlanDiario, guardarResultadoTareaDiaria, cerrarPlanDiario, fetchMovidaTresDias,
  type CapacidadDiaria, type RealismoDiario, type ResultadoTareaDiaria, type CierrePlanDiario,
} from "@/lib/recuperacion/planDiario";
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
  ["despertar", "¿Cómo te has despertado?", ["Con energía", "Cansado pero estable", "Agotado"]],
  ["mente", "¿Cómo está tu mente?", ["Relativamente clara", "Acelerada", "Nublada"]],
  ["cuerpo", "¿Cómo está tu cuerpo?", ["Liviano", "Tenso", "Dolorido"]],
  ["rueda", "¿Rueda del ratón?", ["No, estoy presente", "Un poco", "Sí, todo me arrastra"]],
  ["necesidad", "¿Qué necesitas hoy?", ["Claridad", "Calma", "Avanzar", "Cerrar pendientes"]],
] as const;
const PUNTOS: Record<string, number> = {
  "Con energía": 0, "Relativamente clara": 0, "Liviano": 0, "No, estoy presente": 0,
  "Cansado pero estable": 1, "Acelerada": 1, "Tenso": 1, "Un poco": 1,
  "Agotado": 2, "Nublada": 2, "Dolorido": 2, "Sí, todo me arrastra": 2,
  "Ansioso": 1, "Oscura": 2, "Me cuesta habitarlo": 2, "Totalmente sobrepasado": 2,
};

function puntuarEstado(estado: EstadoEmocional) {
  return [estado.despertar, estado.mente, estado.cuerpo, estado.rueda]
    .reduce((total, valor) => total + (PUNTOS[valor] ?? 1), 0);
}
function capacidadDesdePuntuacion(puntuacion: number): CapacidadDiaria {
  return puntuacion <= 2 ? "alta" : puntuacion <= 5 ? "media" : "baja";
}
const LIMITES: Record<CapacidadDiaria, { critica: number; complementaria: number; maxTareas: number }> = {
  alta: { critica: 120, complementaria: 60, maxTareas: 3 },
  media: { critica: 90, complementaria: 30, maxTareas: 3 },
  baja: { critica: 45, complementaria: 15, maxTareas: 1 },
};


export default function PlanDiarioRedesignPreview({
  estado,
  onEstadoChange,
  estadoConfirmado,
  onConfirmar,
  propuesta,
  cargando,
  error,
  aviso,
  onCambio,
  onBack,
}: Props) {
  const hoy = localYMD(new Date());
  const tareasQ = useData<Tarea[]>(() => fetchTareas(), []);
  const tareas = useMemo(() => tareasQ.data ?? [], [tareasQ.data]);
  const [misionManualId, setMisionManualId] = useState<string | null>(null);
  const [complementarias, setComplementarias] = useState<string[]>([]);
  const [seleccionCargada, setSeleccionCargada] = useState(false);
  const [totalOverride, setTotalOverride] = useState<number | null>(null);
  const [picker, setPicker] = useState<"mission" | number | null>(null);
  const [query, setQuery] = useState("");
  const [creandoTarea, setCreandoTarea] = useState(false);
  const [editandoTarea, setEditandoTarea] = useState<Tarea | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [cargandoSeleccion, setCargandoSeleccion] = useState(true);
  const [errorSeleccion, setErrorSeleccion] = useState<string | null>(null);
  const [checkinId, setCheckinId] = useState<string | null>(null);
  const [capacidadElegida, setCapacidadElegida] = useState<CapacidadDiaria | null>(null);
  const [guardandoCheckin, setGuardandoCheckin] = useState(false);
  const [errorCheckin, setErrorCheckin] = useState<string | null>(null);
  const [cierre, setCierre] = useState<CierrePlanDiario>(null);
  const [realismo, setRealismo] = useState<RealismoDiario | null>(null);
  const [alertasMovimiento, setAlertasMovimiento] = useState<string[]>([]);
  const [primerosPasos, setPrimerosPasos] = useState<Record<string, string>>({});
  const [minutosTarea, setMinutosTarea] = useState<Record<string, number>>({});
  const [planSolicitado, setPlanSolicitado] = useState(false);
  const esFinDeSemana = [0, 6].includes(new Date().getDay());
  const puntuacion = puntuarEstado(estado);
  const capacidadCalculada = capacidadDesdePuntuacion(puntuacion);
  const capacidadActiva = capacidadElegida ?? capacidadCalculada;
  const limites = LIMITES[capacidadActiva];
  const [guardado, setGuardado] = useState(false);

  const tareasActivas = useMemo(
    () => tareas.filter((t) => t.estado === "pendiente" || t.estado === "en_progreso"),
    [tareas],
  );
  const tareasPorId = useMemo(() => new Map(tareasActivas.map((t) => [t.id, t])), [tareasActivas]);
  const todasLasTareasPorId = useMemo(() => new Map(tareas.map((t) => [t.id, t])), [tareas]);
  const sugeridaId = propuesta?.resultado.principal?.tarea.id ?? null;
  const misionId = misionManualId ?? sugeridaId;
  const mision = (misionId ? tareasPorId.get(misionId) : undefined)
    ?? (propuesta?.resultado.principal?.tarea.id === misionId ? propuesta.resultado.principal.tarea : null);
  const recomendada = capacidadActiva === "baja" ? 1 : capacidadActiva === "media" ? 2 : 3;
  const total = totalOverride ?? recomendada;
  const sugeridasPorMotor = propuesta?.resultado.secundarias.map((s) => s.tarea.id) ?? [];
  const sugeridasAdaptadas = estado.necesidad === "Cerrar pendientes"
    ? sugeridasPorMotor.filter((id) => tareasPorId.get(id)?.estado === "en_progreso")
    : sugeridasPorMotor;
  const seleccionBase = seleccionCargada ? complementarias : sugeridasAdaptadas;
  const seleccionadas = seleccionBase
    .filter((id) => id !== misionId && tareasPorId.has(id))
    .slice(0, Math.max(0, total - 1));
  const tareasComplementarias = seleccionadas
    .map((id) => tareasPorId.get(id))
    .filter((t): t is Tarea => !!t);
  const capacidadLabel = capacidadActiva === "baja" ? "Capacidad baja"
    : capacidadActiva === "media" ? "Capacidad media" : "Capacidad alta";

  useEffect(() => {
    let vigente = true;
    fetchCheckinDiario(hoy).then((guardado) => {
      if (!vigente || !guardado) return;
      (["despertar", "mente", "cuerpo", "rueda", "necesidad"] as const).forEach((key) => {
        const legacy: Record<string, string> = {
          "Ansioso": "Cansado pero estable", "Oscura": "Nublada",
          "Me cuesta habitarlo": "Dolorido", "Totalmente sobrepasado": "Sí, todo me arrastra",
          "Contención": "Calma", "Esperanza": "Avanzar", "Nada": "Cerrar pendientes",
        };
        onEstadoChange(key, legacy[guardado[key]] ?? guardado[key]);
      });
      setPlanSolicitado(true);
      setCheckinId(guardado.id);
      setCapacidadElegida(guardado.capacidad_elegida);
      onConfirmar();
    }).catch((e) => {
      if (vigente) setErrorCheckin(e instanceof Error ? e.message : "No se pudo recuperar el check-in.");
    });
    fetchCierrePlanDiario(hoy).then((plan) => {
      if (vigente) {
        setCierre(plan);
        if (plan?.realismo) setRealismo(plan.realismo);
      }
    }).catch((e) => {
      if (vigente) setErrorSeleccion(e instanceof Error ? e.message : "No se pudo recuperar el cierre.");
    });
    Promise.all([fetchMisionRecuperacion(hoy), fetchTareasComplementariasRecuperacion(hoy)])
      .then(([misionGuardada, tareasGuardadas]) => {
        if (!vigente) return;
        setMisionManualId(misionGuardada);
        setComplementarias(tareasGuardadas);
        setSeleccionCargada(true);
        setErrorSeleccion(null);
      })
      .catch((e) => {
        if (vigente) setErrorSeleccion(e instanceof Error ? e.message : "No se pudo recuperar la selección guardada.");
      })
      .finally(() => {
        if (vigente) setCargandoSeleccion(false);
      });
    return () => { vigente = false; };
  }, [hoy, onConfirmar, onEstadoChange]);

  async function cambiarCapacidad(next: CapacidadDiaria) {
    setCapacidadElegida(next);
    setTotalOverride(next === "baja" ? 1 : next === "media" ? 2 : 3);
    if (!checkinId) return;
    try {
      const id = await guardarCheckinDiario({
        fecha: hoy, despertar: estado.despertar, mente: estado.mente,
        cuerpo: estado.cuerpo, rueda: estado.rueda, necesidad: estado.necesidad,
        puntuacion, capacidad_calculada: capacidadCalculada, capacidad_elegida: next,
      });
      setCheckinId(id);
    } catch (e) {
      setErrorCheckin(e instanceof Error ? e.message : "No se pudo guardar la capacidad elegida.");
    }
  }

  async function confirmarSinCheckin() {
    setCheckinId(null);
    setCapacidadElegida("media");
    setTotalOverride(2);
    setPlanSolicitado(true);
    onConfirmar();
  }

  async function confirmarCheckin() {
    if (guardandoCheckin) return;
    setGuardandoCheckin(true);
    setErrorCheckin(null);
    try {
      const id = await guardarCheckinDiario({
        fecha: hoy,
        despertar: estado.despertar,
        mente: estado.mente,
        cuerpo: estado.cuerpo,
        rueda: estado.rueda,
        necesidad: estado.necesidad,
        puntuacion,
        capacidad_calculada: capacidadCalculada,
        capacidad_elegida: capacidadElegida ?? capacidadCalculada,
      });
      setCheckinId(id);
      setCapacidadElegida(capacidadElegida ?? capacidadCalculada);
      setPlanSolicitado(true);
      onConfirmar();
    } catch (e) {
      setErrorCheckin(e instanceof Error ? e.message : "No se pudo guardar el check-in.");
    } finally {
      setGuardandoCheckin(false);
    }
  }

  function recargarTareas() {
    tareasQ.reload();
    onCambio();
  }

  function abrirSelector(target: "mission" | number) {
    setPicker(target);
    setQuery("");
  }

  function elegirTarea(id: string) {
    if (picker === "mission") {
      setMisionManualId(id === sugeridaId ? null : id);
      setComplementarias((actuales) => actuales.filter((actual) => actual !== id));
      setSeleccionCargada(true);
    } else if (typeof picker === "number") {
      setComplementarias((actuales) => {
        const siguientes = [...(seleccionCargada ? actuales : seleccionadas)];
        if (picker >= siguientes.length) siguientes.push(id);
        else siguientes[picker] = id;
        return [...new Set(siguientes.filter((actual) => actual !== misionId))].slice(0, 3);
      });
      setSeleccionCargada(true);
    }
    setPicker(null);
    setQuery("");
    setGuardado(false);
  }

  function cambiarTotal(next: number) {
    setTotalOverride(Math.max(0, Math.min(3, next)));
    if (next === 0) {
      setMisionManualId(null);
      setComplementarias([]);
      setSeleccionCargada(true);
      setGuardado(false);
      return;
    }
    setComplementarias((actuales) => {
      const siguientes = [...(seleccionCargada ? actuales : seleccionadas)]
        .filter((id) => id !== misionId)
        .slice(0, next - 1);
      const usados = new Set([misionId, ...siguientes]);
      for (const tarea of tareasActivas) {
        if (siguientes.length >= next - 1) break;
        if (!usados.has(tarea.id)) {
          siguientes.push(tarea.id);
          usados.add(tarea.id);
        }
      }
      return siguientes;
    });
    setSeleccionCargada(true);
    setGuardado(false);
  }

  async function guardarPlan() {
    if (guardando || (!mision && total > 0)) return;
    setGuardando(true);
    setErrorSeleccion(null);
    try {
      const ids = seleccionadas.slice(0, Math.max(0, total - 1));
      await guardarPlanRecuperacionDia(hoy, total > 0 ? misionManualId : null, ids);
      const seleccion = [
        ...(mision && total > 0 ? [{
          tarea_id: mision.id, rol: "critica" as const, orden: 1,
          minutos: Math.min(minutosTarea[mision.id] ?? limites.critica, limites.critica),
          primer_paso: primerosPasos[mision.id] ?? "",
        }] : []),
        ...ids.map((id, index) => ({
          tarea_id: id, rol: "complementaria" as const, orden: index + 2,
          minutos: Math.min(minutosTarea[id] ?? limites.complementaria, limites.complementaria),
          primer_paso: primerosPasos[id] ?? "",
        })),
      ];
      await guardarPlanDiario(hoy, checkinId, seleccion, capacidadCalculada, capacidadActiva);
      setCierre(await fetchCierrePlanDiario(hoy));
      setComplementarias(ids);
      setSeleccionCargada(true);
      setGuardado(true);
      recargarTareas();
    } catch (e) {
      setErrorSeleccion(e instanceof Error ? e.message : "No se pudo guardar el plan.");
    } finally {
      setGuardando(false);
    }
  }
  async function actualizarResultado(id: string, resultado: ResultadoTareaDiaria) {
    await guardarResultadoTareaDiaria(id, resultado);
    setCierre(await fetchCierrePlanDiario(hoy));
    if (resultado === "movida") {
      const item = cierre?.daily_plan_tasks.find((task) => task.id === id);
      if (item && await fetchMovidaTresDias(item.tarea_id, hoy)) {
        setAlertasMovimiento((actuales) => [...new Set([...actuales, item.tarea_id])]);
      }
    }
  }

  async function finalizarDia() {
    if (!cierre?.id || !realismo) return;
    await cerrarPlanDiario(cierre.id, realismo);
    setCierre(await fetchCierrePlanDiario(hoy));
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
            <p className="text-sm text-muted-foreground">Conservamos el check-in emocional actual. La propuesta aparece después de confirmar tus respuestas.</p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {PREGUNTAS.map(([key, label, options]) => (
              <label key={key} className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
                <select
                  value={estado[key]}
                  onChange={(event) => {
                    onEstadoChange(key, event.target.value);
                    setCapacidadElegida(null);
                    setTotalOverride(null);
                    setGuardado(false);
                  }}
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {options.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </label>
            ))}
          </div>
          {esFinDeSemana && !planSolicitado && !estadoConfirmado ? (
            <button type="button" onClick={() => setPlanSolicitado(true)} className="mt-4 h-11 rounded-lg border border-border px-4 text-sm font-semibold">
              Hoy sí quiero organizar mi día
            </button>
          ) : (
            <button type="button" onClick={confirmarCheckin} disabled={guardandoCheckin} className="mt-4 h-11 rounded-lg bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-50">
              {guardandoCheckin ? "Guardando…" : estadoConfirmado ? "Actualizar check-in y propuesta" : "Confirmar y proponer mi día"}
            </button>
          )}
          {!estadoConfirmado && !esFinDeSemana && (
            <button type="button" onClick={confirmarSinCheckin} className="mt-2 block text-xs text-muted-foreground underline">
              Hoy prefiero no responder: usar capacidad media
            </button>
          )}
          <p className="mt-2 rounded-lg bg-muted/50 px-3 py-2 text-xs leading-5 text-muted-foreground">
            {estado.necesidad === "Claridad" && "Hoy verás solo el primer paso concreto de cada tarea."}
            {estado.necesidad === "Calma" && "Evitaremos urgencias que puedan esperar y dejaremos espacio para pausas."}
            {estado.necesidad === "Avanzar" && "La propuesta prioriza el mayor impacto y los compromisos importantes."}
            {estado.necesidad === "Cerrar pendientes" && "Daremos preferencia a tareas que ya están empezadas."}
          </p>
          {errorCheckin && <p role="alert" className="mt-2 text-sm text-red-600">{errorCheckin}</p>}
          <p className="mt-2 text-xs text-muted-foreground">Puntuación: {puntuacion}/8 · {capacidadCalculada === "alta" ? "Alta" : capacidadCalculada === "media" ? "Media" : "Baja"}.</p>
          {estadoConfirmado && (
            <div className="mt-4 border-t border-border pt-4">
              <PlanRecuperacion propuesta={propuesta} cargando={cargando} error={error} aviso={aviso} onCambio={onCambio} />
            </div>
          )}
        </section>
        {estadoConfirmado && (
        <>

        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tu punto de partida</p>
              <h2 className="mt-1 text-lg font-semibold">{capacidadLabel}</h2>
              <p className="mt-1 text-sm text-muted-foreground">Calculada por tus cuatro respuestas. Puedes cambiarla sin alterar el check-in.</p>
            </div>
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">{puntuacion}/8</span>
          </div>
          <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <label htmlFor="capacity-choice" className="text-sm font-semibold">Capacidad que eliges</label>
              <p className="mt-0.5 text-xs text-muted-foreground">Crítica: hasta {limites.critica} min · Complementarias: hasta {limites.complementaria} min.</p>
            </div>
            <select id="capacity-choice" value={capacidadActiva} onChange={(event) => {
              void cambiarCapacidad(event.target.value as CapacidadDiaria);
            }} className="h-11 rounded-lg border border-input bg-background px-3 text-sm sm:min-w-44">
              <option value="alta">Alta</option><option value="media">Media</option><option value="baja">Baja</option>
            </select>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label htmlFor="task-count" className="text-sm font-semibold">¿Cuántas tareas quieres asumir?</label>
            <select id="task-count" value={total} onChange={(e) => cambiarTotal(Number(e.target.value))}
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm sm:min-w-44">
              {[0,1,2,3].map((n) => <option key={n} value={n}>{n === 0 ? "Ninguna" : n === 1 ? "Una tarea" : n + " tareas"}</option>)}
            </select>
          </div>
          <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
            La recomendación busca evitar que abras demasiados frentes. Una tarea principal clara y el resto como apoyo, sin convertir el día en una lista interminable.
          </p>
        </section>

        {total === 0 ? (
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-lg font-semibold">Hoy no asumimos tareas</h2>
            <p className="mt-1 text-sm text-muted-foreground">La capacidad baja también puede significar parar. Solo cambia esta decisión si aparece un compromiso urgente con consecuencias reales.</p>
          </section>
        ) : <section className="space-y-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">01 · Lo que más importa</p>
            <h2 className="text-xl font-semibold">Tu misión crítica</h2>
            <p className="text-sm leading-5 text-muted-foreground">FOODAY sugiere una prioridad a partir de los riesgos, compromisos y tareas activas. No es una decisión automática.</p>
          </div>
          <article className="rounded-2xl border-2 border-amber-500/50 bg-amber-500/[0.07] p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-200">Misión crítica</span>
              <span className="text-xs text-muted-foreground">Prioridad principal · 01</span>
            </div>
            {mision ? (
              <>
                <h3 className="mt-3 text-xl font-semibold leading-snug">{mision.titulo}</h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <label className="text-xs text-muted-foreground">Minutos que reservas
                    <input type="number" min={5} max={limites.critica} step={5} value={minutosTarea[mision.id] ?? limites.critica}
                      onChange={(e) => setMinutosTarea((v) => ({ ...v, [mision.id]: Math.max(5, Math.min(limites.critica, Number(e.target.value) || 5)) }))}
                      className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground" />
                  </label>
                  <label className="text-xs text-muted-foreground">Primer paso concreto
                    <input value={primerosPasos[mision.id] ?? ""} onChange={(e) => setPrimerosPasos((v) => ({ ...v, [mision.id]: e.target.value }))}
                      placeholder="¿Qué harás primero?" className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground" />
                  </label>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{mision.descripcion || "Sin descripción adicional."}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setEditandoTarea(mision)} className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted">Editar tarea</button>
                  <button type="button" onClick={() => abrirSelector("mission")} className="rounded-lg border border-amber-600/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-500/20 dark:text-amber-200">Cambiar misión</button>
                  {misionManualId && <button type="button" onClick={() => { setMisionManualId(null); setGuardado(false); }} className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted">Volver a sugerencia</button>}
                </div>
              </>
            ) : (
              <div className="mt-3">
                <p className="text-sm text-muted-foreground">{misionManualId ? "La misión guardada ya no está disponible." : "No hay una sugerencia disponible. Puedes elegir una tarea activa."}</p>
                <button type="button" onClick={() => abrirSelector("mission")} className="mt-3 rounded-lg border border-amber-600/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200">Elegir misión crítica</button>
                {misionManualId && <button type="button" onClick={() => { setMisionManualId(null); setGuardado(false); }} className="ml-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold">Volver a sugerencia</button>}
              </div>
            )}
          </article>
        </section>}

        {total > 1 && (
          <section className="space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">02 · Lo que acompaña</p>
              <h2 className="text-xl font-semibold">Tareas complementarias ({tareasComplementarias.length} de {total - 1})</h2>
              <p className="text-sm text-muted-foreground">Elige tareas de apoyo que quepan en la capacidad que has decidido asumir.</p>
            </div>
            <div className="space-y-2">
              {seleccionadas.map((id, index) => {
                const tarea = tareasPorId.get(id);
                if (!tarea) return null;
                return (
                  <article key={id} className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Complementaria · {index + 1}</p>
                        <h3 className="mt-1 font-semibold leading-snug">{tarea.titulo}</h3>
                        <label className="mt-2 block text-xs text-muted-foreground">Minutos
                          <input type="number" min={5} max={limites.complementaria} step={5} value={minutosTarea[tarea.id] ?? limites.complementaria}
                            onChange={(e) => setMinutosTarea((v) => ({ ...v, [tarea.id]: Math.max(5, Math.min(limites.complementaria, Number(e.target.value) || 5)) }))}
                            className="mt-1 h-9 w-28 rounded-lg border border-input bg-background px-2 text-sm text-foreground" />
                        </label>
                        <label className="mt-2 block text-xs text-muted-foreground">Primer paso
                          <input value={primerosPasos[tarea.id] ?? ""} onChange={(e) => setPrimerosPasos((v) => ({ ...v, [tarea.id]: e.target.value }))}
                            placeholder="Acción inicial" className="mt-1 h-9 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground" />
                        </label>
                        <p className="mt-1 text-sm text-muted-foreground">{tarea.descripcion || "Sin descripción adicional."}</p>
                      </div>
                      <button type="button" onClick={() => setEditandoTarea(tarea)} className="shrink-0 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted">Editar</button>
                    </div>
                    <button type="button" onClick={() => abrirSelector(index)} className="mt-3 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted">Buscar / sustituir</button>
                  </article>
                );
              })}
            </div>
            {seleccionadas.length < total - 1 && (
              <button type="button" onClick={() => abrirSelector(seleccionadas.length)} className="w-full rounded-xl border border-dashed border-sky-500/50 bg-sky-500/5 px-4 py-3 text-sm font-semibold text-sky-800 hover:bg-sky-500/10 dark:text-sky-200">+ Añadir tarea complementaria</button>
            )}
          </section>
        )}

        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          {errorSeleccion && <p role="alert" className="mb-3 text-sm text-red-600">{errorSeleccion}</p>}
          {cargandoSeleccion && <p className="mb-3 text-xs text-muted-foreground">Recuperando tu selección guardada…</p>}
          {guardado && <p className="mb-3 text-sm text-emerald-700 dark:text-emerald-300">Plan diario guardado. Se recuperará cuando vuelvas a abrir esta pantalla.</p>}
          <button type="button" onClick={guardarPlan} disabled={guardando || cargandoSeleccion || (!mision && total > 0)} className="h-11 w-full rounded-lg bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-50">
            {guardando ? "Guardando…" : "Guardar mi plan de hoy"}
          </button>
          <p className="mt-2 text-center text-xs text-muted-foreground">La selección guarda referencias a tareas existentes; no cambia su prioridad ni su estado.</p>
        </section>
        {cierre && cierre.daily_plan_tasks && cierre.daily_plan_tasks.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Cierre del día</p>
            {!cierre.checkin_respondido && <p className="mt-1 text-xs text-muted-foreground">Check-in no respondido · capacidad media por defecto.</p>}
            <h2 className="mt-1 text-lg font-semibold">¿Qué ha pasado con tus tareas?</h2>
            {alertasMovimiento.length > 0 && (
              <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
                Una tarea se ha movido tres días seguidos. Conviene dividirla en un primer paso menor, delegarla o eliminarla si ya no aporta valor.
              </p>
            )}
            <div className="mt-3 space-y-3">
              {cierre.daily_plan_tasks.map((item) => {
                const tarea = todasLasTareasPorId.get(item.tarea_id);
                return <div key={item.id} className="rounded-xl border border-border p-3">
                  <p className="text-sm font-semibold">{tarea?.titulo ?? "Tarea del plan"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{item.minutos} min · {item.rol === "critica" ? "Misión crítica" : "Complementaria"}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(["hecha","parcial","movida"] as const).map((value) => (
                      <button key={value} type="button" onClick={() => void actualizarResultado(item.id, value)}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold ${item.resultado === value ? "border-primary bg-primary/10" : "border-border"}`}>
                        {value === "hecha" ? "Hecha" : value === "parcial" ? "Parcial" : "Movida"}
                      </button>
                    ))}
                  </div>
                </div>;
              })}
            </div>
            {cierre.estado !== "cerrado" ? (
              <div className="mt-4 border-t border-border pt-4">
                <p className="text-sm font-semibold">¿El plan era realista?</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {([{v:"poco_para_mi",l:"Poco para mí"},{v:"justo",l:"Justo"},{v:"demasiado",l:"Demasiado"}] as const).map((o) => (
                    <button key={o.v} type="button" onClick={() => setRealismo(o.v)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold ${realismo === o.v ? "border-primary bg-primary/10" : "border-border"}`}>{o.l}</button>
                  ))}
                </div>
                <button type="button" disabled={!realismo} onClick={() => void finalizarDia()}
                  className="mt-3 h-10 rounded-lg bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-50">Cerrar mi día</button>
              </div>
            ) : <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">Día cerrado. Esta valoración queda guardada para revisar si la planificación fue realista.</p>}
          </section>
        )}

        </>
        )}


        {picker !== null && (
          <section className="rounded-2xl border border-sky-500/40 bg-card p-4 shadow-lg sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">Selector de tareas reales</p>
                <h2 className="mt-1 text-lg font-semibold">{objetivoSelector}</h2>
              </div>
              <button type="button" onClick={() => setPicker(null)} className="rounded-md border border-border px-3 py-1.5 text-xs">Cerrar</button>
            </div>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nombre, descripción o prioridad…" className="mt-4 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm" />
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
              {disponibles.map((tarea) => (
                <button key={tarea.id} type="button" onClick={() => elegirTarea(tarea.id)} className="block w-full rounded-lg border border-border p-3 text-left hover:bg-muted">
                  <span className="block text-sm font-semibold">{tarea.titulo}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{tarea.descripcion || tarea.estado}</span>
                </button>
              ))}
              {disponibles.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No hay tareas activas que coincidan con la búsqueda.</p>}
            </div>
            <button type="button" onClick={() => setCreandoTarea(true)} className="mt-3 h-10 w-full rounded-lg border border-dashed border-sky-500/50 text-sm font-semibold text-sky-800 dark:text-sky-200">+ Crear tarea nueva</button>
          </section>
        )}

        {creandoTarea && (
          <CrearModal
            onClose={() => setCreandoTarea(false)}
            onChanged={recargarTareas}
            onCreated={async (id) => {
              recargarTareas();
              setPicker(picker ?? "mission");
              elegirTarea(id);
              setCreandoTarea(false);
            }}
          />
        )}
        {editandoTarea && (
          <EditarModal
            tarea={editandoTarea}
            onClose={() => setEditandoTarea(null)}
            onChanged={() => { setEditandoTarea(null); recargarTareas(); }}
          />
        )}
      </div>
    </main>
  );
}
