import { createClient } from "@/lib/supabase/client";
import { AVISO_MIGRACION_0038 } from "@/lib/krsLectura";
import { esEsquemaAusente } from "@/lib/supabase/esquema";
import { localYMD } from "@/lib/semana";
import type {
  ComidaInput,
  EstatusConComidas,
  EstatusDiario,
  EstadoMeta,
  EstadoTarea,
  HabitoEstado,
  InformePlan,
  Meta,
  Periodo,
  PlanDiarioTarea,
  PlanGeneradoSimple,
  Prioridad,
  ProyectoAnalisis,
  ProyectoEstado,
  ProyectoEvento,
  ResultadoPeriodo,
  Subtarea,
  TareaAdjunto,
  TareaSubtarea,
} from "@/lib/types";
import { desgranarTareaIA, generarCriterioTerminacionIA } from "@/lib/plan";
import { estadoMetaSegunTareas } from "@/lib/metas";
import { numBloquesActivos, type NumeroBloque } from "@/lib/planBloques";
import {
  normalizarBitacora,
  normalizarFases,
  type BitacoraSemanal,
} from "@/lib/ritualSemanal";
import type { InformeRitual } from "@/lib/ritual/informe";

declare global {
  interface Window {
    recurrenciaClonacionFallida?: {
      error: string;
      taskId?: string;
      timestamp: number;
    };
  }
}

/** Parse una fecha YYYY-MM-DD a un Date en hora local (sin interpretar como UTC). */
function parseDate(ymd: string): Date {
  const [anio, mes, dia] = ymd.split("-").map(Number);
  return new Date(anio, mes - 1, dia);
}

export async function marcarHecha(id: string) {
  // issue #23: la tarea y su reflejo en el plan del día se escriben en la
  // MISMA transacción (RPC `marcar_tarea_y_plan`). Si la red se cae entre
  // ambas escrituras, no queda la tarea hecha con el plan pendiente.
  await marcarTareaYPlan(id, true);

  // ponytail: la recurrencia es un side-effect de "hecha". Si la IA está
  // apagada o la RPC falla, NO se rompe el marcar-hecha principal: el error
  // se loguea y el usuario lo verá en el log de consola.
  const clonacion = await intentarClonarRecurrente(id).catch((e) => {
    console.warn("[marcarHecha] clonación recurrente falló:", e);
    return { ok: false, error: e.message, taskId: id };
  });

  // Si la clonación falló, el usuario necesita saberlo de forma visible.
  // Mantener el marcado principal intacto.
  if (clonacion && !clonacion.ok) {
    // Notificar al usuario mediante un estado global para que el layout lo muestre
    window.recurrenciaClonacionFallida = {
      error: clonacion.error,
      taskId: id,
      timestamp: Date.now(),
    };
    console.error("[marcarHecha] ERROR: clonación recurrente falló para tarea", id, clonacion.error);
  }

  await sincronizarMetaDeTarea(id).catch((e) =>
    console.warn("[marcarHecha] no se pudo sincronizar la meta:", e),
  );
}

export async function reabrirTarea(id: string) {
  // issue #23: reabrir también va en una sola transacción con el plan del día
  // (el contador vuelve a 0 sin dejar la tarea a medias, issue #6).
  await marcarTareaYPlan(id, false);
  // Reabrir una tarea deshace el cierre de su meta (issue #35).
  await sincronizarMetaDeTarea(id).catch((e) =>
    console.warn("[reabrirTarea] no se pudo sincronizar la meta:", e),
  );
}

export async function archivarTarea(id: string) {
  const { error } = await createClient()
    .from("tareas")
    .update({ estado: "archivada" })
    .eq("id", id);
  if (error) throw new Error(`No se pudo archivar la tarea: ${error.message}`);
  // Archivar una tarea la saca de la cuenta: la meta puede quedar cerrada.
  await sincronizarMetaDeTarea(id).catch((e) =>
    console.warn("[archivarTarea] no se pudo sincronizar la meta:", e),
  );
}

/** Migration 0026: marca/desmarca una tarea como "pendiente de respuesta".
 *  Si `pendiente=true`, rellena `pendiente_respuesta_at=now()` para que
 *  el panel pueda ordenar por antigüedad. Si `false`, lo limpia. */
export async function setPendienteRespuesta(
  id: string,
  pendiente: boolean,
): Promise<void> {
  const { error } = await createClient()
    .from("tareas")
    .update({
      pendiente_respuesta: pendiente,
      pendiente_respuesta_at: pendiente ? new Date().toISOString() : null,
    })
    .eq("id", id);
  if (error)
    throw new Error(
      `No se pudo actualizar el estado de pendiente de respuesta: ${error.message}`,
    );
}

export async function desarchivarTarea(id: string) {
  const { error } = await createClient()
    .from("tareas")
    .update({ estado: "pendiente" })
    .eq("id", id);
  if (error) throw new Error(`No se pudo desarchivar la tarea: ${error.message}`);
  // Desarchivar devuelve trabajo a la cuenta: la meta puede reabrirse.
  await sincronizarMetaDeTarea(id).catch((e) =>
    console.warn("[desarchivarTarea] no se pudo sincronizar la meta:", e),
  );
}

export async function eliminarTarea(id: string) {
  const { error } = await createClient().from("tareas").delete().eq("id", id);
  if (error) throw new Error(`No se pudo eliminar la tarea: ${error.message}`);
}

export interface TareaCampos {
  id: string;
  titulo?: string;
  descripcion?: string | null;
  prioridad?: string | null;
  estado?: string;
  deadline?: string | null;
  capa?: string | null;
  pts?: number | null;
  esfuerzo?: string | null;
  criterio_terminacion?: string | null;
  proyecto_id?: string | null;
  fecha_fin?: string | null;
  ambito?: "personal" | "profesional" | null;
  tags?: string[];
  /** Migration 0015: FK a la meta. Null = bandeja sin asignar.
   *  Si se pasa junto con `resultado_periodo_id`, este se IGNORA: el
   *  meta_id se deriva del resultado para evitar inconsistencias. */
  meta_id?: string | null;
  /** Migration 0015: FK al KR concreto. Null = sin KR (puede tener meta
   *  o no). Si se pasa, se sincroniza también `meta_id` con el del KR. */
  resultado_periodo_id?: string | null;
  /** Migration 0026: marcar la tarea como "pendiente de respuesta".
   *  Si se pasa, también se actualiza `pendiente_respuesta_at` a
   *  `now()` (o null si `false`). */
  pendiente_respuesta?: boolean;
}

export async function actualizarTarea(datos: TareaCampos) {
  const { id, ...campos } = datos;
  const update: Record<string, unknown> = { ...campos };
  if (campos.estado !== undefined) {
    update.completada_at = campos.estado === "hecha" ? new Date().toISOString() : null;
  }
  // Migration 0026: sincroniza el timestamp del flag pendiente_respuesta
  // con el valor que llega. Si el flag es false, limpiamos el timestamp.
  if (campos.pendiente_respuesta !== undefined) {
    update.pendiente_respuesta_at = campos.pendiente_respuesta
      ? new Date().toISOString()
      : null;
  }

  // Si nos pasan KR pero NO meta_id, derivamos meta_id del KR (mismo
  // invariante que `asignarTareaResultado` y que `crearTarea`). Evita
  // inconsistencias donde resultado_periodo.meta_id != tareas.meta_id.
  if (campos.resultado_periodo_id && !campos.meta_id) {
    const { data: rp, error: eRp } = await createClient()
      .from("resultados_periodo")
      .select("meta_id")
      .eq("id", campos.resultado_periodo_id)
      .maybeSingle();
    if (eRp) throw new Error(`No se pudo resolver el KR: ${eRp.message}`);
    update.meta_id = (rp as { meta_id: string } | null)?.meta_id ?? null;
  }

  const { error } = await createClient().from("tareas").update(update).eq("id", id);
  // Sin esto, un UPDATE fallido (RLS, red, columna inexistente) pasaba por
  // bueno y la UI mentia: el dato no se guardaba y nadie se enteraba.
  if (error) throw new Error(`No se pudo actualizar la tarea: ${error.message}`);
  // Si cambiamos el estado, la meta se sincroniza (issue #35).
  if (campos.estado !== undefined) {
    await sincronizarMetaDeTarea(id).catch((e) =>
      console.warn("[actualizarTarea] no se pudo sincronizar la meta:", e),
    );
  }
}

/** Aplica cambios de `prioridad` a N tareas en batch. Usado por el botón
 *  IA de /matriz (SugerirMatrizModal) y por drag & drop entre cuadrantes.
 *  Cada fila pasa por `actualizarTarea` para mantener el mismo invariante
 *  (RLS, error handling, sincronización de `completada_at`).
 *
 *  Devuelve el reporte {aplicadas, fallidas} para que la UI pueda mostrar
 *  "7/8 aplicadas" si una falla (RLS, etc.). */
export async function aplicarPrioridadesTareas(
  items: Array<{ tareaId: string; prioridad: Prioridad }>,
): Promise<{
  aplicadas: number;
  fallidas: Array<{ tareaId: string; error: string }>;
}> {
  if (items.length === 0) return { aplicadas: 0, fallidas: [] };

  const fallidas: Array<{ tareaId: string; error: string }> = [];
  const resultados = await Promise.allSettled(
    items.map(async (it) => {
      await actualizarTarea({ id: it.tareaId, prioridad: it.prioridad });
      return it.tareaId;
    }),
  );

  const aplicadas = resultados.reduce((acc, r, idx) => {
    if (r.status === "fulfilled") return acc + 1;
    fallidas.push({
      tareaId: items[idx].tareaId,
      error: r.reason instanceof Error ? r.reason.message : String(r.reason),
    });
    return acc;
  }, 0);

  return { aplicadas, fallidas };
}

export type TareaCreada = {
  id: string;
  titulo: string;
};

/** Crea la tarea y DEVUELVE el id (la fila creada).
 *  Las subtareas se insertan DESPUÉS (necesitamos el id de la tarea).
 *  Si falla la inserción de subtareas, la tarea sigue creada — se perderán
 *  solo las subtareas, que es un mal menor. */
export async function crearTarea(datos: {
  titulo: string;
  prioridad?: string;
  estado?: string;
  descripcion?: string | null;
  deadline?: string | null;
  capa?: string | null;
  pts?: number | null;
  esfuerzo?: string | null;
  criterio_terminacion?: string | null;
  proyecto_id?: string | null;
  fecha_fin?: string | null;
  ambito?: "personal" | "profesional" | null;
  tags?: string[];
  subtareas?: Subtarea[] | null;
  /** Si se pasa un KR, se asigna también el meta_id derivado.
   *  Si se pasa meta_id sin KR, la tarea queda con meta pero sin KR
   *  (cae en el bucket "con meta sin trimestre" de /tareas/inbox). */
  resultado_periodo_id?: string | null;
  meta_id?: string | null;
}): Promise<TareaCreada> {
  const supabase = createClient();

  // Si nos dan KR pero no meta_id, derivamos el meta_id del KR
  // (mismo invariante que `asignarTareaResultado`). Si nos dan meta_id
  // sin KR, lo respetamos (la tarea queda "con meta sin trimestre").
  let metaIdFinal = datos.meta_id ?? null;
  if (datos.resultado_periodo_id && !metaIdFinal) {
    const { data: rp, error: eRp } = await supabase
      .from("resultados_periodo")
      .select("meta_id")
      .eq("id", datos.resultado_periodo_id)
      .maybeSingle();
    if (eRp) throw new Error(`No se pudo resolver el KR: ${eRp.message}`);
    metaIdFinal = (rp as { meta_id: string } | null)?.meta_id ?? null;
  }

  const { data, error } = await supabase
    .from("tareas")
    .insert({
      // owner_id no se pasa explícitamente porque la columna tiene
      // default auth.uid() + RLS with check. El usuario de la sesión
      // actual se asigna automáticamente en la BD.
      titulo: datos.titulo,
      prioridad: datos.prioridad ?? "media",
      estado: datos.estado ?? "pendiente",
      descripcion: datos.descripcion ?? null,
      deadline: datos.deadline ?? null,
      capa: datos.capa ?? null,
      pts: datos.pts ?? null,
      esfuerzo: datos.esfuerzo ?? null,
      criterio_terminacion: datos.criterio_terminacion ?? null,
      proyecto_id: datos.proyecto_id ?? null,
      fecha_fin: datos.fecha_fin ?? null,
      ambito: datos.ambito ?? null,
      tags: datos.tags ?? [],
      meta_id: metaIdFinal,
      resultado_periodo_id: datos.resultado_periodo_id ?? null,
      origen: "manual",
    })
    .select("id,titulo")
    .single();
  if (error) {
    console.error("[crearTarea] Supabase error:", error);
    throw new Error(`No se pudo crear la tarea: ${error.message}`);
  }
  if (!data) throw new Error("No se pudo crear la tarea — la base de datos no devolvió confirmación.");
  const id = data.id as string;

  if (datos.subtareas && datos.subtareas.length > 0) {
    try {
      await reemplazarSubtareasTarea(id, datos.subtareas);
    } catch (e) {
      console.warn("[crearTarea] fallo insertando subtareas:", e);
    }
  }

  return { id, titulo: data.titulo as string };
}

/**
 * Crea una tarea y, si el usuario no rellenó manualmente las subtareas y/o
 * el criterio de terminación y hay API key configurada, los GENERA con IA
 * en una llamada en background (no bloquea el guardado).
 *
 * OJO (issue #75): esta función es para los flujos que YA son de IA
 * (generar el plan de una meta, generar tareas para un KR). El formulario
 * manual "Nueva tarea" NO la usa: ahí la IA solo actúa si el usuario la
 * pide (botón "Desgranar con IA" / "Generar con IA"). Para el alta manual
 * usa `crearTarea`.
 *
 * Estrategia: guarda la tarea primero (idempotente), luego enriquece.
 * Si la IA falla, no se pierde la tarea: simplemente queda sin esos campos.
 */
