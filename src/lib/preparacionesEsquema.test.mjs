import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// ============================================================================
// preparationsEsquema.test.mjs — guarda las convenciones del módulo
// "Nightly Task Preparation" (issue #120) en su migración.
//
// El flujo de n8n escribe en estas tablas con `service_role` (que ignora
// RLS). Si alguien cambia el esquema y olvida el RLS, el `owner_id` o el
// tope de tamaño, el fallo aparece en producción y en silencio. Estas
// aserciones lo cortan antes.
// ============================================================================

const sql = await readFile(
  new URL("../../supabase/migrations/0051_preparaciones.sql", import.meta.url),
  "utf8",
);

const TABLAS = [
  "preparation_runs",
  "task_preparations",
  "preparation_steps",
  "preparation_artifacts",
  "preparation_logs",
  "preparation_settings",
];

test("el módulo tiene sus 6 tablas, propias y nuevas", () => {
  for (const tabla of TABLAS) {
    assert.match(
      sql,
      new RegExp(`create table if not exists public\\.${tabla} \\(`),
      `falta la tabla ${tabla}`,
    );
  }
});

test("ninguna tabla existente se modifica o se destruye", () => {
  // El asistente NUNCA toca el calendario ni las tareas (issue #120 §3).
  assert.doesNotMatch(sql, /alter table public\.(tareas|calendario_bloques|plan_diario_)/i);
  assert.doesNotMatch(sql, /drop table/i);
  assert.doesNotMatch(sql, /drop column/i);
});

test("cada tabla tiene owner_id con auth.uid() por defecto", () => {
  for (const tabla of TABLAS) {
    const bloque = sql.match(
      new RegExp(`create table if not exists public\\.${tabla} \\(([\\s\\S]*?)\\n\\);`),
    );
    assert.ok(bloque, `no se encuentra el cuerpo de ${tabla}`);
    assert.match(
      bloque[1],
      /owner_id\s+uuid not null default auth\.uid\(\) references auth\.users\(id\) on delete cascade/,
      `${tabla} debe tener owner_id con auth.uid()`,
    );
  }
});

test("todas las tablas tienen RLS con las 4 políticas own_*", () => {
  assert.match(sql, /alter table public\.%I enable row level security/);
  assert.match(sql, /create policy "own_select" on public\.%I for select using \(owner_id = auth\.uid\(\)\)/);
  assert.match(sql, /create policy "own_insert" on public\.%I for insert with check \(owner_id = auth\.uid\(\)\)/);
  assert.match(sql, /create policy "own_update" on public\.%I for update using \(owner_id = auth\.uid\(\)\) with check \(owner_id = auth\.uid\(\)\)/);
  assert.match(sql, /create policy "own_delete" on public\.%I for delete using \(owner_id = auth\.uid\(\)\)/);
  // Las 6 tablas tienen que estar en la lista del DO block.
  const lista = sql.match(/foreach t in array array\[([\s\S]*?)\] loop/);
  assert.ok(lista, "falta el bloque DO con la lista de tablas");
  for (const tabla of TABLAS) {
    assert.match(lista[1], new RegExp(`'${tabla}'`), `${tabla} no está en la lista de RLS`);
  }
});

test("la idempotencia está garantizada por una UNIQUE", () => {
  assert.match(
    sql,
    /unique \(owner_id, task_id, target_date, source_task_hash, skill_version\)/,
  );
});

test("los entregables respetan el tope de 200 KiB (D12)", () => {
  assert.match(sql, /octet_length\(contenido\) <= 204800/);
  // Y se pueden fragmentar en varias filas.
  assert.match(sql, /parte\s+integer not null default 1/);
  assert.match(sql, /partes_total\s+integer not null default 1/);
});

test("no hay Storage: los entregables viven en la fila", () => {
  assert.doesNotMatch(sql, /storage\.buckets/i);
  assert.doesNotMatch(sql, /storage\.objects/i);
  assert.doesNotMatch(sql, /storage_path/i);
});

test("la cola de ejecuciones manuales tiene su estado (D5)", () => {
  assert.match(sql, /trigger_type\s+text not null default 'schedule'/);
  assert.match(sql, /check \(trigger_type in \('schedule','manual'\)\)/);
  assert.match(sql, /check \(status in \('pending','running','completed','partial','failed'\)\)/);
});

test("los pasos distinguir el trabajo de la IA del pendiente humano", () => {
  assert.match(sql, /responsible\s+text not null default 'human' check \(responsible in \('ai','human'\)\)/);
  assert.match(sql, /check \(status in \('pending','in_progress','completed','blocked','skipped'\)\)/);
  assert.match(sql, /dependencies\s+jsonb not null default '\[\]'::jsonb/);
  assert.match(sql, /estimated_minutes integer/);
  assert.match(sql, /completion_criteria text/);
});

test("los estados excluidos por defecto incluyen bloqueada (D11)", () => {
  assert.match(
    sql,
    /excluded_states jsonb not null default '\["hecha","descartada","archivada","bloqueada"\]'::jsonb/,
  );
});

test("la configuración es de una fila por usuario (D8)", () => {
  assert.match(sql, /unique \(owner_id\)/);
  assert.match(sql, /enabled\s+boolean not null default false/);
});
