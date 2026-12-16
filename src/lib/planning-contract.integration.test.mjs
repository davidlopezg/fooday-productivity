// Integración del contrato de planificación sobre PostgreSQL desechable.
// Solo ejecuta contra una base local de pruebas cuando se habilita explícitamente.
// No conecta con Supabase ni utiliza credenciales de producción.

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const DB = "test_planning_contract";
const OWNER = "11111111-1111-1111-1111-111111111111";
const OTHER = "22222222-2222-2222-2222-222222222222";
const TASKS = [
  "aaaaaaaa-0000-0000-0000-000000000001",
  "aaaaaaaa-0000-0000-0000-000000000002",
  "aaaaaaaa-0000-0000-0000-000000000003",
  "aaaaaaaa-0000-0000-0000-000000000004",
];
const METAS = [
  "bbbbbbbb-0000-0000-0000-000000000001",
  "bbbbbbbb-0000-0000-0000-000000000002",
  "bbbbbbbb-0000-0000-0000-000000000003",
];

let pass = 0;
let fail = 0;
const failures = [];

function pgEnv() {
  const raw = process.env.PGURL ?? "postgres://postgres@localhost:5432/postgres";
  const url = new URL(raw);
  if (!["localhost", "127.0.0.1", "::1", "postgres"].includes(url.hostname)) {
    throw new Error("Bloqueado: el test solo admite PostgreSQL local/de servicio CI.");
  }
  return {
    ...process.env,
    PGHOST: url.hostname,
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username || "postgres"),
    PGPASSWORD: decodeURIComponent(url.password || ""),
  };
}

function sql(statement, db = DB) {
  const r = spawnSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-t", "-A", "-d", db, "-c", statement], {
    encoding: "utf8",
    env: pgEnv(),
  });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error((r.stderr || r.stdout || "SQL error").trim());
  return (r.stdout || "").trim();
}

function sqlFails(statement) {
  const r = spawnSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-t", "-A", "-d", DB, "-c", statement], {
    encoding: "utf8",
    env: pgEnv(),
  });
  if (r.status === 0) throw new Error("Se esperaba que la sentencia SQL fallara.");
  return (r.stderr || r.stdout || "").trim();
}

function test(name, fn) {
  try {
    fn();
    pass++;
    console.log(`  ✅ ${name}`);
  } catch (error) {
    fail++;
    failures.push({ name, error: error.message });
    console.log(`  ❌ ${name}: ${error.message}`);
  }
}

function eq(actual, expected, message) {
  if (actual !== expected) throw new Error(`${message}: ${actual} !== ${expected}`);
}

function migration(file) {
  sql(readFileSync(path.join(ROOT, "supabase", "migrations", file), "utf8"));
}

function setup() {
  sql(`DROP DATABASE IF EXISTS ${DB}`, "postgres");
  sql(`CREATE DATABASE ${DB}`, "postgres");
  sql(`
    CREATE ROLE authenticated;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (
      id uuid PRIMARY KEY,
      deleted_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    CREATE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN NEW.updated_at = now(); RETURN NEW; END;
    $$;
    CREATE TABLE public.tareas (
      id uuid PRIMARY KEY,
      owner_id uuid NOT NULL REFERENCES auth.users(id),
      estado text NOT NULL DEFAULT 'pendiente'
    );
    CREATE TABLE public.metas (
      id uuid PRIMARY KEY,
      owner_id uuid NOT NULL REFERENCES auth.users(id)
    );
    INSERT INTO auth.users (id) VALUES ('${OWNER}'), ('${OTHER}');
    INSERT INTO public.tareas (id, owner_id) VALUES
      ('${TASKS[0]}', '${OWNER}'),
      ('${TASKS[1]}', '${OWNER}'),
      ('${TASKS[2]}', '${OWNER}'),
      ('${TASKS[3]}', '${OTHER}');
    INSERT INTO public.metas (id, owner_id) VALUES
      ('${METAS[0]}', '${OWNER}'),
      ('${METAS[1]}', '${OWNER}'),
      ('${METAS[2]}', '${OWNER}');
  `);
  migration("0009_plan_semanal_tareas.sql");
  migration("0018_metas_ambito_tags_wig.sql");
  migration("0045_ritual_tareas_dia.sql");
}

