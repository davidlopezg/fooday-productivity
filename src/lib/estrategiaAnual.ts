import { createClient } from "@/lib/supabase/client";
import source from "@/data/estrategia-2026.json";

export type PlanAnual = {
  id: string;
  anio: number;
  estado: "borrador" | "en_revision" | "aprobado" | "cerrado";
  proposito: string | null;
  vision: string | null;
  bhag: string | null;
  principios_no_negociables: string | null;
  source_documents: Array<{ label: string; path: string; url: string }>;
  imported_at: string | null;
  updated_at: string;
};

export type ObjetivoAnual = {
  id: string;
  plan_id: string;
  meta_id: string | null;
  source_key: string;
  titulo: string;
  descripcion: string | null;
  prioridad_original: number | null;
  area_label: string | null;
  contexto_original: string | null;
  estado_revision: string;
  decision_2027: string;
  documento_origen: string | null;
  orden_origen: number;
};

export type EstrategiaAnualData = {
  planes: PlanAnual[];
  objetivos: ObjetivoAnual[];
};

export async function fetchEstrategiaAnual(): Promise<EstrategiaAnualData> {
  const supabase = createClient();
  const [planesRes, objetivosRes] = await Promise.all([
    supabase.from("planes_anuales").select("*").order("anio", { ascending: false }),
    supabase.from("objetivos_anuales").select("*").order("orden_origen", { ascending: true }),
  ]);
  if (planesRes.error) throw planesRes.error;
  if (objetivosRes.error) throw objetivosRes.error;
  return {
    planes: (planesRes.data ?? []) as PlanAnual[],
    objetivos: (objetivosRes.data ?? []) as ObjetivoAnual[],
  };
}

async function usuarioActual() {
  const supabase = createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Debes iniciar sesión para gestionar la estrategia anual.");
  return { supabase, ownerId: data.user.id };
}

/**
 * Importación segura y repetible: los registros ya existentes no se pisan.
 * El usuario puede ejecutar la importación más de una vez sin duplicados.
 */
export async function importarPlan2026(): Promise<void> {
  const { supabase, ownerId } = await usuarioActual();
  const { error: planError } = await supabase.from("planes_anuales").upsert(
    {
      owner_id: ownerId,
      anio: 2026,
      estado: "en_revision",
      proposito: source.proposito,
      vision: source.vision,
      bhag: source.bhag,
      principios_no_negociables: source.principios_no_negociables,
      source_documents: source.source_documents,
      imported_at: new Date().toISOString(),
    },
    { onConflict: "owner_id,anio", ignoreDuplicates: true },
  );
  if (planError) throw planError;

  const { data: plan, error: readError } = await supabase
    .from("planes_anuales")
    .select("id")
    .eq("owner_id", ownerId)
    .eq("anio", 2026)
    .single();
  if (readError || !plan) throw readError ?? new Error("No se pudo recuperar el plan 2026.");

  const rows = source.objectives.map((objective) => ({
    owner_id: ownerId,
    plan_id: plan.id,
    source_key: objective.source_key,
    titulo: objective.title,
    prioridad_original: objective.prioridad_original,
    contexto_original: objective.contexto_original,
    estado_revision: "pendiente_revision",
    decision_2027: "pendiente",
    documento_origen: objective.documento_origen,
    orden_origen: objective.orden_origen,
  }));
  const { error: objectivesError } = await supabase
    .from("objetivos_anuales")
    .upsert(rows, {
      onConflict: "owner_id,plan_id,source_key",
      ignoreDuplicates: true,
    });
  if (objectivesError) throw objectivesError;
}

export async function crearPlanAnual(anio: number): Promise<void> {
  const { supabase, ownerId } = await usuarioActual();
  const { error } = await supabase.from("planes_anuales").upsert(
    { owner_id: ownerId, anio, estado: "borrador" },
    { onConflict: "owner_id,anio", ignoreDuplicates: true },
  );
  if (error) throw error;
}

export async function actualizarPlanAnual(
  id: string,
  patch: Partial<Pick<PlanAnual, "estado" | "proposito" | "vision" | "bhag" | "principios_no_negociables">>,
) {
  const { supabase } = await usuarioActual();
  const { error } = await supabase.from("planes_anuales").update(patch).eq("id", id);
  if (error) throw error;
}

export async function actualizarObjetivoAnual(
  id: string,
  patch: Partial<Pick<ObjetivoAnual, "estado_revision" | "decision_2027">>,
) {
  const { supabase } = await usuarioActual();
  const { error } = await supabase.from("objetivos_anuales").update(patch).eq("id", id);
  if (error) throw error;
}

export async function agregarObjetivoAnual(planId: string, titulo: string, descripcion: string) {
  const { supabase, ownerId } = await usuarioActual();
  const { error } = await supabase.from("objetivos_anuales").insert({
    owner_id: ownerId,
    plan_id: planId,
    source_key: `manual-${crypto.randomUUID()}`,
    titulo: titulo.trim(),
    contexto_original: descripcion.trim() || null,
    documento_origen: "manual",
    estado_revision: "pendiente_revision",
    decision_2027: "pendiente",
  });
  if (error) throw error;
}
