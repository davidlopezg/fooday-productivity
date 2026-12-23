import type { TareaSeleccionada } from "@/lib/recuperacion/seleccion";
import type { PropuestaShadow } from "@/lib/recuperacion/shadow";
import { MAX_SECUNDARIAS } from "@/lib/recuperacion/seleccion";

/** Lee la misión crítica manual guardada para una fecha local. */
export async function fetchMisionRecuperacion(fecha: string): Promise<string | null> {
  const { createClient } = await import("@/lib/supabase/client");
  const { data, error } = await createClient()
    .from("recuperacion_misiones_dia")
    .select("tarea_id")
    .eq("fecha", fecha)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer la misión crítica: ${error.message}`);
  return (data?.tarea_id as string | undefined) ?? null;
}

/** Guarda la elección manual del día. null devuelve el control al sistema. */
export async function guardarMisionRecuperacion(
  fecha: string,
  tareaId: string | null,
): Promise<void> {
  const { createClient } = await import("@/lib/supabase/client");
  const supabase = createClient();
  if (!tareaId) {
    const { error } = await supabase
      .from("recuperacion_misiones_dia")
      .delete()
      .eq("fecha", fecha);
    if (error) throw new Error(`No se pudo recuperar la selección automática: ${error.message}`);
    return;
  }
  const { error } = await supabase
    .from("recuperacion_misiones_dia")
    .upsert(
      { fecha, tarea_id: tareaId },
      { onConflict: "owner_id,fecha" },
    );
  if (error) throw new Error(`No se pudo guardar la misión crítica: ${error.message}`);
}

/**
 * Sustituye la tarea principal automática por la elegida por la persona.
 * La propuesta original sigue siendo el origen de las secundarias y los
 * avisos; no se cambia ningún dato permanente de la tarea.
 */
export function aplicarMisionManual(
  propuesta: PropuestaShadow,
  tareaId: string | null,
): PropuestaShadow {
  if (!tareaId) return propuesta;

  const r = propuesta.resultado;
  const descartable = r.descartables.find((d) => d.tarea.id === tareaId);
  const existente =
    r.plan.find((s) => s.tarea.id === tareaId) ??
    (r.bienestar?.tarea.id === tareaId ? r.bienestar : null) ??
    (descartable
      ? {
          tarea: descartable.tarea,
          minutosEstimados: null,
          motivo: {
            regla: descartable.regla,
            motivo: descartable.motivo,
            diasHastaVencer: null,
          },
        }
      : null);

  // La tarea puede haber sido completada, bloqueada o eliminada desde que
  // se guardó la elección. En ese caso no se fuerza una tarea no elegible.
  if (!existente) return propuesta;

  const mision: TareaSeleccionada = {
    ...existente,
    motivo: {
      ...existente.motivo,
      motivo: "Elegida por ti como misión crítica de hoy.",
      detalle: "Tu elección prevalece sobre la recomendación automática.",
    },
  };

  const principalAnterior =
    r.principal && r.principal.tarea.id !== tareaId ? r.principal : null;
  const secundarias = [
    ...(principalAnterior ? [principalAnterior] : []),
    ...r.secundarias.filter((s) => s.tarea.id !== tareaId),
  ].slice(0, MAX_SECUNDARIAS[propuesta.nivel]);

  const mantenimiento =
    r.mantenimiento?.tarea.id === tareaId ? null : r.mantenimiento;
  const bienestar =
    r.bienestar?.tarea.id === tareaId ? null : r.bienestar;

  const resultado = {
    ...r,
    principal: mision,
    secundarias,
    mantenimiento,
    bienestar,
    descartables: r.descartables.filter((d) => d.tarea.id !== tareaId),
    plan: [mision, ...secundarias, ...(mantenimiento ? [mantenimiento] : [])],
  };

  return {
    ...propuesta,
    resultado,
    resumen: `Misión crítica elegida por ti · ${mision.tarea.titulo}`,
  };
}


/** Lee las tareas complementarias elegidas para una fecha local. */
export async function fetchTareasComplementariasRecuperacion(
  fecha: string,
): Promise<string[]> {
  const { createClient } = await import("@/lib/supabase/client");
  const { data, error } = await createClient()
    .from("recuperacion_tareas_dia")
    .select("tarea_id")
    .eq("fecha", fecha)
    .order("orden", { ascending: true });
  if (error) {
    throw new Error("No se pudieron leer las tareas complementarias: " + error.message);
  }
  return (data ?? []).map((row) => row.tarea_id as string);
}

/** Guarda de forma atómica las referencias a las tareas complementarias del día. */
export async function guardarTareasComplementariasRecuperacion(
  fecha: string,
  tareaIds: string[],
): Promise<void> {
  const ids = [...new Set(tareaIds)];
  if (ids.length > 3) {
    throw new Error("El plan admite como máximo tres tareas complementarias.");
  }
  const { createClient } = await import("@/lib/supabase/client");
  const { error } = await createClient().rpc("guardar_recuperacion_tareas_dia", {
    p_fecha: fecha,
    p_tarea_ids: ids,
  });
  if (error) {
    throw new Error("No se pudieron guardar las tareas complementarias: " + error.message);
  }
}


/** Guarda misión y complementarias en una única transacción. */
export async function guardarPlanRecuperacionDia(
  fecha: string,
  misionId: string | null,
  tareaIds: string[],
): Promise<void> {
  const ids = [...new Set(tareaIds)].filter((id) => id !== misionId);
  if (ids.length > 3) throw new Error("El plan admite como máximo tres tareas complementarias.");
  const { createClient } = await import("@/lib/supabase/client");
  const { error } = await createClient().rpc("guardar_recuperacion_plan_dia", {
    p_fecha: fecha,
    p_mision_id: misionId,
    p_tarea_ids: ids,
  });
  if (error) throw new Error("No se pudo guardar el plan diario: " + error.message);
}
