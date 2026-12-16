"use client";

import Link from "next/link";
import { useData } from "@/lib/useData";
import { fetchContadores, fetchTareas } from "@/lib/queries";
import type { Tarea } from "@/lib/types";

type PreviewData = {
  contadores: Awaited<ReturnType<typeof fetchContadores>>;
  tareas: Tarea[];
};

const PRIMARY = [
  { href: "/ux-preview", label: "Hoy" },
  { href: "/captura", label: "Bandeja" },
  { href: "/norte", label: "Dirección" },
  { href: "/semana", label: "Semana" },
  { href: "/informes", label: "Revisión" },
];

const GROUPS = [
  {
    label: "Dirección",
    items: [
      { href: "/areas", label: "Áreas" },
      { href: "/proyectos", label: "Proyectos" },
      { href: "/escenarios", label: "Escenarios" },
      { href: "/metas", label: "Metas" },
      { href: "/krs", label: "Resultados clave (KRs)" },
      { href: "/metas/plan", label: "Plan trimestral" },
    ],
  },
  {
    label: "Ejecución",
    items: [
      { href: "/tareas", label: "Todas las tareas" },
      { href: "/tareas/inbox", label: "Inbox de tareas" },
      { href: "/tareas/pendientes-respuesta", label: "Pendientes de respuesta" },
      { href: "/pipeline", label: "Prioridad" },
      { href: "/matriz", label: "Matriz Eisenhower" },
      { href: "/plan-diario", label: "Plan diario" },
      { href: "/plan-diario/historico", label: "Histórico de planes" },
      { href: "/calendario", label: "Calendario" },
      { href: "/focus", label: "Focus" },
      { href: "/pagos", label: "Pagos" },
    ],
  },
  {
    label: "Revisión y bienestar",
    items: [
      { href: "/ritual-semanal", label: "Ritual semanal" },
      { href: "/ritual-semanal/historial", label: "Historial del ritual" },
      { href: "/dias-malos", label: "Días malos" },
      { href: "/tareas/completadas", label: "Tareas completadas" },
      { href: "/estatus", label: "Estatus diario" },
      { href: "/dashboard-emocional", label: "Dashboard emocional" },
    ],
  },
  {
    label: "Sistema",
    items: [
      { href: "/agente", label: "Agente" },
      { href: "/agentes", label: "Centro de agentes" },
      { href: "/metodologia", label: "Metodología" },
      { href: "/docs", label: "Documentación" },
      { href: "/configuracion", label: "Configuración" },
    ],
  },
];

function NavLink({ href, label, active = false }: { href: string; label: string; active?: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active
        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900"}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />
      {label}
    </Link>
  );
}