if (process.env.PLANNING_TEST_ALLOW_DB_RESET !== "1") {
  console.log("⚠️  Integración omitida: requiere PLANNING_TEST_ALLOW_DB_RESET=1 y un PostgreSQL local desechable.");
  process.exit(0);
}

try {
  const version = spawnSync("psql", ["--version"], { encoding: "utf8" });
  if (version.status !== 0) throw new Error("psql no está instalado.");
  setup();
} catch (error) {
  console.error(`❌ No se pudo preparar PostgreSQL de pruebas: ${error.message}`);
  process.exit(1);
}

console.log("\nPlan semanal: asignación y conflicto IA");
test("mover una tarea lunes→miércoles conserva una única asignación semanal", () => {
  const task = TASKS[0];
  const upsert = (day, order = 0) => sql(`
    INSERT INTO public.plan_semanal_tareas (owner_id, anio, semana_iso, tarea_id, dia_semana, orden)
    VALUES ('${OWNER}', 2026, 51, '${task}', ${day}, ${order})
    ON CONFLICT (owner_id, anio, semana_iso, tarea_id)
    DO UPDATE SET dia_semana = EXCLUDED.dia_semana, orden = EXCLUDED.orden
  `);
  upsert(1);
  upsert(3);
  eq(sql(`SELECT count(*) FROM public.plan_semanal_tareas WHERE owner_id='${OWNER}' AND anio=2026 AND semana_iso=51 AND tarea_id='${task}'`), "1", "número de filas");
  eq(sql(`SELECT dia_semana FROM public.plan_semanal_tareas WHERE owner_id='${OWNER}' AND anio=2026 AND semana_iso=51 AND tarea_id='${task}'`), "3", "día final");
});

test("la propuesta IA semanal mueve por UPSERT una tarea ya comprometida", () => {
  const task = TASKS[1];
  sql(`INSERT INTO public.plan_semanal_tareas (owner_id, anio, semana_iso, tarea_id, dia_semana) VALUES ('${OWNER}',2026,51,'${task}',1)`);
  sql(`
    INSERT INTO public.plan_semanal_tareas (owner_id, anio, semana_iso, tarea_id, dia_semana, orden)
    VALUES ('${OWNER}',2026,51,'${task}',4,0)
    ON CONFLICT (owner_id, anio, semana_iso, tarea_id)
    DO UPDATE SET dia_semana=EXCLUDED.dia_semana, orden=EXCLUDED.orden
  `);
  eq(sql(`SELECT dia_semana FROM public.plan_semanal_tareas WHERE owner_id='${OWNER}' AND anio=2026 AND semana_iso=51 AND tarea_id='${task}'`), "4", "día tras aplicar propuesta");
  eq(sql(`SELECT count(*) FROM public.plan_semanal_tareas WHERE tarea_id='${task}' AND anio=2026 AND semana_iso=51`), "1", "no duplicar tarea");
});

test("la misma tarea puede tener asignación independiente para otro owner", () => {
  const task = TASKS[3];
  sql(`INSERT INTO public.plan_semanal_tareas (owner_id, anio, semana_iso, tarea_id, dia_semana) VALUES ('${OTHER}',2026,51,'${task}',2)`);
  eq(sql(`SELECT count(*) FROM public.plan_semanal_tareas WHERE owner_id='${OTHER}' AND tarea_id='${task}'`), "1", "fila de otro owner");
});

