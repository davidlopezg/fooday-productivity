import { createClient } from "@/lib/supabase/client";
import { leerKrsConRespaldo } from "@/lib/krsLectura";
import { esEsquemaAusente } from "@/lib/supabase/esquema";
import { localYMD, isoWeekToMonday } from "@/lib/semana";
import { proyectoEfectivoDeTarea } from "@/lib/proyectos";
import { CLAVE_FASES_META, fasesDisponibles } from "@/lib/ritualSemanal";
import { ordenarPorEjecucion, type ContextoEjecucion } from "@/lib/orden";
import type { TareaCandidata } from "@/lib/planBloques";
import {
  ordenarPasos,
  reensamblarArtefactos,
  type Preparacion,
  type PreparacionArtefactoFila,
  type PreparacionCompleta,
  type PreparacionPaso,
} from "@/lib/preparaciones";
import type {
  Area,
  CalendarioBloque,
  CalendarioBloqueConTarea,
  Captura,
  EstatusConComidas,
  KrCandidatoSemana,
  KrFocoConDetalle,
  KrFocoSemanal,
  KrOverview,
  Meta,
  MetaConPlan,
  MetaSituacion,
  Periodo,
  PlanDiario,
  PlanDiarioBloque,
  PlanDiarioBorrador,
  PlanDiarioSubtarea,
  PlanDiarioTarea,
  PlanSemanalTarea,
  PomodoroSesion,
  Proyecto,
  ProyectoAnalisis,
  ProyectoEvento,
  ResultadoConTareas,
  ResultadoPeriodo,
  Ritual,
  RitualTareaDia,
  RitualSemanal,
  Tarea,
  TareaAdjunto,
  TareaComentario,
  TareaSubtarea,
  TareaSinMeta,
} from "@/lib/types";

// localYMD, no toISOString(): las fechas de esta capa son "día civil" del
// usuario, no instantes UTC. Con toISOString() el rango se desplazaba un día
// hacia atrás entre las 00:00 y las 02:00 en zonas UTC+.
const HOY = () => localYMD(new Date());

export async function fetchAreas(): Promise<Area[]> {
  const { data } = await createClient().from("areas").select("id,nombre,color,orden").order("orden");
  return (data ?? []) as Area[];
}

export async function fetchTareas(estado?: string): Promise<Tarea[]> {
  let q = createClient()
    .from("tareas")
    .select("*, subtareas:tareas_subtareas(*)")
    .order("created_at", { ascending: false });
  if (estado) q = q.eq("estado", estado);
  const { data, error } = await q;
  if (error) throw error;
  return ordenarSubtareas((data ?? []) as Tarea[]);
}

/**
 * Tareas ACTIVAS (pendiente / en_progreso / bloqueada) para los selectores
 * del plan diario (issue #73).
 *
 * Solo se piden las columnas que el selector usa: son muchas tareas y solo
 * hace falta el título, el estado, la prioridad, el WIG y la fecha.
 */
export async function fetchTareasActivas(): Promise<TareaCandidata[]> {
  const { data, error } = await createClient()
    .from("tareas")
    .select("id,titulo,estado,prioridad,es_wig,fecha_fin,deadline")
    // Solo las 3 estados activos (migration 0043): `en_espera` y
    // `cancelada` NO son activas (apartadas o matadas por el ritual).
    .in("estado", ["pendiente", "en_progreso", "bloqueada"])
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as TareaCandidata[];
}

/** Migration 0026: tareas con `pendiente_respuesta = true`, ordenadas
 *  por antigüedad del flag (lo que más tiempo lleva esperando primero).
 *  Incluye tareas hechas/archivadas para no perder el rastro de respuestas
 *  que llegaron (el usuario puede destildarlas manualmente). */
