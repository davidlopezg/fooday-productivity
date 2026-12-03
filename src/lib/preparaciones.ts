// ============================================================================
// preparaciones.ts — tipos y lógica pura de la PREPARACIÓN NOCTURNA.
//
// La preparación la escribe el flujo de n8n (issue #120) en estas tablas:
//   task_preparations   → el resultado de preparar UNA tarea
//   preparation_steps   → los pasos: lo que hizo la IA y lo que falta hacer
//   preparation_artifacts → los entregables (contenido; se fragmentan)
//
// Aquí NO hay nada de Supabase: solo tipos y funciones puras, para que se
// puedan testear sin red (ver `preparaciones.test.mjs`). Lo que habla con
// la base de datos vive en `queries.ts` (`fetchPreparacionDeTarea`) y en
// `mutations.ts` (`actualizarEstadoPasoPreparacion`).
// ============================================================================

export type EstadoPreparacion =
  | "queued"
  | "preparing"
  | "ready"
  | "needs_review"
  | "blocked"
  | "failed";

export type EstadoPaso =
  | "pending"
  | "in_progress"
  | "completed"
  | "blocked"
  | "skipped";

export type ResponsablePaso = "ai" | "human";

export interface Preparacion {
  id: string;
  task_id: string;
  run_id: string | null;
  target_date: string;
  task_type: string;
  status: EstadoPreparacion;
  preparation_summary: string | null;
  confidence: number | null;
  model_used: string | null;
  skill_version: string | null;
  updated_at: string;
}

export interface PreparacionPaso {
  id: string;
  preparation_id: string;
  title: string;
  description: string | null;
  reason: string | null;
  instructions: string | null;
  responsible: ResponsablePaso;
  status: EstadoPaso;
  sequence: number;
  dependencies: number[];
  estimated_minutes: number | null;
  completion_criteria: string | null;
}

export interface PreparacionArtefactoFila {
  id: string;
  name: string;
  artifact_type: string;
  orden: number;
  parte: number;
  partes_total: number;
  contenido: string | null;
  contenido_json: unknown;
}

export interface PreparacionArtefacto {
  id: string;
  name: string;
  artifact_type: string;
  orden: number;
  partes_total: number;
  /** Contenido unido de todas las partes (el flujo fragmenta a 200 KiB). */
  contenido: string;
  contenido_json: unknown;
}

export interface PreparacionCompleta {
  preparacion: Preparacion;
  pasos: PreparacionPaso[];
  artefactos: PreparacionArtefacto[];
}

/**
 * Une los fragmentos de un entregable.
 *
 * D12: la RPC `prep_guardar` trocea los entregables que pasan de 200 KiB en
 * varias filas (`parte` 1..n, `partes_total`). Si no se unen, el usuario ve
 * el mismo entregable varias veces y cortado por la mitad.
 */
export function reensamblarArtefactos(
  filas: PreparacionArtefactoFila[],
): PreparacionArtefacto[] {
  const porGrupo = new Map<string, PreparacionArtefactoFila[]>();
  for (const f of filas) {
    // La clave agrupa las partes del MISMO entregable: mismo orden y nombre.
    const clave = `${f.orden}::${f.name}`;
    const grupo = porGrupo.get(clave);
    if (grupo) grupo.push(f);
    else porGrupo.set(clave, [f]);
  }

  const salida: PreparacionArtefacto[] = [];
  for (const [clave, grupo] of porGrupo) {
    const partes = [...grupo].sort((a, b) => a.parte - b.parte);
    const primera = partes[0];
    const contenido = partes
      .map((p) => p.contenido ?? "")
      .join("")
      .trim();
    const conJson = partes.find((p) => p.contenido_json != null);
    salida.push({
      id: primera.id,
      name: primera.name,
      artifact_type: primera.artifact_type,
      orden: primera.orden,
      partes_total: Math.max(...partes.map((p) => p.partes_total || 1)),
      contenido,
      contenido_json: conJson ? conJson.contenido_json : null,
    });
    void clave;
  }

  return salida.sort((a, b) => a.orden - b.orden);
}

/** Ordena los pasos por `sequence` (y a igualdad, por id: orden estable). */
export function ordenarPasos(pasos: PreparacionPaso[]): PreparacionPaso[] {
  return [...pasos].sort((a, b) => {
    const sa = Number.isFinite(a.sequence) ? a.sequence : 0;
    const sb = Number.isFinite(b.sequence) ? b.sequence : 0;
    if (sa !== sb) return sa - sb;
    return a.id.localeCompare(b.id);
  });
}

/** Separa los pasos de la IA de los que tiene que hacer la persona. */
export function separarPasos(pasos: PreparacionPaso[]): {
  ia: PreparacionPaso[];
  humanos: PreparacionPaso[];
} {
  const ordenados = ordenarPasos(pasos);
  return {
    ia: ordenados.filter((p) => p.responsible === "ai"),
    humanos: ordenados.filter((p) => p.responsible === "human"),
  };
}

/** Pasos humanos que quedan pendientes (o en curso). */
export function pasosHumanosPendientes(pasos: PreparacionPaso[]): PreparacionPaso[] {
  return separarPasos(pasos).humanos.filter(
    (p) => p.status === "pending" || p.status === "in_progress" || p.status === "blocked",
  );
}

/** Minutos de trabajo que le quedan a la persona (suma de los pendientes). */
export function minutosHumanosPendientes(pasos: PreparacionPaso[]): number {
  return pasosHumanosPendientes(pasos).reduce(
    (total, p) => total + (p.estimated_minutes ?? 0),
    0,
  );
}

/** Etiqueta legible del estado de la preparación. */
export function etiquetaEstadoPreparacion(status: EstadoPreparacion): string {
  switch (status) {
    case "ready":
      return "Lista para hacer";
    case "needs_review":
      return "Requiere revisión";
    case "blocked":
      return "Bloqueada";
    case "failed":
      return "Falló al prepararse";
    case "preparing":
      return "Preparándose";
    case "queued":
      return "En cola";
    default:
      return "Preparada";
  }
}

/** Tono visual del estado (para pintar la etiqueta). */
export function tonoEstadoPreparacion(status: EstadoPreparacion): string {
  switch (status) {
    case "ready":
      return "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "needs_review":
      return "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "blocked":
      return "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300";
    case "failed":
      return "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}

/** Confianza (0..1) como porcentaje redondeado, o null si no la hay. */
export function confianzaEnPorcentaje(confidence: number | null): number | null {
  if (confidence == null || !Number.isFinite(confidence)) return null;
  return Math.round(Math.min(1, Math.max(0, confidence)) * 100);
}
