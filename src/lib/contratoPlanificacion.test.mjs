// ============================================================================
// Contrato de persistencia semanal (UX P0 / issue #138).
// Ejecuta contra un PostgreSQL desechable. No conecta con Supabase real.
// Comprueba las restricciones reales de las migrations 0009 y 0045.
// ============================================================================

import { spawnSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const DB = "test_contrato_planificacion";
const OWNER = "11111111-1111-1111-1111-111111111111";
const OTHER = "22222222-2222-2222-2222-222222222222";
const TASK_A = "aaaaaaaa-0000-0000-0000-000000000001";
const TASK_B = "aaaaaaaa-0000-0000-0000-000000000002";
const TASK_C = "aaaaaaaa-0000-0000-0000-000000000003";
const TASK_D = "aaaaaaaa-0000-0000-0000-000000000004";
const TASK_E = "aaaaaaaa-0000-0000-0000-000000000005";
const PLAN_SEMANAL = path.join(ROOT, "supabase/migrations/0009_plan_semanal_tareas.sql");
const TRES_DIA = path.join(ROOT, "supabase/migrations/0045_ritual_tareas_dia.sql");

function pg(args, db = DB, allowFailure = false) {
  const env = { ...process.env };
  try {
    const u = new URL(process.env.PGURL || "postgres://postgres:postgres@localhost:5432/postgres");
    if (u.hostname) env.PGHOST = u.hostname;
    if (u.port) env.PGPORT = u.port;
    if (u.username) env.PGUSER = decodeURIComponent(u.username);
    if (u.password) env.PGPASSWORD = decodeURIComponent(u.password);
  } catch {}
  const r = spawnSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-t", "-A", "-d", db, ...args], { encoding: "utf8", env });
  if (r.error) throw r.error;
  if (!allowFailure && r.status !== 0) throw new Error((r.stderr || r.stdout).trim());
  if (allowFailure && r.status === 0) throw new Error("Se esperaba que SQL fallara y fue aceptado.");
  return (r.stdout || "").trim();
}
function sql(s, db = DB) { return pg(["-c", s], db); }
function sqlFails(s) { return pg(["-c", s], DB, true); }
function test(name, fn) {
  try { fn(); console.log("  ✅ " + name); pass++; }
  catch (e) { console.error("  ❌ " + name + ": " + e.message); fail++; }
}
let pass = 0, fail = 0;

const available = spawnSync("psql", ["--version"], { encoding: "utf8" });
if (available.error || available.status !== 0) {
  console.log("⚠️ Sin psql: test omitido (no equivale a verificación).");
  process.exit(0);
}
const conn = spawnSync("psql", ["-X", "-q", "-t", "-A", "-d", process.env.PGURL || "postgres://postgres:postgres@localhost:5432/postgres", "-c", "select 1"], { encoding: "utf8" });
if (conn.status !== 0) {
  console.log("⚠️ Sin PostgreSQL disponible: test omitido (no equivale a verificación).");
  process.exit(0);
}
for (const f of [PLAN_SEMANAL, TRES_DIA]) {
  if (!existsSync(f)) throw new Error("Falta migration: " + f);
}
const adminDb = process.env.PGURL || "postgres://postgres:postgres@localhost:5432/postgres";
function admin(s) {
  const r = spawnSync("psql", ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-d", adminDb, "-c", s], { encoding: "utf8" });
  if (r.status !== 0) throw new Error((r.stderr || r.stdout).trim());
}
try {
  admin(`drop database if exists ${DB};`);
  admin(`create database ${DB};`);
  sql(`
    create extension if not exists pgcrypto;
    create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${OWNER}'), ('${OTHER}');
    create or replace function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('app.test_uid', true), '')::uuid
    $$;
    create table public.tareas(id uuid primary key, owner_id uuid not null references auth.users(id));
    insert into public.tareas values
      ('${TASK_A}','${OWNER}'), ('${TASK_B}','${OWNER}'), ('${TASK_C}','${OWNER}'),
      ('${TASK_D}','${OWNER}'), ('${TASK_E}','${OWNER}');
    create or replace function public.set_updated_at() returns trigger language plpgsql as $$
      begin new.updated_at = now(); return new; end
    $$;
  `);
  sql(readFileSync(PLAN_SEMANAL, "utf8"));
  sql(readFileSync(TRES_DIA, "utf8"));

  console.log("\nplan_semanal_tareas");
  test("mover una tarea de lunes a miércoles actualiza la misma fila", () => {
    sql(`insert into public.plan_semanal_tareas(owner_id,anio,semana_iso,tarea_id,dia_semana) values ('${OWNER}',2026,51,'${TASK_A}',1)`);
    sql(`insert into public.plan_semanal_tareas(owner_id,anio,semana_iso,tarea_id,dia_semana) values ('${OWNER}',2026,51,'${TASK_A}',3) on conflict (owner_id,anio,semana_iso,tarea_id) do update set dia_semana=excluded.dia_semana`);
    const got = sql(`select count(*) || '/' || min(dia_semana) from public.plan_semanal_tareas where owner_id='${OWNER}' and anio=2026 and semana_iso=51 and tarea_id='${TASK_A}'`);
    if (got !== "1/3") throw new Error("Esperado 1 fila en miércoles; recibido " + got);
  });
  test("la misma tarea no puede duplicarse en la misma semana", () => {
    sqlFails(`insert into public.plan_semanal_tareas(owner_id,anio,semana_iso,tarea_id,dia_semana) values ('${OWNER}',2026,51,'${TASK_A}',4)`);
  });
  test("la misma tarea sí puede asignarse en otra semana", () => {
    sql(`insert into public.plan_semanal_tareas(owner_id,anio,semana_iso,tarea_id,dia_semana) values ('${OWNER}',2026,52,'${TASK_A}',1)`);
  });

  console.log("\nritual_tareas_dia");
  test("guarda hasta tres compromisos ordenados para el mismo día", () => {
    sql(`insert into public.ritual_tareas_dia(owner_id,anio,semana_iso,dia_semana,orden,tarea_id,fecha) values
      ('${OWNER}',2026,51,2,1,'${TASK_B}','2026-12-15'),
      ('${OWNER}',2026,51,2,2,'${TASK_C}','2026-12-15'),
      ('${OWNER}',2026,51,2,3,'${TASK_D}','2026-12-15')`);
    const got = sql(`select count(*) || '/' || string_agg(orden::text,',' order by orden) from public.ritual_tareas_dia where owner_id='${OWNER}' and anio=2026 and semana_iso=51 and dia_semana=2`);
    if (got !== "3/1,2,3") throw new Error("Compromisos inesperados: " + got);
  });
  test("la base de datos rechaza un cuarto compromiso diario", () => {
    sqlFails(`insert into public.ritual_tareas_dia(owner_id,anio,semana_iso,dia_semana,orden,tarea_id,fecha) values ('${OWNER}',2026,51,2,1,'${TASK_E}','2026-12-15')`);
  });
  test("una tarea no puede ocupar dos huecos de la misma semana", () => {
    sqlFails(`insert into public.ritual_tareas_dia(owner_id,anio,semana_iso,dia_semana,orden,tarea_id,fecha) values ('${OWNER}',2026,51,3,1,'${TASK_B}','2026-12-16')`);
  });
  test("la misma posición no puede duplicarse", () => {
    sqlFails(`insert into public.ritual_tareas_dia(owner_id,anio,semana_iso,dia_semana,orden,tarea_id,fecha) values ('${OWNER}',2026,51,2,1,'${TASK_E}','2026-12-15')`);
  });
} finally {
  admin(`drop database if exists ${DB};`);
}
console.log(`\\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
