"use client";

import { useEffect, useMemo, useState } from "react";
import { PlanRecuperacion } from "@/components/PlanRecuperacion";
import type { EstadoEmocional } from "@/lib/plan";
import type { PropuestaShadow } from "@/lib/recuperacion/shadow";

type Task = { id: string; title: string; detail: string; kind: string };

const INITIAL_TASKS: Task[] = [
  { id: "bank", title: "Resolver la situación pendiente con el banco", detail: "Aclarar el siguiente paso y dejar constancia por escrito.", kind: "Finanzas" },
  { id: "fooday", title: "Revisar la propuesta comercial de FOODAY", detail: "Cerrar el alcance y preparar el siguiente contacto.", kind: "FOODAY" },
  { id: "pizzeria", title: "Revisar las reservas de Sol de Nit", detail: "Comprobar las reservas y anticipar necesidades del servicio.", kind: "Operativa" },
  { id: "web", title: "Validar los cambios de la web", detail: "Comprobar el recorrido principal en móvil.", kind: "Proyecto" },
  { id: "family", title: "Organizar la cena familiar del día 24", detail: "Recoger propuestas y cerrar el reparto.", kind: "Personal" },
  { id: "admin", title: "Ordenar documentación pendiente", detail: "Agrupar los documentos que requieren una decisión.", kind: "Administración" },
];

const uid = () => `task-${Math.random().toString(36).slice(2, 9)}`;

type Props = { estado: EstadoEmocional; onEstadoChange: (key: keyof EstadoEmocional, value: string) => void; estadoConfirmado: boolean; onConfirmar: () => void; propuesta: PropuestaShadow | null; cargando: boolean; error: string | null; aviso?: string | null; onCambio: () => void; onBack: () => void; };