export async function crearTareaConIA(
  datos: {
    titulo: string;
    descripcion?: string | null;
    prioridad?: string;
    estado?: string;
    deadline?: string | null;
    capa?: string | null;
    pts?: number | null;
    esfuerzo?: string | null;
    fecha_fin?: string | null;
    ambito?: "personal" | "profesional" | null;
    tags?: string[];
    /** Si el usuario escribió algo manualmente, NO se sobreescribe con IA. */
    criterio_terminacion_manual?: string | null;
    /** Si el usuario metió subtareas a mano, NO se sobreescribe con IA. */
    subtareas_manuales?: Subtarea[] | null;
    /** Jerarquía meta→KR: si se pasan, se asignan en la creación. */
    resultado_periodo_id?: string | null;
    meta_id?: string | null;
  },
  cfg: {
    base_url: string;
    minimax_api_key: string | null;
    model: string;
    /** Callback de progreso para mostrar feedback en la UI ("🪄 Mejorando con IA…"). */
    onProgress?: (msg: string) => void;
  },
): Promise<TareaCreada> {
  const subtareasLimpias = (datos.subtareas_manuales ?? [])
    .map((s) => ({
      descripcion: s.descripcion.trim(),
      tiempo_estimado_min:
        s.tiempo_estimado_min && s.tiempo_estimado_min > 0
          ? Math.round(s.tiempo_estimado_min)
          : null,
      hecho: !!s.hecho,
    }))
    .filter((s) => s.descripcion.length > 0);

  const criterioManual = datos.criterio_terminacion_manual?.trim() || null;

  // 1) Siempre crea la tarea primero (no se pierde nada si la IA falla).
  const creada = await crearTarea({
    titulo: datos.titulo,
    descripcion: datos.descripcion ?? null,
    prioridad: datos.prioridad,
    estado: datos.estado,
    deadline: datos.deadline,
    capa: datos.capa,
    pts: datos.pts,
    esfuerzo: datos.esfuerzo,
    fecha_fin: datos.fecha_fin ?? null,
    ambito: datos.ambito ?? null,
    tags: datos.tags ?? [],
    criterio_terminacion: criterioManual,
    subtareas: subtareasLimpias,
    meta_id: datos.meta_id ?? null,
    resultado_periodo_id: datos.resultado_periodo_id ?? null,
  });

  // 2) Decide si hay que invocar a la IA para los huecos.
  const quiereSubtareas = subtareasLimpias.length === 0;
  const quiereCriterio = !criterioManual;
  if ((!quiereSubtareas && !quiereCriterio) || !cfg.minimax_api_key) {
    return creada;
  }

  try {
    cfg.onProgress?.("🪄 Generando con IA…");

    // 2a) Subtareas (si falta) — reutilizamos desgranarTareaIA (mismo flujo que el botón "Desgranar").
    if (quiereSubtareas) {
      const { subtareas } = await desgranarTareaIA(
        cfg.base_url,
        cfg.minimax_api_key,
        cfg.model,
        {
          titulo: datos.titulo,
          descripcion: datos.descripcion ?? null,
          notas: null,
          subtareasPrevias: null,
        },
      );
      if (subtareas.length > 0) {
        await reemplazarSubtareasTarea(creada.id, subtareas);
      }
    }

    // 2b) Criterio de terminación (si falta).
    if (quiereCriterio) {
      const { criterio_terminacion } = await generarCriterioTerminacionIA(
        cfg.base_url,
        cfg.minimax_api_key,
        cfg.model,
        {
          titulo: datos.titulo,
          descripcion: datos.descripcion ?? null,
          notas: null,
          criterioPrevio: null,
        },
      );
      if (criterio_terminacion) {
        await createClient()
          .from("tareas")
          .update({ criterio_terminacion })
          .eq("id", creada.id);
      }
    }

    cfg.onProgress?.("✓ Listo");
  } catch (e) {
    // La IA falla NO debe impedir guardar la tarea. Solo lo registramos.
    console.warn("[crearTareaConIA] enriquecimiento IA falló:", e);
    cfg.onProgress?.("⚠️ IA no disponible, tarea guardada sin enriquecer");
  }

  return creada;
}

export async function crearCaptura(
  texto: string,
  rama?:
    | "tarea"
    | "problema"
    | "reflexion"
    | "idea"
    | "pago"
    | "maria"
    | "sin_clasificar",
) {
  const t = texto.trim();
  if (!t) return;
  const { error } = await createClient().from("capturas").insert({
    texto: t,
    estado: "pendiente",
    rama: rama ?? null,
  });
  if (error) throw new Error(`No se pudo guardar la captura: ${error.message}`);
}

/** Marca una captura como procesada y anota a dónde fue (p.ej. "pago:<id>"). */
export async function marcarCapturaProcesada(
  id: string,
  destino: string,
) {
  const { error } = await createClient()
    .from("capturas")
    .update({ estado: "procesada", destino })
    .eq("id", id);
  if (error) throw new Error(`No se pudo marcar la captura: ${error.message}`);
}

/** Elimina una captura del inbox. */
export async function eliminarCaptura(id: string) {
  const { error } = await createClient().from("capturas").delete().eq("id", id);
  if (error) throw new Error(`No se pudo eliminar: ${error.message}`);
}

/**
 * Desgrana una tarea al máximo posible usando la IA y persiste el resultado
 * en `tareas_subtareas`. Mantiene el estado `hecho` de las subtareas que ya
 * existieran con la misma descripción.
 */
export async function desgranarTarea(
  id: string,
  cfg: { base_url: string; minimax_api_key: string | null; model: string },
): Promise<TareaSubtarea[]> {
  const supabase = createClient();

  // 1) Lee la tarea actual para tener título + descripción + subtareas previas
  const { data: tarea, error: errRead } = await supabase
    .from("tareas")
    .select("titulo,descripcion,notas")
    .eq("id", id)
    .maybeSingle();
  if (errRead) throw errRead;
  if (!tarea) throw new Error("Tarea no encontrada");

  if (!cfg.minimax_api_key) {
    throw new Error(
      "No hay API key configurada. Ve a Configuración → MiniMax API key y guarda una.",
    );
  }

  // 2) Lee las subtareas previas para pasarlas al prompt y preservar `hecho`
  const { data: subsPrevias } = await supabase
    .from("tareas_subtareas")
    .select("descripcion, hecho")
    .eq("tarea_id", id);
  const subtareasPreviasWire: Subtarea[] = (subsPrevias ?? []).map((s) => ({
    descripcion: (s as { descripcion: string }).descripcion,
    tiempo_estimado_min: null,
    hecho: (s as { hecho: boolean }).hecho,
  }));

  // 3) Llama a la IA
  const { subtareas } = await desgranarTareaIA(
    cfg.base_url,
    cfg.minimax_api_key,
    cfg.model,
    {
      titulo: (tarea.titulo as string) ?? "",
      descripcion: (tarea.descripcion as string | null) ?? null,
      notas: (tarea.notas as string | null) ?? null,
      subtareasPrevias: subtareasPreviasWire,
    },
  );

  // 4) Persiste (reemplazo total, preservando `hecho` por descripción)
  const guardadas = await reemplazarSubtareasTarea(id, subtareas);
  return guardadas;
}

/**
 * Reemplaza TODAS las subtareas de una tarea. Preserva el flag `hecho` de
 * las que ya estuvieran marcadas, matching por descripción normalizada
 * (trim + lower + colapsar espacios). Devuelve las filas insertadas.
 *
 * Es el único punto de escritura sobre `tareas_subtareas` — úsalo siempre
 * que quieras modificar las subtareas desde la app.
 */
export async function reemplazarSubtareasTarea(
  tareaId: string,
  nuevas: Subtarea[],
): Promise<TareaSubtarea[]> {
  const supabase = createClient();

  // 1) Lee `hecho` de las anteriores
  const { data: anteriores, error: errPrev } = await supabase
    .from("tareas_subtareas")
    .select("descripcion, hecho")
    .eq("tarea_id", tareaId);
  if (errPrev) throw errPrev;

  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  const hechas = new Set(
    (anteriores ?? [])
      .filter((a) => a.hecho && (a as { descripcion: string }).descripcion)
      .map((a) => norm((a as { descripcion: string }).descripcion)),
  );

  // 2) Borra todas
  const { error: errDel } = await supabase
    .from("tareas_subtareas")
    .delete()
    .eq("tarea_id", tareaId);
  if (errDel) throw errDel;

  // 3) Sanea e inserta
  const limpias = nuevas
    .map((s) => ({
      descripcion: s.descripcion.trim(),
      tiempo_estimado_min:
        s.tiempo_estimado_min && s.tiempo_estimado_min > 0
          ? Math.round(s.tiempo_estimado_min)
          : null,
      // Preserva el `hecho` que trae el input (lo que el usuario acaba de
      // marcar en el editor). Solo recurrimos al match por descripción con
      // las filas antiguas cuando el input NO trae `hecho` definido — eso
      // ocurre cuando las subtareas vienen de la IA, que a veces omite el flag.
      hecho: typeof s.hecho === "boolean" ? s.hecho : undefined,
    }))
    .filter((s) => s.descripcion.length > 0);
  if (limpias.length === 0) return [];

  const filas = limpias.map((s, i) => ({
    tarea_id: tareaId,
    descripcion: s.descripcion,
    tiempo_estimado_min: s.tiempo_estimado_min,
    orden: i,
    hecho: typeof s.hecho === "boolean" ? s.hecho : hechas.has(norm(s.descripcion)),
  }));
  const { data: insertadas, error: errIns } = await supabase
    .from("tareas_subtareas")
    .insert(filas)
    .select("*");
  if (errIns) throw errIns;
  return (insertadas ?? []) as TareaSubtarea[];
}

/**
 * Marca como hecha UNA subtarea persistente (de `tareas_subtareas`).
 * Si tenemos el `id` lo usamos (caso óptimo: 1 UPDATE); si solo tenemos
 * la descripción, hacemos un UPDATE por (tarea_id, descripcion
 * normalizada). Se usa desde el PostFocusDialog para que el usuario no
 * tenga que abrir el modal.
 *
 * No confundir con `marcarSubtareaHecha` (sin prefijo) que opera sobre
 * `plan_diario_subtareas` (las subtareas efímeras del plan del día).
 */
export async function marcarTareaSubtareaHecha(
  tareaId: string,
  subtareaId: string | null,
  descripcion: string,
): Promise<void> {
  const supabase = createClient();
  if (subtareaId) {
    const { error } = await supabase
      .from("tareas_subtareas")
      .update({ hecho: true })
      .eq("id", subtareaId)
      .eq("tarea_id", tareaId);
    if (error) throw error;
    return;
  }
  // Fallback: por descripción exacta (case-insensitive, trimmed).
  const norm = descripcion.trim();
  if (!norm) throw new Error("Descripción de subtarea vacía");
  const { error } = await supabase
    .from("tareas_subtareas")
    .update({ hecho: true })
    .eq("tarea_id", tareaId)
    .ilike("descripcion", norm);
  if (error) throw error;
}

export async function guardarConfiguracion(datos: {
  base_url?: string;
  minimax_api_key: string | null;
  model: string;
}) {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) throw new Error("No autenticado");
  const user = session.user;
  await supabase.from("configuracion").upsert(
    {
      user_id: user.id,
      base_url: datos.base_url || "https://api.minimax.io/v1",
      minimax_api_key: datos.minimax_api_key,
      model: datos.model || "Minimax-M3",
    },
    { onConflict: "user_id" },
  );
}

// ============================================================================
// Plan diario v2 — guardado completo
// ============================================================================

export type SubtareaInput = {
  descripcion: string;
  tiempo_estimado_min?: number;
};

export type TareaInput = {
  tipo: "imprescindible" | "autocuidado" | "micro" | "extra";
  titulo_libre: string;
  tarea_id?: string | null;
  es_ia?: boolean;
  bloque_energia?: "regular" | "estrategia" | "ejecucion" | "mecanica" | null;
  bloque_cognitivo?: "foco" | "operativa" | "distribuida" | null;
  es_tarea_libre?: boolean;
  subtareas?: SubtareaInput[];
};

export type BloqueInput = {
  tipo: "manana_autocuidado" | "primer_trabajo" | "comida" | "segundo_trabajo" | "noche";
  hora_inicio: string;
  hora_fin: string;
  titulo: string;
  contenido: string;
  orden: number;
};

/** Snapshot estático de los 5 bloques del día (reglas fijas del agente) */
export const BLOQUES_FIJOS: BloqueInput[] = [
  {
    tipo: "manana_autocuidado",
    hora_inicio: "07:30",
    hora_fin: "10:30",
    titulo: "🌅 Mañana autocuidado",
    contenido:
      "NO TRABAJO. Móvil OFF. Caminar, Qi Gong, ducha, desayuno con María/Abril. Pon alarma a las 10:25 para volver.",
    orden: 1,
  },
  {
    tipo: "primer_trabajo",
    hora_inicio: "11:00",
    hora_fin: "13:00",
    titulo: "☀️ Primer bloque de trabajo (foco)",
    contenido:
      "2h de trabajo profundo. Máx 1 tarea 🎯 Foco o 1 imprescindible. Móvil en otra habitación.",
    orden: 2,
  },
  {
    tipo: "comida",
    hora_inicio: "13:00",
    hora_fin: "15:00",
    titulo: "🍽️ Comida",
    contenido: "Comer sentado, sin pantalla. Descanso real.",
    orden: 3,
  },
  {
    tipo: "segundo_trabajo",
    hora_inicio: "15:00",
    hora_fin: "20:30",
    titulo: "🌇 Segundo bloque de trabajo (ejecución)",
    contenido:
      "1h30–3h + vaciar cabeza 17:00. Aquí van las tareas ⚙️ Operativa y 🧹 Distribuida.",
    orden: 4,
  },
  {
    tipo: "noche",
    hora_inicio: "21:00",
    hora_fin: "23:00",
    titulo: "🌙 Noche",
    contenido: "Móvil OFF. 5 cosas buenas del día, lectura, dormir.",
    orden: 5,
  },
];