export async function fetchTareasPendientesRespuesta(): Promise<Tarea[]> {
  const { data, error } = await createClient()
    .from("tareas")
    .select("*, subtareas:tareas_subtareas(*)")
    .eq("pendiente_respuesta", true)
    .order("pendiente_respuesta_at", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return ordenarSubtareas((data ?? []) as Tarea[]);
}

/** Trae una tarea concreta con sus subtareas anidadas. */
export async function fetchTareaById(id: string): Promise<Tarea | null> {
  const { data, error } = await createClient()
    .from("tareas")
    .select("*, subtareas:tareas_subtareas(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return ordenarSubtareas([data as Tarea])[0];
}

/** Ordena las subtareas anidadas por `orden` ascendente. */
function ordenarSubtareas<T extends { subtareas: TareaSubtarea[] | null }>(tareas: T[]): T[] {
  return tareas.map((t) => ({
    ...t,
    subtareas: ((t.subtareas ?? []) as TareaSubtarea[]).slice().sort((a, b) => a.orden - b.orden),
  }));
}

/** Export público: ordena subtareas por `orden` ascendente. Usado por el
 *  reporte PDF de proyecto (ver /lib/exportarProyecto.ts). */
export { ordenarSubtareas };

/**
 * Tareas completadas (estado='hecha'), ordenadas por fecha de completación
 * descendente. Devuelve también las áreas relacionadas para poder pintar
 * chips sin un join extra. Limita a `limit` filas para no traer la historia
 * entera si el usuario tiene miles.
 */
export async function fetchTareasCompletadas(opts?: { limit?: number }) {
  const supabase = createClient();
  const limit = opts?.limit ?? 1000;
  const { data: tareas, error } = await supabase
    .from("tareas")
    .select("*, subtareas:tareas_subtareas(*)")
    .eq("estado", "hecha")
    .not("completada_at", "is", null)
    .order("completada_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  const tareasArr = ordenarSubtareas((tareas ?? []) as Tarea[]);
  if (tareasArr.length === 0) return [] as Array<Tarea & { area: Area | null; subtareas: TareaSubtarea[] | null }>;

  const areaIds = Array.from(
    new Set(tareasArr.map((t) => t.area_id).filter((id): id is string => !!id)),
  );
  const { data: areas } = areaIds.length
    ? await supabase.from("areas").select("id,nombre,color,orden").in("id", areaIds)
    : { data: [] };
  const areaById = new Map<string, Area>(
    ((areas ?? []) as Area[]).map((a) => [a.id, a]),
  );
  return tareasArr.map((t) => ({
    ...t,
    area: t.area_id ? areaById.get(t.area_id) ?? null : null,
  }));
}

export async function fetchMetas(): Promise<Meta[]> {
  const { data } = await createClient().from("metas").select("*").order("codigo");
  return (data ?? []) as Meta[];
}

/**
 * CONTEXTO DE ORDEN DE EJECUCIÓN (issue #105).
 *
 * Reúne en tres consultas ligeras el árbol que decide el orden en que se
 * ejecuta el trabajo:
 *   proyecto (`proyectos.orden`) → meta (`metas.orden_ejecucion`)
 *     → KR (`resultados_periodo.orden`) → tarea (`tareas.orden_ejecucion`)
 *
 * Lo usan el planificador diario y la priorización para respetar el orden
 * manual que ha puesto la persona.
 */
export async function fetchContextoEjecucion(): Promise<ContextoEjecucion> {
  const supabase = createClient();
  const [proyectosRes, metasRes, krsRes] = await Promise.all([
    supabase.from("proyectos").select("id,orden"),
    supabase.from("metas").select("id,proyecto_id,orden_ejecucion"),
    supabase.from("resultados_periodo").select("id,meta_id,orden"),
  ]);
  const ctx: ContextoEjecucion = {
    ordenProyecto: new Map(),
    proyectoDeMeta: new Map(),
    ordenMeta: new Map(),
    metaDeKr: new Map(),
    ordenKr: new Map(),
  };
  for (const p of (proyectosRes.data ?? []) as Array<{ id: string; orden: number }>) {
    ctx.ordenProyecto.set(p.id, p.orden ?? 0);
  }
  for (const m of (metasRes.data ?? []) as Array<{
    id: string;
    proyecto_id: string | null;
    orden_ejecucion: number | null;
  }>) {
    ctx.proyectoDeMeta.set(m.id, m.proyecto_id ?? null);
    ctx.ordenMeta.set(m.id, m.orden_ejecucion ?? 0);
  }
  for (const k of (krsRes.data ?? []) as Array<{
    id: string;
    meta_id: string | null;
    orden: number | null;
  }>) {
    if (!k.meta_id) continue;
    ctx.metaDeKr.set(k.id, k.meta_id);
    ctx.ordenKr.set(k.id, k.orden ?? 0);
  }
  return ctx;
}

/** Mapa kr_id → meta_id.
 *  Las tareas que viven dentro de un KR no llevan `meta_id`, solo
 *  `resultado_periodo_id`: este mapa permite resolver a qué META
 *  pertenecen (issue #35, la barra de metas de /proyectos). */
export async function fetchMapaMetaDeKr(): Promise<Record<string, string>> {
  const { data, error } = await createClient()
    .from("resultados_periodo")
    .select("id,meta_id");
  if (error) throw error;
  const out: Record<string, string> = {};
  for (const r of (data ?? []) as Array<{ id: string; meta_id: string | null }>) {
    if (r.meta_id) out[r.id] = r.meta_id;
  }
  return out;
}

/** WIGs activos del usuario, ordenados por wig_orden.
 *  Incluye métricas rápidas: total_tareas y tareas_hechas (sin unir periodos).
 *  Pensada para /Hoy donde no se necesita el scorecard completo. */
export async function fetchWigs(): Promise<
  Array<{
    id: string;
    codigo: string | null;
    titulo: string;
    ambito: Meta["ambito"];
    tags: string[];
    wig_orden: number | null;
    plazo: string | null;
    total_tareas: number;
    tareas_hechas: number;
  }>
> {
  const supabase = createClient();
  const { data: metas, error: e1 } = await supabase
    .from("metas")
    .select("id,codigo,titulo,ambito,tags,wig_orden,plazo")
    .eq("es_wig", true)
    .order("wig_orden", { ascending: true, nullsFirst: false });
  if (e1) throw e1;
  const wigs = (metas ?? []) as Meta[];
  if (wigs.length === 0) return [];
  const ids = wigs.map((m) => m.id);
  const { data: tareas, error: e2 } = await supabase
    .from("tareas")
    .select("meta_id,estado")
    .in("meta_id", ids);
  if (e2) throw e2;
  const counts = new Map<string, { total: number; hechas: number }>();
  for (const t of (tareas ?? []) as Array<{ meta_id: string; estado: string }>) {
    const c = counts.get(t.meta_id) ?? { total: 0, hechas: 0 };
    c.total++;
    if (t.estado === "hecha") c.hechas++;
    counts.set(t.meta_id, c);
  }
  return wigs.map((m) => {
    const c = counts.get(m.id) ?? { total: 0, hechas: 0 };
    return {
      id: m.id,
      codigo: m.codigo,
      titulo: m.titulo,
      ambito: m.ambito,
      tags: m.tags ?? [],
      wig_orden: m.wig_orden,
      plazo: m.plazo,
      total_tareas: c.total,
      tareas_hechas: c.hechas,
    };
  });
}

/** Tareas marcadas como WIG (Wildly Important Goal — capa de ejecución).
 *  Ordenadas por wig_orden asc. Solo trae columnas ligeras — pensado para
 *  el panel de /Hoy, no para vistas de detalle. */
export async function fetchWigTareas(): Promise<
  Array<{
    id: string;
    titulo: string;
    ambito: import("@/lib/types").AmbitoTarea | null;
    tags: string[];
    wig_orden: number | null;
    estado: string;
    prioridad: string | null;
    meta_id: string | null;
  }>
> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("tareas")
    .select("id,titulo,ambito,tags,wig_orden,estado,prioridad,meta_id")
    .eq("es_wig", true)
    .order("wig_orden", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return (data ?? []) as Array<{
    id: string;
    titulo: string;
    ambito: import("@/lib/types").AmbitoTarea | null;
    tags: string[];
    wig_orden: number | null;
    estado: string;
    prioridad: string | null;
    meta_id: string | null;
  }>;
}

export async function fetchRituales(): Promise<Ritual[]> {
  const { data } = await createClient()
    .from("rituales")
    .select("*")
    .eq("activo", true)
    .order("dia_semana")
    .order("hora");
  return (data ?? []) as Ritual[];
}

/** Reconcilia el plan con el estado real de sus tareas (issue #23).
 *
 *  La RPC `marcar_tarea_y_plan` (migration 0042) escribe la tarea y su
 *  reflejo en el plan en una sola transacción, así que el descuadre ya no
 *  debería pasar. Esta función es la red de seguridad para los datos que
 *  quedaron a medias (por ejemplo, escritos por una versión anterior de la
 *  app o por un corte de red): al leer el plan, se alinea con el estado
 *  real de `tareas`.
 *
 *  Es idempotente: si no hay nada que corregir no toca nada.
 *  `planId` opcional: sin él, reconcilia todos los planes del owner. */
export async function reconciliarPlan(planId?: string): Promise<void> {
  const { error } = await createClient().rpc("reconciliar_plan_diario", {
    p_plan_diario_id: planId ?? null,
  });
  if (!error) return;
  // Si la migration 0042 todavía no está aplicada, la RPC no existe: no es un
  // error que haya que repetir en cada carga de la página.
  if (/PGRST202|42883|does not exist/i.test(error.message)) return;
  console.warn("[reconciliarPlan] no se pudo reconciliar el plan:", error.message);
}

export async function fetchPlanHoy(): Promise<
  (PlanDiario & { tareas: PlanDiarioTarea[] }) | null
> {
  const supabase = createClient();
  // Si hay varias generaciones del mismo día, coge la de num_generación más alto.
  const { data: planes } = await supabase
    .from("planes_diarios")
    .select("*")
    .eq("fecha", HOY())
    .order("num_generacion", { ascending: false })
    .limit(1);
  const plan = planes?.[0];
  if (!plan) return null;
  // Antes de leer las filas: si alguna quedó descuadrada, se arregla (issue #23).
  await reconciliarPlan(plan.id);
  const { data: tareas } = await supabase
    .from("plan_diario_tareas")
    .select("*")
    .eq("plan_diario_id", plan.id)
    .order("orden");
  return { ...(plan as PlanDiario), tareas: (tareas ?? []) as PlanDiarioTarea[] };
}

export async function fetchCapturasPendientes(): Promise<Captura[]> {
  const { data } = await createClient()
    .from("capturas")
    .select("*")
    .eq("estado", "pendiente")
    .order("fecha", { ascending: false });
  return (data ?? []) as Captura[];
}

export async function fetchConfiguracion(): Promise<{
  base_url: string;
  minimax_api_key: string | null;
  model: string;
}> {
  const { data } = await createClient()
    .from("configuracion")
    .select("base_url,minimax_api_key,model")
    .maybeSingle();
  return {
    base_url: (data?.base_url as string) ?? "https://api.minimax.io/v1",
    minimax_api_key: (data?.minimax_api_key as string | null) ?? null,
    model: (data?.model as string) ?? "Minimax-M3",
  };
}

export async function fetchNorte() {
  const supabase = createClient();
  const [p, v, vi] = await Promise.all([
    supabase.from("propositos").select("*").order("orden"),
    supabase.from("valores").select("*").order("orden"),
    supabase.from("visiones").select("*").order("orden"),
  ]);
  return {
    propositos: (p.data ?? []) as { id: string; texto: string }[],
    valores: (v.data ?? []) as { id: string; nombre: string; descripcion: string | null }[],
    visiones: (vi.data ?? []) as { id: string; horizonte: string; texto: string }[],
  };
}

export async function fetchContadores() {
  const supabase = createClient();
  const [t, m, c] = await Promise.all([
    supabase
      .from("tareas")
      .select("id", { count: "exact", head: true })
      .neq("estado", "hecha")
      .neq("estado", "archivada"),
    supabase
      .from("metas")
      .select("id", { count: "exact", head: true })
      .neq("estado", "archivada"),
    supabase
      .from("capturas")
      .select("id", { count: "exact", head: true })
      .eq("estado", "pendiente"),
  ]);
  return {
    tareasPendientes: t.count ?? 0,
    metasActivas: m.count ?? 0,
    capturasPendientes: c.count ?? 0,
  };
}

// ============================================================================
// Plan diario v2 — queries extendidas
// ============================================================================

/** Plan completo: cabecera + tareas + subtareas + bloques + borradores */
export async function fetchPlanCompleto(
  id: string,
): Promise<
  | (PlanDiario & {
      tareas: (PlanDiarioTarea & { subtareas: PlanDiarioSubtarea[]; borradores: PlanDiarioBorrador[] })[];
      bloques: PlanDiarioBloque[];
    })
  | null
> {
  const supabase = createClient();
  const { data: plan } = await supabase.from("planes_diarios").select("*").eq("id", id).maybeSingle();
  if (!plan) return null;
  // Antes de leer las filas: si alguna quedó descuadrada, se arregla (issue #23).
  await reconciliarPlan(id);
  const { data: tareas } = await supabase
    .from("plan_diario_tareas")
    .select("*, subtareas:plan_diario_subtareas(*), borradores:plan_diario_borradores(*)")
    .eq("plan_diario_id", id)
    .order("orden");
  const { data: bloques } = await supabase
    .from("plan_diario_bloques")
    .select("*")
    .eq("plan_diario_id", id)
    .order("orden");
  return {
    ...(plan as PlanDiario),
    bloques: (bloques ?? []) as PlanDiarioBloque[],
    tareas: ((tareas ?? []) as Array<PlanDiarioTarea & { subtareas: PlanDiarioSubtarea[]; borradores: PlanDiarioBorrador[] }>).map(
      (t) => ({
        ...t,
        subtareas: ((t.subtareas ?? []) as PlanDiarioSubtarea[]).sort((a, b) => a.orden - b.orden),
        borradores: ((t.borradores ?? []) as PlanDiarioBorrador[]).sort(
          (a, b) => +new Date(b.created_at) - +new Date(a.created_at),
        ),
      }),
    ),
  };
}

/** Histórico paginado de planes (incluye todas las generaciones del mismo día) */
export async function fetchPlanes(opts?: { desde?: string; hasta?: string; limit?: number }) {
  const supabase = createClient();
  let q2 = supabase
    .from("planes_diarios")
    .select(`id,fecha,fecha_larga,semaforo,resumen,recomendacion,num_generacion,created_at,
            despertar,mente,cuerpo,rueda,necesidad,notas,reflexion,
            estado_emocional_texto,analisis_emocional_ia,tendencia_ia,contexto_dia_ia,
            num_bloques_activos,
            comida_titulo,comida_descripcion,comida_motivo`)
    .order("fecha", { ascending: false })
    .order("num_generacion", { ascending: false })
    .limit(opts?.limit ?? 200);
  if (opts?.desde) q2 = q2.gte("fecha", opts.desde);
  if (opts?.hasta) q2 = q2.lte("fecha", opts.hasta);
  const { data: planes } = await q2;
  if (!planes || planes.length === 0) return [];
  // Antes de contar: reconcilia los planes con el estado real de las tareas
  // para que el histórico nunca muestre un progreso incompatible (issue #23).
  await reconciliarPlan();
  // Trae tareas para conteo + estructura de bloques (timeblocking 1-4).
  const ids = planes.map((p) => p.id);
  const { data: conteos } = await supabase
    .from("plan_diario_tareas")
    .select("plan_diario_id,hecho,titulo_libre,bloque_num,tipo_tarea,tarea_id,orden")
    .in("plan_diario_id", ids);
  type TareaHist = {
    plan_diario_id: string;
    hecho: boolean;
    titulo_libre: string | null;
    bloque_num: number | null;
    tipo_tarea: string | null;
    tarea_id: string | null;
    orden: number;
  };
  const tareasPorPlan = new Map<string, TareaHist[]>();
  const agg = new Map<string, { total: number; hechas: number }>();
  for (const t of (conteos ?? []) as TareaHist[]) {
    const a = agg.get(t.plan_diario_id) ?? { total: 0, hechas: 0 };
    a.total++;
    if (t.hecho) a.hechas++;
    agg.set(t.plan_diario_id, a);
    const arr = tareasPorPlan.get(t.plan_diario_id) ?? [];
    arr.push(t);
    tareasPorPlan.set(t.plan_diario_id, arr);
  }
  return planes.map((p) => ({
    ...(p as unknown as PlanDiario),
    tareas_total: agg.get(p.id)?.total ?? 0,
    tareas_hechas: agg.get(p.id)?.hechas ?? 0,
    tareas_bloques: (tareasPorPlan.get(p.id) ?? [])
      .filter((t) => t.bloque_num !== null)
      .sort((a, b) => (a.bloque_num ?? 0) - (b.bloque_num ?? 0) || a.orden - b.orden),
  }));
}

// ============================================================================
// IMPRODUCTIVIDAD (issue #65)
// ----------------------------------------------------------------------------
// Los días con plan, para el informe de /informes. Solo se trae lo justo:
// la cabecera del plan (fecha + generación) y las filas de
// `plan_diario_tareas` (orden, hecho y título).
//
// Si un día tiene VARIAS generaciones del plan (se puede regenerar), se
// queda con la ÚLTIMA (`num_generacion` más alto): el plan que ves al abrir
// ese día es el último guardado, y es el que cuenta.
//
// Un día SIN plan no aparece: no hay compromiso que cumplir y, por tanto,
// no se puede decir que ese día fue improductivo.
// ============================================================================

/** Un día con plan, con su tarea principal y sus secundarias. */
export type DiaDelPlan = {
  fecha: string;
  principal: { titulo: string | null; hecha: boolean };
  secundarias: Array<{ titulo: string | null; hecha: boolean }>;
};

export async function fetchDiasConPlan(
  desde: string,
  hasta: string,
): Promise<DiaDelPlan[]> {
  const supabase = createClient();
  const { data: planes, error } = await supabase
    .from("planes_diarios")
    .select("id,fecha,num_generacion")
    .gte("fecha", desde)
    .lte("fecha", hasta);
  if (error) {
    console.warn("[fetchDiasConPlan] no se pudieron leer los planes:", error.message);
    return [];
  }
  if (!planes || planes.length === 0) return [];

  // Última generación por fecha.
  const ultimoPorDia = new Map<string, { id: string; num: number }>();
  for (const p of planes as Array<{
    id: string;
    fecha: string;
    num_generacion: number | null;
  }>) {
    const num = p.num_generacion ?? 0;
    const actual = ultimoPorDia.get(p.fecha);
    if (!actual || num > actual.num) {
      ultimoPorDia.set(p.fecha, { id: p.id, num });
    }
  }

  const ids = Array.from(ultimoPorDia.values()).map((v) => v.id);
  const { data: filas, error: eFilas } = await supabase
    .from("plan_diario_tareas")
    .select("plan_diario_id,orden,hecho,titulo_libre,tarea:tareas(titulo)")
    .in("plan_diario_id", ids);
  if (eFilas) {
    console.warn("[fetchDiasConPlan] no se pudieron leer las tareas del plan:", eFilas.message);
    return [];
  }

  type FilaPlan = {
    plan_diario_id: string;
    orden: number | null;
    hecho: boolean | null;
    titulo_libre: string | null;
    // La relación embebida puede venir como objeto o como lista.
    tarea: { titulo: string | null } | Array<{ titulo: string | null }> | null;
  };

  const porPlan = new Map<string, FilaPlan[]>();
  for (const f of (filas ?? []) as unknown as FilaPlan[]) {
    const arr = porPlan.get(f.plan_diario_id) ?? [];
    arr.push(f);
    porPlan.set(f.plan_diario_id, arr);
  }

  const out: DiaDelPlan[] = [];
  for (const [fecha, v] of ultimoPorDia) {
    const filasPlan = (porPlan.get(v.id) ?? []).sort(
      (a, b) => (a.orden ?? 0) - (b.orden ?? 0),
    );
    if (filasPlan.length === 0) continue; // plan sin tareas: no es un día
    const aTarea = (f: FilaPlan) => {
      const t = Array.isArray(f.tarea) ? f.tarea[0] : f.tarea;
      return {
        titulo: f.titulo_libre ?? t?.titulo ?? null,
        hecha: !!f.hecho,
      };
    };
    out.push({
      fecha,
      principal: aTarea(filasPlan[0]),
      secundarias: filasPlan.slice(1).map(aTarea),
    });
  }
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Últimos N planes (para histórico emocional) — incluye los estados emocionales */
export async function fetchHistorialEmocional(n: number): Promise<PlanDiario[]> {
  const { data } = await createClient()
    .from("planes_diarios")
    .select("*")
    .order("fecha", { ascending: false })
    .order("num_generacion", { ascending: false })
    .limit(n);
  return ((data ?? []) as PlanDiario[]).reverse();
}

/** Estadísticas emocionales agregadas para el dashboard */
export async function fetchEmocionalStats(dias: number) {
  const supabase = createClient();
  const desde = new Date();
  desde.setDate(desde.getDate() - dias);
  const desdeStr = localYMD(desde);
  const { data } = await supabase
    .from("planes_diarios")
    .select("fecha,semaforo,despertar,mente,cuerpo,rueda,reflexion")
    .gte("fecha", desdeStr)
    .order("fecha", { ascending: true });
  const planes = (data ?? []) as Array<
    Pick<PlanDiario, "fecha" | "semaforo" | "despertar" | "mente" | "cuerpo" | "rueda" | "reflexion">
  >;
  // agrupa por fecha y quédate con la última generación del día
  const porDia = new Map<string, (typeof planes)[number]>();
  for (const p of planes) {
    const cur = porDia.get(p.fecha);
    if (!cur) porDia.set(p.fecha, p);
  }
  const serie = Array.from(porDia.values()).sort((a, b) => a.fecha.localeCompare(b.fecha));
  // distribución semáforo
  const distSem = { verde: 0, amarillo: 0, rojo: 0, sin_definir: 0 };
  for (const p of serie) {
    if (p.semaforo === "verde") distSem.verde++;
    else if (p.semaforo === "amarillo") distSem.amarillo++;
    else if (p.semaforo === "rojo") distSem.rojo++;
    else distSem.sin_definir++;
  }
  return { serie, totalDias: serie.length, distSem };
}

// ============================================================================
// Adjuntos de tarea
// ============================================================================

/** Lista los adjuntos de una tarea (más recientes primero). */
export async function fetchAdjuntosTarea(tareaId: string): Promise<TareaAdjunto[]> {
  const { data, error } = await createClient()
    .from("tarea_adjuntos")
    .select("*")
    .eq("tarea_id", tareaId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as TareaAdjunto[];
}

// ============================================================================
// Plan semanal — queries (plan_semanal_tareas)
// ============================================================================

/** Devuelve las asignaciones tarea↔día de una semana concreta. */
export async function fetchPlanSemanal(opts: {
  anio: number;
  semana_iso: number;
}): Promise<PlanSemanalTarea[]> {
  const { data, error } = await createClient()
    .from("plan_semanal_tareas")
    .select("*")
    .eq("anio", opts.anio)
    .eq("semana_iso", opts.semana_iso)
    .order("dia_semana", { ascending: true })
    .order("orden", { ascending: true });
  if (error) throw error;
  return (data ?? []) as PlanSemanalTarea[];
}

/**
 * Tareas marcadas como CRÍTICAS y activas (no hechas/archivadas/descartadas),
 * ordenadas por deadline ascendente (las sin deadline al final).
 * Es la "pool" que usa la página /semana para proponer con IA y para el
 * backlog de planificación.
 */
export async function fetchTareasCriticasActivas(): Promise<Tarea[]> {
  const { data, error } = await createClient()
    .from("tareas")
    .select("*, subtareas:tareas_subtareas(*)")
    .eq("prioridad", "critica")
    .in("estado", ["pendiente", "en_progreso", "bloqueada"])
    // deadline NULL al final: las más urgentes primero, las sin fecha al final.
    .order("deadline", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return ordenarSubtareas((data ?? []) as Tarea[]);
}

/**
 * Devuelve un Map<tarea_id, count> con el nº de adjuntos por tarea.
 * Útil para pintar el icono "📎 N" en la tabla principal sin N+1 queries.
 */
export async function fetchAdjuntosCount(
  tareaIds: string[],
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (tareaIds.length === 0) return map;
  const { data, error } = await createClient()
    .from("tarea_adjuntos")
    .select("tarea_id")
    .in("tarea_id", tareaIds);
  if (error) throw error;
  for (const row of data ?? []) {
    const id = (row as { tarea_id: string }).tarea_id;
    map.set(id, (map.get(id) ?? 0) + 1);
  }
  return map;
}

// ============================================================================
// Pomodoro / Focus
// ============================================================================

/** Sesiones pomodoro de los últimos N días, ordenado por ended_at desc. */
export async function fetchPomodoroSesiones(
  dias = 30,
): Promise<PomodoroSesion[]> {
  const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await createClient()
    .from("pomodoro_sesiones")
    .select("*")
    .eq("fase", "focus")
    .gte("ended_at", desde)
    .order("ended_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as PomodoroSesion[];
}

/** Sesiones del día en curso, para mostrar el histórico en /focus. */
export async function fetchPomodoroHoy(): Promise<PomodoroSesion[]> {
  const h = localYMD(new Date());
  const { data, error } = await createClient()
    .from("pomodoro_sesiones")
    .select("*")
    .eq("fase", "focus")
    .gte("ended_at", `${h}T00:00:00.000Z`)
    .lte("ended_at", `${h}T23:59:59.999Z`)
    .order("ended_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as PomodoroSesion[];
}

/** Subtareas marcadas como hechas en los últimos `dias` días.
 *  Usa `updated_at` como proxy de cuándo se cerró (mismo patrón que
 *  `metas`/`resultados_periodo` en /informes: el trigger `set_updated_at`
 *  se dispara al cambiar `hecho` a true). Incluye la tarea padre para
 *  poder agrupar por proyecto en /informes y para saber si la tarea padre
 *  sigue abierta (REGLA: una subtarea solo cuenta como PROGRESO mientras su
 *  tarea esté abierta; si la tarea está cerrada, su progreso ya lo
 *  representa la tarea completa y sumarla sería un doble conteo).
 */
export async function fetchSubtareasHechas(
  dias = 30,
): Promise<
  Array<{
    id: string;
    tarea_id: string;
    descripcion: string;
    hecho: boolean;
    updated_at: string;
    tarea: Array<{ id: string; proyecto_id: string | null; estado: string | null }> | null;
  }>
> {
  const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await createClient()
    .from("tareas_subtareas")
    .select("id,tarea_id,descripcion,hecho,updated_at,tarea:tareas(id,proyecto_id,estado)")
    .eq("hecho", true)
    .gte("updated_at", desde)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Array<{
    id: string;
    tarea_id: string;
    descripcion: string;
    hecho: boolean;
    updated_at: string;
    tarea: Array<{ id: string; proyecto_id: string | null; estado: string | null }> | null;
  }>;
}

// ============================================================================
// Proyectos — migration 0012
// ============================================================================
export async function fetchProyectos(opts?: { includeArchivados?: boolean }): Promise<Proyecto[]> {
  let q = createClient()
    .from("proyectos")
    .select("id,nombre,color,descripcion,orden,archivado,area_id,estado")
    .order("orden")
    .order("nombre");
  if (!opts?.includeArchivados) q = q.eq("archivado", false);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Proyecto[];
}

/** Tareas del owner agrupadas por proyecto (id → nº tareas activas). */
export async function fetchProyectosConConteo(): Promise<
  Array<
    Proyecto & {
      total_tareas: number;
      tareas_hechas: number;
    }
  >
> {
  const supabase = createClient();
  const [proyectosRes, tareasRes, metasRes] = await Promise.all([
    supabase.from("proyectos").select("id,nombre,color,descripcion,orden,archivado,area_id,estado").order("orden"),
    supabase.from("tareas").select("meta_id,proyecto_id,estado"),
    // Metas: para derivar el proyecto EFECTIVO de las tareas que viven
    // dentro de un KR (esas no llevan `proyecto_id`).
    supabase.from("metas").select("id,proyecto_id,estado"),
  ]);
  if (proyectosRes.error) throw proyectosRes.error;
  if (tareasRes.error) throw tareasRes.error;
  if (metasRes.error) throw metasRes.error;
  const proyectos = (proyectosRes.data ?? []) as Proyecto[];
  const metaPorId = new Map(
    ((metasRes.data ?? []) as Array<{ id: string; proyecto_id: string | null; estado: string }>).map(
      (m) => [m.id, m] as const,
    ),
  );
  const conteo = new Map<string, { total: number; hechas: number }>();
  for (const t of tareasRes.data ?? []) {
    const tarea = t as { meta_id: string | null; proyecto_id: string | null; estado: string };
    const pid = proyectoEfectivoDeTarea(tarea, metaPorId);
    if (!pid) continue;
    const c = conteo.get(pid) ?? { total: 0, hechas: 0 };
    c.total++;
    if (tarea.estado === "hecha") c.hechas++;
    conteo.set(pid, c);
  }
  return proyectos.map((p) => ({
    ...p,
    total_tareas: conteo.get(p.id)?.total ?? 0,
    tareas_hechas: conteo.get(p.id)?.hechas ?? 0,
  }));
}

// ============================================================================
// Escenarios de proyecto — migration 0029
// ----------------------------------------------------------------------------
// 3 consultas y el agrupado se hace en el cliente: son pocos datos
// (5-10 proyectos) y así la UI no hace N+1.
// ============================================================================

/** Cronología completa de todos los proyectos (eventos). */
export async function fetchProyectosEventos(): Promise<ProyectoEvento[]> {
  const { data, error } = await createClient()
    .from("proyecto_eventos")
    .select("id,proyecto_id,tipo,texto,ocurrido_en,created_at")
    .order("ocurrido_en", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ProyectoEvento[];
}

/** Historial de análisis de escenarios de todos los proyectos (desc). */
export async function fetchProyectosAnalisis(): Promise<ProyectoAnalisis[]> {
  const { data, error } = await createClient()
    .from("proyecto_analisis")
    .select("id,proyecto_id,generado_en,situacion,hipotesis,modelo,created_at")
    .order("generado_en", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as Array<Omit<ProyectoAnalisis, "hipotesis"> & { hipotesis: unknown }>).map(
    (a) => ({
      ...a,
      hipotesis: Array.isArray(a.hipotesis) ? (a.hipotesis as ProyectoAnalisis["hipotesis"]) : [],
    }),
  );
}

// ============================================================================
// Comentarios — migration 0012
// ============================================================================
export async function fetchComentariosTarea(tareaId: string): Promise<TareaComentario[]> {
  const { data, error } = await createClient()
    .from("tarea_comentarios")
    .select("id,tarea_id,cuerpo,tags,created_at")
    .eq("tarea_id", tareaId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as TareaComentario[];
}

/** Comentarios que contienen un @tag concreto (p.ej. "maria"). */
export async function fetchComentariosPorTag(tag: string): Promise<TareaComentario[]> {
  const { data, error } = await createClient()
    .from("tarea_comentarios")
    .select("id,tarea_id,cuerpo,tags,created_at")
    .contains("tags", [tag.toLowerCase().replace(/^@/, "")])
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as TareaComentario[];
}

// ============================================================================
// Estatus diario — migration 0013
// ============================================================================

/** Lista las entradas de estatus con sus comidas anidadas.
 *  Opcionalmente filtrada por rango [desde, hasta] (YYYY-MM-DD). */
export async function fetchEstatusList(
  opts?: { desde?: string; hasta?: string; limit?: number },
): Promise<EstatusConComidas[]> {
  const supabase = createClient();
  let q = supabase
    .from("estatus_diarios")
    .select("*, comidas:estatus_comidas(*)")
    .order("fecha", { ascending: false })
    .limit(opts?.limit ?? 365);
  if (opts?.desde) q = q.gte("fecha", opts.desde);
  if (opts?.hasta) q = q.lte("fecha", opts.hasta);
  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as EstatusConComidas[]).map((e) => ({
    ...e,
    comidas: ((e.comidas ?? []) as EstatusConComidas["comidas"]).slice().sort(
      (a, b) => a.orden - b.orden,
    ),
  }));
}

/** Una entrada concreta por fecha (YYYY-MM-DD) o null si no existe. */
export async function fetchEstatusPorFecha(
  fecha: string,
): Promise<EstatusConComidas | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("estatus_diarios")
    .select("*, comidas:estatus_comidas(*)")
    .eq("fecha", fecha)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const e = data as EstatusConComidas;
  e.comidas = ((e.comidas ?? []) as EstatusConComidas["comidas"]).slice().sort(
    (a, b) => a.orden - b.orden,
  );
  return e;
}

/** Una entrada concreta por id (para edición). */
export async function fetchEstatusPorId(
  id: string,
): Promise<EstatusConComidas | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("estatus_diarios")
    .select("*, comidas:estatus_comidas(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const e = data as EstatusConComidas;
  e.comidas = ((e.comidas ?? []) as EstatusConComidas["comidas"]).slice().sort(
    (a, b) => a.orden - b.orden,
  );
  return e;
}

/** Histórico plano (sin comidas) de los últimos N días — para cálculos
 *  de score / rachas / patrón semanal. No incluye el día de HOY. */
export async function fetchHabitosHistorico(
  dias: number,
): Promise<EstatusConComidas[]> {
  const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  return fetchEstatusList({ desde });
}

// ============================================================================
// Plan trimestral (migration 0015)
// Capa nueva: metas → periodos → resultados → tareas. No modifica
// nada de lo anterior; solo lee de las tablas nuevas y de `metas` / `tareas`.
// ============================================================================

/** Periodos del owner. Opcionalmente filtrados por tipo y/o año. */
export async function fetchPeriodos(opts?: {
  tipo?: "trimestre" | "mes" | "custom";
  anio?: number;
}): Promise<Periodo[]> {
  let q = createClient()
    .from("periodos")
    .select("id,tipo,anio,numero,nombre,fecha_inicio,fecha_fin")
    .order("anio", { ascending: false })
    .order("tipo")
    .order("numero");
  if (opts?.tipo) q = q.eq("tipo", opts.tipo);
  if (opts?.anio != null) q = q.eq("anio", opts.anio);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Periodo[];
}

/** KRs (= resultados_periodo) de una meta (o de todas si metaId=null).
 *  Migration 0028: la tabla ya NO tiene `periodo_id`. Para obtener los
 *  periodos de cada KR, usa `fetchKeyResultConPeriodos` o mira la tabla
 *  `kr_periodos` directamente. */
export async function fetchResultadosPeriodo(
  metaId?: string,
): Promise<ResultadoPeriodo[]> {
  let q = createClient()
    .from("resultados_periodo")
    .select("id,meta_id,titulo,descripcion,metrica,valor_objetivo,valor_actual,unidad,estado,peso,orden")
    .order("orden");
  if (metaId) q = q.eq("meta_id", metaId);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as ResultadoPeriodo[];
}

/** Devuelve los periodos asignados a cada KR de una meta (o todos si
 *  metaId=null). Migration 0028: necesario porque `resultados_periodo`
 *  ya no tiene `periodo_id` directo.
 *  Devuelve: Array<{ kr_id, kr_titulo, periodos: Periodo[] }> */
export async function fetchKeyResultConPeriodos(
  metaId?: string,
): Promise<Array<{ kr_id: string; kr_titulo: string; periodos: Periodo[] }>> {
  const supabase = createClient();
  const [{ data: krs }, { data: asignaciones }, { data: periodos }] = await Promise.all([
    metaId
      ? supabase
          .from("resultados_periodo")
          .select("id,titulo")
          .eq("meta_id", metaId)
          .order("orden")
      : supabase
          .from("resultados_periodo")
          .select("id,titulo")
          .order("orden"),
    supabase
      .from("kr_periodos")
      .select("kr_id,periodo_id,orden"),
    { data: [] as Periodo[] }, // periodos cargados después
  ]);
  // Cargar periodos en bloque.
  const periodoIds = Array.from(
    new Set(((asignaciones ?? []) as Array<{ periodo_id: string }>).map((a) => a.periodo_id)),
  );
  let periodosById: Record<string, Periodo> = {};
  if (periodoIds.length > 0) {
    const { data: ps } = await supabase
      .from("periodos")
      .select("id,tipo,anio,numero,nombre,fecha_inicio,fecha_fin")
      .in("id", periodoIds);
    periodosById = Object.fromEntries(
      ((ps ?? []) as Periodo[]).map((p) => [p.id, p]),
    );
  }
  // Inicializa todos los KRs con periodos=[], aunque no tengan ninguno.
  const porKr = new Map<string, { kr_id: string; kr_titulo: string; periodos: Periodo[] }>();
  for (const k of (krs ?? []) as Array<{ id: string; titulo: string }>) {
    porKr.set(k.id, { kr_id: k.id, kr_titulo: k.titulo, periodos: [] });
  }
  for (const a of (asignaciones ?? []) as Array<{
    kr_id: string;
    periodo_id: string;
    orden: number;
  }>) {
    const grupo = porKr.get(a.kr_id);
    if (!grupo) continue;
    const p = periodosById[a.periodo_id];
    if (!p) continue;
    grupo.periodos.push(p);
  }
  // Ordena periodos de cada KR por (anio, numero) — más natural para
  // vista trimestral Q1→Q4.
  for (const g of porKr.values()) {
    g.periodos.sort(
      (x, y) => x.anio - y.anio || x.numero - y.numero,
    );
  }
  return Array.from(porKr.values());
}

/** Tareas de un resultado (no se usa en fetchMetaConPlan porque ya las
 *  trae con filtro; queda por si en el futuro se quiere "tareas de un
 *  resultado concreto" sin tener que cargar toda la meta). */
export async function fetchTareasDeResultado(
  resultadoId: string,
): Promise<Tarea[]> {
  const { data, error } = await createClient()
    .from("tareas")
    .select("*, subtareas:tareas_subtareas(*)")
    .eq("resultado_periodo_id", resultadoId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return ordenarSubtareas((data ?? []) as Tarea[]);
}

/** Tareas sin meta asignada = "bandeja de entrada" del plan.
 *  Incluye dos subtipos: sin meta en absoluto, o con meta pero sin
 *  resultado_periodo concreto. La UI puede distinguirlas por
 *  `tiene_meta_sin_resultado`. */
export async function fetchTareasSinMeta(): Promise<TareaSinMeta[]> {
  const supabase = createClient();
  // 1) Tareas que no tienen ningún resultado_periodo_id Y tampoco meta_id
  //    (bandeja de entrada global).
  const { data: sinNada, error: e1 } = await supabase
    .from("tareas")
    .select("*, subtareas:tareas_subtareas(*)")
    .is("meta_id", null)
    .is("resultado_periodo_id", null)
    .order("created_at", { ascending: false });
  if (e1) throw e1;
  // 2) Tareas que SÍ tienen meta pero NO tienen resultado_periodo_id
  //    (bandeja dentro de la meta — el usuario aún no las ha repartido
  //    por trimestres).
  const { data: conMetaSinRes, error: e2 } = await supabase
    .from("tareas")
    .select("*, subtareas:tareas_subtareas(*)")
    .not("meta_id", "is", null)
    .is("resultado_periodo_id", null)
    .order("created_at", { ascending: false });
  if (e2) throw e2;
  const a = ordenarSubtareas((sinNada ?? []) as Tarea[]).map((t) => ({
    tarea: t,
    tiene_meta_sin_resultado: false,
  }));
  const b = ordenarSubtareas((conMetaSinRes ?? []) as Tarea[]).map((t) => ({
    tarea: t,
    tiene_meta_sin_resultado: true,
  }));
  return [...a, ...b];
}

/** Detalle completo de UNA meta: sus KRs, los periodos de esos KRs
 *  (1..N cada uno, vía `kr_periodos` — migration 0028), y las tareas de
 *  cada KR. Devuelve también métricas agregadas (progreso, total/hechas).
 *
 *  Migration 0028: la columna `periodo_id` ya no existe en
 *  `resultados_periodo`; un KR puede tener 1..N periodos vía la tabla
 *  puente `kr_periodos`. Para mantener la API de UI, seguimos exponiendo
 *  `periodo` (el "principal", el de menor orden) y añadimos `periodos`
 *  (array con todos). */
export async function fetchMetaConPlan(metaId: string): Promise<MetaConPlan | null> {
  const supabase = createClient();

  const [metaRes, krsRes, krPeriodosRes, periodosRes, tareasRes] = await Promise.all([
    supabase.from("metas").select("*").eq("id", metaId).maybeSingle(),
    supabase
      .from("resultados_periodo")
      .select("id,meta_id,titulo,descripcion,metrica,valor_objetivo,valor_actual,unidad,estado,peso,orden")
      .eq("meta_id", metaId)
      .order("orden"),
    // Asignaciones N:M KR↔periodo (migration 0028).
    supabase
      .from("kr_periodos")
      .select("kr_id,periodo_id,orden"),
    // Traemos TODOS los periodos del owner. Es poco (≤16 filas/año) y
    // evita join complejo desde el cliente.
    supabase
      .from("periodos")
      .select("id,tipo,anio,numero,nombre,fecha_inicio,fecha_fin"),
    supabase
      .from("tareas")
      .select("*, subtareas:tareas_subtareas(*)")
      .in("estado", ["pendiente", "en_progreso", "bloqueada", "hecha", "descartada"])
      .not("resultado_periodo_id", "is", null)
      .order("created_at", { ascending: false }),
  ]);

  if (metaRes.error) throw metaRes.error;
  if (!metaRes.data) return null;
  if (krsRes.error) throw krsRes.error;
  if (krPeriodosRes.error) throw krPeriodosRes.error;
  if (periodosRes.error) throw periodosRes.error;
  if (tareasRes.error) throw tareasRes.error;

  const periodosById = new Map<string, Periodo>(
    ((periodosRes.data ?? []) as Periodo[]).map((p) => [p.id, p]),
  );

  // Agrupar los periodos de cada KR (ordenados por kr_periodos.orden).
  const periodosPorKr = new Map<string, Periodo[]>();
  for (const a of (krPeriodosRes.data ?? []) as Array<{
    kr_id: string;
    periodo_id: string;
    orden: number;
  }>) {
    const p = periodosById.get(a.periodo_id);
    if (!p) continue;
    const arr = periodosPorKr.get(a.kr_id) ?? [];
    arr.push(p);
    periodosPorKr.set(a.kr_id, arr);
  }
  for (const arr of periodosPorKr.values()) {
    // Ordena por kr_periodos.orden ascendente (el campo `orden` en el
    // array viene del SELECT pero perdemos esa info tras mapear a
    // Periodo). Usamos (anio, numero) como criterio estable.
    arr.sort((x, y) => x.anio - y.anio || x.numero - y.numero);
  }

  // Solo nos interesan las tareas cuyos KRs pertenecen a ESTA meta.
  const krsDeMeta = (krsRes.data ?? []) as ResultadoPeriodo[];
  const krIds = new Set(krsDeMeta.map((r) => r.id));
  const tareas = ordenarSubtareas((tareasRes.data ?? []) as Tarea[]).filter(
    (t) => t.resultado_periodo_id && krIds.has(t.resultado_periodo_id),
  );
  const tareasPorKr = new Map<string, Tarea[]>();
  for (const t of tareas) {
    if (!t.resultado_periodo_id) continue;
    const arr = tareasPorKr.get(t.resultado_periodo_id) ?? [];
    arr.push(t);
    tareasPorKr.set(t.resultado_periodo_id, arr);
  }

  const resultados: ResultadoConTareas[] = krsDeMeta
    .map((r) => {
      const periodosDelKr = periodosPorKr.get(r.id) ?? [];
      // periodo principal = el primero por orden (que ya está ordenado
      // por anio/numero). Si el KR no tiene NINGÚN periodo, fabricamos
      // un placeholder "sin asignar" para que la UI no rompa — pero la
      // migración 0028 siempre crea al menos uno en el relleno de datos.
      const periodo = periodosDelKr[0] ?? null;
      if (!periodo) {
        // KR huérfano (sin periodos). En UI lo mostraremos como "sin
        // trimestre asignado" para que el usuario lo corrija.
        return {
          ...r,
          periodos: [],
          periodo: {
            id: "",
            tipo: "custom",
            anio: 0,
            numero: 0,
            nombre: "sin trimestre",
            fecha_inicio: "",
            fecha_fin: "",
          },
          tareas: ordenarPorEjecucion(tareasPorKr.get(r.id) ?? []),
        } as ResultadoConTareas;
      }
      return {
        ...r,
        periodos: periodosDelKr,
        periodo,
        tareas: ordenarPorEjecucion(tareasPorKr.get(r.id) ?? []),
      } as ResultadoConTareas;
    })
    // ORDEN DE EJECUCIÓN (issue #105): el orden manual del KR dentro de la
    // meta manda (`resultados_periodo.orden`, 1..N). El periodo solo
    // desempata (un KR puede vivir en varios periodos).
    .sort((a, b) => {
      const oa = a.orden ?? 0;
      const ob = b.orden ?? 0;
      if (oa !== ob) return oa - ob;
      if (a.periodo.anio !== b.periodo.anio) return a.periodo.anio - b.periodo.anio;
      if (a.periodo.numero !== b.periodo.numero) return a.periodo.numero - b.periodo.numero;
      return (a.id ?? "").localeCompare(b.id ?? "");
    });

  const total_tareas = tareas.length;
  const tareas_hechas = tareas.filter((t) => t.estado === "hecha").length;
  const progreso = calcularProgreso(resultados);

  return {
    meta: metaRes.data as Meta,
    resultados,
    total_tareas,
    tareas_hechas,
    progreso,
  };
}

/** Vista plana de TODOS los KRs del usuario con su meta, su proyecto y
 *  sus periodos. Es la fuente de la tabla de /krs (una fila por KR).
 *
 *  Una sola tanda de queries y todo el cruce se hace en cliente: son
 *  pocos datos (decenas de KRs) y así la UI no hace N+1.
 *
 *  Issue #54: si la BD va por detrás del código (falta la migration 0038),
 *  la tabla de KRs se lee SIN las columnas del WIG y se devuelve un AVISO
 *  en vez de reventar la página entera (ver `krsLectura.ts`). */
export async function fetchKrsOverview(): Promise<{
  filas: KrOverview[];
  aviso: string | null;
}> {
  const supabase = createClient();
  const [krsRes, metasRes, proyectosRes, asignacionesRes, periodosRes, tareasRes] =
    await Promise.all([
      leerKrsConRespaldo((columnas) =>
        supabase.from("resultados_periodo").select(columnas),
      ),
      supabase
        .from("metas")
        .select("id,codigo,titulo,estado,es_wig,proyecto_id,area_id,ambito"),
      supabase.from("proyectos").select("id,nombre,color,archivado"),
      supabase.from("kr_periodos").select("kr_id,periodo_id,orden"),
      supabase
        .from("periodos")
        .select("id,tipo,anio,numero,nombre,fecha_inicio,fecha_fin"),
      supabase
        .from("tareas")
        .select("resultado_periodo_id,estado")
        .not("resultado_periodo_id", "is", null),
    ]);

  if (metasRes.error) throw metasRes.error;
  if (proyectosRes.error) throw proyectosRes.error;
  if (asignacionesRes.error) throw asignacionesRes.error;
  if (periodosRes.error) throw periodosRes.error;
  if (tareasRes.error) throw tareasRes.error;

  const krs = krsRes.krs as ResultadoPeriodo[];
  const metas = (metasRes.data ?? []) as Meta[];
  const proyectos = (proyectosRes.data ?? []) as Proyecto[];

  const metaById = new Map(metas.map((m) => [m.id, m]));
  const proyectoById = new Map(proyectos.map((p) => [p.id, p]));
  const periodoById = new Map(
    ((periodosRes.data ?? []) as Periodo[]).map((p) => [p.id, p]),
  );

  // Periodos de cada KR (1..N) vía `kr_periodos`.
  const periodosPorKr = new Map<string, Periodo[]>();
  for (const a of (asignacionesRes.data ?? []) as Array<{
    kr_id: string;
    periodo_id: string;
  }>) {
    const p = periodoById.get(a.periodo_id);
    if (!p) continue;
    const arr = periodosPorKr.get(a.kr_id) ?? [];
    arr.push(p);
    periodosPorKr.set(a.kr_id, arr);
  }
  for (const arr of periodosPorKr.values()) {
    arr.sort((a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio));
  }

  // Conteo de tareas por KR (hechas / total).
  const conteo = new Map<string, { total: number; hechas: number }>();
  for (const t of (tareasRes.data ?? []) as Array<{
    resultado_periodo_id: string | null;
    estado: string;
  }>) {
    if (!t.resultado_periodo_id) continue;
    const c = conteo.get(t.resultado_periodo_id) ?? { total: 0, hechas: 0 };
    c.total++;
    if (t.estado === "hecha") c.hechas++;
    conteo.set(t.resultado_periodo_id, c);
  }

  const filas = krs
    .map((kr) => {
      const meta = metaById.get(kr.meta_id) ?? null;
      const proyecto = meta?.proyecto_id
        ? proyectoById.get(meta.proyecto_id) ?? null
        : null;
      const c = conteo.get(kr.id);
      return {
        kr,
        meta,
        proyecto,
        periodos: periodosPorKr.get(kr.id) ?? [],
        total_tareas: c?.total ?? 0,
        tareas_hechas: c?.hechas ?? 0,
      };
    })
    // Orden de lectura: por código de meta, luego por el orden lógico del
    // KR dentro de la meta. Las metas sin código (huérfanas) al final.
    .sort((a, b) => {
      const ca = a.meta?.codigo ?? "￿";
      const cb = b.meta?.codigo ?? "￿";
      if (ca !== cb) return ca.localeCompare(cb, "es", { numeric: true });
      const oa = a.kr.orden ?? 0;
      const ob = b.kr.orden ?? 0;
      if (oa !== ob) return oa - ob;
      return a.kr.titulo.localeCompare(b.kr.titulo, "es");
    });

  return { filas, aviso: krsRes.aviso };
}

/** Lista de metas con su progreso agregado (para la página /metas).
 *  Hace un solo lote de queries y calcula en cliente.
 *  Migration 0028: la tabla `resultados_periodo` ya no tiene `periodo_id`;
 *  construimos esqueletos con `periodo` placeholder para mantener la API.
 *
 *  Migration 0033+: además trae los PERIODOS REALES de cada KR (vía
 *  `kr_periodos`) y el nombre/color del PROYECTO al que pertenece la meta,
 *  para que la tarjeta de /metas pueda mostrar "de qué proyecto es" y
 *  "qué KRs tiene" sin abrir el detalle. Antes los periodos venían vacíos
 *  (placeholder), así que el contador de trimestres de la tarjeta era
 *  incorrecto. */
export async function fetchMetasConProgreso(): Promise<MetaConPlan[]> {
  const { metas } = await fetchMetasConProgresoConAviso();
  return metas;
}

/**
 * Igual que `fetchMetasConProgreso`, pero además devuelve el aviso de que
 * la base de datos va por detrás (issue #108).
 *
 * AVISO: los KRs se leen con `fecha_cierre` (migration 0048) y `updated_at`.
 * Antes no se pedía `updated_at`, así que /informes NO PODÍA contar los KRs
 * cerrados (el filtro por fecha no tenía con qué trabajar y salía 0).
 */
export async function fetchMetasConProgresoConAviso(): Promise<{
  metas: MetaConPlan[];
  aviso: string | null;
}> {
  const supabase = createClient();
  const [metasRes, tareasRes] = await Promise.all([
    supabase.from("metas").select("*").order("codigo", { ascending: true, nullsFirst: false }),
    supabase
      .from("tareas")
      .select("id,meta_id,resultado_periodo_id,estado,completada_at")
      .not("resultado_periodo_id", "is", null),
  ]);

  // KRs: con `fecha_cierre` (migration 0048) y `updated_at`. Si la BD aún no
  // tiene la 0048, se leen SIN `fecha_cierre` y se avisa: la app degrada en
  // vez de reventar la pantalla entera.
  const KRS_CON_CIERRE =
    "id,meta_id,titulo,descripcion,metrica,valor_objetivo,valor_actual,unidad,estado,peso,orden,es_wig,wig_orden,updated_at,fecha_cierre";
  const KRS_SIN_CIERRE =
    "id,meta_id,titulo,descripcion,metrica,valor_objetivo,valor_actual,unidad,estado,peso,orden,es_wig,wig_orden,updated_at";
  let aviso: string | null = null;
  let krs: ResultadoPeriodo[] = [];
  const conCierre = await supabase
    .from("resultados_periodo")
    .select(KRS_CON_CIERRE);
  if (!conCierre.error) {
    krs = (conCierre.data ?? []) as ResultadoPeriodo[];
  } else if (esEsquemaAusente(conCierre.error)) {
    const sinCierre = await supabase
      .from("resultados_periodo")
      .select(KRS_SIN_CIERRE);
    if (sinCierre.error) throw sinCierre.error;
    krs = (sinCierre.data ?? []) as ResultadoPeriodo[];
    aviso =
      "Falta aplicar la migración 0048 en Supabase (resultados_periodo.fecha_cierre): los KRs cerrados se cuentan, pero con la última modificación como fecha de cierre.";
  } else {
    throw conCierre.error;
  }
  if (metasRes.error) throw metasRes.error;
  if (tareasRes.error) throw tareasRes.error;

  const metas = (metasRes.data ?? []) as Meta[];
  const tareas = (tareasRes.data ?? []) as Array<
    Pick<Tarea, "id" | "meta_id" | "resultado_periodo_id" | "estado">
  >;

  const krsPorMeta = new Map<string, ResultadoPeriodo[]>();
  for (const r of krs) {
    const arr = krsPorMeta.get(r.meta_id) ?? [];
    arr.push(r);
    krsPorMeta.set(r.meta_id, arr);
  }
  // Orden estable por `orden` (el orden lógico dentro de la meta). Sin esto
  // la lista de KRs de la tarjeta de /metas salía en orden de id.
  for (const arr of krsPorMeta.values()) {
    arr.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  }
  const tareasPorKr = new Map<string, Array<Pick<Tarea, "estado">>>();
  for (const t of tareas) {
    if (!t.resultado_periodo_id) continue;
    const arr = tareasPorKr.get(t.resultado_periodo_id) ?? [];
    arr.push(t);
    tareasPorKr.set(t.resultado_periodo_id, arr);
  }

  // Periodos reales de los KRs (migration 0028: KR ↔ periodo es N:M vía
  // `kr_periodos`). Sin esto, la tarjeta no puede decir en qué trimestre
  // cae cada KR.
  const krIds = krs.map((r) => r.id);
  const periodosPorKr = new Map<string, Periodo[]>();
  if (krIds.length > 0) {
    const { data: asignaciones, error: eAsig } = await supabase
      .from("kr_periodos")
      .select("kr_id,periodo_id")
      .in("kr_id", krIds);
    if (eAsig) throw eAsig;
    const periodoIds = Array.from(
      new Set((asignaciones ?? []).map((a) => a.periodo_id)),
    );
    let periodosById = new Map<string, Periodo>();
    if (periodoIds.length > 0) {
      const { data: periodos, error: ePer } = await supabase
        .from("periodos")
        .select("id,tipo,anio,numero,nombre,fecha_inicio,fecha_fin")
        .in("id", periodoIds);
      if (ePer) throw ePer;
      periodosById = new Map(
        (periodos ?? []).map((p) => [p.id, p as Periodo]),
      );
    }
    for (const a of asignaciones ?? []) {
      const p = periodosById.get(a.periodo_id);
      if (!p) continue;
      const arr = periodosPorKr.get(a.kr_id) ?? [];
      arr.push(p);
      periodosPorKr.set(a.kr_id, arr);
    }
    // Orden estable por fecha de inicio.
    for (const arr of periodosPorKr.values()) {
      arr.sort((a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio));
    }
  }

  const resultadoPorMeta: MetaConPlan[] = metas.map((m) => {
    const krsDeMeta = krsPorMeta.get(m.id) ?? [];
    const esqueletos: ResultadoConTareas[] = krsDeMeta.map((r) => {
      const periodos = periodosPorKr.get(r.id) ?? [];
      return {
        ...r,
        periodos,
        // "Principal" = el más próximo por fecha de inicio (mismo criterio
        // que la vista `kr_con_periodo_principal` de la migration 0028).
        periodo: periodos[0] ?? {
          id: "",
          tipo: "trimestre",
          anio: 0,
          numero: 0,
          nombre: "",
          fecha_inicio: "",
          fecha_fin: "",
        },
        tareas: ((tareasPorKr.get(r.id) ?? []) as unknown as Tarea[]),
      };
    });
    const total_tareas = krsDeMeta.reduce(
      (acc, r) => acc + (tareasPorKr.get(r.id)?.length ?? 0),
      0,
    );
    const tareas_hechas = krsDeMeta.reduce(
      (acc, r) =>
        acc +
        (tareasPorKr.get(r.id) ?? []).filter((t) => t.estado === "hecha").length,
      0,
    );
    return {
      meta: m,
      resultados: esqueletos,
      total_tareas,
      tareas_hechas,
      progreso: calcularProgreso(esqueletos),
    };
  });
  return { metas: resultadoPorMeta, aviso };
}

/** Plan trimestral de un año: los 4 trimestres con TODOS los KRs que
 *  tienen al menos un periodo dentro de ese año.
 *  Migration 0028: la relación KR↔periodo pasa por `kr_periodos`.
 *  Un KR que vive en 2 trimestres aparece en ambos.
 *  Útil para la vista Q1-Q4. */
export async function fetchPlanTrimestral(anio: number): Promise<{
  periodos: Periodo[];
  objetivosEstrategicos: Array<{
    id: string;
    titulo: string;
    descripcion: string | null;
    meta_id: string | null;
    trimestre_objetivo: number | null;
    fecha_objetivo: string | null;
    resultado_esperado: string | null;
    criterio_exito: string | null;
  }>;
  /** Clave = periodo_id, valor = KRs con su meta y tareas (un KR puede
   *  aparecer en varios trimestres si está asignado a varios). */
  porTrimestre: Map<
    string,
    Array<{ meta: Meta; resultado: ResultadoPeriodo; tareas: Tarea[] }>
  >;
}> {
  const supabase = createClient();
  // La estrategia anual define la intención; el plan trimestral muestra
  // su ejecución mediante las metas/KRs existentes, sin duplicarlos.
  const { data: planAnual, error: ePlan } = await supabase
    .from("planes_anuales")
    .select("id")
    .eq("anio", anio)
    .maybeSingle();
  if (ePlan) throw ePlan;

  let objetivosEstrategicos: Array<{
    id: string;
    titulo: string;
    descripcion: string | null;
    meta_id: string | null;
    trimestre_objetivo: number | null;
    fecha_objetivo: string | null;
    resultado_esperado: string | null;
    criterio_exito: string | null;
  }> = [];

  if (planAnual) {
    const { data: objetivos, error: eObjetivos } = await supabase
      .from("objetivos_anuales")
      .select("id,titulo,descripcion,meta_id,trimestre_objetivo,fecha_objetivo,resultado_esperado,criterio_exito")
      .eq("plan_id", planAnual.id)
      .order("orden_origen");
    if (eObjetivos) throw eObjetivos;
    objetivosEstrategicos = (objetivos ?? []) as typeof objetivosEstrategicos;
  }

  // 1) Periodos del año (Q1-Q4).
  const { data: periodosData, error: eP } = await supabase
    .from("periodos")
    .select("id,tipo,anio,numero,nombre,fecha_inicio,fecha_fin")
    .eq("tipo", "trimestre")
    .eq("anio", anio)
    .order("numero");
  if (eP) throw eP;
  const periodos = (periodosData ?? []) as Periodo[];
  if (periodos.length === 0) {
    return { periodos: [], objetivosEstrategicos, porTrimestre: new Map() };
  }
  const periodoIds = periodos.map((p) => p.id);

  // 2) Asignaciones kr_periodos (de los periodos del año) + KRs + metas.
  // Migration 0028: JOIN por kr_periodos en vez de por resultados_periodo.periodo_id.
  const { data: asignacionesData, error: eA } = await supabase
    .from("kr_periodos")
    .select("kr_id,periodo_id")
    .in("periodo_id", periodoIds);
  if (eA) throw eA;
  const asignaciones = (asignacionesData ?? []) as Array<{
    kr_id: string;
    periodo_id: string;
  }>;
  if (asignaciones.length === 0) {
    return { periodos, objetivosEstrategicos, porTrimestre: new Map() };
  }

  const krIds = Array.from(new Set(asignaciones.map((a) => a.kr_id)));
  const { data: krsData, error: eK } = await supabase
    .from("resultados_periodo")
    .select("id,meta_id,titulo,descripcion,metrica,valor_objetivo,valor_actual,unidad,estado,peso,orden")
    .in("id", krIds)
    .order("orden");
  if (eK) throw eK;
  const krs = (krsData ?? []) as ResultadoPeriodo[];
  const krsById = new Map<string, ResultadoPeriodo>(krs.map((k) => [k.id, k]));

  const metaIds = Array.from(new Set(krs.map((r) => r.meta_id)));
  const { data: metasData, error: eM } = await supabase
    .from("metas")
    .select("*")
    .in("id", metaIds);
  if (eM) throw eM;
  const metasById = new Map<string, Meta>(
    ((metasData ?? []) as Meta[]).map((m) => [m.id, m]),
  );

  // 3) Tareas de esos KRs.
  const { data: tareasData, error: eT } = await supabase
    .from("tareas")
    .select("*, subtareas:tareas_subtareas(*)")
    .in("resultado_periodo_id", krIds)
    .order("created_at", { ascending: false });
  if (eT) throw eT;
  const tareasPorKr = new Map<string, Tarea[]>();
  for (const t of ordenarSubtareas((tareasData ?? []) as Tarea[])) {
    if (!t.resultado_periodo_id) continue;
    const arr = tareasPorKr.get(t.resultado_periodo_id) ?? [];
    arr.push(t);
    tareasPorKr.set(t.resultado_periodo_id, arr);
  }

  // 4) Agrupar por trimestre. Un mismo KR puede aparecer varias veces
  //    (una por cada trimestre al que está asignado).
  const porTrimestre = new Map<
    string,
    Array<{ meta: Meta; resultado: ResultadoPeriodo; tareas: Tarea[] }>
  >();
  for (const p of periodos) porTrimestre.set(p.id, []);
  for (const a of asignaciones) {
    const r = krsById.get(a.kr_id);
    if (!r) continue;
    const meta = metasById.get(r.meta_id);
    if (!meta) continue;
    const arr = porTrimestre.get(a.periodo_id) ?? [];
    arr.push({
      meta,
      resultado: r,
      tareas: tareasPorKr.get(r.id) ?? [],
    });
    porTrimestre.set(a.periodo_id, arr);
  }
  return { periodos, objetivosEstrategicos, porTrimestre };
}

// ---------------------------------------------------------------------------
// Helper: progreso 0..1 de un conjunto de resultados.
//   progreso_resultado = tareas_hechas / total_tareas (0 si no hay tareas)
//   progreso_meta      = media ponderada por `peso` de cada resultado
// Si no hay resultados, progreso = 0.
// ---------------------------------------------------------------------------
function calcularProgreso(resultados: ResultadoConTareas[]): number {
  if (resultados.length === 0) return 0;
  let suma = 0;
  let pesoTotal = 0;
  for (const r of resultados) {
    const total = r.tareas.length;
    const hechas = r.tareas.filter((t) => t.estado === "hecha").length;
    const p = total === 0 ? 0 : hechas / total;
    suma += p * (r.peso || 1);
    pesoTotal += r.peso || 1;
  }
  return pesoTotal === 0 ? 0 : suma / pesoTotal;
}

// ============================================================================
// Calendario / Time-blocking (migration 0017)
// ============================================================================

/** Devuelve los bloques entre `desde` y `hasta` (YYYY-MM-DD) ya
 *  enriquecidos con la tarea anidada (si la hay). Para bloques 1, 2 y 4
 *  hay a lo sumo 1 fila; para el bloque 3 puede haber hasta 4 (operativas
 *  en lote — migration 0020). Ordenados por (fecha, numero_bloque, orden). */
export async function fetchCalendarioSemana(opts: {
  desde: string;
  hasta: string;
}): Promise<CalendarioBloqueConTarea[]> {
  const supabase = createClient();
  const { data: bloques, error } = await supabase
    .from("calendario_bloques")
    .select("*")
    .gte("fecha", opts.desde)
    .lte("fecha", opts.hasta)
    .order("fecha")
    .order("numero_bloque")
    .order("orden");
  if (error) throw error;

  const tareasIds = Array.from(
    new Set(((bloques ?? []) as CalendarioBloque[]).map((b) => b.tarea_id).filter((id): id is string => !!id)),
  );
  const { data: tareasData } = tareasIds.length
    ? await supabase.from("tareas").select("*, subtareas:tareas_subtareas(*)").in("id", tareasIds)
    : { data: [] };
  const tareasById = new Map<string, Tarea>(
    ((tareasData ?? []) as Tarea[]).map((t) => [t.id, t]),
  );

  return ((bloques ?? []) as CalendarioBloque[]).map((b) => ({
    ...b,
    tarea: b.tarea_id ? tareasById.get(b.tarea_id) ?? null : null,
  }));
}

/** Upsert: asigna (o reemplaza) la tarea de un bloque. Si `tareaId` es null,
 *  queda como bloque libre con `nota`. Solo para bloques 1, 2 y 4 (los
 *  tres llevan índice UNIQUE PARCIAL; ver migración 0020). Para el Bloque 3
 *  usa `agregarTareaABloque3` / `quitarTareaDeBloque3`.
 *
 *  NOTA: NO usamos `supabase.upsert(..., { onConflict: ... })` porque la
 *  UNIQUE de bloques 1/2/4 es un ÍNDICE PARCIAL (`WHERE numero_bloque IN
 *  (1,2,4)`) y Postgres NO soporta `ON CONFLICT` sobre índices parciales
 *  (error 42P10). Hacemos el upsert a mano: SELECT fila existente → si
 *  existe, UPDATE; si no, INSERT. Como en bloques 1/2/4 solo puede haber
 *  1 fila (lo garantiza el índice parcial), no hay race condition real. */
export async function upsertBloque(opts: {
  fecha: string;
  numeroBloque: 1 | 2 | 3 | 4;
  tareaId: string | null;
  nota?: string | null;
}) {
  if (opts.numeroBloque === 3) {
    throw new Error(
      "upsertBloque no soporta el Bloque 3 (multi-tarea). Usa agregarTareaABloque3.",
    );
  }
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) throw new Error("Sin sesión");

  const ownerId = session.user.id;
  const updateValues = {
    tarea_id: opts.tareaId,
    nota: opts.nota ?? null,
  };

  // 1) SELECT fila existente (en bloques 1/2/4 solo puede haber 0 o 1).
  const { data: existente, error: errSelect } = await supabase
    .from("calendario_bloques")
    .select("id")
    .eq("owner_id", ownerId)
    .eq("fecha", opts.fecha)
    .eq("numero_bloque", opts.numeroBloque)
    .maybeSingle();
  if (errSelect) throw errSelect;

  if (existente) {
    // 2a) UPDATE de la fila existente.
    const { error: errUpdate } = await supabase
      .from("calendario_bloques")
      .update(updateValues)
      .eq("id", existente.id);
    if (errUpdate) throw errUpdate;
    return;
  }

  // 2b) INSERT de fila nueva. Si dos requests entran a la vez, el índice
  // parcial 1/2/4 garantiza que solo uno gana; el otro recibe 23505
  // (subidor lo verá como error normal).
  const { error: errInsert } = await supabase.from("calendario_bloques").insert({
    owner_id: ownerId,
    fecha: opts.fecha,
    numero_bloque: opts.numeroBloque,
    orden: 0,
    ...updateValues,
  });
  if (errInsert) throw errInsert;
}

/** Añade una tarea al Bloque 3 (operativas en lote). El `orden` se asigna
 *  como (max(orden)+1) de las filas existentes en (fecha, bloque=3), o 0
 *  si el bloque está vacío. La UI limita a 4 filas; el backend no. */
export async function agregarTareaABloque3(opts: {
  fecha: string;
  tareaId: string;
}) {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) throw new Error("Sin sesión");

  // 1) siguiente orden = MAX(orden)+1 (o 0 si vacío)
  const { data: existentes, error: errExistentes } = await supabase
    .from("calendario_bloques")
    .select("orden")
    .eq("owner_id", session.user.id)
    .eq("fecha", opts.fecha)
    .eq("numero_bloque", 3);
  if (errExistentes) throw errExistentes;
  const nextOrden =
    (existentes ?? []).reduce((acc, r) => Math.max(acc, r.orden ?? 0), -1) + 1;

  // 2) insert
  const { error } = await supabase.from("calendario_bloques").insert({
    owner_id: session.user.id,
    fecha: opts.fecha,
    numero_bloque: 3,
    tarea_id: opts.tareaId,
    nota: null,
    orden: nextOrden,
  });
  if (error) throw error;
}

/** Quita UNA tarea concreta del Bloque 3 (identificada por el id de la
 *  fila en `calendario_bloques`). */
export async function quitarTareaDeBloque3(opts: { bloqueId: string }) {
  const supabase = createClient();
  const { error } = await supabase
    .from("calendario_bloques")
    .delete()
    .eq("id", opts.bloqueId);
  if (error) throw error;
}

/** Quita la asignación de un bloque (lo deja libre). */
export async function limpiarBloque(opts: {
  fecha: string;
  numeroBloque: 1 | 2 | 3 | 4;
}) {
  const supabase = createClient();
  const { error } = await supabase
    .from("calendario_bloques")
    .delete()
    .eq("fecha", opts.fecha)
    .eq("numero_bloque", opts.numeroBloque);
  if (error) throw error;
}

// ============================================================================
// FOCO SEMANAL DE KRs — migration 0033
// ----------------------------------------------------------------------------
// Eje ortogonal a la ventana de medición (`periodos`): aquí el tiempo es la
// SEMANA ISO y la pregunta es "en qué KRs pongo horas esta semana".
//
// Regla de contención (aplicada por la RPC `toggle_kr_foco_semanal`):
// un KR solo entra en el foco si ALGUNO de sus periodos contiene la semana
// actual. Aquí la replicamos para PODER MOSTRAR candidatos.
// ============================================================================

/** Rango [lunes, domingo] de una semana ISO, como "YYYY-MM-DD". */
export function rangoSemanaISO(anio: number, semana_iso: number): [string, string] {
  const monday = isoWeekToMonday(anio, semana_iso);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return [localYMD(monday), localYMD(sunday)];
}

/** ¿Este periodo contiene la semana (lunes..domingo) dada? */
function periodoCubreSemana(
  periodo: Pick<Periodo, "fecha_inicio" | "fecha_fin">,
  inicio: string,
  fin: string,
): boolean {
  return periodo.fecha_inicio <= fin && periodo.fecha_fin >= inicio;
}

/** Progreso esperado de un KR según los días transcurridos de su periodo
 *  (misma fórmula que el scorecard de /metas/plan, reutilizada aquí). */
function progresoEsperado(periodo: Periodo, hoy = new Date()): number {
  const inicio = new Date(periodo.fecha_inicio + "T00:00:00");
  const fin = new Date(periodo.fecha_fin + "T00:00:00");
  const diasTotales = Math.max(1, (fin.getTime() - inicio.getTime()) / 86_400_000);
  const diasTrans = Math.max(
    0,
    Math.min(diasTotales, (hoy.getTime() - inicio.getTime()) / 86_400_000),
  );
  return diasTrans / diasTotales;
}

/** Días que faltan para el final del periodo (0 si ya venció). */
function diasRestantes(periodo: Periodo, hoy = new Date()): number {
  const fin = new Date(periodo.fecha_fin + "T00:00:00");
  return Math.max(0, Math.ceil((fin.getTime() - hoy.getTime()) / 86_400_000));
}

/** KRs en el foco de una semana concreta, con su meta, sus periodos y sus
 *  tareas. Array vacío si la semana no tiene foco elegido. */
export async function fetchKRsFocoSemanal(
  anio: number,
  semana_iso: number,
): Promise<KrFocoConDetalle[]> {
  const supabase = createClient();
  const { data: focos, error: eF } = await supabase
    .from("kr_foco_semanal")
    .select("id,owner_id,anio,semana_iso,kr_id,orden,created_at,updated_at")
    .eq("anio", anio)
    .eq("semana_iso", semana_iso)
    .order("orden");
  if (eF) throw eF;
  if (!focos || focos.length === 0) return [];

  const krIds = Array.from(new Set(focos.map((f) => f.kr_id)));

  const [{ data: krs }, { data: asignaciones }, { data: periodos }, { data: tareas }] =
    await Promise.all([
      supabase
        .from("resultados_periodo")
        .select(
          "id,meta_id,titulo,descripcion,metrica,valor_objetivo,valor_actual,unidad,estado,peso,orden",
        )
        .in("id", krIds),
      supabase.from("kr_periodos").select("kr_id,periodo_id").in("kr_id", krIds),
      supabase.from("periodos").select("id,tipo,anio,numero,nombre,fecha_inicio,fecha_fin"),
      supabase
        .from("tareas")
        .select("*, subtareas:tareas_subtareas(*)")
        .in("resultado_periodo_id", krIds),
    ]);

  const krsById = new Map((krs ?? []).map((k) => [k.id, k as ResultadoPeriodo]));
  const periodosById = new Map((periodos ?? []).map((p) => [p.id, p as Periodo]));

  // Periodos por KR (un KR puede vivir en varios).
  const periodosPorKr = new Map<string, Periodo[]>();
  for (const a of asignaciones ?? []) {
    const p = periodosById.get(a.periodo_id);
    if (!p) continue;
    const arr = periodosPorKr.get(a.kr_id) ?? [];
    arr.push(p);
    periodosPorKr.set(a.kr_id, arr);
  }

  // Tareas por KR.
  const tareasPorKr = new Map<string, Tarea[]>();
  for (const t of ordenarSubtareas((tareas ?? []) as Tarea[])) {
    if (!t.resultado_periodo_id) continue;
    const arr = tareasPorKr.get(t.resultado_periodo_id) ?? [];
    arr.push(t);
    tareasPorKr.set(t.resultado_periodo_id, arr);
  }

  // Metas de los KRs en foco.
  const metaIds = Array.from(
    new Set((krs ?? []).map((k) => (k as ResultadoPeriodo).meta_id)),
  );
  const { data: metas } = await supabase.from("metas").select("*").in("id", metaIds);
  const metasById = new Map((metas ?? []).map((m) => [m.id, m as Meta]));

  const out: KrFocoConDetalle[] = [];
  for (const f of focos) {
    const kr = krsById.get(f.kr_id);
    if (!kr) continue;
    const meta = metasById.get(kr.meta_id);
    if (!meta) continue;
    const tks = tareasPorKr.get(kr.id) ?? [];
    const hechas = tks.filter((t) => t.estado === "hecha").length;
    out.push({
      foco: f as KrFocoSemanal,
      kr,
      meta,
      periodos: (periodosPorKr.get(kr.id) ?? []).sort((a, b) =>
        a.fecha_inicio.localeCompare(b.fecha_inicio),
      ),
      tareas: tks,
      tareas_hechas: hechas,
      progreso: tks.length === 0 ? 0 : hechas / tks.length,
    });
  }
  return out;
}

/** Candidatos a entrar en el foco semanal: KRs de las metas WIG cuyo
 *  periodo contiene la semana actual. Viene con el scorecard para que la
 *  IA elija por riesgo real (los que van por debajo del ritmo). */
export async function fetchKRsCandidatosSemana(
  anio: number,
  semana_iso: number,
): Promise<KrCandidatoSemana[]> {
  const supabase = createClient();
  const [inicio, fin] = rangoSemanaISO(anio, semana_iso);

  // 1. Metas WIG (el foco del ciclo, capa de arriba).
  const { data: metasWig, error: eM } = await supabase
    .from("metas")
    .select("*")
    .eq("es_wig", true)
    .neq("estado", "archivada")
    .order("wig_orden");
  if (eM) throw eM;
  if (!metasWig || metasWig.length === 0) return [];

  const metaIds = metasWig.map((m) => m.id);

  // 2. KRs de esas metas.
  const { data: krs } = await supabase
    .from("resultados_periodo")
    .select(
      "id,meta_id,titulo,descripcion,metrica,valor_objetivo,valor_actual,unidad,estado,peso,orden",
    )
    .in("meta_id", metaIds);
  const krsList = (krs ?? []) as ResultadoPeriodo[];
  if (krsList.length === 0) return [];
  const krIds = krsList.map((k) => k.id);

  // 3. Periodos de esos KRs + tareas.
  const [{ data: asignaciones }, { data: periodos }, { data: tareas }] = await Promise.all([
    supabase.from("kr_periodos").select("kr_id,periodo_id").in("kr_id", krIds),
    supabase.from("periodos").select("id,tipo,anio,numero,nombre,fecha_inicio,fecha_fin"),
    supabase
      .from("tareas")
      .select("*, subtareas:tareas_subtareas(*)")
      .in("resultado_periodo_id", krIds),
  ]);

  const periodosById = new Map((periodos ?? []).map((p) => [p.id, p as Periodo]));
  const periodosPorKr = new Map<string, Periodo[]>();
  for (const a of asignaciones ?? []) {
    const p = periodosById.get(a.periodo_id);
    if (!p) continue;
    const arr = periodosPorKr.get(a.kr_id) ?? [];
    arr.push(p);
    periodosPorKr.set(a.kr_id, arr);
  }

  const tareasPorKr = new Map<string, Tarea[]>();
  for (const t of ordenarSubtareas((tareas ?? []) as Tarea[])) {
    if (!t.resultado_periodo_id) continue;
    const arr = tareasPorKr.get(t.resultado_periodo_id) ?? [];
    arr.push(t);
    tareasPorKr.set(t.resultado_periodo_id, arr);
  }

  const metasById = new Map((metasWig ?? []).map((m) => [m.id, m as Meta]));

  const out: KrCandidatoSemana[] = [];
  for (const kr of krsList) {
    const meta = metasById.get(kr.meta_id);
    if (!meta) continue;
    // REGLA DE CONTENCIÓN: solo los KRs con un periodo que cubre la semana.
    const propios = (periodosPorKr.get(kr.id) ?? []).filter((p) =>
      periodoCubreSemana(p, inicio, fin),
    );
    if (propios.length === 0) continue;

    const tks = tareasPorKr.get(kr.id) ?? [];
    const hechas = tks.filter((t) => t.estado === "hecha").length;
    const prog = tks.length === 0 ? 0 : hechas / tks.length;

    // El scorecard usa el periodo más próximo (el que antes vence).
    const referencia = [...propios].sort((a, b) =>
      a.fecha_fin.localeCompare(b.fecha_fin),
    )[0];
    const esp = progresoEsperado(referencia);
    const dif = prog - esp;
    const estado =
      prog < esp - 0.1 ? "por_debajo" : prog > esp + 0.1 ? "por_encima" : "en_linea";

    out.push({
      kr,
      meta,
      periodos: propios,
      tareas: tks,
      progreso: prog,
      progreso_esperado: esp,
      diferencia: Math.round(dif * 100),
      estado,
      dias_restantes: diasRestantes(referencia),
    });
  }
  return out;
}

/** IDs de los KRs en el foco semanal (para filtrar pools de tareas). */
export async function fetchIdsKRsFocoSemanal(
  anio: number,
  semana_iso: number,
): Promise<string[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("kr_foco_semanal")
    .select("kr_id")
    .eq("anio", anio)
    .eq("semana_iso", semana_iso);
  if (error) throw error;
  return Array.from(new Set((data ?? []).map((f) => f.kr_id)));
}

// ============================================================================
// RITUAL SEMANAL (migration 0043)
// ----------------------------------------------------------------------------
// Lecturas de la capa de datos del ritual: historial de situación de una
// meta, bitácora de la semana y listas configurables (catálogo de fases).
// ============================================================================

/** Historial del "Status Meta": todas las situaciones escritas, más nuevas primero. */
export async function fetchMetaSituaciones(metaId: string): Promise<MetaSituacion[]> {
  const { data, error } = await createClient()
    .from("meta_situaciones")
    .select("id,meta_id,situacion,origen,creada_en")
    .eq("meta_id", metaId)
    .order("creada_en", { ascending: false });
  if (error) throw error;
  return (data ?? []) as MetaSituacion[];
}

/** La fila de la bitácora de una semana (null si el ritual no se ha cerrado). */
export async function fetchRitualSemanal(
  anio: number,
  semana_iso: number,
): Promise<RitualSemanal | null> {
  const { data, error } = await createClient()
    .from("ritual_semanales")
    .select("*")
    .eq("anio", anio)
    .eq("semana_iso", semana_iso)
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as RitualSemanal | null;
}

/** Un subconjunto de tareas por id (para el informe del ritual: las 3 del día). */
export async function fetchTareasPorIds(
  ids: string[],
): Promise<Array<{ id: string; titulo: string; estado: string }>> {
  if (ids.length === 0) return [];
  const { data, error } = await createClient()
    .from("tareas")
    .select("id,titulo,estado")
    .in("id", ids);
  if (error) throw error;
  return (data ?? []) as Array<{ id: string; titulo: string; estado: string }>;
}

/** Todas las semanas con ritual guardado, de la más reciente a la más
 *  antigua (es el HISTORIAL: lo que se hizo semana a semana). */
export async function fetchRitualesSemanales(): Promise<RitualSemanal[]> {
  const { data, error } = await createClient()
    .from("ritual_semanales")
    .select("*")
    .order("anio", { ascending: false })
    .order("semana_iso", { ascending: false });
  if (error) throw error;
  return (data ?? []) as RitualSemanal[];
}

/** Las 3 del día de una semana (migration 0045), ordenadas por día y hueco. */
export async function fetchTareasDiaRitual(
  anio: number,
  semana_iso: number,
): Promise<RitualTareaDia[]> {
  const { data, error } = await createClient()
    .from("ritual_tareas_dia")
    .select("*")
    .eq("anio", anio)
    .eq("semana_iso", semana_iso)
    .order("dia_semana", { ascending: true })
    .order("orden", { ascending: true });
  if (error) throw error;
  return (data ?? []) as RitualTareaDia[];
}

/** TODAS las «3 del día» de todas las semanas (para el historial: son pocas
 *  filas y así el historial no hace una consulta por semana). */
export async function fetchTareasDiaRitualTodas(): Promise<RitualTareaDia[]> {
  const { data, error } = await createClient()
    .from("ritual_tareas_dia")
    .select("*")
    .order("anio", { ascending: false })
    .order("semana_iso", { ascending: false })
    .order("dia_semana", { ascending: true })
    .order("orden", { ascending: true });
  if (error) throw error;
  return (data ?? []) as RitualTareaDia[];
}

/** Las 3 del día de UNA fecha concreta (lo que se ve en /plan-diario). */
export async function fetchTareasDiaRitualPorFecha(
  fecha: string,
): Promise<RitualTareaDia[]> {
  const { data, error } = await createClient()
    .from("ritual_tareas_dia")
    .select("*")
    .eq("fecha", fecha)
    .order("orden", { ascending: true });
  if (error) throw error;
  return (data ?? []) as RitualTareaDia[];
}

/** Una lista configurable por clave (p.ej. "fases_meta"). [] si no existe. */
export async function fetchConfigLista(clave: string): Promise<string[]> {
  const { data, error } = await createClient()
    .from("config_listas")
    .select("valores")
    .eq("clave", clave)
    .maybeSingle();
  if (error) throw error;
  const valores = (data as { valores?: unknown } | null)?.valores;
  return Array.isArray(valores) ? (valores as string[]) : [];
}

/** Fases de meta disponibles: las configuradas + el catálogo por defecto + las ya usadas. */
export async function fetchFasesMeta(usadas?: string[]): Promise<string[]> {
  const configuradas = await fetchConfigLista(CLAVE_FASES_META);
  return fasesDisponibles(configuradas, usadas ?? []);
}

// ============================================================================
// PREPARACIÓN NOCTURNA (issue #120 / #132)
// ============================================================================
// El flujo de n8n prepara las tareas del día y deja el resultado en
// `task_preparations` + `preparation_steps` + `preparation_artifacts`.
// La app solo LEE (decisión D5 de #120: la app nunca llama al LLM) y puede
// marcar un paso humano como hecho.
//
// RLS: las tres tablas tienen `own_select` con `owner_id = auth.uid()`, así
// que el cliente de la app (anon key + JWT del usuario) puede leerlas.

/**
 * La preparación de una tarea para una fecha concreta.
 *
 * Si hay varias (cambió el contenido de la tarea y se regeneró), se queda con
 * la más reciente por `target_date` y `updated_at`.
 */
export async function fetchPreparacionDeTarea(
  taskId: string,
  fecha?: string,
): Promise<PreparacionCompleta | null> {
  const client = createClient();

  let q = client
    .from("task_preparations")
    .select(
      "id,task_id,run_id,target_date,task_type,status,preparation_summary,confidence,model_used,skill_version,updated_at",
    )
    .eq("task_id", taskId)
    .order("target_date", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(1);
  if (fecha) q = q.eq("target_date", fecha);

  const { data: prep, error } = await q;
  if (error) throw error;
  const preparacion = (prep as unknown as Preparacion[] | null)?.[0];
  if (!preparacion) return null;

  const [{ data: pasos }, { data: artefactos }] = await Promise.all([
    client
      .from("preparation_steps")
      .select(
        "id,preparation_id,title,description,reason,instructions,responsible,status,sequence,dependencies,estimated_minutes,completion_criteria",
      )
      .eq("preparation_id", preparacion.id),
    client
      .from("preparation_artifacts")
      .select("id,name,artifact_type,orden,parte,partes_total,contenido,contenido_json")
      .eq("preparation_id", preparacion.id)
      .order("orden", { ascending: true })
      .order("parte", { ascending: true }),
  ]);

  return {
    preparacion,
    pasos: ordenarPasos((pasos ?? []) as unknown as PreparacionPaso[]),
    artefactos: reensamblarArtefactos(
      (artefactos ?? []) as unknown as PreparacionArtefactoFila[],
    ),
  };
}
