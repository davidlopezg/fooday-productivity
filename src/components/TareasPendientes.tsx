"use client";

import type { ChangeEvent } from "react";

export const PREGUNTAS_SEGUIMIENTO = [
  { key: "objetivo", titulo: "¿Qué quería conseguir?", descripcion: "Objetivo original de la tarea." },
  { key: "hecho", titulo: "¿Qué he hecho hasta ahora?", descripcion: "Trabajo realizado y cambios aplicados." },
  { key: "ultimo_paso", titulo: "¿Dónde me he quedado?", descripcion: "Último paso completado." },
  { key: "pendiente", titulo: "¿Qué queda pendiente?", descripcion: "Pasos concretos para terminar." },
  { key: "problema", titulo: "¿Qué problema ha aparecido?", descripcion: "Errores, bloqueos o decisiones pendientes." },
  { key: "probado", titulo: "¿Qué he probado?", descripcion: "Soluciones intentadas y resultados." },
  { key: "siguiente_paso", titulo: "¿Cuál es el siguiente paso exacto?", descripcion: "Qué debo hacer al volver, sin repetir trabajo." },
  { key: "no_tocar", titulo: "¿Hay algo que no deba tocar?", descripcion: "Restricciones y decisiones ya tomadas." },
  { key: "estado", titulo: "¿En qué estado real está la tarea?", descripcion: "¿Terminada, parcialmente ejecutada, bloqueada o pendiente de comprobar?" },
  { key: "necesito", titulo: "¿Qué necesito para poder continuar?", descripcion: "Qué hace falta para poder retomar la tarea." },
] as const;

export type ClaveSeguimiento = (typeof PREGUNTAS_SEGUIMIENTO)[number]["key"];
export type TareaPendiente = {
  tarea: string;
  respuestas: Record<ClaveSeguimiento, string>;
};

const RESPUESTAS_VACIAS = (): Record<ClaveSeguimiento, string> => ({
  objetivo: "", hecho: "", ultimo_paso: "", pendiente: "", problema: "",
  probado: "", siguiente_paso: "", no_tocar: "", estado: "", necesito: "",
});

export function leerTareasPendientes(raw: string | null | undefined): TareaPendiente[] {
  if (!raw?.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed && typeof parsed === "object" &&
      "version" in parsed && parsed.version === 1 &&
      "tareas" in parsed && Array.isArray(parsed.tareas)
    ) {
      return parsed.tareas
        .filter((item): item is { tarea?: unknown; respuestas?: unknown } => !!item && typeof item === "object")
        .map((item) => {
          const respuestas = RESPUESTAS_VACIAS();
          if (item.respuestas && typeof item.respuestas === "object") {
            for (const pregunta of PREGUNTAS_SEGUIMIENTO) {
              const value = (item.respuestas as Record<string, unknown>)[pregunta.key];
              respuestas[pregunta.key] = typeof value === "string" ? value : "";
            }
          }
          return { tarea: typeof item.tarea === "string" ? item.tarea : "", respuestas };
        });
    }
  } catch {
    // Los registros anteriores guardaban texto plano: se conservan como tareas.
  }
  return raw.split("\n").map((line) => line.trim()).filter(Boolean).map((tarea) => ({
    tarea,
    respuestas: RESPUESTAS_VACIAS(),
  }));
}

export function guardarTareasPendientes(tareas: TareaPendiente[]): string | null {
  const validas = tareas.filter((t) => t.tarea.trim());
  return validas.length ? JSON.stringify({ version: 1, tareas: validas }) : null;
}

export function TareasPendientesEditor({
  value,
  onChange,
}: {
  value: TareaPendiente[];
  onChange: (tareas: TareaPendiente[]) => void;
}) {
  function actualizar(index: number, tarea: TareaPendiente) {
    onChange(value.map((actual, i) => i === index ? tarea : actual));
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold">Tareas que no pudiste terminar</h3>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Añade cada tarea pendiente por separado y completa su seguimiento para poder retomarla sin perder contexto.
        </p>
        <button
          type="button"
          onClick={() => onChange([...value, { tarea: "", respuestas: RESPUESTAS_VACIAS() }])}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-accent"
        >
          + Añadir tarea
        </button>
      </div>

      {value.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
          Todavía no has añadido tareas pendientes.
        </div>
      ) : value.map((item, index) => (
        <section key={index} className="space-y-3 rounded-xl border border-border bg-background/60 p-3">
          <div className="flex items-start gap-2">
            <label className="min-w-0 flex-1">
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">Tarea pendiente {index + 1}</span>
              <textarea
                value={item.tarea}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) => actualizar(index, { ...item, tarea: e.target.value })}
                rows={2}
                placeholder="Describe la tarea que no has podido terminar…"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <button
              type="button"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              aria-label={`Eliminar tarea ${index + 1}`}
              className="mt-5 rounded-md border border-border px-2.5 py-2 text-sm text-muted-foreground hover:bg-accent"
            >
              Eliminar
            </button>
          </div>

          <div className="space-y-3 border-t border-border pt-3">
            <h4 className="text-sm font-semibold">Seguimiento de la tarea</h4>
            {PREGUNTAS_SEGUIMIENTO.map((pregunta, preguntaIndex) => (
              <label key={pregunta.key} className="block">
                <span className="mb-1 block text-sm font-medium">
                  {preguntaIndex + 1}. {pregunta.titulo}
                </span>
                <span className="mb-1 block text-xs text-muted-foreground">{pregunta.descripcion}</span>
                <textarea
                  value={item.respuestas[pregunta.key]}
                  onChange={(e: ChangeEvent<HTMLTextAreaElement>) => actualizar(index, {
                    ...item,
                    respuestas: { ...item.respuestas, [pregunta.key]: e.target.value },
                  })}
                  rows={2}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </label>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function TareasPendientesResumen({ raw }: { raw: string | null | undefined }) {
  const tareas = leerTareasPendientes(raw);
  return (
    <section className="sm:col-span-2 space-y-3">
      <h3 className="text-sm font-semibold">Tareas que no pudiste terminar</h3>
      {!tareas.length ? (
        <p className="text-sm text-muted-foreground">No hay tareas pendientes registradas.</p>
      ) : tareas.map((item, index) => (
        <article key={index} className="rounded-lg border border-border bg-background/50 p-3">
          <h4 className="whitespace-pre-wrap text-sm font-semibold">
            {item.tarea || `Tarea ${index + 1} (sin título)`}
          </h4>
          <dl className="mt-3 space-y-3">
            {PREGUNTAS_SEGUIMIENTO.map((pregunta, preguntaIndex) => {
              const respuesta = item.respuestas[pregunta.key]?.trim();
              return (
                <div key={pregunta.key}>
                  <dt className="text-xs font-semibold text-muted-foreground">
                    {preguntaIndex + 1}. {pregunta.titulo}
                  </dt>
                  <dd className="mt-0.5 text-xs text-muted-foreground">{pregunta.descripcion}</dd>
                  <dd className="mt-1 whitespace-pre-wrap text-sm">
                    {respuesta || <span className="italic text-muted-foreground">Sin respuesta</span>}
                  </dd>
                </div>
              );
            })}
          </dl>
        </article>
      ))}
    </section>
  );
}
