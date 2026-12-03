// ============================================================================
// Tests del parser de JSON que usan los workflows de n8n (WF-02…WF-07).
// ============================================================================
// Ejecuta con: `node src/lib/n8nParseJson.test.mjs`
// No usa framework — sigue el patrón del proyecto.
//
// Por qué este test existe: MiniMax-M3 devuelve su razonamiento dentro de
// `message.content`, envuelto en <think>…</think>, y ANTES del JSON. El parser
// que llevan los workflows intentaba hacer JSON.parse de todo el texto y, si
// fallaba, recortaba del primer `{` al último `}` (incluyendo el razonamiento),
// así que la tarea se marcaba como fallida aunque la respuesta fuese buena.
//
// El test NO reimplementa el parser: lo extrae de los JSON de `n8n/workflows`
// y lo evalúa, de modo que lo que se prueba es exactamente el código que se
// despliega en n8n.
// ============================================================================

import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const DIR_WORKFLOWS = path.join(RAIZ, "n8n", "workflows");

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

function assertTrue(cond, label = "") {
  if (!cond) throw new Error(label || "se esperaba true");
}

// ---------------------------------------------------------------------------
// Extracción del parser real de los workflows
// ---------------------------------------------------------------------------

const RE_PARSER = /const parseJson = \(txt\) => \{[\s\S]*?\n\};/;

function leerParsers() {
  const encontrados = [];
  for (const fichero of readdirSync(DIR_WORKFLOWS).filter((f) => f.endsWith(".json"))) {
    const wf = JSON.parse(readFileSync(path.join(DIR_WORKFLOWS, fichero), "utf8"));
    for (const nodo of wf.nodes || []) {
      const code = nodo.parameters?.jsCode;
      if (typeof code !== "string" || !code.includes("const parseJson")) continue;
      const bloque = code.match(RE_PARSER);
      if (!bloque) continue;
      // Se evalúa el bloque tal cual está en el JSON del workflow.
      const fn = new Function(`${bloque[0]}; return parseJson;`)();
      encontrados.push({ fichero, nodo: nodo.name, parseJson: fn });
    }
  }
  return encontrados;
}

const PARSERS = leerParsers();

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const JSON_VALIDO = {
  status: "needs_review",
  task_type: "research",
  summary: "Resumen de prueba.",
  confidence: 0.78,
  deliverables: [{ name: "Tabla", content: "contenido" }],
  human_steps: [{ sequence: 1, title: "Buscar proveedores" }],
};

// Razonamiento realista del modelo: va antes del JSON y contiene llaves,
// comillas yArrays (el caso que rompía el recorte "del primer { al último }").
const RAZONAMIENTO = `<think>We need answer only valid JSON exact schema. Let's think about
the deliverable: {"tabla": ["proveedor A", "proveedor B"]}. The user wants 3 suppliers.
Need ensure JSON validity: no unescaped newlines, double quotes only. Decide status
needs_review because no internet. Maybe include artifacts. Think about steps: sequence 1
depends on nothing. End thinking.</think>`;

const CON_PENSAMIENTO = `${RAZONAMIENTO}\n${JSON.stringify(JSON_VALIDO)}`;

const CON_PENSAMIENTO_SIN_CERRAR = `<think>razonamiento sin cerrar y con { llaves } dentro
${JSON.stringify(JSON_VALIDO)}`;

const CON_VALLES = `Aquí tienes la preparación:\n\`\`\`json\n${JSON.stringify(JSON_VALIDO)}\n\`\`\``;

const CON_PROSA = `Listo. ${JSON.stringify(JSON_VALIDO)} Espero que te sirva.`;

const CON_OBJETOS_ANIDADOS = JSON.stringify({
  outer: { inner: { deep: 1 }, otro: "valor" },
  lista: [{ a: 1 }, { b: 2 }],
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test("Se han encontrado los parsers en los workflows", () => {
  assertTrue(PARSERS.length >= 8, `solo ${PARSERS.length} parsers encontrados`);
});

test("Todos los workflows usan el MISMO parser", () => {
  const fuentes = new Set(
    readdirSync(DIR_WORKFLOWS)
      .filter((f) => f.endsWith(".json"))
      .flatMap((f) => {
        const wf = JSON.parse(readFileSync(path.join(DIR_WORKFLOWS, f), "utf8"));
        return (wf.nodes || [])
          .map((n) => n.parameters?.jsCode)
          .filter((c) => typeof c === "string" && c.includes("const parseJson"))
          .map((c) => (c.match(RE_PARSER) || [""])[0]);
      })
      .filter(Boolean),
  );
  assertEq(fuentes.size, 1, "hay parsers distintos entre workflows");
});

for (const { fichero, nodo, parseJson } of PARSERS) {
  test(`${fichero} · ${nodo}: respuesta con <think>…</think> + JSON`, () => {
    assertEq(parseJson(CON_PENSAMIENTO), JSON_VALIDO);
  });
}

test("Pensamiento sin cerrar (<think> truncado) + JSON", () => {
  assertEq(PARSERS[0].parseJson(CON_PENSAMIENTO_SIN_CERRAR), JSON_VALIDO);
});

test("JSON dentro de vallas ```json", () => {
  assertEq(PARSERS[0].parseJson(CON_VALLES), JSON_VALIDO);
});

test("JSON con prosa delante y detrás", () => {
  assertEq(PARSERS[0].parseJson(CON_PROSA), JSON_VALIDO);
});

test("JSON limpio (sin ruido) sigue funcionando", () => {
  assertEq(PARSERS[0].parseJson(JSON.stringify(JSON_VALIDO)), JSON_VALIDO);
});

test("Devuelve el objeto COMPLETO, no uno anidado", () => {
  assertEq(PARSERS[0].parseJson(CON_OBJETOS_ANIDADOS), JSON.parse(CON_OBJETOS_ANIDADOS));
});

test("Basura sin JSON → null (no inventa)", () => {
  assertEq(PARSERS[0].parseJson("<think>solo pensar</think>"), null);
});

test("Texto vacío → null", () => {
  assertEq(PARSERS[0].parseJson(""), null);
  assertEq(PARSERS[0].parseJson(null), null);
});

test("Pensamiento con llaves ANTES del JSON no rompe el parseo", () => {
  // Regresión del fallo real: el recorte "del primer { al último }" devolvía
  // un fragmento con el razonamiento dentro y el JSON se perdía.
  const r = PARSERS[0].parseJson(CON_PENSAMIENTO);
  assertEq(r?.status, "needs_review");
  assertEq(r?.human_steps?.length, 1);
});

console.log("\n---");
console.log(`Resultado: ${pass} pasaron, ${fail} fallaron.`);
if (fail > 0) {
  console.log("\nFallos:");
  for (const f of failures) console.log(`  - ${f.nombre}: ${f.error}`);
  process.exit(1);
}
