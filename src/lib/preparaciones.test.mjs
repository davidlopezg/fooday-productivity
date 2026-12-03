// ============================================================================
// Tests de la lógica pura de las PREPARACIONES NOCTURNAS.
//
// Ejecuta con: `node src/lib/preparaciones.test.mjs`
// No usa framework — sigue el patrón del proyecto.
//
// Qué se vigila aquí:
//   · que los entregables troceados por la RPC (D12: 200 KiB por parte) se
//     vuelvan a unir en el orden correcto y no se muestren duplicados,
//   · que los pasos se ordenen y se separen bien entre IA y persona,
//   · que los minutos pendientes se calculen sobre lo que falta de verdad.
//
// Importa `preparaciones.ts`, que NO habla con Supabase: todo lo que se
// prueba aquí es lógica pura.
// ============================================================================

import {
  confianzaEnPorcentaje,
  etiquetaEstadoPreparacion,
  minutosHumanosPendientes,
  ordenarPasos,
  pasosHumanosPendientes,
  reensamblarArtefactos,
  separarPasos,
  tonoEstadoPreparacion,
} from "./preparaciones.ts";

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

function assertEq(actual, esperado, label = "") {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(esperado);
  if (a !== e) {
    throw new Error(`${label || "assertEq"}: esperaba ${e}, recibí ${a}`);
  }
}

// --- Fixtures ---------------------------------------------------------------

function fila(over) {
  return {
    id: "a1",
    name: "Tabla comparativa",
    artifact_type: "table",
    orden: 1,
    parte: 1,
    partes_total: 1,
    contenido: "contenido",
    contenido_json: null,
    ...over,
  };
}

function paso(over) {
  return {
    id: "p1",
    preparation_id: "prep1",
    title: "Paso",
    description: null,
    reason: null,
    instructions: null,
    responsible: "human",
    status: "pending",
    sequence: 1,
    dependencies: [],
    estimated_minutes: 10,
    completion_criteria: null,
    ...over,
  };
}

// --- Artefactos -------------------------------------------------------------

test("Un entregable de una parte se queda como está", () => {
  const salida = reensamblarArtefactos([fila({})]);
  assertEq(salida.length, 1);
  assertEq(salida[0].contenido, "contenido");
  assertEq(salida[0].partes_total, 1);
});

test("Un entregable troceado se une en orden y no se duplica", () => {
  const salida = reensamblarArtefactos([
    fila({ id: "a1", parte: 2, partes_total: 3, contenido: "SEGUNDO" }),
    fila({ id: "a2", parte: 1, partes_total: 3, contenido: "PRIMERO" }),
    fila({ id: "a3", parte: 3, partes_total: 3, contenido: "TERCERO" }),
  ]);
  assertEq(salida.length, 1, "debe ser un solo entregable");
  assertEq(salida[0].contenido, "PRIMEROSEGUNDOTERCERO");
  assertEq(salida[0].partes_total, 3);
});

test("Dos entregables distintos no se mezclan", () => {
  const salida = reensamblarArtefactos([
    fila({ id: "a1", name: "A", orden: 1, contenido: "AAA" }),
    fila({ id: "b1", name: "B", orden: 2, contenido: "BBB" }),
    fila({ id: "a2", name: "A", orden: 1, parte: 2, partes_total: 2, contenido: "AAA2" }),
  ]);
  assertEq(salida.length, 2);
  assertEq(salida[0].name, "A");
  assertEq(salida[0].contenido, "AAA AAA2".replace(" ", ""));
  assertEq(salida[1].name, "B");
});

test("Los entregables salen ordenados por `orden`", () => {
  const salida = reensamblarArtefactos([
    fila({ id: "c", name: "C", orden: 3 }),
    fila({ id: "a", name: "A", orden: 1 }),
    fila({ id: "b", name: "B", orden: 2 }),
  ]);
  assertEq(salida.map((a) => a.name), ["A", "B", "C"]);
});

