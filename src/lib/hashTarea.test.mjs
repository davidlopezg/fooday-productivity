import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// ============================================================================
// hashTarea.test.mjs — el hash de idempotencia del módulo (issue #120).
//
// El hash decide si una preparación sigue valiendo. Si cambia de forma
// inesperada, o si da un falso positivo (comparar "undefined" con
// "undefined"), el asistente repite trabajo y vuelve a gastar tokens… o, peor,
// cree que todo está al día cuando no lo está.
// ============================================================================

// El módulo vive fuera de src/ (es código que se pega en n8n), así que se
// carga con import dinámico: es el mismo fichero que se versiona.
const mod = await import("../../n8n/code/hash-tarea.js");
const { hashTarea } = mod.default ?? mod;

const HASH_INPUT = [
  "T1",
  "Investigar proveedores",
  "Buscar 3 proveedores de harina",
  "media",
  "",
  "nota A",
  "Datos comparados",
  "",
  "",
  "",
  "",
  "",
  "Subpaso 1|false",
  "nota bloque",
].join("|");

test("devuelve un sha256 hexadecimal de 64 caracteres", () => {
  const h = hashTarea(HASH_INPUT);
  assert.match(h, /^[0-9a-f]{64}$/);
});

test("es determinista: la misma entrada da el mismo hash", () => {
  assert.equal(hashTarea(HASH_INPUT), hashTarea(HASH_INPUT));
});

test("cambia si cambia un solo carácter del contenido", () => {
  assert.notEqual(hashTarea(HASH_INPUT), hashTarea(HASH_INPUT + "x"));
  assert.notEqual(hashTarea(HASH_INPUT), hashTarea("T2" + HASH_INPUT.slice(2)));
});

test("sin hash_input devuelve null (y no un falso positivo)", () => {
  assert.equal(hashTarea(null), null);
  assert.equal(hashTarea(undefined), null);
  assert.equal(hashTarea(""), null);
  assert.equal(hashTarea(123), null);
});

test("el hash es el mismo que calcula un sha256 de referencia", async () => {
  // Vector de control: si alguien cambia el algoritmo, este test salta.
  const crypto = await import("node:crypto");
  const esperado = crypto.createHash("sha256").update(HASH_INPUT, "utf8").digest("hex");
  assert.equal(hashTarea(HASH_INPUT), esperado);
});

test("el fichero documenta las dos formas de usarlo en n8n", async () => {
  const src = await readFile(
    new URL("../../n8n/code/hash-tarea.js", import.meta.url),
    "utf8",
  );
  assert.match(src, /require\('crypto'\)/);
  assert.match(src, /hash_input/);
  // Y deja claro que el hash no depende del estado de la tarea.
  assert.match(src, /NO incluye el estado/);
});