export async function guardarPlanDiario(payload: {
  fecha: string;
  fecha_larga?: string;
  semaforo: "verde" | "amarillo" | "rojo";
  despertar: string;
  mente: string;
  cuerpo: string;
  rueda: string;
  necesidad: string;
  resumen: string;
  recomendacion: string;
  reflexion?: string;
  contexto_extra?: string;
  tareas: TareaInput[];
  informe?: InformePlan;
}): Promise<string> {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) throw new Error("No autenticado");
  const user = session.user;

  // Calcula num_generacion: cuenta cuántas hay para ese (owner, fecha)
  const { count } = await supabase
    .from("planes_diarios")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id)
    .eq("fecha", payload.fecha);
  const num_generacion = (count ?? 0) + 1;

  // 1) Cabecera del plan (nueva fila, NO upsert: queremos historial)
  const { data: plan, error } = await supabase
    .from("planes_diarios")
    .insert({
      owner_id: user.id,
      fecha: payload.fecha,
      fecha_larga: payload.fecha_larga ?? null,
      semaforo: payload.semaforo,
      despertar: payload.despertar,
      mente: payload.mente,
      cuerpo: payload.cuerpo,
      rueda: payload.rueda,
      necesidad: payload.necesidad,
      resumen: payload.resumen,
      recomendacion: payload.recomendacion,
      reflexion: payload.reflexion ?? null,
      contexto_extra: payload.contexto_extra ?? null,
      informe_json: payload.informe ?? null,
      num_generacion,
      origen: "ia",
    })
    .select("id")
    .single();
  if (error || !plan) throw error ?? new Error("No se pudo guardar el plan");
  const planId = plan.id as string;

  // 2) Snapshot de bloques fijos
  await supabase.from("plan_diario_bloques").insert(
    BLOQUES_FIJOS.map((b) => ({ ...b, plan_diario_id: planId })),
  );

  // 3) Tareas + subtareas
  for (let i = 0; i < payload.tareas.length; i++) {
    const t = payload.tareas[i];
    const { data: tareaRow, error: errT } = await supabase
      .from("plan_diario_tareas")
      .insert({
        plan_diario_id: planId,
        tarea_id: t.tarea_id ?? null,
        tipo: t.tipo,
        titulo_libre: t.titulo_libre,
        orden: i,
        hecho: false,
        es_ia: t.es_ia ?? false,
        bloque_energia: t.bloque_energia ?? null,
        bloque_cognitivo: t.bloque_cognitivo ?? null,
        es_tarea_libre: t.es_tarea_libre ?? false,
      })
      .select("id")
      .single();
    if (errT) throw errT;
    if (t.subtareas && t.subtareas.length > 0 && tareaRow) {
      await supabase.from("plan_diario_subtareas").insert(
        t.subtareas.map((s, j) => ({
          plan_diario_tarea_id: tareaRow.id,
          descripcion: s.descripcion,
          tiempo_estimado_min: s.tiempo_estimado_min ?? null,
          orden: j,
          hecho: false,
        })),
      );
    }
  }

  return planId;
}

export async function marcarSubtareaHecha(id: string, hecho: boolean) {
  const { error } = await createClient()
    .from("plan_diario_subtareas")
    .update({ hecho })
    .eq("id", id);
  if (error) throw new Error(`No se pudo actualizar la subtarea: ${error.message}`);
}

/** Marca/desmarca una tarea CONCRETA del plan (la fila de plan_diario_tareas).
 *  Es el único escritor de `plan_diario_tareas.hecho`.
 *
 *  Se usa de dos formas:
 *   - Desde /plan-diario/detalle, para las tareas libres (las que propone la IA
 *     y no existen en `tareas`), con el id de la fila del plan.
 *   - Por `sincronizarProgresoPlan()` cuando se completa la tarea real
 *     vinculada (la que sí está en `tareas`). */
export async function marcarTareaPlanHecha(id: string, hecho: boolean) {
  const { error } = await createClient()
    .from("plan_diario_tareas")
    .update({ hecho })
    .eq("id", id);
  if (error) throw new Error(`No se pudo actualizar la tarea del plan: ${error.message}`);
}

/** Marca/desmarca TODAS las filas del plan que apuntan a una tarea de BD.
 *
 *  El plan diario guarda su propio contador (`plan_diario_tareas.hecho`) para
 *  que el histórico pueda decir "hiciste 3 de 5". Pero una tarea del plan
 *  vinculada a `tareas` se completa desde /tareas, /plan-diario o el widget
 *  del día, y ninguno de esos sitios conocía la fila del plan: el contador se
 *  quedaba en 0 para siempre.
 *
 *  Esta función cierra ese hueco. Se llama desde `marcarHecha()` y
 *  `reabrirTarea()`, así que cualquier pantalla que complete una tarea
 *  mantiene el plan sincronizado sin saberlo.
 *
 *  No lanza si falla: la tarea ya se marcó como hecha (eso es lo importante) y
 *  el contador del plan es un dato de progreso secundario. El fallo se avisa
 *  por consola. */
export async function sincronizarProgresoPlan(
  tareaId: string,
  hecho: boolean,
): Promise<void> {
  const { error } = await createClient()
    .from("plan_diario_tareas")
    .update({ hecho })
    .eq("tarea_id", tareaId);
  if (error) {
    console.warn("[sincronizarProgresoPlan] no se pudo sincronizar el plan:", error.message);
  }
}

/** Aplica el estado (hecha/pendiente) a una tarea Y a su reflejo en el
 *  plan del día, en una sola transacción de Postgres (issue #23).
 *
 *  La RPC `marcar_tarea_y_plan` (migration 0042) actualiza `tareas.estado`
 *  y `plan_diario_tareas.hecho` juntas: o van las dos, o no va ninguna. Antes
 *  eran dos escrituras sueltas y, si la segunda fallaba (red caída), la
 *  tarea quedaba hecha con el contador del día descuadrado.
 *
 *  Aquí solo se añade la RED: si la llamada falla, se reintenta (la RPC es
 *  idempotente, repetirla no cambia nada). Si la RPC no existe (migración sin
 *  aplicar) se cae directamente al camino viejo de dos escrituras; y si
 *  tampoco funciona, el reconciliador del plan (`reconciliar_plan_diario`)
 *  lo arregla al leer el plan.
 */
const REINTENTOS_PROGRESO = 3;

/** Error de PostgREST cuando la RPC no existe en la base de datos. */
const RPC_NO_EXISTE = /PGRST202|42883|does not exist/i;

/** La RPC se niega a tocar tareas que no son tuyas (o que no existen):
 *  reintentar no va a cambiar nada. */
const TAREA_INEXISTENTE = /no encontrada|no es tuya/i;

export async function marcarTareaYPlan(
  tareaId: string,
  hecho: boolean,
): Promise<void> {
  for (let intento = 1; intento <= REINTENTOS_PROGRESO; intento++) {
    const { error } = await createClient().rpc("marcar_tarea_y_plan", {
      p_tarea_id: tareaId,
      p_hecho: hecho,
    });
    if (!error) return;
    console.warn(
      `[marcarTareaYPlan] intento ${intento}/${REINTENTOS_PROGRESO} falló:`,
      error.message,
    );
    // Si la RPC no existe (migración sin aplicar), reintentar no sirve.
    if (RPC_NO_EXISTE.test(error.message)) break;
    // Si la tarea no es tuya (o no existe), tampoco.
    if (TAREA_INEXISTENTE.test(error.message)) break;
    if (intento < REINTENTOS_PROGRESO) {
      await new Promise((r) => setTimeout(r, 500 * intento));
    }
  }

  // Último recurso: el camino viejo (dos escrituras sueltas). El reconciliador
  // del plan deja el contador coherente aunque esta segunda falle.
  console.warn(
    "[marcarTareaYPlan] la RPC atómica no respondió; se aplica el camino de dos escrituras",
  );
  const { error: errorTarea } = await createClient()
    .from("tareas")
    .update({
      estado: hecho ? "hecha" : "pendiente",
      completada_at: hecho ? new Date().toISOString() : null,
    })
    .eq("id", tareaId);
  if (errorTarea) {
    throw new Error(
      `No se pudo ${hecho ? "marcar la tarea como hecha" : "reabrir la tarea"}: ${errorTarea.message}`,
    );
  }
  await sincronizarProgresoPlan(tareaId, hecho);
}

/** Sincroniza la meta de una tarea con el estado de todas sus tareas.
 *  Se llama como side-effect de marcarHecha, reabrirTarea, archivarTarea y
 *  desarchivarTarea.
 *
 *  Si la tarea no tiene meta_id ni resultado_periodo_id, no hace nada.
 *  No lanza si falla: el cambio principal de la tarea ya se guardó;
 *  el fallo se avisa por consola. */
async function sincronizarMetaDeTarea(tareaId: string): Promise<void> {
  const supabase = createClient();

  // 1) Leer la tarea para saber a qué meta pertenece (directa o por KR).
  const { data: tarea, error: eTarea } = await supabase
    .from("tareas")
    .select("meta_id, resultado_periodo_id")
    .eq("id", tareaId)
    .maybeSingle();
  if (eTarea) {
    console.warn("[sincronizarMetaDeTarea] no se pudo leer la tarea:", eTarea.message);
    return;
  }
  if (!tarea) return; // tarea borrada

  // 2) Si no tiene meta directa, ver si tiene KR (que tiene meta).
  let metaId = (tarea as { meta_id: string | null }).meta_id;
  if (!metaId && (tarea as { resultado_periodo_id: string | null }).resultado_periodo_id) {
    const { data: kr, error: eKr } = await supabase
      .from("resultados_periodo")
      .select("meta_id")
      .eq("id", (tarea as { resultado_periodo_id: string | null }).resultado_periodo_id)
      .maybeSingle();
    if (eKr) {
      console.warn("[sincronizarMetaDeTarea] no se pudo leer el KR:", eKr.message);
      return;
    }
    metaId = (kr as { meta_id: string | null })?.meta_id ?? null;
  }
  if (!metaId) return; // la tarea no pertenece a ninguna meta

  // 3) Leer la meta actual.
  const { data: meta, error: eMeta } = await supabase
    .from("metas")
    .select("id, estado")
    .eq("id", metaId)
    .maybeSingle();
  if (eMeta || !meta) return;


  // 4) Leer TODAS las tareas de esa meta (directas + las de sus KRs).
  const { data: krsDeMeta, error: eKrs } = await supabase
    .from("resultados_periodo")
    .select("id")
    .eq("meta_id", metaId);
  if (eKrs) {
    console.warn("[sincronizarMetaDeTarea] no se pudieron leer los KRs:", eKrs.message);
    return;
  }
  const krIds = (krsDeMeta ?? []).map((k) => (k as { id: string }).id);

  // Tareas de la meta directa O de los KRs de la meta.
  const { data: tareasDeMeta, error: eTareas } = await supabase
    .from("tareas")
    .select("estado")
    .or(`meta_id.eq.${metaId},resultado_periodo_id.in.(${krIds.length > 0 ? krIds.join(",") : "null"})`);
  if (eTareas) {
    console.warn("[sincronizarMetaDeTarea] no se pudieron leer las tareas:", eTareas.message);
    return;
  }

  // 5) Aplicar la regla pura (viene del módulo metas.ts).
  const nuevoEstado = estadoMetaSegunTareas(
    { estado: (meta as { estado: string }).estado },
    (tareasDeMeta ?? []).map((t) => ({ estado: (t as { estado: string }).estado })),
  );
  if (!nuevoEstado) return; // no hay cambio

  // 6) Actualizar la meta.
  const { error: eUpd } = await supabase
    .from("metas")
    .update({ estado: nuevoEstado })
    .eq("id", metaId);
  if (eUpd) {
    console.warn("[sincronizarMetaDeTarea] no se pudo actualizar la meta:", eUpd.message);
  }
}

export async function guardarNotasPlan(id: string, notas: string) {
  const { error } = await createClient()
    .from("planes_diarios")
    .update({ notas })
    .eq("id", id);
  if (error) throw new Error(`No se pudieron guardar las notas: ${error.message}`);
}

export async function guardarBorrador(payload: {
  plan_diario_tarea_id: string;
  tipo: "email" | "whatsapp" | "documento" | "otro";
  contenido: string;
  prompt_usado?: string;
}): Promise<string> {
  const { data, error } = await createClient()
    .from("plan_diario_borradores")
    .insert({
      plan_diario_tarea_id: payload.plan_diario_tarea_id,
      tipo: payload.tipo,
      contenido: payload.contenido,
      prompt_usado: payload.prompt_usado ?? null,
    })
    .select("id")
    .single();
  if (error || !data) throw error ?? new Error("No se pudo guardar el borrador");
  return data.id as string;
}

export async function actualizarBorrador(id: string, contenido: string) {
  const { error } = await createClient()
    .from("plan_diario_borradores")
    .update({ contenido })
    .eq("id", id);
  if (error) throw new Error(`No se pudo actualizar el borrador: ${error.message}`);
}

export async function eliminarBorrador(id: string) {
  const { error } = await createClient()
    .from("plan_diario_borradores")
    .delete()
    .eq("id", id);
  if (error) throw new Error(`No se pudo eliminar el borrador: ${error.message}`);
}

// ============================================================================
// Plan diario v3 — mutaciones simples (input libre + timeblocking + comida)
// ============================================================================

/**
 * Resultado de meter una tarea suelta: si la tarea ya existía, devolvemos su
 * id; si no, la RPC la crea y devuelve el id nuevo.
 */
export type UpsertTareaResultado = {
  id: string;
  creada: boolean;
  titulo: string;
};

/**
 * Tarea suelta introducida por el usuario en el formulario (Parte 1).
 * Se persiste en `tareas` con búsqueda case-insensitive: si ya existe,
 * se devuelve el id sin duplicar; si no, se crea y se devuelve el id nuevo.
 */
export async function upsertTareaPorTitulo(titulo: string): Promise<UpsertTareaResultado> {
  const t = titulo.trim();
  if (!t) throw new Error("Título vacío");

  // Antes de la RPC miramos si ya existe (para saber si fue creada o no).
  // La RPC también lo gestiona, pero esto nos evita una segunda query.
  const supabase = createClient();
  const { data: existente } = await supabase
    .from("tareas")
    .select("id")
    .ilike("titulo", t)
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase.rpc("upsert_tarea_by_titulo", {
    p_titulo: t,
  });
  if (error) throw error;
  if (!data) throw new Error("La RPC no devolvió id de tarea");
  return { id: data as string, creada: !existente, titulo: t };
}

/**
 * Guarda el plan diario completo en su forma simple (Parte 2):
 * cabecera con análisis A + nº de bloques + filas en plan_diario_tareas
 * con bloque_num/tipo_tarea + sugerencia de comida C.
 *
 * Si recibe `estado` (5 dimensiones), también persiste en las columnas
 * v2 (`despertar`, `mente`, `cuerpo`, `rueda`, `necesidad`) para que el
 * Dashboard emocional pueda graficarlas.
 */