export default function UXPreviewPage() {
  const { data, loading, error, reload } = useData<PreviewData>(
    async () => {
      const [contadores, tareas] = await Promise.all([
        fetchContadores(),
        fetchTareas("pendiente"),
      ]);
      return { contadores, tareas };
    },
    {
      contadores: { tareasPendientes: 0, metasActivas: 0, capturasPendientes: 0 },
      tareas: [],
    },
  );

  const hoy = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="-mx-4 -my-6 min-h-screen bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-slate-50 md:-mx-8 md:-my-10">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 md:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">F</div>
            <div>
              <div className="text-sm font-bold tracking-tight">FOODAY <span className="font-normal text-slate-500">Productivity</span></div>
              <div className="text-[11px] text-slate-500">Tu espacio de trabajo</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 sm:inline-flex dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">Datos reales · vista de consulta</span>
            <button onClick={() => void reload()} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-900">Actualizar</button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] gap-6 px-4 pb-24 pt-6 md:grid-cols-[230px_minmax(0,1fr)] md:px-8 md:pb-10 md:pt-8">
        <aside className="hidden md:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] space-y-6 overflow-y-auto pr-2">
            <nav className="space-y-1" aria-label="Navegación principal">
              {PRIMARY.map((item, index) => <NavLink key={item.href} {...item} active={index === 0} />)}
            </nav>
            {GROUPS.map((group) => (
              <section key={group.label}>
                <h2 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">{group.label}</h2>
                <nav className="space-y-1" aria-label={group.label}>
                  {group.items.map((item) => <NavLink key={item.href} {...item} />)}
                </nav>
              </section>
            ))}
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Las pantallas originales siguen disponibles. Los enlaces abren sus módulos actuales; esta vista no altera sus operaciones.
            </div>
          </div>
        </aside>

        <main className="min-w-0 space-y-6">
          <section className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">Tu espacio de trabajo</div>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight">Hoy</h1>
              <p className="mt-1 text-sm capitalize text-slate-500">{hoy}</p>
            </div>
            <Link href="/plan-diario" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700">Abrir planificación <span aria-hidden>→</span></Link>
          </section>

          <section className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Tareas pendientes", value: data.contadores.tareasPendientes, href: "/tareas", note: "En todo el sistema" },
              { label: "Metas activas", value: data.contadores.metasActivas, href: "/metas", note: "En curso" },
              { label: "Capturas por procesar", value: data.contadores.capturasPendientes, href: "/captura", note: "En tu bandeja" },
            ].map((item) => (
              <Link key={item.label} href={item.href} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs font-medium text-slate-500">{item.label}</div>
                <div className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{loading ? "—" : item.value}</div>
                <div className="mt-1 text-xs text-slate-400">{item.note}</div>
              </Link>
            ))}
          </section>

          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">No se han podido cargar los datos: {error}</div>}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Tus próximas acciones</h2>
                <p className="mt-1 text-sm text-slate-500">Tareas pendientes recuperadas de tu cuenta.</p>
              </div>
              <Link href="/tareas" className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">Ver todas →</Link>
            </div>
            <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? <p className="py-5 text-sm text-slate-400">Cargando tus tareas…</p> : data.tareas.slice(0, 8).length ? data.tareas.slice(0, 8).map((tarea, index) => (
                <Link key={tarea.id} href="/tareas" className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-300 text-[10px] text-slate-400 dark:border-slate-700">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{tarea.titulo}</span>
                    <span className="mt-1 block text-xs text-slate-400">{tarea.prioridad ? `Prioridad ${tarea.prioridad}` : "Pendiente"}{tarea.fecha_fin ? ` · Fecha ${tarea.fecha_fin}` : ""}</span>
                  </span>
                  <span className="text-slate-300" aria-hidden>↗</span>
                </Link>
              )) : <p className="py-5 text-sm text-slate-500">No hay tareas pendientes que mostrar.</p>}
            </div>
          </section>

          <section className="grid gap-3 sm:grid-cols-2">
            <Link href="/semana" className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Organización</div>
              <h3 className="mt-2 font-semibold">Tu semana</h3>
              <p className="mt-1 text-sm text-slate-500">Compromisos semanales, foco y planificación.</p>
              <span className="mt-4 inline-block text-sm font-medium text-indigo-600 group-hover:underline dark:text-indigo-400">Abrir semana →</span>
            </Link>
            <Link href="/norte" className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Dirección</div>
              <h3 className="mt-2 font-semibold">Norte y metas</h3>
              <p className="mt-1 text-sm text-slate-500">Conecta proyectos, metas y resultados.</p>
              <span className="mt-4 inline-block text-sm font-medium text-indigo-600 group-hover:underline dark:text-indigo-400">Ver dirección →</span>
            </Link>
          </section>

          <div className="rounded-xl bg-slate-100 px-4 py-3 text-xs leading-relaxed text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            Primera iteración del nuevo shell. Indicadores y tareas proceden de las consultas existentes de Supabase. Esta pantalla no realiza escrituras. Los demás módulos siguen utilizando sus pantallas originales; la paridad visual y funcional completa está pendiente.
          </div>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-2 py-2 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-950/95" aria-label="Navegación móvil">
        {PRIMARY.map((item, index) => <Link key={item.href} href={item.href} className={`rounded-lg px-1 py-2 text-center text-[11px] font-medium ${index === 0 ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500"}`}>{item.label}</Link>)}
      </nav>
    </div>
  );
}
