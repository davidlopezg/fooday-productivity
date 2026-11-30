// ============================================================================
// Tests de los bloques fijos de la semana (src/lib/semana.ts).
// ============================================================================
// Ejecuta con: `node src/lib/semana.test.mjs`
// Sin framework (patrón del repo) y sin API.
//
// QUÉ SE COMPRUEBA
//   1. Martes y viernes NO están bloqueados (se pueden añadir tareas).
//   2. Jueves, sábado y domingo SIGUEN bloqueados.
//   3. Los bloques fijos de un día no desaparecen al desbloquear el día.
// ============================================================================

import {
  BLOQUES_FIJOS,
  bloquesFijosDe,
  esDiaBloqueado,
} from "./semana.ts";

let pass = 0;
let fail = 0;
const failures = [];

function test(nombre, fn) {
  try {
    fn();
    pass++;
    console.log(`  ✅ ${nombre}`);
  } catch (e) {
    fail++;
    failures.push({ nombre, error: e.message });
    console.log(`  ❌ ${nombre}: ${e.message}`);
  }
}

function eq(a, b, msg) {
  const sa = JSON.stringify(a);
  const sb = JSON.stringify(b);
  if (sa !== sb) throw new Error(`${msg ?? "desigual"}: ${sa} !== ${sb}`);
}

console.log("\nesDiaBloqueado");

test("martes NO está bloqueado (se pueden añadir tareas)", () => {
  eq(esDiaBloqueado(2), false);
});

test("viernes NO está bloqueado (se pueden añadir tareas)", () => {
  eq(esDiaBloqueado(5), false);
});

test("lunes y miércoles NO están bloqueados", () => {
  eq(esDiaBloqueado(1), false);
  eq(esDiaBloqueado(3), false);
});

test("jueves, sábado y domingo SIGUEN bloqueados", () => {
  eq(esDiaBloqueado(4), true);
  eq(esDiaBloqueado(6), true);
  eq(esDiaBloqueado(7), true);
});

console.log("\nbloquesFijosDe");

test("martes conserva su bloque fijo (compras), ya sin bloquear", () => {
  const fijos = bloquesFijosDe(2);
  eq(fijos.length, 1);
  eq(fijos[0].titulo, "Compras · Sol de Nit");
  eq(fijos[0].bloquea, false);
});

test("viernes conserva sus dos bloques fijos (servicio), ya sin bloquear", () => {
  const fijos = bloquesFijosDe(5);
  eq(fijos.length, 2);
  eq(fijos.every((b) => b.bloquea === false), true);
});

test("jueves y domingo siguen con todos sus bloques bloqueantes", () => {
  eq(bloquesFijosDe(4).every((b) => b.bloquea), true);
  eq(bloquesFijosDe(7).every((b) => b.bloquea), true);
});

test("todo bloque fijo tiene número de bloque (reserva en /calendario)", () => {
  eq(BLOQUES_FIJOS.every((b) => typeof b.numeroBloque === "number"), true);
});

// ── Resumen ──
console.log(`\n${pass} pasan, ${fail} fallan`);
if (fail > 0) {
  for (const f of failures) console.error(`  ❌ ${f.nombre}: ${f.error}`);
  process.exit(1);
}