export async function guardarPlanDiarioSimple(payload: {
  fecha: string;
  fecha_larga?: string;
  /** Estado emocional estructurado (los 5 selects). Se persiste en columnas v2. */
  estado: {
    despertar: string;
    mente: string;
    cuerpo: string;
    rueda: string;
    necesidad: string;
  };
  /** Reflexión libre opcional. Se persiste en `planes_diarios.reflexion`. */
  reflexion?: string;
  plan: PlanGeneradoSimple;
}): Promise<{ planId: string; tareas: PlanDiarioTarea[] }> {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) throw new Error("No autenticado");
  const user = session.user;

  // num_generacion: cuántas generaciones hay ya hoy (puede haber varias
  // generaciones/día). Se lee el MÁXIMO y no un `count`: si la cuenta falla
  // o va desfasada, el `count` daba siempre 1 y la segunda generación del
  // mismo día chocaba con el UNIQUE (owner_id, fecha, num_generacion) → el
  // plan NO se guardaba y el usuario lo veía como "no está en el
  // histórico" (issue #73).
  const { data: generaciones, error: eCount } = await supabase
    .from("planes_diarios")
    .select("num_generacion")
    .eq("owner_id", user.id)
    .eq("fecha", payload.fecha);
  if (eCount) {
    console.warn(
      "[guardarPlanDiarioSimple] no se pudieron contar los planes del día:",
      eCount.message,
    );
  }
  const maxGeneracion = (generaciones ?? []).reduce(
    (m, g) => Math.max(m, (g as { num_generacion: number }).num_generacion ?? 0),
    0,
  );
  let num_generacion = maxGeneracion + 1;

  const estadoTexto = [
    payload.estado.despertar,
    payload.estado.mente,
    payload.estado.cuerpo,
    payload.estado.rueda,
    payload.estado.necesidad,
  ].join(" · ");

  // Inserción con reintento: si el UNIQUE choca (porque otra generación del
  // mismo día se guardó entre la cuenta y el insert), se prueba con el
  // siguiente número libre. Antes el plan no se guardaba y se perdía.
  let plan: { id: string } | null = null;
  let error: { message: string; code?: string } | null = null;
  for (let intento = 0; intento < 5; intento++) {
    const res = await supabase
      .from("planes_diarios")
      .insert({
        owner_id: user.id,
        fecha: payload.fecha,
        fecha_larga: payload.fecha_larga ?? null,
        // 6 secciones finales del plan
        resumen: payload.plan.resumen || null,
        recomendacion: payload.plan.recomendacion || null,
        // Lectura psicológica mapeada a 2 columnas v3 (lo del día + histórico)
        analisis_emocional_ia:
          payload.plan.lectura_psicologica.lo_del_dia || null,
        tendencia_ia:
          payload.plan.lectura_psicologica.analisis_historico || null,
        // Tu día optimizado
        num_bloques_activos: payload.plan.tu_dia_optimizado.num_bloques_activos,
        // Propuesta de comida
        comida_titulo: payload.plan.propuesta_comida.titulo || null,
        comida_descripcion: payload.plan.propuesta_comida.descripcion || null,
        comida_motivo: payload.plan.propuesta_comida.motivo || null,
        // v2 columnas (alimentan Dashboard emocional)
        semaforo: payload.plan.semaforo,
        estado_emocional_texto: estadoTexto || null,
        despertar: payload.estado.despertar || null,
        mente: payload.estado.mente || null,
        cuerpo: payload.estado.cuerpo || null,
        rueda: payload.estado.rueda || null,
        necesidad: payload.estado.necesidad || null,
        reflexion: payload.reflexion?.trim() || null,
        // Legacy (no se reescriben en planes v3 nuevos, pero las dejamos en BD
        // por compat con planes v2 antiguos que pudiera haber).
        // recomendacion_psicologica_ia y contexto_dia_ia quedan en NULL.
        num_generacion,
        origen: "ia",
      })
      .select("id")
      .single();
    if (!res.error && res.data) {
      plan = res.data as { id: string };
      error = null;
      break;
    }
    error = res.error as { message: string; code?: string } | null;
    // 23505 = unique_violation: el número de generación está ocupado.
    if (error?.code === "23505") {
      num_generacion += 1;
      continue;
    }
    break;
  }
  if (error || !plan) throw error ?? new Error("No se pudo guardar el plan");
  const planId = plan.id as string;

  // Filas en plan_diario_tareas (una por bloque activo)
  let tareas: PlanDiarioTarea[] = [];
  const bloques = payload.plan.tu_dia_optimizado.bloques;
  if (bloques.length > 0) {
    const filas = bloques.map((b, i) => ({
      plan_diario_id: planId,
      tarea_id: b.tarea_id ?? null,
      tipo: "imprescindible" as const,
      titulo_libre: b.titulo_libre,
      orden: i,
      hecho: false,
      bloque_num: b.bloque_num,
      tipo_tarea: b.tipo,
      bloque_energia: null,
      bloque_cognitivo: null,
      es_tarea_libre: b.tarea_id == null,
    }));
    const { data: inserted, error: errTareas } = await supabase
      .from("plan_diario_tareas")
      .insert(filas)
      .select("*");
    if (errTareas) {
      // Si las filas no se pudieron guardar, el plan tampoco sirve: se
      // borra la cabecera para no dejar un plan a medio guardar en el
      // histórico (issue #73: "el plan no está guardado en el historial").
      await supabase.from("planes_diarios").delete().eq("id", planId);
      throw errTareas;
    }
    tareas = (inserted ?? []) as PlanDiarioTarea[];
  }

  return { planId, tareas };
}

// ============================================================================
// Edición de bloques del plan (post-generación)
// ============================================================================

/**
 * Recalcula `planes_diarios.num_bloques_activos` a partir de las filas que
 * hay ahora en el plan.
 *
 * `num_bloques_activos` = nº de bloques DISTINTOS con al menos una tarea
 * (no nº de tareas: un bloque con 3 tareas sigue siendo 1 bloque).
 * Si el plan se queda sin tareas, el valor pasa a NULL (la columna lo
 * permite) en vez de mentir diciendo que hay un bloque activo.
 */
async function sincronizarBloquesActivos(planId: string): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("plan_diario_tareas")
    .select("bloque_num")
    .eq("plan_diario_id", planId);
  if (error) {
    console.warn(
      "[sincronizarBloquesActivos] no se pudieron leer las filas del plan:",
      error.message,
    );
    return;
  }
  const n = numBloquesActivos(
    (data ?? []) as { bloque_num: NumeroBloque | null }[],
  );
  const { error: eUpd } = await supabase
    .from("planes_diarios")
    .update({ num_bloques_activos: n > 0 ? n : null })
    .eq("id", planId);
  if (eUpd) {
    console.warn(
      "[sincronizarBloquesActivos] no se pudo actualizar el plan:",
      eUpd.message,
    );
  }
}

/**
 * AÑADE una tarea a un bloque del plan ya generado (issue #73).
 *
 * Es lo que hace posible meter en el plan del día:
 *   • una tarea NUEVA (la persona la escribe; si el título ya existe en
 *     `tareas`, la RPC `upsert_tarea_by_titulo` la reutiliza en vez de
 *     duplicarla), y
 *   • una tarea que YA estaba en la base de datos y no está completada
 *     (`tareaId`).
 *
 * Devuelve la fila creada (con su id) para que la UI pueda editarla.
 */
export async function anadirTareaAlPlan(payload: {
  planId: string;
  bloqueNum: NumeroBloque;
  titulo: string;
  /** id de la tarea en `tareas` si la persona eligió una existente. */
  tareaId?: string | null;
  /** "profunda" (bloque entero) o "rapida" (micro-tarea). */
  tipo?: "profunda" | "rapida";
}): Promise<PlanDiarioTarea> {
  const titulo = payload.titulo.trim();
  if (!titulo) throw new Error("El título no puede estar vacío");
  const supabase = createClient();

  // `orden` = siguiente posición dentro del plan, para que las tareas de un
  // bloque salgan en el orden en que se añadieron.
  const { data: existentes } = await supabase
    .from("plan_diario_tareas")
    .select("orden")
    .eq("plan_diario_id", payload.planId)
    .order("orden", { ascending: false })
    .limit(1);
  const orden = ((existentes?.[0]?.orden as number | undefined) ?? -1) + 1;

  const { data, error } = await supabase
    .from("plan_diario_tareas")
    .insert({
      plan_diario_id: payload.planId,
      tarea_id: payload.tareaId ?? null,
      tipo: "imprescindible",
      titulo_libre: titulo,
      orden,
      hecho: false,
      bloque_num: payload.bloqueNum,
      tipo_tarea: payload.tipo ?? "profunda",
      es_ia: false,
      es_tarea_libre: !payload.tareaId,
    })
    .select("*")
    .single();
  if (error || !data) {
    throw error ?? new Error("No se pudo añadir la tarea al plan");
  }

  await sincronizarBloquesActivos(payload.planId);
  return data as PlanDiarioTarea;
}

/**
 * Actualiza una fila del plan: renombrarla, cambiarle el tipo o
 * sustituirla por otra tarea (de la base de datos o no).
 *
 * No toca la tarea real de `tareas`: el nombre que se ve en el plan es
 * `titulo_libre`. La tarea de fondo se cambia con `tareaId`.
 */
export async function actualizarTareaDelPlan(payload: {
  planTareaId: string;
  titulo?: string;
  /** id de la tarea de `tareas` (null = tarea libre, sin tarea detrás). */
  tareaId?: string | null;
  tipoTarea?: "profunda" | "rapida";
}): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (payload.titulo !== undefined) {
    const titulo = payload.titulo.trim();
    if (!titulo) throw new Error("El título no puede estar vacío");
    patch.titulo_libre = titulo;
  }
  if (payload.tareaId !== undefined) {
    patch.tarea_id = payload.tareaId;
    patch.es_tarea_libre = !payload.tareaId;
  }
  if (payload.tipoTarea !== undefined) patch.tipo_tarea = payload.tipoTarea;
  if (Object.keys(patch).length === 0) return;

  const { error } = await createClient()
    .from("plan_diario_tareas")
    .update(patch)
    .eq("id", payload.planTareaId);
  if (error) {
    throw new Error(`No se pudo actualizar la tarea del plan: ${error.message}`);
  }
}

/**
 * QUITA una tarea del plan (borra la fila de `plan_diario_tareas`).
 *
 * La tarea de `tareas` NO se borra: solo deja de formar parte del plan de
 * hoy. Si el bloque se queda vacío, el bloque vuelve a estar "desactivado".
 */
export async function eliminarTareaDelPlan(payload: {
  planId: string;
  planTareaId: string;
}): Promise<void> {
  const { error } = await createClient()
    .from("plan_diario_tareas")
    .delete()
    .eq("id", payload.planTareaId);
  if (error) {
    throw new Error(`No se pudo quitar la tarea del plan: ${error.message}`);
  }
  await sincronizarBloquesActivos(payload.planId);
}

/**
 * Mueve una tarea de un bloque a otro dentro del mismo plan.
 *
 * Antes esta función SWAPpeaba origen y destino, porque el modelo era
 * "una sola tarea por bloque". Desde el issue #73 un bloque puede llevar
 * varias tareas, así que mover es un UPDATE: la tarea cambia de bloque y
 * la que ya estaba en el destino se queda donde estaba.
 */
export async function moverTareaABloque(
  planId: string,
  sourceTareaId: string,
  nuevoBloqueNum: NumeroBloque,
): Promise<void> {
  const { error } = await createClient()
    .from("plan_diario_tareas")
    .update({ bloque_num: nuevoBloqueNum })
    .eq("id", sourceTareaId)
    .eq("plan_diario_id", planId);
  if (error) throw new Error(`No se pudo mover: ${error.message}`);
  await sincronizarBloquesActivos(planId);
}


// ============================================================================
// Adjuntos de tarea — Supabase Storage + tabla `tarea_adjuntos`
// ============================================================================
//
// Estrategia:
//   • Bytes: bucket PRIVADO "tareas-adjuntos" en Storage. RLS por auth.uid()
//     gracias al path "<owner_id>/<tarea_id>/<uuid>-<filename>".
//   • Metadatos: tabla `tarea_adjuntos` con FK a `tareas(id) ON DELETE CASCADE`.
//   • Descarga: signed URL temporal (1h) — el bucket es privado.
//   • Cap por archivo: 10 MB (validado en cliente y enforced por el bucket).
//
// En el flujo "Crear tarea" subimos los adjuntos DESPUÉS de crear la fila
// (necesitamos el id de la tarea). Si una subida falla, los demás siguen.
// ============================================================================

/** Genera un UUID v4 compatible con navegadores modernos y antiguos Android WebView. */
function generarUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback para navegadores antiguos / WebViews Android < 85
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export const ADJUNTOS_BUCKET = "tareas-adjuntos";
export const MAX_ADJUNTO_BYTES = 10 * 1024 * 1024; // 10 MB

export type SubirAdjuntoProgreso = (idx: number, file: File, estado: "subiendo" | "ok" | "error", errMsg?: string) => void;

/** Sanitiza un filename para usarlo dentro de un path de Storage (sin slashes ni acentos peligrosos). */
function sanitizeFilename(name: string): string {
  // Quita rutas raras, deja solo letras/numeros/._-
  return name
    .replace(/[/\\]/g, "_")
    .replace(/[\u0000-\u001F]+/g, "_")
    .replace(/[áàä]/g, "a").replace(/[éèë]/g, "e").replace(/[íìï]/g, "i")
    .replace(/[óòö]/g, "o").replace(/[úùü]/g, "u").replace(/ñ/g, "n")
    .replace(/[^A-Za-z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 120);
}

/** Sube 1+ archivos al bucket y persiste sus metadatos. */
export async function subirAdjuntos(
  tareaId: string,
  files: File[],
  onProgreso?: SubirAdjuntoProgreso,
): Promise<TareaAdjunto[]> {
  if (files.length === 0) return [];

  // 1) Averigua el owner para construir el path válido bajo el RLS del Storage.
  // Usamos getSession() (cached en memoria) en vez de getUser() (HTTP call).
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) throw new Error("No autenticado");
  const ownerId = session.user.id;

  const creados: TareaAdjunto[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (file.size > MAX_ADJUNTO_BYTES) {
      const msg = `${file.name} supera el límite de 10 MB`;
      onProgreso?.(i, file, "error", msg);
      console.warn("[subirAdjuntos]", msg);
      continue;
    }
    onProgreso?.(i, file, "subiendo");
    const safeName = sanitizeFilename(file.name) || "archivo";
    const uniqueName = `${generarUUID()}-${safeName}`;
    const storagePath = `${ownerId}/${tareaId}/${uniqueName}`;

    try {
      const { error: errUp } = await supabase.storage
        .from(ADJUNTOS_BUCKET)
        .upload(storagePath, file, {
          cacheControl: "3600",
          contentType: file.type || undefined,
          upsert: false,
        });
      if (errUp) throw errUp;

      const { data: fila, error: errIns } = await supabase
        .from("tarea_adjuntos")
        .insert({
          tarea_id: tareaId,
          filename: file.name,
          mime: file.type || null,
          size_bytes: file.size,
          storage_path: storagePath,
        })
        .select("*")
        .single();
      if (errIns || !fila) throw errIns ?? new Error("No se pudo guardar el adjunto");

      creados.push(fila as TareaAdjunto);
      onProgreso?.(i, file, "ok");
    } catch (e) {
      const msg = (e as Error).message ?? "Error al subir";
      console.warn("[subirAdjuntos] fallo subiendo", file.name, e);
      onProgreso?.(i, file, "error", msg);
    }
  }

  return creados;
}

