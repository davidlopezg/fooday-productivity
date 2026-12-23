import { createClient } from "@/lib/supabase/client";

export type CapacidadDiaria = "alta" | "media" | "baja";
export type ResultadoTareaDiaria = "pendiente" | "hecha" | "parcial" | "movida";
export type RealismoDiario = "poco_para_mi" | "justo" | "demasiado";
export type CheckinDiario = {
  fecha: string; despertar: string; mente: string; cuerpo: string; rueda: string;
  necesidad: string; puntuacion: number; capacidad_calculada: CapacidadDiaria;
  capacidad_elegida: CapacidadDiaria;
};
export type TareaPlanDiario = {
  tarea_id: string; rol: "critica" | "complementaria"; orden: number;
  minutos: number; primer_paso: string;
};
export type CierrePlanDiario = {
  id: string;
  estado: "propuesto" | "confirmado" | "cerrado";
  realismo: RealismoDiario | null;
  checkin_respondido: boolean;
  capacidad_calculada: CapacidadDiaria;
  capacidad_elegida: CapacidadDiaria;
  daily_plan_tasks: Array<{
    id: string; tarea_id: string; rol: "critica" | "complementaria";
    orden: number; minutos: number; primer_paso: string | null;
    resultado: ResultadoTareaDiaria;
  }>;
} | null;

export async function fetchCheckinDiario(fecha: string) {
  const { data, error } = await createClient().from("daily_checkins").select("*").eq("fecha", fecha).maybeSingle();
  if (error) throw new Error(`No se pudo recuperar el check-in: \${error.message}`);
  return data as (CheckinDiario & { id: string }) | null;
}
export async function guardarCheckinDiario(checkin: CheckinDiario) {
  const { data, error } = await createClient().from("daily_checkins")
    .upsert(checkin, { onConflict: "owner_id,fecha" }).select("id").single();
  if (error) throw new Error(`No se pudo guardar el check-in: \${error.message}`);
  return data.id as string;
}
export async function guardarPlanDiario(
  fecha: string,
  checkinId: string | null,
  tareas: TareaPlanDiario[],
  capacidadCalculada: CapacidadDiaria,
  capacidadElegida: CapacidadDiaria,
) {
  const { data, error } = await createClient().rpc("guardar_daily_plan", {
    p_fecha: fecha, p_checkin_id: checkinId, p_tareas: tareas,
    p_capacidad_calculada: capacidadCalculada,
    p_capacidad_elegida: capacidadElegida,
  });
  if (error) throw new Error(`No se pudo guardar el plan adaptativo: \${error.message}`);
  return data as string;
}
export async function fetchCierrePlanDiario(fecha: string) {
  const { data, error } = await createClient().from("daily_plans")
    .select("id, estado, realismo, checkin_respondido, capacidad_calculada, capacidad_elegida, daily_plan_tasks(id, tarea_id, rol, orden, minutos, primer_paso, resultado)")
    .eq("fecha", fecha).maybeSingle();
  if (error) throw new Error(`No se pudo recuperar el cierre: \${error.message}`);
  return data as CierrePlanDiario;
}
export async function guardarResultadoTareaDiaria(id: string, resultado: ResultadoTareaDiaria) {
  const { error } = await createClient().from("daily_plan_tasks").update({ resultado }).eq("id", id);
  if (error) throw new Error(`No se pudo guardar el resultado de la tarea: \${error.message}`);
}
export async function cerrarPlanDiario(id: string, realismo: RealismoDiario) {
  const { error } = await createClient().from("daily_plans").update({ estado: "cerrado", realismo }).eq("id", id);
  if (error) throw new Error(`No se pudo cerrar el plan: \${error.message}`);
}


export async function fetchMovidaTresDias(tareaId: string, fecha: string): Promise<boolean> {
  const { data, error } = await createClient().rpc("tarea_movida_tres_dias", {
    p_tarea_id: tareaId,
    p_fecha: fecha,
  });
  if (error) throw new Error(`No se pudo comprobar el aplazamiento: ${error.message}`);
  return data === true;
}