export default function PlanDiarioRedesignPreview({ estado, onEstadoChange, estadoConfirmado, onConfirmar, propuesta, cargando, error, aviso, onCambio, onBack }: Props) {
  const [library, setLibrary] = useState<Task[]>(INITIAL_TASKS);
  const [mission, setMission] = useState("bank");
  const [others, setOthers] = useState<string[]>(["fooday", "pizzeria"]);
  const [total, setTotal] = useState(3);
  const [picker, setPicker] = useState<"mission" | number | null>(null);
  const [query, setQuery] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    if (!propuesta) return;
    setTotal(propuesta.capacidad === "rojo" ? 1 : propuesta.capacidad === "amarillo" ? 2 : 4);
  }, [propuesta?.capacidad]);

  const capacidadLabel = propuesta?.capacidad === "rojo" ? "Capacidad reducida"
    : propuesta?.capacidad === "verde" ? "Capacidad amplia"
      : propuesta?.capacidad === "amarillo" ? "Capacidad moderada" : "Pendiente de análisis";
  const missionTask = library.find((task) => task.id === mission) ?? library[0];
  const visibleOthers = others.slice(0, Math.max(0, total - 1));
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("es");
    return library.filter((task) =>
      task.id !== mission && !visibleOthers.includes(task.id) &&
      (!term || `${task.title} ${task.kind} ${task.detail}`.toLocaleLowerCase("es").includes(term)),
    );
  }, [library, mission, visibleOthers, query]);

  function openPicker(target: "mission" | number) {
    setPicker(target);
    setQuery("");
    setNewTitle("");
  }

  function chooseTask(id: string) {
    if (picker === "mission") setMission(id);
    else if (typeof picker === "number") {
      setOthers((current) => picker >= current.length
        ? [...current, id]
        : current.map((value, index) => index === picker ? id : value));
    }
    setPicker(null);
    setQuery("");
  }

  function addTask() {
    const title = newTitle.trim();
    if (!title) return;
    const task = { id: uid(), title, detail: "Nueva tarea añadida al plan.", kind: "Nueva" };
    setLibrary((current) => [...current, task]);
    chooseTask(task.id);
    setNewTitle("");
  }

  function startEdit(task: Task) {
    setEditing(task.id);
    setEditTitle(task.title);
  }

  function saveEdit(id: string) {
    const title = editTitle.trim();
    if (!title) return;
    setLibrary((current) => current.map((task) => task.id === id ? { ...task, title } : task));
    setEditing(null);
  }

  function changeTotal(next: number) {
    setTotal(next);
    setOthers((current) => {
      const updated = current.slice(0, Math.max(0, next - 1));
      const used = new Set([mission, ...updated]);
      for (const task of library) {
        if (updated.length >= next - 1) break;
        if (!used.has(task.id)) {
          updated.push(task.id);
          used.add(task.id);
        }
      }
      return updated;
    });
  }

  const taskPicker = picker !== null;

  return (
    <main className="min-h-screen bg-background px-4 py-6 text-foreground sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground">← Volver a la pantalla actual</button>
          <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold text-violet-700 dark:text-violet-300">VISTA PREVIA · SIN GUARDAR CAMBIOS</span>
        </div>

        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Plan Diario · Después del análisis</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Hoy, con intención.</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
            Primero decides cuánto puedes asumir. Después eliges qué merece ocupar ese espacio. La propuesta orienta; la decisión sigue siendo tuya.
          </p>
        </header>

        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Antes de planificar</p>
            <h2 className="text-lg font-semibold">¿Cómo estás hoy?</h2>
            <p className="text-sm text-muted-foreground">Conservamos el check-in emocional actual. La propuesta aparece después de confirmar tus respuestas.</p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {([
              ["despertar", "¿Cómo te has despertado?", ["Con energía", "Cansado pero estable", "Agotado", "Ansioso"]],
              ["mente", "¿Cómo está tu mente?", ["Relativamente clara", "Acelerada", "Nublada", "Oscura"]],
              ["cuerpo", "¿Cómo habita tu cuerpo?", ["Liviano", "Tenso", "Dolorido", "Me cuesta habitarlo"]],
              ["rueda", "¿Rueda del ratón?", ["No, estoy presente", "Un poco", "Sí, todo me arrastra", "Totalmente sobrepasado"]],
              ["necesidad", "¿Qué necesitas hoy?", ["Calma", "Claridad", "Contención", "Esperanza", "Nada"]],
            ] as const).map(([key, label, options]) => (
              <label key={key} className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
                <select value={estado[key]} onChange={(event) => onEstadoChange(key, event.target.value)} className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm">
                  {options.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </label>
            ))}
          </div>
          <button type="button" onClick={onConfirmar} className="mt-4 h-11 rounded-lg bg-foreground px-4 text-sm font-semibold text-background">
            {estadoConfirmado ? "Actualizar análisis" : "Analizar mi día"}
          </button>
          {estadoConfirmado && <div className="mt-4 border-t border-border pt-4">
            <PlanRecuperacion propuesta={propuesta} cargando={cargando} error={error} aviso={aviso} onCambio={onCambio} />
          </div>}
        </section>

        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tu punto de partida</p>
              <h2 className="mt-1 text-lg font-semibold">Cansado, con la mente acelerada</h2>
              <p className="mt-1 text-sm text-muted-foreground">Cuerpo tenso · Necesitas claridad · Sensación de saturación</p>
            </div>
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">{capacidadLabel}</span>
          </div>
          <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <label htmlFor="task-count" className="text-sm font-semibold">Compromiso asumible para hoy</label>
              <p className="mt-0.5 text-xs text-muted-foreground">La misión crítica cuenta dentro del total.</p>
            </div>
            <select id="task-count" value={total} onChange={(event) => changeTotal(Number(event.target.value))} className="h-11 rounded-lg border border-input bg-background px-3 text-sm sm:min-w-44">
              {[1, 2, 3, 4].map((number) => <option key={number} value={number}>{number} {number === 1 ? "tarea" : "tareas"} en total</option>)}
            </select>
          </div>
          <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
            La recomendación busca evitar que abras demasiados frentes. Una tarea principal clara y el resto como apoyo, sin convertir el día en una lista interminable.
          </p>
        </section>

        <section className="space-y-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">01 · Lo que más importa</p>
            <h2 className="text-xl font-semibold">Tu misión crítica</h2>
            <p className="text-sm leading-5 text-muted-foreground">FOODAY sugiere una prioridad a partir de los riesgos, compromisos y tareas activas. No es una decisión automática.</p>
          </div>

          <article className="rounded-2xl border-2 border-amber-500/50 bg-amber-500/[0.07] p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-200">Sugerencia de FOODAY</span>
              <span className="text-xs text-muted-foreground">Prioridad principal · 01</span>
            </div>
            <p className="mt-3 text-sm leading-5 text-amber-950/80 dark:text-amber-100/80">Te proponemos empezar por aquí porque desbloquear esta situación puede reducir una preocupación que condiciona el resto de la semana.</p>
            {editing === missionTask.id ? (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm" aria-label="Editar misión crítica" />
                <button onClick={() => saveEdit(missionTask.id)} className="h-11 rounded-lg bg-foreground px-4 text-sm font-semibold text-background">Guardar</button>
              </div>
            ) : <h3 className="mt-2 text-xl font-semibold leading-snug">{missionTask.title}</h3>}
            <p className="mt-2 text-sm text-muted-foreground">{missionTask.detail}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => startEdit(missionTask)} className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted">Editar</button>
              <button onClick={() => openPicker("mission")} className="rounded-lg border border-amber-600/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-500/20 dark:text-amber-200">Cambiar misión</button>
              <button onClick={() => openPicker("mission")} className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted">Buscar otra tarea</button>
            </div>
          </article>
        </section>

        {total > 1 && <section className="space-y-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">02 · Lo que acompaña</p>
            <h2 className="text-xl font-semibold">Tareas complementarias <span className="text-sm font-normal text-muted-foreground">({visibleOthers.length} de {total - 1})</span></h2>
            <p className="text-sm leading-5 text-muted-foreground">Tareas secundarias u operativas que caben después de proteger la prioridad principal.</p>
          </div>
          <div className="space-y-2">
            {visibleOthers.map((id, index) => {
              const task = library.find((item) => item.id === id);
              if (!task) return null;
              return <article key={id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Tarea {index + 2} · {task.kind}</span>
                  <span className="text-xs text-muted-foreground">Complementaria</span>
                </div>
                {editing === id ? <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm" aria-label="Editar tarea complementaria" />
                  <button onClick={() => saveEdit(id)} className="h-11 rounded-lg bg-foreground px-4 text-sm font-semibold text-background">Guardar</button>
                </div> : <h3 className="mt-2 font-semibold leading-snug">{task.title}</h3>}
                <p className="mt-1 text-sm text-muted-foreground">{task.detail}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => startEdit(task)} className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted">Editar</button>
                  <button onClick={() => openPicker(index)} className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted">Buscar / sustituir</button>
                </div>
              </article>;
            })}
          </div>
          {visibleOthers.length < total - 1 && <button onClick={() => openPicker(visibleOthers.length)} className="w-full rounded-xl border border-dashed border-sky-500/50 bg-sky-500/5 px-4 py-3 text-sm font-semibold text-sky-800 hover:bg-sky-500/10 dark:text-sky-200">+ Añadir tarea complementaria</button>}
        </section>}

        {taskPicker && <section className="rounded-2xl border border-sky-500/40 bg-card p-4 shadow-lg sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-300">Selector de tareas</p>
              <h2 className="mt-1 text-lg font-semibold">{picker === "mission" ? "Elegir misión crítica" : "Elegir tarea complementaria"}</h2>
            </div>
            <button onClick={() => setPicker(null)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium">Cerrar</button>
          </div>
          <label htmlFor="task-search" className="mt-4 block text-xs font-medium text-muted-foreground">Buscar entre tus tareas</label>
          <input id="task-search" autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Escribe el nombre de una tarea…" className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm" />
          <div className="mt-3 max-h-64 space-y-1 overflow-y-auto">
            {filtered.map((task) => <button key={task.id} onClick={() => chooseTask(task.id)} className="w-full rounded-lg border border-transparent px-3 py-2.5 text-left hover:border-border hover:bg-muted">
              <span className="block text-sm font-medium">{task.title}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{task.kind} · {task.detail}</span>
            </button>)}
            {filtered.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">No hay coincidencias. Puedes crear una tarea nueva abajo.</p>}
          </div>
          <div className="mt-4 border-t border-border pt-4">
            <label htmlFor="new-task" className="block text-xs font-medium text-muted-foreground">O incorpora una tarea nueva</label>
            <div className="mt-1 flex flex-col gap-2 sm:flex-row">
              <input id="new-task" value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder="¿Qué necesitas hacer?" className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm" />
              <button onClick={addTask} disabled={!newTitle.trim()} className="h-11 rounded-lg bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-40">Crear y añadir</button>
            </div>
          </div>
        </section>}

        <footer className="rounded-xl border border-dashed border-border px-4 py-3 text-xs leading-5 text-muted-foreground">
          Vista previa del rediseño: el check-in y el análisis son los actuales; la misión crítica y las tareas de ejemplo son temporales y no se guardan en la base de datos. Esta pantalla sirve para validar la jerarquía y la facilidad de uso antes de conectar la selección con tus tareas reales.
        </footer>
      </div>
    </main>
  );
}