/** Borra un adjunto: archivo del bucket + fila. */
export async function eliminarAdjunto(adj: TareaAdjunto): Promise<void> {
  const supabase = createClient();
  // 1) Storage (best-effort; aunque falle, intentamos borrar la fila).
  const { error: errSt } = await supabase.storage
    .from(ADJUNTOS_BUCKET)
    .remove([adj.storage_path]);
  if (errSt) {
    console.warn("[eliminarAdjunto] storage.remove falló:", errSt);
  }
  // 2) Fila
  const { error: errDel } = await supabase
    .from("tarea_adjuntos")
    .delete()
    .eq("id", adj.id);
  if (errDel) throw errDel;
}

/** Genera un signed URL temporal (1h) para abrir/descargar el archivo. */
export async function signedUrlAdjunto(adj: TareaAdjunto, expiresIn = 3600): Promise<string> {
  const { data, error } = await createClient().storage
    .from(ADJUNTOS_BUCKET)
    .createSignedUrl(adj.storage_path, expiresIn);
  if (error) throw error;
  if (!data?.signedUrl) throw new Error("No se pudo generar la URL firmada");
  return data.signedUrl;
}

// ============================================================================
// Plan semanal — mutaciones (plan_semanal_tareas)
//
// Reglas:
//   • Cada tarea aparece como máximo UNA VEZ por (anio, semana_iso).
//   • Para moverla de día, se hace UPDATE sobre la misma fila (no DELETE+INSERT).
//   • Para sacarla de la semana, se hace DELETE.
//   • Para meterla, INSERT (o UPSERT si se quiere idempotencia).
// ============================================================================

/**
 * Coloca una tarea en un día de la semana. Si ya estaba planificada esa
 * semana (en otro día o en el mismo), actualiza `dia_semana` y `orden`.
 */
export async function asignarTareaADia(
  payload: {
    anio: number;
    semana_iso: number;
    tarea_id: string;
    dia_semana: number;
    orden?: number;
  },
  supabase: ReturnType<typeof createClient> = createClient(),
): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) throw new Error("No autenticado");
  const user = session.user;
  const { error } = await supabase
    .from("plan_semanal_tareas")
    .upsert(
      {
        owner_id: user.id,
        anio: payload.anio,
        semana_iso: payload.semana_iso,
        tarea_id: payload.tarea_id,
        dia_semana: payload.dia_semana,
        orden: payload.orden ?? 0,
      },
      { onConflict: "owner_id,anio,semana_iso,tarea_id" },
    );
  if (error) throw new Error(`No se pudo asignar la tarea: ${error.message}`);
}

/** Saca una tarea de la planificación de esa semana. */
export async function quitarTareaDeSemana(payload: {
  anio: number;
  semana_iso: number;
  tarea_id: string;
}): Promise<void> {
  const { error } = await createClient()
    .from("plan_semanal_tareas")
    .delete()
    .eq("anio", payload.anio)
    .eq("semana_iso", payload.semana_iso)
    .eq("tarea_id", payload.tarea_id);
  if (error) throw new Error(`No se pudo quitar la tarea: ${error.message}`);
}

/**
 * Aplica en batch la propuesta de la IA: mapea dia_semana → [tarea_id, ...]
 * y hace UPSERT de todas las filas en una sola llamada.
 * No borra lo que ya había: AÑADE (lo que ya estuviera en otro día se sobreescribe
 * porque la PK compuesta es (owner, anio, semana, tarea)).
 */
export async function aplicarPropuestaIA(
  payload: {
    anio: number;
    semana_iso: number;
    /** Ej: { 1: ["uuid1","uuid2"], 3: ["uuid3"], ... }. Días fuera de [1..7] se ignoran. */
    propuesta: Record<number, string[]>;
  },
  supabase: ReturnType<typeof createClient> = createClient(),
): Promise<number> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) throw new Error("No autenticado");
  const user = session.user;

  const filas: Array<Record<string, unknown>> = [];
  for (const [diaStr, tareaIds] of Object.entries(payload.propuesta)) {
    const dia = Number(diaStr);
    if (!Number.isFinite(dia) || dia < 1 || dia > 7) continue;
    tareaIds.forEach((tareaId, i) => {
      if (!tareaId) return;
      filas.push({
        owner_id: user.id,
        anio: payload.anio,
        semana_iso: payload.semana_iso,
        tarea_id: tareaId,
        dia_semana: dia,
        orden: i,
      });
    });
  }
  if (filas.length === 0) return 0;
  const { error } = await supabase
    .from("plan_semanal_tareas")
    .upsert(filas, { onConflict: "owner_id,anio,semana_iso,tarea_id" });
  if (error) throw new Error(`No se pudo aplicar la propuesta: ${error.message}`);
  return filas.length;
}

// ============================================================================
// Proyectos — CRUD (migration 0012)
// ============================================================================
import type { Area, Proyecto, RecurrenciaTipo, TareaComentario } from "@/lib/types";

export async function crearProyecto(datos: {
  nombre: string;
  color?: string;
  descripcion?: string | null;
  area_id?: string | null;
}): Promise<Proyecto> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("proyectos")
    .insert({
      nombre: datos.nombre.trim(),
      color: datos.color ?? "#64748b",
      descripcion: datos.descripcion?.trim() ?? null,
      area_id: datos.area_id ?? null,
    })
    .select("id,nombre,color,descripcion,orden,archivado,area_id")
    .single();
  if (error || !data) throw new Error(`No se pudo crear el proyecto: ${error?.message}`);
  return data as Proyecto;
}

export async function actualizarProyecto(id: string, campos: Partial<Proyecto>): Promise<void> {
  const { error } = await createClient()
    .from("proyectos")
    .update(campos)
    .eq("id", id);
  if (error) throw new Error(`No se pudo actualizar: ${error.message}`);
}

export async function archivarProyecto(id: string, archivado = true): Promise<void> {
  await actualizarProyecto(id, { archivado });
}

/** Archiva en cascada: marca el proyecto como archivado Y arrastra a sus
 *  metas hijas y las tareas de esas metas al estado 'archivada'. El proyecto
 *  se puede desarchivar (archivarProyecto(id, false)) y NO se tocan las
 *  filas físicamente — todo se recupera. La cascada se hace en serie con
 *  un backoff de 50ms entre updates para no disparar auto-refresh del JWT
 *  de Supabase (mismo motivo que en /agente).
 *
 *  Devuelve el conteo de elementos afectados para que la UI pueda mostrarlo
 *  en el confirm previo. */
export async function archivarProyectoEnCascada(
  id: string,
  archivado: boolean,
): Promise<{ metas: number; tareas: number; krs: number }> {
  const supabase = createClient();
  let metasActualizadas = 0;
  let tareasActualizadas = 0;
  let krsActualizados = 0;

  // 1) Metas hijas (migration 0024: metas.proyecto_id).
  const { data: metasHijas, error: errMetas } = await supabase
    .from("metas")
    .select("id,estado")
    .eq("proyecto_id", id);
  if (errMetas) throw new Error(`No se pudieron listar las metas: ${errMetas.message}`);

  const metaIds: string[] = [];
  for (const m of metasHijas ?? []) {
    const estado = (m as { estado: string }).estado;
    // Si estamos desarchivando, solo desarchivamos las que ya están archivadas.
    // Si estamos archivando, archivamos todas las que no estén ya en
    // 'completada' o 'archivada' — para no perder progreso.
    if (archivado) {
      if (estado !== "archivada" && estado !== "completada") {
        metaIds.push((m as { id: string }).id);
      }
    } else {
      if (estado === "archivada") {
        metaIds.push((m as { id: string }).id);
      }
    }
  }
  if (metaIds.length > 0) {
    const { error: errUpd } = await supabase
      .from("metas")
      .update({ estado: archivado ? "archivada" : "sin_empezar" })
      .in("id", metaIds);
    if (errUpd) throw new Error(`No se pudieron archivar las metas: ${errUpd.message}`);
    metasActualizadas = metaIds.length;
    await new Promise((r) => setTimeout(r, 50));
  }

  // 2) Tareas de esas metas (cualquier tarea con meta_id IN metaIds).
  if (metaIds.length > 0) {
    const { data: tareasMeta, error: errTareas } = await supabase
      .from("tareas")
      .select("id,estado")
      .in("meta_id", metaIds);
    if (errTareas) throw new Error(`No se pudieron listar las tareas: ${errTareas.message}`);
    const tareaIds: string[] = [];
    for (const t of tareasMeta ?? []) {
      const estado = (t as { estado: string }).estado;
      if (archivado) {
        if (estado !== "hecha" && estado !== "archivada") {
          tareaIds.push((t as { id: string }).id);
        }
      } else {
        if (estado === "archivada") {
          tareaIds.push((t as { id: string }).id);
        }
      }
    }
    if (tareaIds.length > 0) {
      const { error: errUpdT } = await supabase
        .from("tareas")
        .update({ estado: archivado ? "archivada" : "pendiente" })
        .in("id", tareaIds);
      if (errUpdT) throw new Error(`No se pudieron archivar las tareas: ${errUpdT.message}`);
      tareasActualizadas = tareaIds.length;
      await new Promise((r) => setTimeout(r, 50));
    }
  }

  // 3) Tareas asignadas directamente al proyecto (sin meta_id) — algunas
  //    tareas se asignan solo por proyecto_id.
  const { data: tareasProyecto, error: errTP } = await supabase
    .from("tareas")
    .select("id,estado")
    .eq("proyecto_id", id)
    .is("meta_id", null);
  if (errTP) throw new Error(`No se pudieron listar las tareas del proyecto: ${errTP.message}`);
  const tIds2: string[] = [];
  for (const t of tareasProyecto ?? []) {
    const estado = (t as { estado: string }).estado;
    if (archivado) {
      if (estado !== "hecha" && estado !== "archivada") tIds2.push((t as { id: string }).id);
    } else {
      if (estado === "archivada") tIds2.push((t as { id: string }).id);
    }
  }
  if (tIds2.length > 0) {
    const { error: errUpdT2 } = await supabase
      .from("tareas")
      .update({ estado: archivado ? "archivada" : "pendiente" })
      .in("id", tIds2);
    if (errUpdT2) throw new Error(`No se pudieron archivar las tareas del proyecto: ${errUpdT2.message}`);
    tareasActualizadas += tIds2.length;
  }

  // 4) KRs (resultados_periodo) de las metas — archivamos solo si archivado
  //    (los KRs no tienen estado archivable, los dejamos 'pendiente'; pero
  //    las metas archivadas no se usan en el planificador diario).
  if (archivado && metaIds.length > 0) {
    const { error: errKR } = await supabase
      .from("resultados_periodo")
      .update({ estado: "pendiente" })
      .in("meta_id", metaIds);
    if (errKR) {
      console.warn("[archivarProyectoEnCascada] KRs no actualizados:", errKR.message);
    } else {
      krsActualizados = metaIds.length;
    }
  }

  // 5) El proyecto en sí.
  await actualizarProyecto(id, { archivado });

  return { metas: metasActualizadas, tareas: tareasActualizadas, krs: krsActualizados };
}

// ============================================================================
// Escenarios de proyecto — migration 0029
// ============================================================================

/** Añade un hecho a la cronología del proyecto (append-only). */
export async function crearEventoProyecto(datos: {
  proyecto_id: string;
  tipo: ProyectoEvento["tipo"];
  texto: string;
  ocurrido_en: string;
}): Promise<ProyectoEvento> {
  const { data, error } = await createClient()
    .from("proyecto_eventos")
    .insert({
      proyecto_id: datos.proyecto_id,
      tipo: datos.tipo,
      texto: datos.texto.trim(),
      ocurrido_en: datos.ocurrido_en,
    })
    .select("id,proyecto_id,tipo,texto,ocurrido_en,created_at")
    .single();
  if (error || !data) throw new Error(`No se pudo guardar el evento: ${error?.message}`);
  return data as ProyectoEvento;
}

/** Borra un evento de la cronología. */
export async function eliminarEventoProyecto(id: string): Promise<void> {
  const { error } = await createClient()
    .from("proyecto_eventos")
    .delete()
    .eq("id", id);
  if (error) throw new Error(`No se pudo borrar el evento: ${error.message}`);
}

/** Guarda un análisis de escenarios (histórico). La UI no lo borra:
 *  el valor está en ver cómo cambia la lectura con los nuevos hechos. */
export async function guardarAnalisisProyecto(datos: {
  proyecto_id: string;
  situacion: string | null;
  hipotesis: ProyectoAnalisis["hipotesis"];
  modelo: string | null;
}): Promise<ProyectoAnalisis> {
  const { data, error } = await createClient()
    .from("proyecto_analisis")
    .insert({
      proyecto_id: datos.proyecto_id,
      situacion: datos.situacion,
      hipotesis: datos.hipotesis,
      modelo: datos.modelo,
    })
    .select("id,proyecto_id,generado_en,situacion,hipotesis,modelo,created_at")
    .single();
  if (error || !data) throw new Error(`No se pudo guardar el análisis: ${error?.message}`);
  return data as ProyectoAnalisis;
}

export async function eliminarProyecto(id: string): Promise<void> {
  const { error } = await createClient().from("proyectos").delete().eq("id", id);
  if (error) throw new Error(`No se pudo eliminar: ${error.message}`);
}

// ============================================================================
// Áreas — CRUD (migration 0001)
// ============================================================================
// La tabla `areas` ya tiene `owner_id = auth.uid()` por defecto y la
// política RLS `own_insert/own_update/own_delete` está activa (migration
// 0001), así que no necesitamos pasar `owner_id` en los inserts: lo
// rellena el propio Postgres. `ON DELETE SET NULL` en las FKs hace que
// proyectos/metas/tareas con esta área pasen a `area_id=null` (huérfanos)
// si se elimina el área — NO se borra nada del árbol.

