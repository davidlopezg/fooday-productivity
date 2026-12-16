"use client";

// ============================================================================
// Modales reutilizables de TAREA (Crear + Editar) + sus sub-editores.
// Originalmente vivían dentro de TasksTable.tsx; se extraen aquí para que
// también los pueda abrir la página /semana (planificación semanal).
//
// API expuesta:
//   <EditarModal tarea={t} onClose={...} onChanged={...} />
//   <CrearModal  onClose={...} onChanged={...} />
// ============================================================================

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  IconBolt,
  IconDownload,
  IconFile,
  IconSparkles,
  IconTrash,
  IconUpload,
  IconX,
} from "@/components/icons";
import {
  actualizarTarea,
  crearTarea,
  desgranarTarea,
  eliminarAdjunto,
  MAX_ADJUNTO_BYTES,
  reemplazarSubtareasTarea,
  setRecurrencia,
  signedUrlAdjunto,
  subirAdjuntos,
  type Recurrencia,
} from "@/lib/mutations";
import { fetchAdjuntosTarea, fetchMetasConProgreso, fetchProyectos } from "@/lib/queries";
import { useConfig } from "@/lib/configStore";
import { usePomodoro } from "@/lib/pomodoroStore";
import { desgranarTareaIA, generarCriterioTerminacionIA } from "@/lib/plan";
import { metaPerteneceAProyecto, metaSigueTrasCambiarProyecto } from "@/lib/proyectos";
import { useData } from "@/lib/useData";
import { ComentariosTarea } from "@/components/ComentariosTarea";
import { PreparacionTarea } from "@/components/PreparacionTarea";
import type { MetaConPlan, Proyecto, RecurrenciaTipo, Subtarea, Tarea, TareaAdjunto } from "@/lib/types";
import { IconRepeat } from "@/components/icons";
import { errorMessage } from "@/lib/errors";

export type PendingFile = { file: File; status: "pendiente" };

const PRIORIDADES = ["critica", "urgente", "alta", "media", "baja"];
const ESTADOS = ["pendiente", "en_progreso", "bloqueada", "en_espera", "hecha", "cancelada", "archivada"];
const DIAS_SEMANA_LBL = ["D", "L", "M", "X", "J", "V", "S"];

// ============================================================================
// Editor de ÁMBITO + TAGS — migration 0019 (4DX para tareas)
// Ámbito separa personal/profesional; tags sirven para filtrar/agrupar.
// ============================================================================
function AmbitoTagsEditor({
  ambito,
  onAmbitoChange,
  tagsInput,
  onTagsInputChange,
}: {
  ambito: "personal" | "profesional" | null;
  onAmbitoChange: (v: "personal" | "profesional" | null) => void;
  tagsInput: string;
  onTagsInputChange: (v: string) => void;
}) {
  const field =
    "h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring";
  return (
    <section className="rounded-lg border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Ámbito y tags
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted-foreground">
            ¿Personal o profesional?
          </span>
          <select
            className={field}
            value={ambito ?? ""}
            onChange={(e) =>
              onAmbitoChange(
                (e.target.value || null) as "personal" | "profesional" | null,
              )
            }
          >
            <option value="">— Sin clasificar —</option>
            <option value="personal">👤 Personal</option>
            <option value="profesional">💼 Profesional</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted-foreground">
            Tags (separadas por coma)
          </span>
          <input
            className={field}
            value={tagsInput}
            onChange={(e) => onTagsInputChange(e.target.value)}
            placeholder="salud, familia, app…"
          />
        </label>
      </div>
      <p className="mt-1.5 text-[11px] text-muted-foreground">
        Los tags sirven para filtrar en /tareas. El ámbito te ayuda a ver el
        balance personal/profesional.
      </p>
    </section>
  );
}

