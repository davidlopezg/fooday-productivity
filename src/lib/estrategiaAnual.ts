import { createClient } from "@/lib/supabase/client";
import source from "@/data/estrategia-2026.json";

export type DocumentoFuente = { label: string; path: string; url: string };
export type PlanAnual = {
  id: string; anio: number; estado: "borrador" | "en_revision" | "aprobado" | "cerrado";
  proposito: string | null; vision: string | null; bhag: string | null; principios_no_negociables: string | null;
  source_documents: DocumentoFuente[]; estrategia_completa: Record<string, any>;
  plan_trimestral: any[]; diagnostico: Record<string, any>; marco_decision: Record<string, any>;
  cadencia_revision: Record<string, any>; imported_at: string | null; updated_at: string;
};
export type ObjetivoAnual = {
  id: string; plan_id: string; meta_id: string | null; source_key: string; titulo: string;
  descripcion: string | null; prioridad_original: number | null; area_label: string | null;
  contexto_original: string | null; estado_revision: string; decision_siguiente_ejercicio: string;
  anio_decision: number | null; trimestre_objetivo: number | null; fecha_inicio: string | null;
  fecha_objetivo: string | null; resultado_esperado: string | null; criterio_exito: string | null;
  riesgos: any[]; dependencias: any[]; recursos: Record<string, any>; hipotesis: any[];
  documento_origen: string | null; orden_origen: number;
};
export type MetaOperativa = { id: string; titulo: string; descripcion: string | null; proyecto_id: string | null; fecha_objetivo: string | null; estado: string };
export type ProyectoOperativo = { id: string; nombre: string; descripcion: string | null; estado: string | null };
export type RevisionAnual = { id: string; plan_id: string; fecha_revision: string; tipo: string; titulo: string; resumen: string | null; aprendizajes: string | null };
export type EstrategiaAnualData = { planes: PlanAnual[]; objetivos: ObjetivoAnual[]; metas: MetaOperativa[]; proyectos: ProyectoOperativo[]; revisiones: RevisionAnual[] };

async function usuarioActual() {
  const supabase = createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Debes iniciar sesión para gestionar la estrategia anual.");
  return { supabase, ownerId: data.user.id };
}

export async function fetchEstrategiaAnual(): Promise<EstrategiaAnualData> {
  const { supabase } = await usuarioActual();
  const [p, o, m, pr, r] = await Promise.all([
    supabase.from("planes_anuales").select("*").order("anio", { ascending: false }),
    supabase.from("objetivos_anuales").select("*").order("orden_origen", { ascending: true }),
    supabase.from("metas").select("id,titulo,descripcion,proyecto_id,fecha_objetivo,estado").order("titulo"),
    supabase.from("proyectos").select("id,nombre,descripcion,estado").eq("archivado", false).order("orden"),
    supabase.from("revisiones_anuales").select("id,plan_id,fecha_revision,tipo,titulo,resumen,aprendizajes").order("fecha_revision", { ascending: false })
  ]);
  for (const result of [p, o, m, pr, r]) if (result.error) throw result.error;
  return { planes: (p.data ?? []) as PlanAnual[], objetivos: (o.data ?? []) as ObjetivoAnual[],
    metas: (m.data ?? []) as MetaOperativa[], proyectos: (pr.data ?? []) as ProyectoOperativo[], revisiones: (r.data ?? []) as RevisionAnual[] };
}

export async function importarPlan2026(): Promise<void> {
  const { supabase, ownerId } = await usuarioActual();
  const { error } = await supabase.from("planes_anuales").upsert({
    owner_id: ownerId, anio: 2026, estado: "en_revision", proposito: source.proposito,
    vision: source.vision, bhag: source.bhag, principios_no_negociables: source.principios_no_negociables,
    source_documents: source.source_documents, estrategia_completa: source.marco_estrategico,
    diagnostico: source.marco_estrategico.diagnostico_2026,
    marco_decision: source.marco_estrategico.marco_priorizacion,
    cadencia_revision: source.marco_estrategico.cadencia,
    imported_at: new Date().toISOString()
  }, { onConflict: "owner_id,anio", ignoreDuplicates: true });
  if (error) throw error;
  const { data: plan, error: readError } = await supabase.from("planes_anuales").select("id,estrategia_completa")
    .eq("owner_id", ownerId).eq("anio", 2026).single();
  if (readError || !plan) throw readError ?? new Error("No se pudo recuperar el plan 2026.");
  // Enriquece el registro ya creado sin reemplazar propósito, visión ni ediciones del usuario.
  if (!plan.estrategia_completa || Object.keys(plan.estrategia_completa).length === 0) {
    const { error: enrichError } = await supabase.from("planes_anuales").update({
      estrategia_completa: source.marco_estrategico,
      diagnostico: source.marco_estrategico.diagnostico_2026,
      marco_decision: source.marco_estrategico.marco_priorizacion,
      cadencia_revision: source.marco_estrategico.cadencia,
      source_documents: source.source_documents,
      plan_trimestral: source.marco_estrategico.plan_trimestral_2026
    }).eq("id", plan.id);
    if (enrichError) throw enrichError;
  }
  const rows = source.objectives.map((item) => ({
    owner_id: ownerId, plan_id: plan.id, source_key: item.source_key, titulo: item.title,
    prioridad_original: item.prioridad_original, contexto_original: item.contexto_original,
    estado_revision: "pendiente_revision", decision_siguiente_ejercicio: "pendiente",
    anio_decision: 2027, documento_origen: item.documento_origen, orden_origen: item.orden_origen
  }));
  const { error: objectiveError } = await supabase.from("objetivos_anuales").upsert(rows,
    { onConflict: "owner_id,plan_id,source_key", ignoreDuplicates: true });
  if (objectiveError) throw objectiveError;
}

export async function crearPlanAnual(anio: number): Promise<void> {
  if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) throw new Error("Introduce un año válido entre 2000 y 2100.");
  const { supabase, ownerId } = await usuarioActual();
  const { error } = await supabase.from("planes_anuales").upsert({ owner_id: ownerId, anio, estado: "borrador" },
    { onConflict: "owner_id,anio", ignoreDuplicates: true });
  if (error) throw error;
}
export async function actualizarPlanAnual(id: string, patch: Record<string, any>) {
  const { supabase } = await usuarioActual();
  const { error } = await supabase.from("planes_anuales").update(patch).eq("id", id);
  if (error) throw error;
}
export async function actualizarObjetivoAnual(id: string, patch: Record<string, any>) {
  const { supabase } = await usuarioActual();
  const { error } = await supabase.from("objetivos_anuales").update(patch).eq("id", id);
  if (error) throw error;
}
export async function agregarObjetivoAnual(planId: string, titulo: string) {
  const { supabase, ownerId } = await usuarioActual();
  const { error } = await supabase.from("objetivos_anuales").insert({
    owner_id: ownerId, plan_id: planId, source_key: `manual-${crypto.randomUUID()}`,
    titulo: titulo.trim(), documento_origen: "manual", estado_revision: "pendiente_revision",
    decision_siguiente_ejercicio: "pendiente"
  });
  if (error) throw error;
}
export async function crearRevisionAnual(planId: string, tipo: string, titulo: string, resumen: string, aprendizajes: string) {
  const { supabase, ownerId } = await usuarioActual();
  const { error } = await supabase.from("revisiones_anuales").insert({
    owner_id: ownerId, plan_id: planId, tipo, titulo: titulo.trim(), resumen, aprendizajes
  });
  if (error) throw error;
}