export async function crearArea(datos: {
  nombre: string;
  color?: string;
  orden?: number;
}): Promise<Area> {
  const supabase = createClient();
  // Si no nos pasan `orden`, lo colocamos al final (max(orden)+1).
  let orden = datos.orden;
  if (orden == null) {
    const { data: existing } = await supabase
      .from("areas")
      .select("orden")
      .order("orden", { ascending: false })
      .limit(1);
    const maxOrden = (existing?.[0]?.orden as number | undefined) ?? -1;
    orden = maxOrden + 1;
  }
  const { data, error } = await supabase
    .from("areas")
    .insert({
      nombre: datos.nombre.trim(),
      color: datos.color ?? "#64748b",
      orden,
    })
    .select("id,nombre,color,orden")
    .single();
  if (error || !data) throw new Error(`No se pudo crear el área: ${error?.message}`);
  return data as Area;
}

export async function actualizarArea(id: string, campos: Partial<Omit<Area, "id">>): Promise<void> {
  const { error } = await createClient()
    .from("areas")
    .update(campos)
    .eq("id", id);
  if (error) throw new Error(`No se pudo actualizar el área: ${error.message}`);
}

export async function eliminarArea(id: string): Promise<void> {
  const { error } = await createClient().from("areas").delete().eq("id", id);
  if (error) throw new Error(`No se pudo eliminar el área: ${error.message}`);
}

// ============================================================================
// Comentarios — migration 0012
// ============================================================================
/** Extrae @tags del cuerpo (lowercase, sin @, sin duplicados). */
function extraerTags(cuerpo: string): string[] {
  const matches = cuerpo.match(/@([\p{L}\p{N}_-]+)/gu) ?? [];
  return Array.from(new Set(matches.map((m) => m.slice(1).toLowerCase())));
}

export async function crearComentario(datos: {
  tarea_id: string;
  cuerpo: string;
}): Promise<TareaComentario> {
  const cuerpo = datos.cuerpo.trim();
  if (!cuerpo) throw new Error("El comentario no puede estar vacío");
  const tags = extraerTags(cuerpo);
  const supabase = createClient();
  const { data, error } = await supabase
    .from("tarea_comentarios")
    .insert({ tarea_id: datos.tarea_id, cuerpo, tags })
    .select("id,tarea_id,cuerpo,tags,created_at")
    .single();
  if (error || !data) throw new Error(`No se pudo guardar el comentario: ${error?.message}`);
  return data as TareaComentario;
}

export async function eliminarComentario(id: string): Promise<void> {
  const { error } = await createClient()
    .from("tarea_comentarios")
    .delete()
    .eq("id", id);
  if (error) throw new Error(`No se pudo eliminar: ${error.message}`);
}

// ============================================================================
// Recurrencia — migration 0012
// ============================================================================
export interface Recurrencia {
  tipo: RecurrenciaTipo;
  dias_semana?: number[] | null;
  dia_mes?: number | null;
}

/** Calcula la siguiente fecha en la que debe aparecer la tarea, dado el patrón
 *  y una fecha de referencia. Devuelve null si no toca generar.
 *
 *  Reglas:
 *   - 'diaria'  → +1 día desde la fecha de referencia.
 *   - 'semanal' → próximo día de la semana que esté en `dias_semana` (>= referencia).
 *   - 'mensual' → próximo `dia_mes` del mes de referencia o el siguiente.
 *
 *  issue #22: la fecha de referencia es la fecha de la tarea (deadline o
 *  recurrencia_ultima_generada) y no la fecha en que se marca como hecha.
 */
function siguienteFechaRecurrencia(
  referencia: Date,
  rec: Recurrencia,
): string | null {
  // localYMD, no toISOString(): `referencia` es un Date en hora LOCAL.
  // Con toISOString() la siguiente instancia de una tarea recurrente se
  // guardaba con el día anterior en zonas UTC+.
  const iso = (d: Date) => localYMD(d);
  if (rec.tipo === "diaria") {
    const next = new Date(referencia);
    next.setDate(next.getDate() + 1);
    return iso(next);
  }
  if (rec.tipo === "semanal" && rec.dias_semana && rec.dias_semana.length > 0) {
    // Busca el próximo día de la semana (0=Dom..6=Sáb) en los próximos 7 días
    for (let offset = 1; offset <= 7; offset++) {
      const d = new Date(referencia);
      d.setDate(d.getDate() + offset);
      if (rec.dias_semana.includes(d.getDay())) return iso(d);
    }
    return null;
  }
  if (rec.tipo === "mensual" && rec.dia_mes && rec.dia_mes >= 1 && rec.dia_mes <= 28) {
    const target = new Date(referencia.getFullYear(), referencia.getMonth(), rec.dia_mes);
    if (target <= referencia) target.setMonth(target.getMonth() + 1);
    return iso(target);
  }
  return null;
}

/** Resultado de intentar clonar una tarea recurrente. */
export interface ClonacionResultado {
  ok: boolean;
  nuevaTareaId?: string;
  error?: string;
}

/** Si la tarea es recurrente, clona una nueva instancia con la siguiente fecha.
 *  Si NO es recurrente, devuelve { ok: true, nuevaTareaId: undefined }.
 *  Si la clonación falla, devuelve { ok: false, error: string }.
 *
 *  issue #21: devuelve resultado explícito para que el llamador pueda mostrar
 *  un aviso al usuario en lugar de fallar silenciosamente. */
export async function intentarClonarRecurrente(tareaId: string): Promise<ClonacionResultado> {
  const supabase = createClient();
  const { data: t, error } = await supabase
    .from("tareas")
    .select("id, recurrencia_tipo, recurrencia_dias_semana, recurrencia_dia_mes, recurrencia_ultima_generada, deadline")
    .eq("id", tareaId)
    .maybeSingle();
  if (error) return { ok: false, error: `Error leyendo tarea: ${error.message}` };
  if (!t) return { ok: false, error: "Tarea no encontrada" };
  const tipo = (t as { recurrencia_tipo: RecurrenciaTipo }).recurrencia_tipo;
  if (!tipo) return { ok: true };

  const rec: Recurrencia = {
    tipo,
    dias_semana: (t as { recurrencia_dias_semana: number[] | null }).recurrencia_dias_semana,
    dia_mes: (t as { recurrencia_dia_mes: number | null }).recurrencia_dia_mes,
  };
  // issue #22: anclar en la fecha de la tarea (deadline o recurrencia_ultima_generada)
  // y no en el momento en que se marca como hecha.
  const deadline = (t as { deadline: string | null }).deadline;
  const ultimaGen = (t as { recurrencia_ultima_generada: string | null }).recurrencia_ultima_generada;
  const referencia = ultimaGen ? new Date(ultimaGen) : (deadline ? parseDate(deadline) : new Date());
  const nuevaFecha = siguienteFechaRecurrencia(referencia, rec);
  if (!nuevaFecha) return { ok: true };

  const { data: nuevaId, error: err2 } = await supabase.rpc("clone_recurring_task", {
    p_tarea_id: tareaId,
    p_nueva_fecha: nuevaFecha,
  });
  if (err2) return { ok: false, error: `Error clonando tarea recurrente: ${err2.message}` };
  return { ok: true, nuevaTareaId: (nuevaId as string) ?? undefined };
}

/** Actualiza los campos de recurrencia de una tarea (o la quita si tipo=null). */
export async function setRecurrencia(
  tareaId: string,
  rec: Recurrencia,
): Promise<void> {
  const update: Record<string, unknown> = {
    recurrencia_tipo: rec.tipo,
  };
  if (rec.tipo === "semanal") {
    update.recurrencia_dias_semana = rec.dias_semana ?? [];
    update.recurrencia_dia_mes = null;
  } else if (rec.tipo === "mensual") {
    update.recurrencia_dia_mes = rec.dia_mes ?? 1;
    update.recurrencia_dias_semana = null;
  } else if (rec.tipo === "diaria") {
    update.recurrencia_dias_semana = null;
    update.recurrencia_dia_mes = null;
  } else {
    update.recurrencia_dias_semana = null;
    update.recurrencia_dia_mes = null;
    update.recurrencia_ultima_generada = null;
  }
  const { error } = await createClient().from("tareas").update(update).eq("id", tareaId);
  if (error) throw new Error(`No se pudo guardar la recurrencia: ${error.message}`);
}

// ============================================================================
// Estatus diario — migration 0013
// ============================================================================

/** Datos del formulario de estatus (sin id/created_at/updated_at/comidas). */
export type EstatusInput = Omit<EstatusDiario, "id" | "created_at" | "updated_at"> & {
  /** Comidas a reemplazar (si se pasan, se borra y reinserta). */
  comidas?: ComidaInput[];
};

/** Inserta o actualiza (UPSERT por owner_id+fecha) una entrada de estatus.
 *  Si se pasan `comidas`, reemplaza la lista completa.
 *  Devuelve la fila resultante con su id y comidas anidadas. */
export async function upsertEstatus(
  fecha: string,
  datos: EstatusInput,
): Promise<EstatusConComidas> {
  const supabase = createClient();

  // 1) Separa comidas del resto (las comidas van en tabla aparte)
  const { comidas: _comidas, ...cabecera } = datos;
  void _comidas;

  // 2) Prepara la fila para upsert. NO pasamos owner_id: la RLS
  //    (default auth.uid()) lo asigna automáticamente al insertar.
  const fila: Record<string, unknown> = { fecha };
  for (const [k, v] of Object.entries(cabecera)) {
    if (k === "fecha" || k === "comidas") continue;
    if (v === undefined) continue; // omite undefineds
    fila[k] = v;
  }

  const { data: upserted, error } = await supabase
    .from("estatus_diarios")
    .upsert(fila, { onConflict: "owner_id,fecha" })
    .select("id")
    .single();
  if (error) {
    console.error("[upsertEstatus] Supabase error:", error);
    throw new Error(`No se pudo guardar el estatus: ${error.message}`);
  }
  if (!upserted) {
    throw new Error("No se pudo guardar el estatus — la base de datos no devolvió confirmación.");
  }
  const estatusId = upserted.id as string;

  // 3) Reemplaza comidas si se pasaron
  if (datos.comidas !== undefined) {
    await reemplazarComidasEstatus(estatusId, datos.comidas);
  }

  // 4) Devuelve la fila persistida con sus comidas
  const { fetchEstatusPorId } = await import("@/lib/queries");
  const result = await fetchEstatusPorId(estatusId);
  if (!result) throw new Error("Estatus guardado pero no se pudo recargar.");
  return result;
}

/** Borra todas las comidas de un estatus y reinserta las nuevas (ordenadas). */
export async function reemplazarComidasEstatus(
  estatusId: string,
  comidas: ComidaInput[],
): Promise<void> {
  const supabase = createClient();
  const { error: delErr } = await supabase
    .from("estatus_comidas")
    .delete()
    .eq("estatus_id", estatusId);
  if (delErr) {
    console.warn("[reemplazarComidasEstatus] borrando:", delErr);
  }
  const limpias = comidas
    .map((c) => ({
      estatus_id: estatusId,
      hora: c.hora && c.hora.length > 0 ? c.hora : null,
      descripcion: c.descripcion.trim(),
      orden: 0,
    }))
    .filter((c) => c.descripcion.length > 0);
  limpias.forEach((c, i) => {
    c.orden = i;
  });
  if (limpias.length === 0) return;
  const { error: insErr } = await supabase.from("estatus_comidas").insert(limpias);
  if (insErr) {
    console.error("[reemplazarComidasEstatus] insertando:", insErr);
    throw new Error(`No se pudieron guardar las comidas: ${insErr.message}`);
  }
}

/** Elimina un estatus completo (cascada a sus comidas). */
export async function eliminarEstatus(id: string): Promise<void> {
  const { error } = await createClient().from("estatus_diarios").delete().eq("id", id);
  if (error) throw new Error(`No se pudo eliminar el estatus: ${error.message}`);
}

/** Actualiza SOLO la reflexión narrativa del agente (campo reflexion_agente). */
export async function setReflexionAgente(
  id: string,
  reflexion: string | null,
): Promise<void> {
  const { error } = await createClient()
    .from("estatus_diarios")
    .update({ reflexion_agente: reflexion })
    .eq("id", id);
  if (error) throw new Error(`No se pudo guardar la reflexión: ${error.message}`);
}

/** Marca los 9 hábitos de golpe (atajo usado por el toggle grid). */
export async function setHabitos(
  estatusId: string,
  habitos: {
    qigong: HabitoEstado | null;
    caminar: HabitoEstado | null;
    ducha: HabitoEstado | null;
    meditacion: HabitoEstado | null;
    desayuno: HabitoEstado | null;
    vaciado_mental: HabitoEstado | null;
    comida_siesta: HabitoEstado | null;
    estatus: HabitoEstado | null;
    tres_cosas_buenas: HabitoEstado | null;
  },
): Promise<void> {
  const { error } = await createClient()
    .from("estatus_diarios")
    .update({
      habito_qigong: habitos.qigong,
      habito_caminar: habitos.caminar,
      habito_ducha: habitos.ducha,
      habito_meditacion: habitos.meditacion,
      habito_desayuno: habitos.desayuno,
      habito_vaciado_mental: habitos.vaciado_mental,
      habito_comida_siesta: habitos.comida_siesta,
      habito_estatus: habitos.estatus,
      habito_3_cosas_buenas: habitos.tres_cosas_buenas,
    })
    .eq("id", estatusId);
  if (error) throw new Error(`No se pudieron guardar los hábitos: ${error.message}`);
}

// ============================================================================
// Plan trimestral (migration 0015)
// CRUD de metas (que hasta ahora solo se creaban desde el ETL) +
// CRUD de resultados_periodo + asignación tarea↔resultado.
// ============================================================================

/** Crea una meta. La tabla `metas` ya existe desde 0001, pero no había
 *  flujo en la app para crearlas. Esta función es el camino "oficial"
 *  desde la UI; el ETL sigue funcionando como siempre. */