// ============================================================================
// Editor de Recurrencia (diaria / semanal / mensual) + selector de Proyecto
// ---------------------------------------------------------------------------
// Se usa dentro de CrearModal y EditarModal. La recurrencia se guarda
// aparte (setRecurrencia) porque solo se aplica a tareas ya creadas — un
// solo insert no admite los 3 campos a la vez sin acoplarlos más.
// ============================================================================
function ProyectoRecurrenciaEditor({
  proyectos,
  proyectoId,
  onProyectoChange,
  recurrencia,
  onRecurrenciaChange,
  metaId,
  metaProyectoNombre,
}: {
  proyectos: Proyecto[];
  /** Proyecto EFECTIVO de la tarea (si hay meta, el de la meta). */
  proyectoId: string | null;
  onProyectoChange: (v: string | null) => void;
  recurrencia: Recurrencia;
  onRecurrenciaChange: (r: Recurrencia) => void;
  /** Meta seleccionada (si hay). */
  metaId?: string | null;
  /** Nombre del proyecto al que está asignada la meta actual. Null si la meta existe sin proyecto. */
  metaProyectoNombre?: string | null;
}) {
  const field =
    "h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring";
  return (
    <section className="rounded-lg border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-center gap-2">
        <IconRepeat className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Proyecto y recurrencia
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="block">
          <span className="mb-1 block text-[11px] text-muted-foreground">
            Proyecto
          </span>
          {/* Issue #75: el proyecto es el ancla (filtra las metas) y sigue
              editable. Si hay meta, el valor es el de la meta (proyecto →
              meta → KR → tarea): el padre se encarga de limpiar la meta
              si deja de encajar. */}
          <select
            className={field}
            value={proyectoId ?? ""}
            onChange={(e) => onProyectoChange(e.target.value || null)}
          >
            <option value="">— Sin proyecto —</option>
            {proyectos.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre}</option>
            ))}
          </select>
          {metaId && (
            <p className="mt-1 text-[10px] text-muted-foreground">
              {metaProyectoNombre ? (
                <>
                  🔒 La tarea vive en{" "}
                  <strong className="text-foreground">{metaProyectoNombre}</strong>:{" "}
                  lo hereda de la meta. Cambia la meta para moverla.
                </>
              ) : (
                <>🔓 Meta huérfana · asígnale un proyecto en /metas para anidar la tarea</>
              )}
            </p>
          )}
        </div>
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted-foreground">Repetir</span>
          <select
            className={field}
            value={recurrencia.tipo ?? ""}
            onChange={(e) => {
              const v = (e.target.value || null) as RecurrenciaTipo;
              onRecurrenciaChange({
                tipo: v,
                dias_semana: v === "semanal" ? [1, 2, 3, 4, 5] : null,
                dia_mes: v === "mensual" ? 1 : null,
              });
            }}
          >
            <option value="">— No repetir —</option>
            <option value="diaria">Cada día</option>
            <option value="semanal">Cada semana (días…)</option>
            <option value="mensual">Cada mes (día…)</option>
          </select>
        </label>
      </div>

      {recurrencia.tipo === "semanal" && (
        <div className="mt-2">
          <span className="mb-1 block text-[11px] text-muted-foreground">
            Días de la semana
          </span>
          <div className="flex gap-1">
            {DIAS_SEMANA_LBL.map((lbl, i) => {
              const activo = (recurrencia.dias_semana ?? []).includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    const cur = recurrencia.dias_semana ?? [];
                    const next = activo ? cur.filter((d) => d !== i) : [...cur, i].sort();
                    onRecurrenciaChange({ ...recurrencia, dias_semana: next });
                  }}
                  className={`h-8 w-8 rounded-md border text-xs font-semibold ${
                    activo
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:border-foreground"
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {recurrencia.tipo === "mensual" && (
        <div className="mt-2 flex items-center gap-2">
          <span className="text-[11px] text-muted-foreground">Día del mes:</span>
          <input
            type="number"
            min={1}
            max={28}
            value={recurrencia.dia_mes ?? 1}
            onChange={(e) =>
              onRecurrenciaChange({
                ...recurrencia,
                dia_mes: Math.max(1, Math.min(28, Number(e.target.value) || 1)),
              })
            }
            className="h-8 w-16 rounded-md border border-input bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <span className="text-[11px] text-muted-foreground">(1–28)</span>
        </div>
      )}

      {recurrencia.tipo && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Al marcarla como hecha, se creará automáticamente una nueva copia.
        </p>
      )}
    </section>
  );
}

// ============================================================================
// Editor de Meta y KR — migration 0015
// Selecciona a qué meta y, opcionalmente, a qué resultado_periodo (KR)
// pertenece esta tarea. Si no se elige nada, la tarea va al inbox.
// Cuando se elige un KR, el meta_id se deriva automáticamente del KR.
// ============================================================================
function MetaKrEditor({
  metaId,
  resultadoId,
  onMetaChange,
  onResultadoChange,
  onMetaProyectoChange,
  proyectoId = null,
  proyectoNombre = null,
}: {
  metaId: string | null;
  resultadoId: string | null;
  onMetaChange: (v: string | null) => void;
  onResultadoChange: (v: string | null) => void;
  /**
   * Avisa al padre de de qué proyecto es la meta seleccionada. El padre lo
   * usa para el proyecto EFECTIVO de la tarea (proyecto → meta → KR → tarea:
   * si la meta es de un proyecto, la tarea vive en ese proyecto) y así no
   * depende de una segunda consulta que puede llegar tarde.
   */
  onMetaProyectoChange?: (proyectoId: string | null) => void;
  /**
   * Issue #75: si hay proyecto elegido, la lista de metas se FILTRA por él
   * (solo las metas de ese proyecto). Sin proyecto → todas, como hasta
   * ahora. Las metas huérfanas (sin proyecto) no salen cuando hay un
   * proyecto elegido: la tarea heredaría un proyecto que no encaja.
   */
  proyectoId?: string | null;
  /** Nombre del proyecto elegido, solo para el texto de ayuda. */
  proyectoNombre?: string | null;
}) {
  const { data: metas } = useData<MetaConPlan[]>(() => fetchMetasConProgreso(), []);
  const field =
    "h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring";

  // Solo metas activas (no archivadas) y con título.
  const metasActivas = (metas ?? []).filter(
    (m) => m.meta.estado !== "archivada" && (m.meta.titulo ?? "").trim().length > 0,
  );
  // Filtrado por proyecto (issue #75).
  const metasVisibles = proyectoId
    ? metasActivas.filter((m) => metaPerteneceAProyecto(m.meta, proyectoId))
    : metasActivas;

  // KRs de la meta seleccionada, ordenados por (año desc, nº periodo desc).
  const krDeMeta = metaId
    ? (metasVisibles.find((m) => m.meta.id === metaId)?.resultados ?? []).slice().sort(
        (a, b) =>
          b.periodo.anio - a.periodo.anio ||
          b.periodo.numero - a.periodo.numero ||
          (a.orden ?? 0) - (b.orden ?? 0),
      )
    : [];
  // De qué proyecto es la meta seleccionada (herencia proyecto → meta → tarea).
  // Se busca en TODAS las metas (no solo en las activas): si la meta está
  // archivada, la tarea sigue viviendo en su proyecto.
  const proyectoDeMetaSeleccionada = metaId
    ? ((metas ?? []).find((m) => m.meta.id === metaId)?.meta.proyecto_id ?? null)
    : null;

  // El padre necesita saberlo (para el proyecto efectivo y para el filtro).
  useEffect(() => {
    onMetaProyectoChange?.(proyectoDeMetaSeleccionada);
  }, [metaId, proyectoDeMetaSeleccionada, onMetaProyectoChange]);

  return (
    <section className="rounded-lg border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Meta y resultado clave
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted-foreground">Meta</span>
          <select
            className={field}
            value={metaId ?? ""}
            onChange={(e) => {
              const v = e.target.value || null;
              onMetaChange(v);
              // Al cambiar de meta, reseteamos el KR (pertenecía a la meta anterior).
              onResultadoChange(null);
            }}
          >
            <option value="">— Sin meta (queda en /tareas/inbox) —</option>
            {metasVisibles.map((m) => (
              <option key={m.meta.id} value={m.meta.id}>
                {(m.meta.codigo ? `${m.meta.codigo} · ` : "") + m.meta.titulo}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted-foreground">
            KR (resultado del trimestre)
          </span>
          <select
            className={field}
            value={resultadoId ?? ""}
            disabled={!metaId}
            onChange={(e) => onResultadoChange(e.target.value || null)}
          >
            <option value="">
              {metaId
                ? "— Sin KR (con meta, sin trimestre) —"
                : "— Elige primero una meta —"}
            </option>
            {krDeMeta.map((r) => (
              <option key={r.id} value={r.id}>
                {r.periodo.nombre} · {r.titulo}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-1.5 text-[11px] text-muted-foreground">
        {proyectoId ? (
          <>
            Solo se ven las metas del proyecto{" "}
            <strong className="text-foreground">
              {proyectoNombre ?? "seleccionado"}
            </strong>
            . Quita el proyecto si quieres ver todas.
          </>
        ) : (
          <>
            Cada tarea debe estar dentro de una meta → KR → tareas para que
            cuente hacia el scorecard de /metas/plan. Si la dejas sin asignar,
            la tarea va a /tareas/inbox (triaje).
          </>
        )}
      </p>
      {proyectoDeMetaSeleccionada && !proyectoId && (
        <p className="mt-1.5 rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-1.5 text-[11px] text-amber-700 dark:text-amber-400">
          Esta meta es de un proyecto: la tarea vive en él (proyecto → meta →
          KR → tarea). Si quieres otra cosa, quita la meta.
        </p>
      )}
    </section>
  );
}

// ============================================================================
// Editor de subtareas (desglose al máximo) — usado por EditarModal
// ============================================================================
function SubtareasEditor({
  subtareas,
  onChange,
  desgranando,
  iaError,
  onDesgranar,
  onLimpiar,
  onMover,
  tieneKey,
  tareaId,
  tareaTitulo,
}: {
  subtareas: Subtarea[];
  onChange: (next: Subtarea[]) => void;
  desgranando: boolean;
  iaError: string | null;
  onDesgranar: () => void;
  onLimpiar: () => void;
  onMover: (idx: number, dir: -1 | 1) => void;
  tieneKey: boolean;
  tareaId: string;
  tareaTitulo: string;
}) {
  function actualizar(idx: number, patch: Partial<Subtarea>) {
    onChange(subtareas.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }
  function eliminar(idx: number) {
    onChange(subtareas.filter((_, i) => i !== idx));
  }
  function anadir() {
    onChange([
      ...subtareas,
      { descripcion: "", tiempo_estimado_min: 5, hecho: false },
    ]);
  }
  const { iniciar, objetivo } = usePomodoro();

  const hechas = subtareas.filter((s) => s.hecho).length;
  const total = subtareas.length;
  const pct = total > 0 ? Math.round((hechas / total) * 100) : 0;

  return (
    <section className="rounded-lg border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Subtareas (desglose)
            </span>
            {total > 0 && (
              <span className="rounded-full border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                {hechas}/{total} · {pct}%
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            El primer micro-paso debe ser algo que puedas hacer físicamente en menos de 10 minutos. Después, desglosa el resto solo si ayuda a ejecutar.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {total > 0 && (
            <button
              type="button"
              onClick={onLimpiar}
              className="inline-flex items-center justify-center min-h-10 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-accent"
              title="Vaciar la lista"
            >
              Limpiar
            </button>
          )}
          <button
            type="button"
            onClick={onDesgranar}
            disabled={desgranando}
            className="inline-flex items-center justify-center min-h-10 gap-1.5 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white shadow-sm hover:opacity-90 disabled:opacity-50"
            title={tieneKey ? "Descomponer la tarea en micro-pazos con IA" : "Configura primero la API key"}
          >
            <IconSparkles className="h-3.5 w-3.5" />
            {desgranando ? "Desgranando…" : total > 0 ? "Regenerar" : "Desgranar al máximo posible"}
          </button>
        </div>
      </div>

      {!tieneKey && (
        <p className="mb-2 rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-1.5 text-[11px] text-amber-700 dark:text-amber-400">
          No hay API key de MiniMax configurada. Ve a{" "}
          <a href="/configuracion" className="underline">
            Configuración
          </a>{" "}
          para añadir una. Puedes seguir editando las subtareas a mano.
        </p>
      )}
      {iaError && (
        <p className="mb-2 rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1.5 text-[11px] text-red-600 dark:text-red-400">
          {iaError}
        </p>
      )}

      {total > 0 && (
        <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full bg-emerald-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      <ul className="space-y-1.5">
        {subtareas.map((s, idx) => {
          const enCurso =
            objetivo?.tarea_id === tareaId &&
            objetivo.subtarea_descripcion === s.descripcion.trim();
          return (
          <li
            key={idx}
            className="flex items-start gap-2 rounded-md border border-border bg-background px-2 py-1.5"
          >
            <span
              aria-hidden
              className="mt-2 w-4 shrink-0 text-right font-mono text-[10px] tabular-nums text-muted-foreground"
            >
              {idx + 1}
            </span>
            <input
              type="checkbox"
              checked={!!s.hecho}
              onChange={(e) => actualizar(idx, { hecho: e.target.checked })}
              className="mt-1.5 h-4 w-4 shrink-0 cursor-pointer accent-emerald-500"
              aria-label="Marcar como hecha"
            />
            <input
              type="text"
              value={s.descripcion}
              onChange={(e) => actualizar(idx, { descripcion: e.target.value })}
              placeholder="Micro-paso (verbo + objeto concreto)…"
              className={`min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-sm outline-none focus:border-input focus:bg-background ${
                s.hecho ? "text-muted-foreground line-through" : ""
              }`}
            />
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (!s.descripcion.trim()) return;
                  // Si la subtarea tiene un tiempo estimado propio, el timer
                  // se ajusta a ese tamaño. Si no, se usa el default (25 min).
                  // `s.id` existe en runtime cuando la subtarea viene de BD
                  // (TareaSubtarea), aunque el tipo wire (Subtarea) no lo declare.
                  const subtareaId = (s as { id?: string }).id ?? null;
                  const minutos = s.tiempo_estimado_min ?? 0;
                  iniciar({
                    tarea_id: tareaId,
                    tarea_titulo: tareaTitulo,
                    subtarea_id: subtareaId,
                    subtarea_descripcion: s.descripcion.trim(),
                    duracionSeg: minutos > 0 ? minutos * 60 : undefined,
                  });
                }}
                disabled={!s.descripcion.trim()}
                title={enCurso ? "Foco en curso — abrir Focus" : "Iniciar pomodoro sobre esta subtarea"}
                aria-label={enCurso ? "Foco en curso" : "Iniciar pomodoro sobre esta subtarea"}
                className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                  enCurso
                    ? "border-violet-500 bg-violet-500/10 text-violet-600 dark:text-violet-400"
                    : "border-border text-muted-foreground hover:border-violet-500/40 hover:bg-violet-500/5 hover:text-violet-600 dark:hover:text-violet-400"
                } disabled:opacity-40`}
              >
                <IconBolt className="h-3 w-3" />
                Focus
              </button>
              <input
                type="number"
                min={1}
                max={120}
                step={1}
                value={s.tiempo_estimado_min ?? ""}
                onChange={(e) =>
                  actualizar(idx, {
                    tiempo_estimado_min:
                      e.target.value === "" ? null : Math.max(1, Math.min(120, Number(e.target.value))),
                  })
                }
                className="w-12 rounded border border-input bg-background px-1 py-0.5 text-center text-xs outline-none focus:ring-1 focus:ring-ring"
                title="Minutos estimados (1–120, alimenta el timer del Focus)"
                aria-label="Minutos estimados"
              />
              <span className="text-[10px] text-muted-foreground">min</span>
              <div className="flex flex-col">
                <button
                  type="button"
                  onClick={() => onMover(idx, -1)}
                  disabled={idx === 0}
                  className="rounded px-1 text-xs text-muted-foreground hover:bg-accent disabled:opacity-30"
                  title="Subir"
                  aria-label="Subir"
                >
                  ▲
                </button>
                <button
                  type="button"
                  onClick={() => onMover(idx, 1)}
                  disabled={idx === subtareas.length - 1}
                  className="rounded px-1 text-xs text-muted-foreground hover:bg-accent disabled:opacity-30"
                  title="Bajar"
                  aria-label="Bajar"
                >
                  ▼
                </button>
              </div>
              <button
                type="button"
                onClick={() => eliminar(idx)}
                className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                title="Eliminar"
                aria-label="Eliminar"
              >
                <IconTrash className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={anadir}
        className="inline-flex items-center justify-center min-h-10 mt-2 w-full rounded-md border border-dashed border-border px-2 py-1.5 text-xs text-muted-foreground hover:bg-accent"
      >
        + Añadir subtarea a mano
      </button>
    </section>
  );
}

// ============================================================================
// Editor "lite" de subtareas — usado por CrearModal.
// El desglose con IA es SIEMPRE explícito (issue #75): hay un botón fijo
// ("Desgranar con IA" / "Regenerar") y la IA NO actúa por su cuenta al
// guardar. Se puede crear una tarea entera sin tocar la IA.
// ============================================================================
function SubtareasEditorLite({
  subtareas,
  onChange,
  desgranando,
  iaError,
  onDesgranar,
  tieneKey,
  abierto,
  onToggle,
}: {
  subtareas: Subtarea[];
  onChange: (next: Subtarea[]) => void;
  desgranando: boolean;
  iaError: string | null;
  onDesgranar: () => void;
  tieneKey: boolean;
  /** Panel plegable (el padre lo controla para poder abrirlo al desglosar). */
  abierto: boolean;
  onToggle: () => void;
}) {
  function actualizar(idx: number, patch: Partial<Subtarea>) {
    onChange(subtareas.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }
  function eliminar(idx: number) {
    onChange(subtareas.filter((_, i) => i !== idx));
  }
  function anadir() {
    onChange([...subtareas, { descripcion: "", tiempo_estimado_min: 5, hecho: false }]);
  }
  /** ORDEN DE EJECUCIÓN (issue #105): las subtareas se ejecutan en el
   *  orden en que están. Este editor "lite" (alta de tarea) también
   *  permite moverlas, como el editor completo. */
  function mover(idx: number, delta: number) {
    const j = idx + delta;
    if (j < 0 || j >= subtareas.length) return;
    const out = subtareas.slice();
    const [s] = out.splice(idx, 1);
    out.splice(j, 0, s);
    onChange(out);
  }
  const haySubtareas = subtareas.length > 0;
  return (
    <section className="rounded-lg border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center justify-between text-left"
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Subtareas (desglose)
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Opcional. Si la tarea es compleja, empieza por el primer movimiento concreto; la IA solo desglosa si se lo pides.
            </p>
          </div>
          <span className="ml-2 text-xs text-muted-foreground">
            {abierto ? "▾" : "▸"}
          </span>
        </button>
        <button
          type="button"
          onClick={onDesgranar}
          disabled={desgranando || !tieneKey}
          className="inline-flex shrink-0 items-center justify-center min-h-10 gap-1.5 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white shadow-sm hover:opacity-90 disabled:opacity-50"
          title={
            tieneKey
              ? "Descomponer la tarea en micro-pazos con IA (reemplaza los que haya)"
              : "Configura primero la API key"
          }
        >
          <IconSparkles className="h-3.5 w-3.5" />
          {desgranando
            ? "Desgranando…"
            : haySubtareas
              ? "Regenerar"
              : "Desgranar con IA"}
        </button>
      </div>

      {!tieneKey && abierto && (
        <p className="mb-2 rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-1.5 text-[11px] text-amber-700 dark:text-amber-400">
          No hay API key de MiniMax configurada. Ve a{" "}
          <a href="/configuracion" className="underline">
            Configuración
          </a>{" "}
          para añadir una. Puedes seguir editando las subtareas a mano.
        </p>
      )}
      {iaError && abierto && (
        <p className="mb-2 rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1.5 text-[11px] text-red-600 dark:text-red-400">
          {iaError}
        </p>
      )}

      {abierto && (
        <>
          {!haySubtareas ? (
            <p className="text-[11px] text-muted-foreground">
              Sin subtareas. Puedes escribirlas a mano, pedirle el desglose a la
              IA con el botón de arriba o dejar la tarea entera para otro
              momento.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {subtareas.map((s, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded-md border border-border bg-background px-2 py-1.5"
                >
                  <span
                    aria-hidden
                    className="mt-2 w-4 shrink-0 text-right font-mono text-[10px] tabular-nums text-muted-foreground"
                  >
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={s.descripcion}
                    onChange={(e) => actualizar(idx, { descripcion: e.target.value })}
                    placeholder="Micro-paso (verbo + objeto concreto)…"
                    className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-sm outline-none focus:border-input focus:bg-background"
                  />
                  <input
                    type="number"
                    min={1}
                    max={120}
                    step={1}
                    value={s.tiempo_estimado_min ?? ""}
                    onChange={(e) =>
                      actualizar(idx, {
                        tiempo_estimado_min:
                          e.target.value === "" ? null : Math.max(1, Math.min(120, Number(e.target.value))),
                      })
                    }
                    className="w-12 rounded border border-input bg-background px-1 py-0.5 text-center text-xs outline-none focus:ring-1 focus:ring-ring"
                    title="Minutos estimados (1–120)"
                    aria-label="Minutos estimados"
                  />
                  <span className="text-[10px] text-muted-foreground">min</span>
                  <div className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => mover(idx, -1)}
                      disabled={idx === 0}
                      className="rounded px-1 text-xs text-muted-foreground hover:bg-accent disabled:opacity-30"
                      title="Subir"
                      aria-label="Subir"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      onClick={() => mover(idx, 1)}
                      disabled={idx === subtareas.length - 1}
                      className="rounded px-1 text-xs text-muted-foreground hover:bg-accent disabled:opacity-30"
                      title="Bajar"
                      aria-label="Bajar"
                    >
                      ▼
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => eliminar(idx)}
                    className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    title="Eliminar"
                    aria-label="Eliminar"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={anadir}
            className="inline-flex items-center justify-center min-h-10 mt-2 w-full rounded-md border border-dashed border-border px-2 py-1.5 text-xs text-muted-foreground hover:bg-accent"
          >
            + Añadir subtarea a mano
          </button>
        </>
      )}
    </section>
  );
}

// ============================================================================
// Editor de criterio de terminación — "Esta tarea está HECHA cuando..."
// ============================================================================
function CriterioTerminacionEditor({
  value,
  onChange,
  titulo,
  descripcion,
  cfg,
  tieneKey,
}: {
  value: string;
  onChange: (next: string) => void;
  titulo: string;
  descripcion: string;
  cfg: { base_url: string; minimax_api_key: string | null; model: string };
  tieneKey: boolean;
}) {
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generar() {
    if (!titulo.trim()) {
      setError("Escribe primero un título para la tarea.");
      return;
    }
    setError(null);
    setGenerando(true);
    try {
      const { criterio_terminacion } = await generarCriterioTerminacionIA(
        cfg.base_url,
        cfg.minimax_api_key ?? "",
        cfg.model,
        {
          titulo,
          descripcion: descripcion || null,
          notas: null,
          criterioPrevio: value || null,
        },
      );
      if (criterio_terminacion) {
        onChange(criterio_terminacion);
      } else {
        setError(
          "La IA devolvió null. Probablemente el título describe un PROYECTO grande — pártelo en trozos pequeños antes de guardar.",
        );
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGenerando(false);
    }
  }

  const field =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";

  return (
    <section className="rounded-lg border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            🎯 Criterio de terminación
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Regla que ataca el «se me quedan a medias». Si no puedes escribirla, es un proyecto, no una tarea — pártelo.
          </p>
        </div>
        <button
          type="button"
          onClick={generar}
          disabled={generando || !tieneKey}
          className="inline-flex items-center justify-center min-h-10 inline-flex shrink-0 items-center gap-1.5 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white shadow-sm hover:opacity-90 disabled:opacity-50"
          title={tieneKey ? "Generar la frase con IA" : "Configura primero la API key"}
        >
          <IconSparkles className="h-3.5 w-3.5" />
          {generando ? "Generando…" : value ? "Regenerar" : "Generar con IA"}
        </button>
      </div>

      {!tieneKey && (
        <p className="mb-2 rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-1.5 text-[11px] text-amber-700 dark:text-amber-400">
          No hay API key de MiniMax configurada. Ve a{" "}
          <a href="/configuracion" className="underline">
            Configuración
          </a>{" "}
          para añadir una. Puedes escribirla a mano igualmente.
        </p>
      )}
      {error && (
        <p className="mb-2 rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1.5 text-[11px] text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <textarea
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Esta tarea está HECHA cuando __________."
        className={field}
      />
      {value && (
        <p className="mt-1 text-[10px] text-muted-foreground">
          Pulsa <kbd className="rounded border border-border bg-background px-1">Regenerar</kbd> para que la IA proponga una mejora.
        </p>
      )}
    </section>
  );
}

// ============================================================================
// Editor de adjuntos — drag&drop + lista + descargar/borrar
// ============================================================================
function AdjuntosEditor({
  tareaId,
  cola,
  setCola,
  onUpload,
}: {
  /** null = aún no existe la tarea (estamos en CrearModal) */
  tareaId: string | null;
  /** Cola de archivos pendientes de subir (modo crear) */
  cola: PendingFile[];
  setCola?: (next: PendingFile[] | ((prev: PendingFile[]) => PendingFile[])) => void;
  /** Callback tras crear/borrar (modo editar) — para recargar */
  onUpload?: () => void;
}) {
  const [existentes, setExistentes] = useState<TareaAdjunto[]>([]);
  const [loading, setLoading] = useState(true);
  const [subiendo, setSubiendo] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Carga inicial al tener tareaId
  useEffect(() => {
    if (!tareaId) return;
    let alive = true;
    fetchAdjuntosTarea(tareaId)
      .then((rows) => {
        if (alive) setExistentes(rows);
      })
      .catch((e) => alive && setError((e as Error).message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [tareaId]);

  function addFiles(files: FileList | File[]) {
    setError(null);
    const aceptados: PendingFile[] = [];
    for (const f of Array.from(files)) {
      if (f.size > MAX_ADJUNTO_BYTES) {
        setError(`"${f.name}" supera el límite de 10 MB.`);
        continue;
      }
      aceptados.push({ file: f, status: "pendiente" });
    }
    if (aceptados.length === 0) return;
    setCola?.((prev) => [...prev, ...aceptados]);
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const fileArr = Array.from(files);

    if (tareaId) {
      setError(null);
      setSubiendo(true);
      try {
        await subirAdjuntos(tareaId, fileArr, () => {});
        const rows = await fetchAdjuntosTarea(tareaId);
        setExistentes(rows);
        onUpload?.();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error al subir adjuntos");
      } finally {
        setSubiendo(false);
      }
    } else {
      addFiles(fileArr);
    }
  }

  async function quitarCola(idx: number) {
    setCola?.((prev) => prev.filter((_, i) => i !== idx));
  }

  async function borrarExistente(adj: TareaAdjunto) {
    if (!confirm(`¿Borrar "${adj.filename}"?`)) return;
    setError(null);
    try {
      await eliminarAdjunto(adj);
      const rows = await fetchAdjuntosTarea(adj.tarea_id);
      setExistentes(rows);
      onUpload?.();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function descargar(adj: TareaAdjunto) {
    try {
      const url = await signedUrlAdjunto(adj, 3600);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const total = (tareaId ? existentes.length : 0) + cola.length;

  return (
    <section className="rounded-lg border border-border bg-muted/30 p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              📎 Adjuntos
            </span>
            {total > 0 && (
              <span className="rounded-full border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                {total}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Documentos, datos o referencias necesarios para ejecutar. Máx 10 MB por archivo; se guardan en tu Storage privado.
          </p>
        </div>
      </div>

      {error && (
        <p className="mb-2 rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1.5 text-[11px] text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {tareaId && loading && (
        <p className="text-[11px] text-muted-foreground">Cargando adjuntos…</p>
      )}
      {tareaId && !loading && existentes.length > 0 && (
        <ul className="mb-2 space-y-1.5">
          {existentes.map((a) => (
            <li
              key={a.id}
              className="flex items-center gap-2 rounded-md border border-border bg-background px-2 py-1.5 text-sm"
            >
              <IconFile className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1 truncate">
                <div className="truncate">{a.filename}</div>
                <div className="text-[10px] text-muted-foreground">
                  {a.mime ? `${a.mime} · ` : ""}
                  {a.size_bytes != null ? formatBytes(a.size_bytes) : ""}
                </div>
              </div>
              <button
                type="button"
                onClick={() => descargar(a)}
                title="Descargar"
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <IconDownload className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => borrarExistente(a)}
                title="Borrar"
                className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <IconTrash className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!tareaId && cola.length > 0 && (
        <ul className="mb-2 space-y-1.5">
          {cola.map((p, idx) => (
            <li
              key={idx}
              className="flex items-center gap-2 rounded-md border border-border bg-background px-2 py-1.5 text-sm"
            >
              <IconFile className="h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1 truncate">
                <div className="truncate">{p.file.name}</div>
                <div className="text-[10px] text-muted-foreground">
                  {formatBytes(p.file.size)} · se subirá al guardar
                </div>
              </div>
              <button
                type="button"
                onClick={() => quitarCola(idx)}
                title="Quitar de la cola"
                className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <IconX className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-md border border-dashed px-3 py-4 text-center text-xs transition-colors ${
          dragOver
            ? "border-primary bg-primary/5 text-foreground"
            : "border-border text-muted-foreground"
        }`}
      >
        <IconUpload className="mb-1 h-5 w-5 opacity-60" />
        <p>
          Arrastra archivos aquí o{" "}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            elige desde tu dispositivo
          </button>
        </p>
        <p className="mt-0.5 text-[10px]">Uno o varios a la vez.</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
      {subiendo && (
        <p className="mt-2 text-[11px] text-muted-foreground">⏳ Subiendo…</p>
      )}
    </section>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ============================================================================
// EditarModal — abre una tarea existente y guarda cambios.
// ============================================================================
export function EditarModal({
  tarea,
  onClose,
  onChanged,
}: {
  tarea: Tarea;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { data: cfg } = useConfig();
  const { data: proyectos } = useData<Proyecto[]>(() => fetchProyectos(), []);
  const [form, setForm] = useState<{
    titulo: string;
    descripcion: string;
    prioridad: string;
    estado: string;
    deadline: string;
    fecha_fin: string;
    capa: string;
    pts: string;
    esfuerzo: string;
    criterio_terminacion: string;
  }>({
    titulo: tarea.titulo,
    descripcion: tarea.descripcion ?? "",
    prioridad: tarea.prioridad ?? "media",
    estado: tarea.estado,
    deadline: tarea.deadline ?? "",
    fecha_fin: tarea.fecha_fin ?? "",
    capa: tarea.capa ?? "",
    pts: tarea.pts != null ? String(tarea.pts) : "",
    esfuerzo: tarea.esfuerzo ?? "",
    criterio_terminacion: tarea.criterio_terminacion ?? "",
  });
  const [proyectoId, setProyectoId] = useState<string | null>(tarea.proyecto_id ?? null);
  const [recurrencia, setRecurrenciaState] = useState<Recurrencia>({
    tipo: tarea.recurrencia_tipo ?? null,
    dias_semana: tarea.recurrencia_dias_semana ?? null,
    dia_mes: tarea.recurrencia_dia_mes ?? null,
  });
  const [ambito, setAmbito] = useState<"personal" | "profesional" | null>(
    tarea.ambito ?? null,
  );
  const [metaId, setMetaId] = useState<string | null>(tarea.meta_id ?? null);
  const [resultadoId, setResultadoId] = useState<string | null>(
    tarea.resultado_periodo_id ?? null,
  );
  // Migration 0024 (issue #75): la tarea, si vive dentro de una meta,
  // hereda el proyecto de la meta (proyecto → meta → KR → tarea). El
  // MetaKrEditor nos avisa de de qué proyecto es la meta elegida (con sus
  // propios datos, sin una segunda consulta que llegue tarde).
  const [metaProyectoId, setMetaProyectoId] = useState<string | null>(null);
  const [tagsInput, setTagsInput] = useState<string>(
    (tarea.tags ?? []).join(", "),
  );
  const [subtareas, setSubtareas] = useState<Subtarea[]>(
    Array.isArray(tarea.subtareas) ? (tarea.subtareas as unknown as Subtarea[]) : [],
  );
  const [desgranando, setDesgranando] = useState(false);
  const [iaError, setIaError] = useState<string | null>(null);

  // Resolución de la jerarquía proyecto → meta → KR (migration 0024).
  const proyectoById = useMemo(
    () => new Map((proyectos ?? []).map((p) => [p.id, p])),
    [proyectos],
  );
  const metaProyectoNombre = metaProyectoId
    ? proyectoById.get(metaProyectoId)?.nombre ?? null
    : null;
  // Si hay meta con proyecto, el proyectoId efectivo de la tarea es ese
  // (sincronizamos al guardar). Si hay meta sin proyecto, forzamos null.
  // Si NO hay meta, respetamos el proyectoId que el usuario haya puesto
  // libremente (caso "tarea huérfana con casa para agrupación operativa").
  const proyectoIdEfectivo: string | null = metaId ? metaProyectoId : proyectoId;
  const [pending, startTransition] = useTransition();

  /**
   * Issue #75: el proyecto se elige antes que la meta y es lo que filtra
   * la lista de metas. Si al cambiar de proyecto la meta elegida ya no
   * encaja (es de otro proyecto o es huérfana), se limpia: también el KR,
   * que pertenecía a la meta anterior.
   */
  function cambiarProyecto(nuevo: string | null) {
    setProyectoId(nuevo);
    if (!metaId) return;
    if (!metaSigueTrasCambiarProyecto({ proyecto_id: metaProyectoId }, nuevo)) {
      setMetaId(null);
      setResultadoId(null);
      setMetaProyectoId(null);
    }
  }

  async function desgranar() {
    setIaError(null);
    setDesgranando(true);
    try {
      const nuevas = await desgranarTarea(tarea.id, cfg);
      setSubtareas(nuevas as unknown as Subtarea[]);
    } catch (e) {
      setIaError((e as Error).message);
    } finally {
      setDesgranando(false);
    }
  }

  function limpiarSubtareas() {
    if (subtareas.length === 0) return;
    if (!confirm("¿Vaciar la lista de subtareas?")) return;
    setSubtareas([]);
  }

  function moverSubtarea(idx: number, dir: -1 | 1) {
    setSubtareas((arr) => {
      const next = arr.slice();
      const j = idx + dir;
      if (j < 0 || j >= next.length) return next;
      [next[idx], next[j]] = [next[j], next[idx]];
      return next;
    });
  }

  const [guardarError, setGuardarError] = useState<string | null>(null);

  function guardar() {
    setGuardarError(null);
    startTransition(async () => {
      try {
        const tagsLimpios = tagsInput
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter((s) => s.length > 0);
        await actualizarTarea({
          id: tarea.id,
          titulo: form.titulo,
          descripcion: form.descripcion || null,
          prioridad: form.prioridad,
          estado: form.estado,
          deadline: form.deadline || null,
          fecha_fin: form.fecha_fin || null,
          capa: form.capa || null,
          pts: form.pts ? Number(form.pts) : null,
          esfuerzo: form.esfuerzo || null,
          criterio_terminacion: form.criterio_terminacion.trim() || null,
          // Jerarquía proyecto → meta → KR → tarea (migration 0024): si hay
          // meta, el proyecto va con ella. Si no hay meta, respetamos lo que
          // haya escrito el usuario (tarea huérfana con casa para agrupación).
          proyecto_id: proyectoIdEfectivo,
          ambito: ambito,
          tags: tagsLimpios,
          meta_id: metaId,
          resultado_periodo_id: resultadoId,
        });
        // Recurrencia: si cambia, se actualiza. Si antes era distinta
        // (incluida null), se sobreescribe con el setRecurrencia.
        await setRecurrencia(tarea.id, recurrencia);
        const limpias = subtareas
          .map((s) => ({
            descripcion: s.descripcion.trim(),
            tiempo_estimado_min:
              s.tiempo_estimado_min && s.tiempo_estimado_min > 0
                ? Math.round(s.tiempo_estimado_min)
                : null,
            hecho: !!s.hecho,
          }))
          .filter((s) => s.descripcion.length > 0);
        await reemplazarSubtareasTarea(tarea.id, limpias);
        onChanged();
        onClose();
      } catch (e: unknown) {
        const msg = errorMessage(e);
        console.error("[editarTarea] falló:", msg);
        setGuardarError(msg);
      }
    });
  }

  const field =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/50" aria-hidden="true" onClick={onClose} />
      <div className="safe-b relative flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-t-2xl border border-border bg-card shadow-lg sm:max-h-[calc(100dvh-2rem)] sm:rounded-xl">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-semibold">Editar tarea</h2>
          <button onClick={onClose} className="rounded-md p-1.5 hover:bg-accent" aria-label="Cerrar">
            <IconX className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
          <label className="block">
            <span className="mb-1 block text-xs text-muted-foreground">Título</span>
            <input className={field} value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-muted-foreground">Resultado y contexto de la tarea</span>
            <textarea rows={3} className={field} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="¿Qué resultado concreto debe producir esta tarea? Añade solo el contexto necesario para ejecutarla." />
          </label>

          {/* Issue #75: el MISMO orden que el alta ("Nueva tarea"): de lo
              que define la tarea a lo que la encaja. */}
          <CriterioTerminacionEditor
            value={form.criterio_terminacion}
            onChange={(v) => setForm({ ...form, criterio_terminacion: v })}
            titulo={form.titulo}
            descripcion={form.descripcion}
            cfg={cfg}
            tieneKey={!!cfg.minimax_api_key}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Prioridad</span>
              <select className={field} value={form.prioridad} onChange={(e) => setForm({ ...form, prioridad: e.target.value })}>
                {PRIORIDADES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Estado</span>
              <select className={field} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
                {ESTADOS.map((e) => (
                  <option key={e} value={e}>{e.replace("_", " ")}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Capa</span>
              <input className={field} value={form.capa} onChange={(e) => setForm({ ...form, capa: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Deadline (nota)</span>
              <input className={field} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} placeholder="esta semana, mañana…" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Fecha finalización</span>
              <input type="date" className={field} value={form.fecha_fin} onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Pts</span>
              <input type="number" step="0.5" className={field} value={form.pts} onChange={(e) => setForm({ ...form, pts: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Esfuerzo</span>
              <input className={field} value={form.esfuerzo} onChange={(e) => setForm({ ...form, esfuerzo: e.target.value })} />
            </label>
          </div>

          <AmbitoTagsEditor
            ambito={ambito}
            onAmbitoChange={setAmbito}
            tagsInput={tagsInput}
            onTagsInputChange={setTagsInput}
          />

          <ProyectoRecurrenciaEditor
            proyectos={proyectos ?? []}
            proyectoId={proyectoIdEfectivo}
            onProyectoChange={cambiarProyecto}
            recurrencia={recurrencia}
            onRecurrenciaChange={setRecurrenciaState}
            metaId={metaId}
            metaProyectoNombre={metaProyectoNombre}
          />

          <MetaKrEditor
            metaId={metaId}
            resultadoId={resultadoId}
            onMetaChange={setMetaId}
            onResultadoChange={setResultadoId}
            onMetaProyectoChange={setMetaProyectoId}
            proyectoId={proyectoIdEfectivo}
            proyectoNombre={
              proyectoIdEfectivo
                ? proyectoById.get(proyectoIdEfectivo)?.nombre ?? null
                : null
            }
          />

          <SubtareasEditor
            subtareas={subtareas}
            onChange={setSubtareas}
            desgranando={desgranando}
            iaError={iaError}
            onDesgranar={desgranar}
            onLimpiar={limpiarSubtareas}
            onMover={moverSubtarea}
            tieneKey={!!cfg.minimax_api_key}
            tareaId={tarea.id}
            tareaTitulo={tarea.titulo}
          />

          <AdjuntosEditor tareaId={tarea.id} cola={[]} setCola={() => {}} onUpload={() => {}} />

          <ComentariosTarea tareaId={tarea.id} />

          {/* Issue #132: lo que el asistente nocturno preparó para esta
              tarea (resumen, pasos ya hechos, pasos que te faltan y
              entregables). Antes de esto el flujo ERA ciego: preparaba y no
              se veía en ninguna pantalla. */}
          <PreparacionTarea tareaId={tarea.id} />
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-5 py-4">
          <span className="text-[11px] text-red-600 dark:text-red-400">{guardarError}</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-accent">
              Cancelar
            </button>
            <button
              onClick={guardar}
              disabled={pending}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {pending ? (guardarError ? "Error — reintentar" : "Guardando…") : "Guardar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// CrearModal — formulario vacío que crea una tarea nueva (con IA opcional).
// Si se pasa `onCreated`, se llama con el id de la tarea recién creada
// después de subir los adjuntos (antes de cerrar). Útil para auto-asignar
// la tarea al día correspondiente cuando se abre desde la página /semana.
// ============================================================================
export function CrearModal({
  onClose,
  onChanged,
  onCreated,
}: {
  onClose: () => void;
  onChanged: () => void;
  onCreated?: (tareaId: string) => void | Promise<void>;
}) {
  const { data: cfg } = useConfig();
  const { data: proyectos } = useData<Proyecto[]>(() => fetchProyectos(), []);
  const [form, setForm] = useState<{
    titulo: string;
    descripcion: string;
    prioridad: string;
    estado: string;
    deadline: string;
    fecha_fin: string;
    capa: string;
    pts: string;
    esfuerzo: string;
    criterio_terminacion: string;
  }>({
    titulo: "",
    descripcion: "",
    prioridad: "media",
    estado: "pendiente",
    deadline: "",
    fecha_fin: "",
    capa: "",
    pts: "",
    esfuerzo: "",
    criterio_terminacion: "",
  });
  const [proyectoId, setProyectoId] = useState<string | null>(null);
  const [recurrencia, setRecurrenciaState] = useState<Recurrencia>({ tipo: null });
  const [metaId, setMetaId] = useState<string | null>(null);
  const [resultadoId, setResultadoId] = useState<string | null>(null);
  // Migration 0024 (issue #75): la tarea hereda el proyecto de su meta. El
  // MetaKrEditor nos avisa de de qué proyecto es la meta elegida.
  const [metaProyectoId, setMetaProyectoId] = useState<string | null>(null);
  const [ambito, setAmbito] = useState<"personal" | "profesional" | null>(null);
  const [tagsInput, setTagsInput] = useState<string>("");
  const [subtareas, setSubtareas] = useState<Subtarea[]>([]);
  const [subtareasAbierto, setSubtareasAbierto] = useState(false);
  const [adjuntosCola, setAdjuntosCola] = useState<PendingFile[]>([]);
  const [desgranando, setDesgranando] = useState(false);
  const [iaError, setIaError] = useState<string | null>(null);
  const [adjMsg, setAdjMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [guardarError, setGuardarError] = useState<string | null>(null);

  // Resolución de la jerarquía proyecto → meta → KR (migration 0024). Va
  // DESPUÉS de los useState porque necesita `metaId` y `proyectoId`.
  const proyectoById = useMemo(
    () => new Map((proyectos ?? []).map((p) => [p.id, p])),
    [proyectos],
  );
  const metaProyectoNombre = metaProyectoId
    ? proyectoById.get(metaProyectoId)?.nombre ?? null
    : null;
  const proyectoIdEfectivo: string | null = metaId ? metaProyectoId : proyectoId;
  const proyectoNombre = proyectoIdEfectivo
    ? proyectoById.get(proyectoIdEfectivo)?.nombre ?? null
    : null;

  const tieneAdjuntos = adjuntosCola.length > 0;

  /**
   * Issue #75: el proyecto se elige ANTES que la meta y es lo que filtra
   * la lista de metas. Si al cambiar de proyecto la meta elegida ya no
   * encaja (es de otro proyecto o es huérfana), se limpia: también el KR,
   * que pertenecía a la meta anterior.
   */
  function cambiarProyecto(nuevo: string | null) {
    setProyectoId(nuevo);
    if (!metaId) return;
    // Si la meta no encaja con el proyecto nuevo (es de otro proyecto, es
    // huérfana o el proyecto se queda vacío), se limpia: también el KR,
    // que pertenecía a la meta anterior. Es preferible quedarse sin meta
    // que guardar una tarea con una meta de otro proyecto.
    if (!metaSigueTrasCambiarProyecto({ proyecto_id: metaProyectoId }, nuevo)) {
      setMetaId(null);
      setResultadoId(null);
      setMetaProyectoId(null);
    }
  }

  /**
   * Desglose con IA — SIEMPRE a petición explícita (issue #75). No se llama
   * al guardar: se puede crear una tarea entera sin IA.
   */
  async function desgranar() {
    if (!cfg.minimax_api_key) {
      setIaError(
        "No hay API key de MiniMax configurada. Añádela en Configuración para desglosar con IA.",
      );
      return;
    }
    if (!form.titulo.trim()) {
      setIaError("Escribe primero un título para la tarea.");
      return;
    }
    setIaError(null);
    setDesgranando(true);
    try {
      const { subtareas: nuevas } = await desgranarTareaIA(
        cfg.base_url,
        cfg.minimax_api_key,
        cfg.model,
        {
          titulo: form.titulo.trim(),
          descripcion: form.descripcion || null,
          notas: null,
          // Si ya hay subtareas, la IA las mejora o las reemplaza (mismo
          // prompt que el botón "Regenerar" de editar tarea).
          subtareasPrevias: subtareas.length > 0 ? subtareas : null,
        },
      );
      if (nuevas.length > 0) {
        setSubtareas(nuevas);
        setSubtareasAbierto(true);
      } else {
        setIaError("La IA no propuso ningún micro-paso. Prueba a afinar el título.");
      }
    } catch (e) {
      setIaError((e as Error).message);
    } finally {
      setDesgranando(false);
    }
  }

  function guardar() {
    if (!form.titulo.trim()) return;
    setAdjMsg(null);
    setGuardarError(null);
    startTransition(async () => {
      try {
        const subtareasLimpias = subtareas
          .map((s) => ({
            descripcion: s.descripcion.trim(),
            tiempo_estimado_min:
              s.tiempo_estimado_min && s.tiempo_estimado_min > 0
                ? Math.round(s.tiempo_estimado_min)
                : null,
            hecho: !!s.hecho,
          }))
          .filter((s) => s.descripcion.length > 0);

        const tagsLimpios = tagsInput
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter((s) => s.length > 0);

        // Issue #75: se crea la tarea TAL CUAL está el formulario. La IA
        // solo actúa si el usuario la ha pedido (criterio de terminación o
        // desglose). Antes, guardar sin subtareas disparaba la IA sola.
        const creada = await crearTarea({
          titulo: form.titulo.trim(),
          descripcion: form.descripcion || null,
          prioridad: form.prioridad,
          estado: form.estado,
          deadline: form.deadline || null,
          fecha_fin: form.fecha_fin || null,
          capa: form.capa || null,
          pts: form.pts ? Number(form.pts) : null,
          esfuerzo: form.esfuerzo || null,
          ambito: ambito,
          tags: tagsLimpios,
          criterio_terminacion: form.criterio_terminacion.trim() || null,
          subtareas: subtareasLimpias.length > 0 ? subtareasLimpias : null,
          meta_id: metaId,
          resultado_periodo_id: resultadoId,
        });

        // Proyecto y recurrencia (post-creación, no bloquea la creación):
        // si falla, la tarea ya está creada, no se pierde nada.
        // Si hay meta, el proyectoIdEfectivo es el derivado de la meta
        // (puede ser null si la meta es huérfana). Si no hay meta,
        // respetamos lo que el usuario haya puesto en el campo libre.
        if (proyectoIdEfectivo) {
          await actualizarTarea({
            id: creada.id,
            proyecto_id: proyectoIdEfectivo,
          }).catch((e) =>
            console.warn("[CrearModal] set proyecto falló:", e),
          );
        } else if (metaId && !metaProyectoId) {
          // Hay meta pero sin proyecto: forzamos null explícito para limpiar
          // cualquier proyecto_id residual que la tarea pudiera tener.
          await actualizarTarea({ id: creada.id, proyecto_id: null }).catch(
            (e) =>
              console.warn("[CrearModal] limpiar proyecto huérfano falló:", e),
          );
        }
        if (recurrencia.tipo) {
          await setRecurrencia(creada.id, recurrencia).catch((e) =>
            console.warn("[CrearModal] set recurrencia falló:", e),
          );
        }

        if (tieneAdjuntos) {
          setAdjMsg(`⏳ Subiendo ${adjuntosCola.length} adjunto(s)…`);
          const files = adjuntosCola.map((p) => p.file);
          const subidos = await subirAdjuntos(creada.id, files, () => {});
          const fallaron = files.length - subidos.length;
          setAdjMsg(
            fallaron === 0
              ? `✓ ${subidos.length} adjunto(s) subido(s)`
              : `⚠️ ${subidos.length} subido(s), ${fallaron} fallaron`,
          );
        }

        // Hook para la página que abrió el modal (ej: auto-asignar al día).
        if (onCreated) {
          try {
            await onCreated(creada.id);
          } catch (e) {
            console.warn("[CrearModal] onCreated lanzó:", e);
          }
        }

        onChanged();
        onClose();
      } catch (e: unknown) {
        const msg = errorMessage(e);
        console.error("[crearTarea] falló:", msg);
        setGuardarError(msg);
      }
    });
  }

  const field =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/50" aria-hidden="true" onClick={onClose} />
      <div className="safe-b relative flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-t-2xl border border-border bg-card shadow-lg sm:max-h-[calc(100dvh-2rem)] sm:rounded-xl">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-semibold">Nueva tarea</h2>
          <button onClick={onClose} className="rounded-md p-1.5 hover:bg-accent" aria-label="Cerrar">
            <IconX className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {/* Issue #75: el orden va de "qué es la tarea" a "dónde encaja":
              título → descripción → criterio de terminación → prioridad/estado →
              ámbito/tags → proyecto → meta/KR → subtareas → adjuntos. */}
          <label className="block">
            <span className="mb-1 block text-xs text-muted-foreground">Título *</span>
            <input
              className={field}
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-muted-foreground">Resultado y contexto de la tarea</span>
            <textarea
              rows={3}
              className={field}
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              placeholder="¿Qué resultado concreto debe producir esta tarea? Añade solo el contexto necesario para ejecutarla."
            />
          </label>

          <CriterioTerminacionEditor
            value={form.criterio_terminacion}
            onChange={(v) => setForm({ ...form, criterio_terminacion: v })}
            titulo={form.titulo}
            descripcion={form.descripcion}
            cfg={cfg}
            tieneKey={!!cfg.minimax_api_key}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Prioridad</span>
              <select className={field} value={form.prioridad} onChange={(e) => setForm({ ...form, prioridad: e.target.value })}>
                {PRIORIDADES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Estado</span>
              <select className={field} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
                {ESTADOS.map((e) => (
                  <option key={e} value={e}>{e.replace("_", " ")}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Capa</span>
              <input className={field} value={form.capa} onChange={(e) => setForm({ ...form, capa: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Deadline (nota)</span>
              <input className={field} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} placeholder="esta semana, mañana…" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Fecha finalización</span>
              <input type="date" className={field} value={form.fecha_fin} onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Pts</span>
              <input type="number" step="0.5" className={field} value={form.pts} onChange={(e) => setForm({ ...form, pts: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">Esfuerzo</span>
              <input className={field} value={form.esfuerzo} onChange={(e) => setForm({ ...form, esfuerzo: e.target.value })} />
            </label>
          </div>

          <AmbitoTagsEditor
            ambito={ambito}
            onAmbitoChange={setAmbito}
            tagsInput={tagsInput}
            onTagsInputChange={setTagsInput}
          />

          <ProyectoRecurrenciaEditor
            proyectos={proyectos ?? []}
            proyectoId={proyectoIdEfectivo}
            onProyectoChange={cambiarProyecto}
            recurrencia={recurrencia}
            onRecurrenciaChange={setRecurrenciaState}
            metaId={metaId}
            metaProyectoNombre={metaProyectoNombre}
          />

          <MetaKrEditor
            metaId={metaId}
            resultadoId={resultadoId}
            onMetaChange={setMetaId}
            onResultadoChange={setResultadoId}
            onMetaProyectoChange={setMetaProyectoId}
            proyectoId={proyectoIdEfectivo}
            proyectoNombre={proyectoNombre}
          />

          <SubtareasEditorLite
            subtareas={subtareas}
            onChange={setSubtareas}
            desgranando={desgranando}
            iaError={iaError}
            onDesgranar={desgranar}
            tieneKey={!!cfg.minimax_api_key}
            abierto={subtareasAbierto}
            onToggle={() => setSubtareasAbierto((v) => !v)}
          />

          <AdjuntosEditor
            tareaId={null}
            cola={adjuntosCola}
            setCola={setAdjuntosCola}
          />
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-5 py-4">
          <span className="text-[11px] text-red-600 dark:text-red-400">
            {guardarError ?? adjMsg ?? ""}
          </span>
          <div className="flex gap-2">
            <button onClick={onClose} className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-accent">
              Cancelar
            </button>
            <button
              onClick={guardar}
              disabled={pending || !form.titulo.trim()}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {pending ? (guardarError ? "Error — reintentar" : "Creando…") : "Crear tarea"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}