test("Si no hay filas, no hay entregables (no peta)", () => {
  assertEq(reensamblarArtefactos([]).length, 0);
});

test("Un entregable solo con JSON conserva el json", () => {
  const salida = reensamblarArtefactos([
    fila({ contenido: null, contenido_json: { a: 1 } }),
  ]);
  assertEq(salida[0].contenido_json, { a: 1 });
  assertEq(salida[0].contenido, "");
});

// --- Pasos ------------------------------------------------------------------

test("Los pasos se ordenan por sequence", () => {
  const salida = ordenarPasos([
    paso({ id: "z", sequence: 10 }),
    paso({ id: "a", sequence: 2 }),
    paso({ id: "m", sequence: 5 }),
  ]);
  assertEq(salida.map((p) => p.id), ["a", "m", "z"]);
});

test("Los pasos se separan entre IA y persona", () => {
  const { ia, humanos } = separarPasos([
    paso({ id: "h1", responsible: "human", sequence: 2 }),
    paso({ id: "a1", responsible: "ai", sequence: 1 }),
    paso({ id: "h2", responsible: "human", sequence: 3 }),
  ]);
  assertEq(ia.map((p) => p.id), ["a1"]);
  assertEq(humanos.map((p) => p.id), ["h1", "h2"]);
});

test("Pendientes = los que no están completados ni saltados", () => {
  const pendientes = pasosHumanosPendientes([
    paso({ id: "p1", status: "pending" }),
    paso({ id: "p2", status: "in_progress" }),
    paso({ id: "p3", status: "blocked" }),
    paso({ id: "p4", status: "completed" }),
    paso({ id: "p5", status: "skipped" }),
  ]);
  assertEq(pendientes.map((p) => p.id), ["p1", "p2", "p3"]);
});

test("Los minutos pendientes solo suman lo que falta", () => {
  const minutos = minutosHumanosPendientes([
    paso({ id: "p1", status: "pending", estimated_minutes: 10 }),
    paso({ id: "p2", status: "pending", estimated_minutes: 25 }),
    paso({ id: "p3", status: "completed", estimated_minutes: 99 }),
    paso({ id: "p4", status: "pending", estimated_minutes: null }),
  ]);
  assertEq(minutos, 35);
});

test("Un paso sin estimación no rompe la suma", () => {
  assertEq(minutosHumanosPendientes([paso({ estimated_minutes: null })]), 0);
});

// --- Presentación -----------------------------------------------------------

test("Cada estado de preparación tiene su etiqueta", () => {
  assertEq(etiquetaEstadoPreparacion("ready"), "Lista para hacer");
  assertEq(etiquetaEstadoPreparacion("needs_review"), "Requiere revisión");
  assertEq(etiquetaEstadoPreparacion("blocked"), "Bloqueada");
  assertEq(etiquetaEstadoPreparacion("failed"), "Falló al prepararse");
});

test("Cada estado tiene su tono visual", () => {
  const tonos = new Set(
    ["ready", "needs_review", "blocked", "failed", "queued"].map((s) =>
      tonoEstadoPreparacion(s),
    ),
  );
  assertEq(tonos.size, 5, "los estados deberían distinguirse por color");
});

test("La confianza se traduce a porcentaje y se acota", () => {
  assertEq(confianzaEnPorcentaje(0.45), 45);
  assertEq(confianzaEnPorcentaje(1), 100);
  assertEq(confianzaEnPorcentaje(1.4), 100);
  assertEq(confianzaEnPorcentaje(-2), 0);
  assertEq(confianzaEnPorcentaje(null), null);
  assertEq(confianzaEnPorcentaje(Number.NaN), null);
});

console.log("\n---");
console.log(`Resultado: ${pass} pasaron, ${fail} fallaron.`);
if (fail > 0) {
  console.log("\nFallos:");
  for (const f of failures) console.log(`  - ${f.nombre}: ${f.error}`);
  process.exit(1);
}