export async function crearMeta(datos: {
  titulo: string;
  descripcion?: string | null;
  estado?: Meta["estado"];
  prioridad?: Meta["prioridad"];
  area_id?: string | null;
  codigo?: string | null;
  plazo?: string | null;
  ambito?: Meta["ambito"];
  tags?: string[];
  proyecto_id?: string | null;
  fecha_objetivo?: string | null;
  contexto?: string | null;
  situacion_actual?: string | null;
  /** Migration 0025: fecha en que David puede empezar la meta. */
  fecha_inicio_meta?: string | null;
  /** Migration 0025: ¿la fecha objetivo es dura y no se mueve? */
  fecha_fin_bloqueada?: boolean;
}): Promise<Meta> {
  const { data, error } = await createClient()
    .from("metas")
    .insert({
      titulo: datos.titulo.trim(),
      descripcion: datos.descripcion?.trim() ?? null,
      estado: datos.estado ?? "sin_empezar",
      prioridad: datos.prioridad ?? "media",
      area_id: datos.area_id ?? null,
      codigo: datos.codigo?.trim() || null,
      plazo: datos.plazo?.trim() || null,
      ambito: datos.ambito ?? null,
      tags: datos.tags ?? [],
      proyecto_id: datos.proyecto_id ?? null,
      fecha_objetivo: datos.fecha_objetivo ?? null,
      contexto: datos.contexto?.trim() || null,
      situacion_actual: datos.situacion_actual?.trim() || null,
      fecha_inicio_meta: datos.fecha_inicio_meta ?? null,
      fecha_fin_bloqueada: datos.fecha_fin_bloqueada ?? false,
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(`No se pudo crear la meta: ${error?.message}`);
  return data as Meta;
}

export async function actualizarMeta(
  id: string,
  campos: Partial<Pick<Meta,
    "titulo" | "descripcion" | "estado" | "prioridad" | "area_id" | "plazo" | "ambito" | "tags"
    | "proyecto_id" | "fecha_objetivo" | "contexto" | "situacion_actual"
    | "fecha_inicio_meta" | "fecha_fin_bloqueada"
  >>,
): Promise<void> {
  const { error } = await createClient()
    .from("metas")
    .update(campos)
    .eq("id", id);
  if (error) throw new Error(`No se pudo actualizar la meta: ${error.message}`);
}

/** Marca/desmarca una meta como WIG (Wildly Important Goal).
 *  Llamada a la RPC `toggle_meta_wig` que respeta el límite de 3.
 *  Devuelve `true` si se aplicó, `false` si ya había 3 WIGs. */
export async function marcarWig(metaId: string, esWig: boolean): Promise<boolean> {
  const { data, error } = await createClient().rpc("toggle_meta_wig", {
    p_meta_id: metaId,
    p_es_wig: esWig,
  });
  if (error) throw new Error(`No se pudo actualizar el WIG: ${error.message}`);
  return data === true;
}

/** Marca/desmarca una tarea como WIG (Wildly Important Goal — capa de ejecución).
 *  Cap independiente de los WIGs de metas: máx 3 WIG-tareas.
 *  Devuelve `true` si se aplicó, `false` si ya había 3 WIG-tareas. */
export async function marcarTareaWig(tareaId: string, esWig: boolean): Promise<boolean> {
  const { data, error } = await createClient().rpc("toggle_tarea_wig", {
    p_tarea_id: tareaId,
    p_es_wig: esWig,
  });
  if (error) throw new Error(`No se pudo actualizar el WIG: ${error.message}`);
  return data === true;
}

/** Marca/desmarca un KR como WIG (Wildly Important Goal — capa de resultado).
 *  Cap independiente: máx 3 WIG-KRs por owner (ni metas ni tareas).
 *  Llamada a la RPC `toggle_kr_wig` (migration 0038), que es la misma
 *  regla que `toggle_meta_wig` y `toggle_tarea_wig`.
 *  Devuelve `true` si se aplicó, `false` si ya había 3 WIG-KRs. */
export async function marcarKrWig(krId: string, esWig: boolean): Promise<boolean> {
  const { data, error } = await createClient().rpc("toggle_kr_wig", {
    p_kr_id: krId,
    p_es_wig: esWig,
  });
  if (error) {
    // Issue #54: si la RPC no existe (migration 0038 sin aplicar), el
    // mensaje técnico de PostgREST no le dice nada a nadie: se dice QUÉ
    // falta y qué hacer.
    if (esEsquemaAusente(error)) {
      throw new Error(AVISO_MIGRACION_0038);
    }
    throw new Error(`No se pudo actualizar el WIG: ${error.message}`);
  }
  return data === true;
}

/** Marca/desmarca un KR como FOCO DE LA SEMANA (migration 0033).
 *
 *  Capa intermedia entre los WIGs de metas (ciclo) y las tareas (día).
 *  El cap de 3 es POR SEMANA y lo aplica la RPC `toggle_kr_foco_semanal`,
 *  que además aplica la REGLA DE CONTENCIÓN: el KR solo puede entrar si
 *  alguno de sus periodos contiene la semana actual.
 *
 *  Devuelve `true` si se aplicó, `false` si ya había 3 KRs en foco esta
 *  semana o si el KR está fuera de ventana. */
export async function marcarKrFocoSemanal(
  krId: string,
  anio: number,
  semana_iso: number,
  esFoco: boolean,
): Promise<boolean> {
  const { data, error } = await createClient().rpc("toggle_kr_foco_semanal", {
    p_kr_id: krId,
    p_anio: anio,
    p_semana_iso: semana_iso,
    p_es_wig: esFoco,
  });
  if (error) throw new Error(`No se pudo actualizar el foco semanal: ${error.message}`);
  return data === true;
}

export async function archivarMeta(id: string, archivada = true): Promise<void> {
  await actualizarMeta(id, {
    estado: archivada ? "archivada" : "sin_empezar",
  });
}

/** Elimina una meta físicamente. Lo que ocurre con las filas que la apuntan
 *  lo definen las FKs reales del schema (verificadas contra las migraciones,
 *  NO copiar de aquí sin comprobar `information_schema`):
 *    - resultados_periodo (KRs) → `references public.metas(id) on delete
 *      cascade` (0015:73) → se BORRAN junto con la meta.
 *    - tareas.meta_id → ON DELETE SET NULL (0001) → las tareas NO se borran,
 *      solo se desvinculan; siguen vivas en /tareas sin asignar.
 *    - tareas.resultado_periodo_id → ON DELETE SET NULL → quedan sin KR.
 *    - tarea_comentarios con meta_id → ON DELETE CASCADE.
 *  Por eso el confirm previo en la UI avisa del conteo esperado antes de
 *  borrar: para que el usuario no se lleve sorpresas.
 *
 *  NOTA (migration 0030): antes esta lista mencionaba `hitos` y `okrs`, que
 *  se eliminaron por estar muertas. `key_results` y `planes_semanales` también. */
export async function eliminarMeta(id: string): Promise<void> {
  const { error } = await createClient().from("metas").delete().eq("id", id);
  if (error) throw new Error(`No se pudo eliminar la meta: ${error.message}`);
}

/** Asegura que existen los 4 trimestres del año (idempotente) llamando
 *  a la RPC `ensure_periodos_anio`. Devuelve la lista completa. */
export async function ensurePeriodosAnio(anio: number): Promise<Periodo[]> {
  const { data, error } = await createClient().rpc("ensure_periodos_anio", {
    p_anio: anio,
  });
  if (error) throw new Error(`No se pudieron crear los periodos: ${error.message}`);
  return (data ?? []) as Periodo[];
}

/** Migration 0025: crea idempotentemente los periodos mensuales
 *  (`tipo='mes'`) que falten en `[p_mes_inicio, p_mes_fin]` y devuelve
 *  esa lista. La RPC está en `supabase/migrations/0025_*`. */
export async function ensurePeriodosMeses(
  anio: number,
  mes_inicio: number,
  mes_fin: number,
): Promise<Periodo[]> {
  const { data, error } = await createClient().rpc("ensure_periodos_meses", {
    p_anio: anio,
    p_mes_inicio: mes_inicio,
    p_mes_fin: mes_fin,
  });
  if (error) {
    throw new Error(
      `No se pudieron crear los periodos mensuales: ${error.message}`,
    );
  }
  return (data ?? []) as Periodo[];
}

/** Crea un KR (= resultado_periodo) en una meta y lo asigna a uno o
 *  varios periodos. Migration 0028: el KR es independiente del periodo;
 *  la asignación a 1..N periodos se hace en la tabla puente `kr_periodos`.
 *
 *  - periodo_id: compat — si se pasa solo este, equivale a
 *    `periodo_ids: [periodo_id]`.
 *  - periodo_ids: lista de periodos (puede ser 1..N). Si se omite, se
 *    usa `periodo_id` (compat). Si ambos están vacíos, el KR queda
 *    HUÉRFANO (sin periodo) y se mostrará como "sin trimestre" en UI
 *    hasta que el usuario lo asigne.
 *
 *  Ponytail: NO usa transacción explícita. Si falla la creación del KR
 *  o las inserciones en `kr_periodos`, se lanza error y el caller sabe
 *  qué pasó. Las dos operaciones son idempotentes por separado (insertar
 *  un KR con el mismo título puede fallar por UNIQUE si lo decides; las
 *  filas en `kr_periodos` son `on conflict do nothing`).
 */
export async function crearResultadoPeriodo(datos: {
  meta_id: string;
  /** Compat: 1 periodo. Migration 0028. */
  periodo_id?: string | null;
  /** Migration 0028: lista de 1..N periodos. Si se omite, se usa
   *  `periodo_id` (compat). */
  periodo_ids?: string[] | null;
  titulo: string;
  descripcion?: string | null;
  metrica?: string | null;
  valor_objetivo?: number | null;
  unidad?: string | null;
  peso?: number;
  estado?: ResultadoPeriodo["estado"];
}): Promise<ResultadoPeriodo> {
  const supabase = createClient();
  // Inserta el KR (sin periodo_id — la columna ya no existe).
  const { data, error } = await supabase
    .from("resultados_periodo")
    .insert({
      meta_id: datos.meta_id,
      titulo: datos.titulo.trim(),
      descripcion: datos.descripcion?.trim() || null,
      metrica: datos.metrica?.trim() || null,
      valor_objetivo: datos.valor_objetivo ?? null,
      unidad: datos.unidad?.trim() || null,
      peso: datos.peso ?? 1,
      estado: datos.estado ?? "pendiente",
    })
    .select(
      "id,meta_id,titulo,descripcion,metrica,valor_objetivo,valor_actual,unidad,estado,peso,orden",
    )
    .single();
  if (error || !data)
    throw new Error(
      `No se pudo crear el KR: ${error?.message ?? "sin datos"}`,
    );
  const kr = data as ResultadoPeriodo;

  // Resolver la lista final de periodos.
  const periodos: string[] = Array.from(
    new Set(
      [
        ...((datos.periodo_ids ?? []).filter((x): x is string => !!x)),
        ...(datos.periodo_id ? [datos.periodo_id] : []),
      ],
    ),
  );

  if (periodos.length > 0) {
    const filas = periodos.map((pid, idx) => ({
      kr_id: kr.id,
      periodo_id: pid,
      peso: datos.peso ?? 1,
      orden: idx,
    }));
    const { error: eKp } = await supabase
      .from("kr_periodos")
      .insert(filas);
    if (eKp) {
      // Rollback implícito: borramos el KR recién creado para no dejar
      // un KR huérfano si la asignación a periodos falla. La política
      // RLS permite delete.
      await supabase.from("resultados_periodo").delete().eq("id", kr.id);
      throw new Error(
        `No se pudo asignar el KR a sus periodos: ${eKp.message}`,
      );
    }
  }
  return kr;
}

/** Asigna un KR existente a uno o varios periodos (idempotente).
 *  Si la asignación (kr_id, periodo_id) ya existe, no hace nada.
 *  Si se omite un periodo que ya estaba, lo ELIMINA. */
export async function asignarKrAPeriodos(
  krId: string,
  periodoIds: string[],
): Promise<void> {
  const supabase = createClient();
  // 1) Eliminar asignaciones del KR que NO estén en periodoIds.
  const desired = new Set(periodoIds.filter((x): x is string => !!x));
  const { data: existentes, error: eSel } = await supabase
    .from("kr_periodos")
    .select("id,periodo_id")
    .eq("kr_id", krId);
  if (eSel) throw new Error(`No se pudo leer kr_periodos: ${eSel.message}`);
  const aBorrar = ((existentes ?? []) as Array<{ id: string; periodo_id: string }>)
    .filter((e) => !desired.has(e.periodo_id))
    .map((e) => e.id);
  if (aBorrar.length > 0) {
    const { error: eDel } = await supabase
      .from("kr_periodos")
      .delete()
      .in("id", aBorrar);
    if (eDel)
      throw new Error(`No se pudieron limpiar asignaciones: ${eDel.message}`);
  }
  // 2) Insertar las que faltan (idempotente por unique(kr_id, periodo_id)).
  const yaAsignados = new Set(
    ((existentes ?? []) as Array<{ periodo_id: string }>).map((e) => e.periodo_id),
  );
  const aInsertar = Array.from(desired)
    .filter((pid) => !yaAsignados.has(pid))
    .map((pid, idx) => ({ kr_id: krId, periodo_id: pid, orden: idx }));
  if (aInsertar.length > 0) {
    const { error: eIns } = await supabase
      .from("kr_periodos")
      .insert(aInsertar);
    if (eIns)
      throw new Error(`No se pudieron crear asignaciones: ${eIns.message}`);
  }
}

export async function actualizarResultadoPeriodo(
  id: string,
  campos: Partial<
    Pick<
      ResultadoPeriodo,
      | "titulo"
      | "descripcion"
      | "metrica"
      | "valor_objetivo"
      | "valor_actual"
      | "unidad"
      | "estado"
      | "peso"
      | "orden"
    >
  >,
): Promise<void> {
  const { error } = await createClient()
    .from("resultados_periodo")
    .update(campos)
    .eq("id", id);
  if (error) throw new Error(`No se pudo actualizar el resultado: ${error.message}`);
}

export async function eliminarResultadoPeriodo(id: string): Promise<void> {
  const { error } = await createClient()
    .from("resultados_periodo")
    .delete()
    .eq("id", id);
  if (error) throw new Error(`No se pudo eliminar el resultado: ${error.message}`);
}

/**
 * Asigna (o desasigna) una tarea a un resultado_periodo. Si el resultado
 * existe, se actualiza también `tareas.meta_id` para mantener ambas FK
 * sincronizadas (es el ÚNICO punto que toca `meta_id` desde la app).
 *
 * - resultadoId === null  → la tarea vuelve a la bandeja (meta_id=null,
 *                            resultado_periodo_id=null).
 * - resultadoId !== null  → la tarea se asigna al resultado; meta_id se
 *                            rellena con el meta_id del resultado.
 */
export async function asignarTareaResultado(
  tareaId: string,
  resultadoId: string | null,
): Promise<void> {
  const supabase = createClient();
  if (resultadoId === null) {
    const { error } = await supabase
      .from("tareas")
      .update({ resultado_periodo_id: null, meta_id: null })
      .eq("id", tareaId);
    if (error)
      throw new Error(`No se pudo desasignar la tarea: ${error.message}`);
    return;
  }
  // Lee el meta_id del resultado para sincronizar las dos FKs.
  const { data: r, error: eR } = await supabase
    .from("resultados_periodo")
    .select("meta_id")
    .eq("id", resultadoId)
    .maybeSingle();
  if (eR) throw new Error(`No se pudo leer el resultado: ${eR.message}`);
  if (!r) throw new Error("Resultado no encontrado");
  const { error } = await supabase
    .from("tareas")
    .update({
      resultado_periodo_id: resultadoId,
      meta_id: (r as { meta_id: string }).meta_id,
    })
    .eq("id", tareaId);
  if (error)
    throw new Error(`No se pudo asignar la tarea: ${error.message}`);
}

// ============================================================================
// RITUAL SEMANAL (migration 0043)
// ----------------------------------------------------------------------------
// Escrituras de la capa de datos del ritual. Ninguna de ellas "decide" por
// la persona: la BD no impone topes (issue #114); los topes los muestra la
// app.
// ============================================================================

/** Pausar / reanudar / archivar una meta. */
export async function actualizarEstadoMeta(
  id: string,
  estado: EstadoMeta,
): Promise<void> {
  const { error } = await createClient()
    .from("metas")
    .update({ estado })
    .eq("id", id);
  if (error) throw new Error(`No se pudo actualizar la meta: ${error.message}`);
}

/** Asignar (o quitar) la fase de una meta. */
export async function actualizarFaseMeta(
  id: string,
  fase: string | null,
): Promise<void> {
  const { error } = await createClient()
    .from("metas")
    .update({ fase })
    .eq("id", id);
  if (error) throw new Error(`No se pudo actualizar la fase: ${error.message}`);
}

/**
 * Escribe la SITUACIÓN de una meta (el "Status Meta").
 * Deja una fila en el historial y actualiza el valor actual + su fecha.
 */
export async function guardarSituacionMeta(
  metaId: string,
  situacion: string,
  origen: "manual" | "ia" | "wizard" = "manual",
): Promise<void> {
  const supabase = createClient();
  const texto = situacion.trim();
  if (!texto) throw new Error("La situación está vacía");
  const { error: eIns } = await supabase
    .from("meta_situaciones")
    .insert({ meta_id: metaId, situacion: texto, origen });
  if (eIns)
    throw new Error(`No se pudo guardar el historial: ${eIns.message}`);
  const { error: eUpd } = await supabase
    .from("metas")
    .update({
      situacion_actual: texto,
      situacion_actualizada_at: new Date().toISOString(),
    })
    .eq("id", metaId);
  if (eUpd) throw new Error(`No se pudo actualizar la situación: ${eUpd.message}`);
}

/** Ciclo de vida del proyecto en el ritual: vivo / pausado / muerto. */
export async function actualizarEstadoProyecto(
  id: string,
  estado: ProyectoEstado,
): Promise<void> {
  const { error } = await createClient()
    .from("proyectos")
    .update({ estado })
    .eq("id", id);
  if (error)
    throw new Error(`No se pudo actualizar el proyecto: ${error.message}`);
}

/**
 * Cambia el estado de una tarea.
 * La BD no impone topes (issue #114): el cupo de ~10 activas es
 * orientación y lo muestra la app, así que aquí no hay ningún error que
 * traducir.
 */
export async function setEstadoTarea(
  id: string,
  estado: EstadoTarea,
): Promise<void> {
  const { error } = await createClient()
    .from("tareas")
    .update({ estado })
    .eq("id", id);
  if (error) {
    throw new Error(`No se pudo actualizar la tarea: ${error.message}`);
  }
}

/** Guarda (o sobrescribe) la fila de la bitácora de una semana.
 *  `informe` es el documento de la semana (migration 0049): lo que se
 *  consulta en el historial y lo que se descarga en PDF. */
export async function guardarRitualSemanal(
  datos: BitacoraSemanal & { notas?: string | null; informe?: InformeRitual | null },
): Promise<void> {
  const b = normalizarBitacora(datos);
  const supabase = createClient();
  const fila: Record<string, unknown> = {
    anio: b.anio,
    semana_iso: b.semana_iso,
    metas_vivas: b.metas_vivas,
    wigs_meta: b.wigs_meta,
    krs_foco: b.krs_foco,
    metas_pausadas: b.metas_pausadas,
    tareas_activas: b.tareas_activas,
    notas: b.notas ?? null,
    informe: datos.informe ?? null,
    cerrado_en: new Date().toISOString(),
  };
  let { error } = await supabase
    .from("ritual_semanales")
    .upsert(fila, { onConflict: "owner_id,anio,semana_iso" });

  // La BD todavía no tiene la columna `informe` (migration 0049 sin
  // aplicar): la bitácora se guarda igualmente, sin el documento. La
  // semana NO se queda sin cerrar por culpa de una migración pendiente.
  if (error && esEsquemaAusente(error)) {
    delete fila.informe;
    ({ error } = await supabase
      .from("ritual_semanales")
      .upsert(fila, { onConflict: "owner_id,anio,semana_iso" }));
  }
  if (error)
    throw new Error(`No se pudo guardar la bitácora: ${error.message}`);
}

/**
 * Guarda SOLO el INFORME de una semana (migration 0049), sin tocar el resto
 * de la bitácora (metas_vivas, WIGs, cerrar…). Es lo que hace el wizard
 * mientras la semana está en curso: el informe se va guardando a medida que
 * se avanza, aunque todavía no se cierre.
 */
export async function guardarInformeSemanal(
  anio: number,
  semana_iso: number,
  informe: InformeRitual | null,
): Promise<void> {
  const supabase = createClient();
  const { data: existente, error: errSel } = await supabase
    .from("ritual_semanales")
    .select("id")
    .eq("anio", anio)
    .eq("semana_iso", semana_iso)
    .maybeSingle();
  if (errSel)
    throw new Error(`No se pudo leer la bitácora: ${errSel.message}`);

  if (existente) {
    const { error } = await supabase
      .from("ritual_semanales")
      .update({ informe })
      .eq("id", (existente as { id: string }).id);
    if (error) {
      if (esEsquemaAusente(error))
        throw new Error(
          "La base de datos todavía no tiene la columna `informe` (migration 0049): aplícala con `npm run db:push`.",
        );
      throw new Error(`No se pudo guardar el informe: ${error.message}`);
    }
    return;
  }

  const { error } = await supabase.from("ritual_semanales").insert({
    anio,
    semana_iso,
    informe,
  });
  if (error) {
    if (esEsquemaAusente(error))
      throw new Error(
        "La base de datos todavía no tiene la columna `informe` (migration 0049): aplícala con `npm run db:push`.",
      );
    throw new Error(`No se pudo guardar el informe: ${error.message}`);
  }
}

/**
 * GUARDA las 3 del día de un día concreto (migration 0045).
 *
 * Reemplaza por completo la selección de ese día: lo que no está en la
 * lista se queda fuera. El cap de 3 lo impone el trigger de la BD; aquí
 * solo se escribe lo que el usuario ha elegido.
 */
export async function guardarTresDelDia(
  payload: {
    anio: number;
    semana_iso: number;
    dia_semana: number;
    /** La fecha concreta del día (YYYY-MM-DD). */
    fecha: string;
    /** Ids de las tareas, en orden (máx 3). */
    tarea_ids: string[];
  },
  supabase: ReturnType<typeof createClient> = createClient(),
): Promise<void> {
  const ids = payload.tarea_ids.filter(Boolean).slice(0, 3);

  const { error: errDel } = await supabase
    .from("ritual_tareas_dia")
    .delete()
    .eq("anio", payload.anio)
    .eq("semana_iso", payload.semana_iso)
    .eq("dia_semana", payload.dia_semana);
  if (errDel)
    throw new Error(`No se pudo limpiar el día: ${errDel.message}`);

  if (ids.length === 0) return;

  const filas = ids.map((tarea_id, i) => ({
    anio: payload.anio,
    semana_iso: payload.semana_iso,
    dia_semana: payload.dia_semana,
    orden: i + 1,
    tarea_id,
    fecha: payload.fecha,
  }));
  const { error } = await supabase.from("ritual_tareas_dia").insert(filas);
  if (error) throw new Error(`No se pudieron guardar las 3 del día: ${error.message}`);
}

/** Guarda una lista configurable (p.ej. el catálogo de fases de meta). */
export async function guardarConfigLista(
  clave: string,
  valores: string[],
): Promise<void> {
  const supabase = createClient();
  const limpio = normalizarFases(valores);
  const { data: existente } = await supabase
    .from("config_listas")
    .select("id")
    .eq("clave", clave)
    .maybeSingle();
  if (existente) {
    const { error } = await supabase
      .from("config_listas")
      .update({ valores: limpio })
      .eq("id", (existente as { id: string }).id);
    if (error) throw new Error(`No se pudo guardar la lista: ${error.message}`);
    return;
  }
  const { error } = await supabase
    .from("config_listas")
    .insert({ clave, valores: limpio });
  if (error) throw new Error(`No se pudo guardar la lista: ${error.message}`);
}

/**
 * Fija las WIGs de meta de una semana (máx 3, en orden 1-3).
 *
 * No usa la RPC `toggle_meta_wig` porque el ritual quiere dejar EXACTAMENTE
 * las 3 que ha elegido la persona, en un orden: primero se quitan las WIGs
 * actuales y luego se asignan las nuevas con su posición. El cap de 3 lo
 * sigue imponiendo el índice único parcial (migration 0018).
 */
export async function guardarWigsMeta(
  ids: string[],
  supabase: ReturnType<typeof createClient> = createClient(),
): Promise<void> {
  const unicas = [...new Set(ids.filter(Boolean))].slice(0, 3);
  const { error: eClear } = await supabase
    .from("metas")
    .update({ es_wig: false, wig_orden: null })
    .eq("es_wig", true);
  if (eClear) throw new Error(`No se pudieron quitar las WIGs: ${eClear.message}`);
  for (let i = 0; i < unicas.length; i++) {
    const { error } = await supabase
      .from("metas")
      .update({ es_wig: true, wig_orden: i + 1 })
      .eq("id", unicas[i]);
    if (error)
      throw new Error(`No se pudo marcar la WIG: ${error.message}`);
  }
}

// ============================================================================
// ORDEN DE EJECUCIÓN (migration 0047 · issue #105)
// ----------------------------------------------------------------------------
// El orden en que se ejecuta el trabajo es MANUAL, en los tres niveles:
//   proyecto ──▶ meta (`metas.orden_ejecucion`)
//                   └──▶ KR (`resultados_periodo.orden`)
//                          └──▶ tarea (`tareas.orden_ejecucion`)
//
// Estas funciones persisten una lista de ids YA ORDENADA: la posición en el
// array es la posición de ejecución (1..N). Se actualizan fila a fila (son
// pocas: las metas de un proyecto, los KRs de una meta, las tareas de un
// KR), así que no hace falta ninguna RPC nueva.
//
// Idempotente: aplicar el mismo array dos veces deja el mismo resultado.
// ============================================================================

/** Guarda el orden de las metas de un proyecto. `idsEnOrden` es la lista de
 *  ids de las metas YA en el orden que quiere la persona.
 *  Devuelve el número de metas actualizadas. */
export async function reordenarMetasDeProyecto(
  idsEnOrden: string[],
): Promise<number> {
  const ids = idsEnOrden.filter(Boolean);
  if (ids.length === 0) return 0;
  const supabase = createClient();
  const resultados = await Promise.allSettled(
    ids.map(async (id, i) => {
      const { error } = await supabase
        .from("metas")
        .update({ orden_ejecucion: i + 1 })
        .eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    }),
  );
  const fallidas = resultados.filter((r) => r.status === "rejected");
  if (fallidas.length > 0) {
    const detalle = fallidas
      .map((f) => (f.reason instanceof Error ? f.reason.message : String(f.reason)))
      .join("; ");
    throw new Error(`No se pudo guardar el orden de las metas: ${detalle}`);
  }
  return ids.length;
}

/** Guarda el orden de los KRs de una meta (`resultados_periodo.orden`). */
export async function reordenarKrsDeMeta(idsEnOrden: string[]): Promise<number> {
  const ids = idsEnOrden.filter(Boolean);
  if (ids.length === 0) return 0;
  const supabase = createClient();
  const resultados = await Promise.allSettled(
    ids.map(async (id, i) => {
      const { error } = await supabase
        .from("resultados_periodo")
        .update({ orden: i + 1 })
        .eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    }),
  );
  const fallidas = resultados.filter((r) => r.status === "rejected");
  if (fallidas.length > 0) {
    const detalle = fallidas
      .map((f) => (f.reason instanceof Error ? f.reason.message : String(f.reason)))
      .join("; ");
    throw new Error(`No se pudo guardar el orden de los KRs: ${detalle}`);
  }
  return ids.length;
}

/** Guarda el orden de las tareas de un KR (`tareas.orden_ejecucion`). */
export async function reordenarTareasDeKr(idsEnOrden: string[]): Promise<number> {
  const ids = idsEnOrden.filter(Boolean);
  if (ids.length === 0) return 0;
  const supabase = createClient();
  const resultados = await Promise.allSettled(
    ids.map(async (id, i) => {
      const { error } = await supabase
        .from("tareas")
        .update({ orden_ejecucion: i + 1 })
        .eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    }),
  );
  const fallidas = resultados.filter((r) => r.status === "rejected");
  if (fallidas.length > 0) {
    const detalle = fallidas
      .map((f) => (f.reason instanceof Error ? f.reason.message : String(f.reason)))
      .join("; ");
    throw new Error(`No se pudo guardar el orden de las tareas: ${detalle}`);
  }
  return ids.length;
}

// ============================================================================
// PREPARACIÓN NOCTURNA (issue #120 / #132)
// ============================================================================
/**
 * Marca un paso de la preparación como hecho / pendiente.
 *
 * `preparation_steps` tiene RLS `own_update` (owner_id = auth.uid()), así
 * que la app puede actualizar sus propios pasos. La app NO toca el resultado
 * de la IA: solo el estado de los pasos humanos.
 */
export async function actualizarEstadoPasoPreparacion(
  pasoId: string,
  estado: "pending" | "in_progress" | "completed" | "blocked" | "skipped",
): Promise<void> {
  const { error } = await createClient()
    .from("preparation_steps")
    .update({ status: estado })
    .eq("id", pasoId);
  if (error) throw new Error(`No se pudo actualizar el paso: ${error.message}`);
}
