"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  fetchKRsFocoSemanal,
  fetchKrsOverview,
  fetchMetas,
  fetchProyectos,
  fetchRitualSemanal,
  fetchTareasDiaRitual,
  fetchTareasPorIds,
} from "@/lib/queries";
import { useData } from "@/lib/useData";
import { leerInforme } from "@/lib/ritual/informe";
import { DIAS_SEMANA, getCurrentISOWeek } from "@/lib/semana";

export default function FocoPage() {
  const semana = getCurrentISOWeek();
  const proyectosQ = useData(() => fetchProyectos(), []);
  const metasQ = useData(() => fetchMetas(), []);
  const krsQ = useData(() => fetchKrsOverview(), { filas: [], aviso: null });
  const ritualQ = useData(
    () => fetchRitualSemanal(semana.anio, semana.semana_iso),
    null,
    [semana.anio, semana.semana_iso],
  );
  const focoKrsQ = useData(
    () => fetchKRsFocoSemanal(semana.anio, semana.semana_iso),
    [],
    [semana.anio, semana.semana_iso],
  );
  const tareasDiaQ = useData(
    () => fetchTareasDiaRitual(semana.anio, semana.semana_iso),
    [],
    [semana.anio, semana.semana_iso],
  );

  const idsTareas = useMemo(
    () => [...new Set((tareasDiaQ.data ?? []).map((r) => r.tarea_id))],
    [tareasDiaQ.data],
  );
  const tareasQ = useData(
    () => fetchTareasPorIds(idsTareas),
    [],
    [idsTareas.join(",")],
  );

  const informe = leerInforme(ritualQ.data?.informe);
  const proyectos = proyectosQ.data ?? [];
  const metas = metasQ.data ?? [];
  const krs = krsQ.data?.filas ?? [];
  const tareas = tareasQ.data ?? [];

  const proyectosFoco = useMemo(() => {
    const porId = new Map(proyectos.map((p) => [p.id, p]));
    return (informe?.proyectos_foco ?? [])
      .map((id) => porId.get(id))
      .filter((p): p is (typeof proyectos)[number] => !!p);
  }, [informe, proyectos]);

  const proyectoIds = useMemo(
    () => new Set(informe?.proyectos_foco ?? []),
    [informe],
  );

  const metasFoco = useMemo(
    () =>
      metas
        .filter((m) => m.es_wig && !!m.proyecto_id && proyectoIds.has(m.proyecto_id))
        .sort((a, b) => (a.wig_orden ?? 9) - (b.wig_orden ?? 9)),
    [metas, proyectoIds],
  );

  const metasFueraDeFoco = useMemo(
    () => metas.filter((m) => m.es_wig && (!m.proyecto_id || !proyectoIds.has(m.proyecto_id))),
    [metas, proyectoIds],
  );

  const metaIds = useMemo(() => new Set(metasFoco.map((m) => m.id)), [metasFoco]);

  const krsWig = useMemo(
    () =>
      krs
        .filter((f) => !!f.kr.es_wig && !!f.meta && metaIds.has(f.meta.id))
        .sort((a, b) => (a.kr.wig_orden ?? 9) - (b.kr.wig_orden ?? 9)),
    [krs, metaIds],
  );

  const tareasPorId = useMemo(
    () => new Map(tareas.map((t) => [t.id, t])),
    [tareas],
  );

  const dias = useMemo(
    () =>
      DIAS_SEMANA.map((d) => ({
        ...d,
        tareas: (tareasDiaQ.data ?? [])
          .filter((r) => r.dia_semana === d.id)
          .map((r) => tareasPorId.get(r.tarea_id))
          .filter((t): t is (typeof tareas)[number] => !!t),
      })),
    [tareasDiaQ.data, tareasPorId],
  );

  const cargando =
    proyectosQ.loading ||
    metasQ.loading ||
    krsQ.loading ||
    ritualQ.loading ||
    focoKrsQ.loading ||
    tareasDiaQ.loading ||
    tareasQ.loading;

  const errores = [
    proyectosQ.error,
    metasQ.error,
    krsQ.error,
    ritualQ.error,
    focoKrsQ.error,
    tareasDiaQ.error,
    tareasQ.error,
  ].filter(Boolean);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-400">
            FOODAY · productividad
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Foco</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Semana {semana.semana_iso} · {semana.anio}. De los proyectos estratégicos al trabajo concreto de cada día.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/ritual-semanal"
            className="rounded-md border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            Revisar plan semanal
          </Link>
          <Link
            href="/semana"
            className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Ver semana
          </Link>
        </div>
      </header>

      {errores.length > 0 && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          No se han podido cargar todos los datos del foco. Puedes seguir utilizando el plan semanal y volver a cargar esta página.
        </p>
      )}

      {cargando ? (
        <p className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          Cargando las fases del foco…
        </p>
      ) : (
        <>
          <Fase numero="1" titulo="Proyectos · foco estratégico" descripcion="Los proyectos que marcan la dirección de esta semana. El orden es su prioridad.">
            {proyectosFoco.length > 0 ? (
              <ol className="space-y-2">
                {proyectosFoco.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-lg border border-violet-500/25 bg-background px-3 py-2.5">
                    <Orden n={i + 1} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{p.nombre}</p>
                      <p className="text-xs text-muted-foreground">{p.estado === "pausado" ? "En pausa" : "Proyecto estratégico"}</p>
                    </div>
                    <Link href={`/proyectos`} className="text-xs text-muted-foreground underline underline-offset-4">Abrir</Link>
                  </li>
                ))}
              </ol>
            ) : (
              <Vacio>Esta semana todavía no has guardado los proyectos de foco estratégico. Selecciónalos en la primera fase del plan semanal.</Vacio>
            )}
          </Fase>

          <Fase numero="2" titulo="Metas · WIGs de los proyectos" descripcion="Hasta tres metas elegidas entre las que pertenecen a los proyectos estratégicos.">
            {metasFoco.length > 0 ? (
              <ol className="space-y-2">
                {metasFoco.map((m, i) => (
                  <li key={m.id} className="rounded-lg border border-border bg-background px-3 py-2.5">
                    <div className="flex items-start gap-2">
                      <Orden n={i + 1} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{m.titulo}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {proyectos.find((p) => p.id === m.proyecto_id)?.nombre ?? "Proyecto"}
                          {m.fase ? ` · ${m.fase}` : ""}
                        </p>
                      </div>
                      <Link href={`/metas/detalle?id=${m.id}`} className="text-xs text-muted-foreground underline underline-offset-4">Abrir</Link>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <Vacio>Cuando selecciones los proyectos, elige aquí las tres metas que más contribuyen a su avance.</Vacio>
            )}
            {metasFueraDeFoco.length > 0 && (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                Hay {metasFueraDeFoco.length} meta(s) marcadas como WIG fuera de los proyectos seleccionados. No cuentan para esta cadena de foco; puedes revisarlas en Metas.
              </p>
            )}
          </Fase>

          <Fase numero="3" titulo="Key Results · resultados que impulsan las metas" descripcion="Los KRs marcados como WIG dentro de las metas seleccionadas. El foco semanal indica en cuáles pones horas esta semana.">
            {krsWig.length > 0 ? (
              <ol className="space-y-2">
                {krsWig.map((f, i) => (
                  <li key={f.kr.id} className="rounded-lg border border-border bg-background px-3 py-2.5">
                    <div className="flex items-start gap-2">
                      <Orden n={i + 1} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{f.kr.titulo}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{f.meta?.titulo}</p>
                        {f.kr.valor_objetivo != null && (
                          <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                            Avance: {f.kr.valor_actual ?? 0} / {f.kr.valor_objetivo}{f.kr.unidad ? ` ${f.kr.unidad}` : ""}
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <Vacio>Selecciona hasta tres KRs de las metas WIG en la fase de Key Results del plan semanal.</Vacio>
            )}
            <div className="mt-4 border-t border-border pt-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">KRs en foco esta semana</h3>
              {(focoKrsQ.data ?? []).length > 0 ? (
                <ul className="mt-2 space-y-1.5">
                  {focoKrsQ.data.map((f) => (
                    <li key={f.kr.id} className="rounded-md bg-muted/40 px-3 py-2 text-sm">
                      <span className="font-medium">{f.kr.titulo}</span>
                      <span className="block text-xs text-muted-foreground">{f.meta.titulo}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">Todavía no hay KRs en foco semanal.</p>
              )}
            </div>
          </Fase>

          <Fase numero="4" titulo="Trabajo diario" descripcion="Las tareas concretas que has comprometido para cada día, a partir de los KRs y las prioridades de la semana.">
            <div className="grid gap-2 sm:grid-cols-2">
              {dias.map((d) => (
                <div key={d.id} className="rounded-lg border border-border bg-background p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{d.nombre}</h3>
                    <span className="text-xs tabular-nums text-muted-foreground">{d.tareas.length}/3</span>
                  </div>
                  {d.tareas.length > 0 ? (
                    <ul className="mt-2 space-y-1.5">
                      {d.tareas.map((t) => (
                        <li key={t.id} className="flex items-start gap-2 text-sm">
                          <span className="mt-0.5 text-violet-600 dark:text-violet-400">•</span>
                          <span>{t.titulo}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">Sin tareas comprometidas.</p>
                  )}
                </div>
              ))}
            </div>
          </Fase>
        </>
      )}

      <p className="text-xs text-muted-foreground">
        Esta página solo consulta las selecciones guardadas. Para cambiarlas utiliza el plan semanal; si la IA no está disponible, puedes hacer todo el proceso manualmente.
      </p>
    </div>
  );
}

function Fase({
  numero,
  titulo,
  descripcion,
  children,
}: {
  numero: string;
  titulo: string;
  descripcion: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <header className="mb-3 flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-sm font-bold text-violet-700 dark:text-violet-300">{numero}</span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{titulo}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{descripcion}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

function Orden({ n }: { n: number }) {
  return <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-xs font-bold text-violet-700 dark:text-violet-300">{n}</span>;
}

function Vacio({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">{children}</p>;
}
