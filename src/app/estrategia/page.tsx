"use client";

import { useMemo, useState } from "react";
import { useData } from "@/lib/useData";
import {
  agregarObjetivoAnual,
  actualizarObjetivoAnual,
  actualizarPlanAnual,
  crearPlanAnual,
  fetchEstrategiaAnual,
  importarPlan2026,
  type ObjetivoAnual,
  type PlanAnual,
} from "@/lib/estrategiaAnual";

const INITIAL = { planes: [], objetivos: [] };

const ESTADOS = [
  ["pendiente_revision", "Pendiente de revisar"],
  ["completado", "Completado"],
  ["parcial", "Parcial"],
  ["bloqueado", "Bloqueado"],
  ["pausado", "Pausado"],
  ["no_ejecutado", "No ejecutado"],
  ["descartado", "Descartado"],
  ["trasladado_2027", "Trasladado a 2027"],
];

const DECISIONES = [
  ["pendiente", "Sin decidir"],
  ["continuar", "Continuar"],
  ["reformular", "Reformular"],
  ["sustituir", "Sustituir"],
  ["descartar", "Descartar"],
  ["posponer", "Posponer"],
];

function Field({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-ring/40"
      />
    </label>
  );
}

function ObjetivoRow({
  objetivo,
  onRefresh,
}: {
  objetivo: ObjetivoAnual;
  onRefresh: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function update(patch: Partial<Pick<ObjetivoAnual, "estado_revision" | "decision_2027">>) {
    setSaving(true);
    setError(null);
    try {
      await actualizarObjetivoAnual(objetivo.id, patch);
      onRefresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar el objetivo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="rounded-lg border border-border bg-background p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-medium leading-snug">{objetivo.titulo}</h4>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            {objetivo.prioridad_original !== null && <span>Prioridad original: {objetivo.prioridad_original}</span>}
            {objetivo.documento_origen && <span>· {objetivo.documento_origen.split("/").pop()}</span>}
          </div>
        </div>
        {saving && <span className="text-xs text-muted-foreground">Guardando…</span>}
      </div>
      {objetivo.contexto_original && (
        <details className="mt-2">
          <summary className="cursor-pointer text-xs text-muted-foreground">Ver notas originales</summary>
          <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">{objetivo.contexto_original}</p>
        </details>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-[11px] text-muted-foreground">Qué ocurrió en 2026</span>
          <select
            value={objetivo.estado_revision}
            disabled={saving}
            onChange={(event) => update({ estado_revision: event.target.value })}
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
          >
            {ESTADOS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-muted-foreground">Decisión para 2027</span>
          <select
            value={objetivo.decision_2027}
            disabled={saving}
            onChange={(event) => update({ decision_2027: event.target.value })}
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
          >
            {DECISIONES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </article>
  );
}

function PlanEditor({
  plan,
  objetivos,
  onRefresh,
}: {
  plan: PlanAnual;
  objetivos: ObjetivoAnual[];
  onRefresh: () => void;
}) {
  const [draft, setDraft] = useState({
    estado: plan.estado,
    proposito: plan.proposito ?? "",
    vision: plan.vision ?? "",
    bhag: plan.bhag ?? "",
    principios_no_negociables: plan.principios_no_negociables ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [adding, setAdding] = useState(false);

  const pendiente = objetivos.filter((o) => o.estado_revision === "pendiente_revision").length;
  const revisados = objetivos.length - pendiente;

  async function savePlan() {
    setSaving(true);
    setError(null);
    try {
      await actualizarPlanAnual(plan.id, draft);
      onRefresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar el plan.");
    } finally {
      setSaving(false);
    }
  }

  async function addObjective(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!titulo.trim()) return;
    setAdding(true);
    setError(null);
    try {
      await agregarObjetivoAnual(plan.id, titulo, descripcion);
      setTitulo("");
      setDescripcion("");
      onRefresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo añadir el objetivo.");
    } finally {
      setAdding(false);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight">{plan.anio}</h2>
            <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
              {plan.estado === "en_revision" ? "En revisión" : plan.estado === "aprobado" ? "Aprobado" : plan.estado === "cerrado" ? "Cerrado" : "Borrador"}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {plan.anio === 2026 ? `${objetivos.length} objetivos importados · ${revisados} revisados · ${pendiente} pendientes` : `${objetivos.length} objetivos definidos`}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Estado
          <select
            value={draft.estado}
            onChange={(event) => setDraft((current) => ({ ...current, estado: event.target.value as PlanAnual["estado"] }))}
            className="h-9 rounded-md border border-input bg-background px-2 text-xs text-foreground"
          >
            <option value="borrador">Borrador</option>
            <option value="en_revision">En revisión</option>
            <option value="aprobado">Aprobado</option>
            <option value="cerrado">Cerrado</option>
          </select>
        </label>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Field label="Propósito" value={draft.proposito} onChange={(v) => setDraft((d) => ({ ...d, proposito: v }))} />
        <Field label="Visión" value={draft.vision} onChange={(v) => setDraft((d) => ({ ...d, vision: v }))} />
        <Field label="BHAG / gran objetivo" value={draft.bhag} onChange={(v) => setDraft((d) => ({ ...d, bhag: v }))} />
        <Field label="Principios no negociables" value={draft.principios_no_negociables} onChange={(v) => setDraft((d) => ({ ...d, principios_no_negociables: v }))} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={savePlan} disabled={saving} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
          {saving ? "Guardando…" : "Guardar estrategia"}
        </button>
        {plan.imported_at && <span className="text-xs text-muted-foreground">Importado el {new Date(plan.imported_at).toLocaleDateString("es-ES")}</span>}
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>

      {plan.source_documents?.length > 0 && (
        <details className="mt-5">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">Documentos originales de 2026</summary>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {plan.source_documents.map((doc) => (
              <li key={doc.path}>
                <a href={doc.url} target="_blank" rel="noreferrer" className="text-xs text-primary underline-offset-2 hover:underline">{doc.label}</a>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-6 border-t border-border pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Objetivos del año</h3>
          <span className="text-xs text-muted-foreground">{objetivos.length} registros</span>
        </div>
        {plan.anio === 2027 && (
          <form onSubmit={addObjective} className="mt-3 grid gap-2 rounded-lg border border-dashed border-border p-3 sm:grid-cols-[1fr_1fr_auto]">
            <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Nuevo objetivo estratégico" className="h-9 rounded-md border border-input bg-background px-3 text-sm" />
            <input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Contexto o resultado esperado (opcional)" className="h-9 rounded-md border border-input bg-background px-3 text-sm" />
            <button type="submit" disabled={adding || !titulo.trim()} className="rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:opacity-50">{adding ? "Añadiendo…" : "Añadir"}</button>
          </form>
        )}
        {objetivos.length > 0 ? (
          <div className="mt-3 space-y-2">
            {objetivos.map((objetivo) => <ObjetivoRow key={objetivo.id} objetivo={objetivo} onRefresh={onRefresh} />)}
          </div>
        ) : (
          <p className="mt-3 rounded-lg border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
            Aún no hay objetivos. Añade los primeros cuando hayas definido la dirección del año.
          </p>
        )}
      </div>
    </section>
  );
}

export default function EstrategiaAnualPage() {
  const { data, loading, error, reload } = useData(fetchEstrategiaAnual, INITIAL);
  const [working, setWorking] = useState<"import" | "create" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const plan2026 = data.planes.find((p) => p.anio === 2026);
  const plan2027 = data.planes.find((p) => p.anio === 2027);
  const objetivosPorPlan = useMemo(() => {
    const map = new Map<string, ObjetivoAnual[]>();
    for (const objetivo of data.objetivos) {
      const current = map.get(objetivo.plan_id) ?? [];
      current.push(objetivo);
      map.set(objetivo.plan_id, current);
    }
    return map;
  }, [data.objetivos]);

  async function run(action: "import" | "create") {
    setWorking(action);
    setActionError(null);
    setMessage(null);
    try {
      if (action === "import") await importarPlan2026();
      else await crearPlanAnual(2027);
      await reload();
      setMessage(action === "import" ? "Histórico 2026 importado. Los registros existentes no se han sobrescrito." : "Borrador 2027 creado.");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "No se pudo completar la operación.");
    } finally {
      setWorking(null);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Dirección y planificación</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Estrategia anual</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Separa la dirección estratégica de las metas y tareas operativas. Primero revisamos lo que ocurrió en 2026; después decidimos qué merece pasar a 2027.
        </p>
      </header>

      <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm">
        <strong>Regla del sistema:</strong> los objetivos anuales no sustituyen a las metas ni a los KRs. Cuando un objetivo se aprueba para ejecutarse, se vincula a una meta existente desde la siguiente fase.
      </div>

      {loading && <p className="text-sm text-muted-foreground">Cargando estrategia…</p>}
      {error && <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-700">{error}</p>}
      {actionError && <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-700">{actionError}</p>}
      {message && <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-700">{message}</p>}

      {!plan2026 && (
        <section className="rounded-xl border border-dashed border-border p-5">
          <h2 className="font-semibold">Importar planificación 2026</h2>
          <p className="mt-1 text-sm text-muted-foreground">Importa el propósito, la visión, el BHAG, los principios, las referencias documentales y los objetivos originales. Todos quedarán pendientes de auditoría; no se marcarán como completados por inferencia.</p>
          <button type="button" onClick={() => run("import")} disabled={working !== null || loading} className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">{working === "import" ? "Importando…" : "Importar 2026"}</button>
        </section>
      )}
      {plan2026 && <PlanEditor plan={plan2026} objetivos={objetivosPorPlan.get(plan2026.id) ?? []} onRefresh={reload} />}

      {!plan2027 && (
        <section className="rounded-xl border border-dashed border-border p-5">
          <h2 className="font-semibold">Preparar estrategia 2027</h2>
          <p className="mt-1 text-sm text-muted-foreground">Crea un borrador vacío. No copia automáticamente los objetivos de 2026: cada continuidad o cambio deberá ser una decisión consciente.</p>
          <button type="button" onClick={() => run("create")} disabled={working !== null || loading} className="mt-4 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium disabled:opacity-50">{working === "create" ? "Creando…" : "Crear borrador 2027"}</button>
        </section>
      )}
      {plan2027 && <PlanEditor plan={plan2027} objetivos={objetivosPorPlan.get(plan2027.id) ?? []} onRefresh={reload} />}
    </div>
  );
}
