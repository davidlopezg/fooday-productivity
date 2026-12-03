import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// ============================================================================
// preparacionesRpc.test.mjs — vigila las funciones RPC que usa n8n
// (issue #120, migración 0052).
//
// Estas funciones son la FRONTERA entre el flujo de n8n y la base de datos:
// n8n entra por aquí con `service_role`, que ignora RLS. Si una función
// pierde el filtro por dueño, usa una columna que ya no existe o se salta el
// tope de tamaño, el fallo aparece en producción y en silencio.
//
// El SQL se aplicó y probó contra un Postgres real (todas las migraciones del
// repo, 0001 → 0052); aquí se comprueba que el fichero NO vuelva a introducir
// los errores que ya se han corregido.
// ============================================================================

const sql = await readFile(
  new URL("../../supabase/migrations/0052_preparaciones_rpc.sql", import.meta.url),
  "utf8",
);

test("existen las 5 funciones que usa n8n", () => {
  for (const fn of [
    "prep_owners_del_dia",
    "prep_tareas_del_dia",
    "prep_contexto_tarea",
    "prep_guardar",
    "prep_partes_texto",
  ]) {
    assert.match(sql, new RegExp(`create or replace function public\\.${fn}\\(`), `falta ${fn}`);
  }
});

test("el esquema usa owner_id, la convención del repo", () => {
  // Las columnas del módulo (0051) son owner_id. El JSON conserva la clave
  // `user_id` por compatibilidad con n8n, pero se traduce dentro.
  assert.match(sql, /insert into public\.task_preparations[\s\S]{0,400}?owner_id/);
  assert.match(sql, /insert into public\.preparation_steps[\s\S]{0,400}?owner_id/);
  assert.match(sql, /select t\.owner_id into v_owner/);
  assert.match(sql, /from public\.preparation_settings s\s+where s\.owner_id = p_owner/);
  // Y no se escribe en user_id de las tablas del módulo.
  assert.doesNotMatch(sql, /insert into public\.(preparation_runs|task_preparations|preparation_steps|preparation_artifacts|preparation_logs)\s*\([^)]*user_id/);
});

test("el dueño se deriva de la tarea, no del JSON (service_role ignora RLS)", () => {
  assert.match(sql, /raise exception 'prep_guardar: user_id \(%\) no coincide con el dueño de la tarea \(%\)'/);
});

test("no usa tareas.subtareas (esa columna la borra la migración 0010)", () => {
  assert.doesNotMatch(sql, /t\.subtareas\b/);
  assert.match(sql, /from public\.tareas_subtareas s2/);
});

test("el hash lo calcula la RPC (una sola implementación) y es estable", () => {
  // La cadena canónica se construye en la RPC y se devuelve como hash_input;
  // el hash es el SHA-256 de esa cadena. El flujo lo usa tal cual.
  assert.match(sql, /'source_task_hash', public\.prep_sha256\(x\.hash_input\)/);
  assert.match(sql, /as hash_input/);
  // El estado y la fecha de modificación NO entran en el hash: si cambian,
  // la tarea no debería regenerarse sola.
  const bloque = sql.match(/concat_ws\('\|',([\s\S]*?)\)\s*as hash_input/);
  assert.ok(bloque);
  assert.doesNotMatch(bloque[1], /t\.estado/);
  assert.doesNotMatch(bloque[1], /t\.updated_at/);
  assert.match(bloque[1], /t\.titulo/);
  assert.match(bloque[1], /t\.criterio_terminacion/);
});

test("prep_sha256 usa pgcrypto y es portable entre esquemas", () => {
  assert.match(sql, /create or replace function public\.prep_sha256\(p_txt text\) returns text/);
  assert.match(sql, /digest\(p_txt, ''sha256''\)/);
  assert.match(sql, /revoke all on function public\.prep_sha256\(text\) from public, anon, authenticated/);
});

test("el contenido del artefacto puede venir en 'contenido' o en metadata.content", () => {
  assert.match(sql, /coalesce\(v_artefacto->>'contenido', v_artefacto->'metadata'->>'content'\)/);
});

test("los tipos de artefacto que usa el flujo están admitidos", () => {
  assert.match(sql, /'markdown','text','json','tabla','csv','table','checklist','draft','code','other'/);
});

test("los estados excluidos vienen de la configuración e incluyen bloqueada (D11)", () => {
  assert.match(sql, /from public\.preparation_settings s/);
  assert.match(sql, /excluded_states/);
  assert.match(sql, /'cancelada','bloqueada','en_espera'/);
});

test("solo service_role puede ejecutar las funciones", () => {
  for (const fn of [
    "prep_owners_del_dia(date, uuid)",
    "prep_tareas_del_dia(uuid, date, uuid)",
    "prep_contexto_tarea(uuid, uuid)",
    "prep_guardar(jsonb)",
  ]) {
    assert.match(
      sql,
      new RegExp(`revoke all on function public\\.${fn.replace(/[()]/g, "\\$&")} from public, anon, authenticated`),
      `falta revoke de ${fn}`,
    );
    assert.match(
      sql,
      new RegExp(`grant execute on function public\\.${fn.replace(/[()]/g, "\\$&")} to service_role`),
      `falta grant de ${fn}`,
    );
  }
});

test("los entregables se fragmentan a 200 KiB (D12) y no se borran sin querer", () => {
  assert.match(sql, /prep_partes_texto\(v_contenido, 200000\)/);
  assert.match(sql, /partes_total/);
  assert.match(sql, /if p \? 'artifacts' then/);
});

test("el paso de tipo info_needed existe (las 3 categorías del módulo)", () => {
  assert.match(sql, /add column if not exists step_type text/);
  assert.match(sql, /check \(step_type is null or step_type in \('ai_work','human_action','info_needed'\)\)/);
});

test("una regeneración fallida no pisa una preparación buena", () => {
  assert.match(sql, /if v_status = 'failed' and v_estado_previo in \('ready','needs_review','blocked'\) then/);
  assert.match(sql, /kept_previous', true/);
});

test("regenerar no borra los pasos que el usuario ya ha tocado", () => {
  assert.match(sql, /and \(responsible = 'ai' or status = 'pending'\)/);
});

test("ninguna tabla existente se modifica ni se destruye", () => {
  assert.doesNotMatch(sql, /drop table/i);
  assert.doesNotMatch(sql, /drop column/i);
  assert.doesNotMatch(sql, /truncate/i);
  assert.doesNotMatch(sql, /alter table public\.(tareas|calendario_bloques|metas|proyectos)\b/i);
});