console.log("\nTres del día: selección y límites");
test("guardar selección reemplaza el día y conserva orden exacto", () => {
  const common = `owner_id, anio, semana_iso, dia_semana, orden, tarea_id, fecha`;
  sql(`INSERT INTO public.ritual_tareas_dia (${common}) VALUES
    ('${OWNER}',2026,51,1,1,'${TASKS[0]}','2026-12-14'),
    ('${OWNER}',2026,51,1,2,'${TASKS[1]}','2026-12-14')`);
  sql(`DELETE FROM public.ritual_tareas_dia WHERE owner_id='${OWNER}' AND anio=2026 AND semana_iso=51 AND dia_semana=1`);
  sql(`INSERT INTO public.ritual_tareas_dia (${common}) VALUES
    ('${OWNER}',2026,51,1,1,'${TASKS[2]}','2026-12-14'),
    ('${OWNER}',2026,51,1,2,'${TASKS[1]}','2026-12-14'),
    ('${OWNER}',2026,51,1,3,'${TASKS[0]}','2026-12-14')`);
  eq(sql(`SELECT string_agg(tarea_id::text, ',' ORDER BY orden) FROM public.ritual_tareas_dia WHERE owner_id='${OWNER}' AND anio=2026 AND semana_iso=51 AND dia_semana=1`), TASKS.slice(0,3).reverse().join(","), "selección ordenada");
});

test("la base impide un cuarto compromiso diario", () => {
  sqlFails(`INSERT INTO public.ritual_tareas_dia (owner_id, anio, semana_iso, dia_semana, orden, tarea_id, fecha) VALUES ('${OWNER}',2026,51,1,1,'${TASKS[3]}','2026-12-14')`);
});

test("la misma tarea no puede comprometerse dos veces en la misma semana", () => {
  sqlFails(`INSERT INTO public.ritual_tareas_dia (owner_id, anio, semana_iso, dia_semana, orden, tarea_id, fecha) VALUES ('${OWNER}',2026,51,2,1,'${TASKS[0]}','2026-12-15')`);
});

test("un fallo de INSERT tras DELETE deja visible el riesgo de escritura parcial", () => {
  sql(`
    CREATE OR REPLACE FUNCTION public.rechazar_tarea_de_prueba()
    RETURNS trigger LANGUAGE plpgsql AS $
    BEGIN
      IF NEW.tarea_id = '${TASKS[3]}'::uuid THEN
        RAISE EXCEPTION 'fallo de inserción simulado';
      END IF;
      RETURN NEW;
    END;
    $;
    CREATE TRIGGER trg_rechazar_tarea_de_prueba
      BEFORE INSERT ON public.ritual_tareas_dia
      FOR EACH ROW EXECUTE FUNCTION public.rechazar_tarea_de_prueba();
  `);
  sql(`DELETE FROM public.ritual_tareas_dia WHERE owner_id='${OWNER}' AND anio=2026 AND semana_iso=51 AND dia_semana=1`);
  sqlFails(`INSERT INTO public.ritual_tareas_dia (owner_id, anio, semana_iso, dia_semana, orden, tarea_id, fecha) VALUES ('${OWNER}',2026,51,1,1,'${TASKS[3]}','2026-12-14')`);
  eq(sql(`SELECT count(*) FROM public.ritual_tareas_dia WHERE owner_id='${OWNER}' AND anio=2026 AND semana_iso=51 AND dia_semana=1`), "0", "estado parcial conocido tras el fallo");
});

console.log("\nWIGs: orden y escritura multi-paso");
test("el índice parcial impide dos WIGs con el mismo orden", () => {
  sql(`UPDATE public.metas SET es_wig=true, wig_orden=1 WHERE id='${METAS[0]}'`);
  sqlFails(`UPDATE public.metas SET es_wig=true, wig_orden=1 WHERE id='${METAS[1]}'`);
});

test("un fallo en una secuencia WIG puede dejar una selección parcial", () => {
  sql(`UPDATE public.metas SET es_wig=false, wig_orden=null WHERE owner_id='${OWNER}' AND es_wig=true`);
  sql(`UPDATE public.metas SET es_wig=true, wig_orden=1 WHERE id='${METAS[0]}'`);
  sqlFails(`UPDATE public.metas SET es_wig=true, wig_orden=1 WHERE id='${METAS[1]}'`);
  eq(sql(`SELECT count(*) FROM public.metas WHERE owner_id='${OWNER}' AND es_wig=true`), "1", "WIGs persistidas tras fallo intermedio");
});

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) {
  for (const item of failures) console.error(`  ✗ ${item.name}: ${item.error}`);
  process.exit(1);
}
