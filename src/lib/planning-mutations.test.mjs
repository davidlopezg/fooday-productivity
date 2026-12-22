// Pruebas de las MUTACIONES REALES del contrato de planificación.
// El cliente Supabase se inyecta para observar el payload y el orden de las
// escrituras sin conectarse a ningún proyecto ni usar datos reales.
// Las restricciones SQL se comprueban por separado en planning-contract.integration.test.mjs.

import {
  aplicarPropuestaIA,
  asignarTareaADia,
  guardarTresDelDia,
  guardarWigsMeta,
} from "./mutations.ts";

let pass = 0;
let fail = 0;
const failures = [];

function test(name, fn) {
  try {
    return Promise.resolve(fn()).then(() => {
      pass++;
      console.log(`  ✅ ${name}`);
    }).catch((error) => {
      fail++;
      failures.push({ name, error: error.message });
      console.log(`  ❌ ${name}: ${error.message}`);
    });
  } catch (error) {
    fail++;
    failures.push({ name, error: error.message });
    console.log(`  ❌ ${name}: ${error.message}`);
    return Promise.resolve();
  }
}

function eq(actual, expected, message) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${message}: ${a} !== ${e}`);
}

function fakeSupabase({ userId = "owner-1", failAt = null } = {}) {
  const calls = [];
  let writeNumber = 0;
  const client = {
    auth: {
      getSession: async () => ({ data: { session: { user: { id: userId } } } }),
    },
    from(table) {
      const query = {
        table,
        operation: null,
        payload: undefined,
        options: undefined,
        filters: [],
        upsert(payload, options) {
          this.operation = "upsert";
          this.payload = payload;
          this.options = options;
          return this;
        },
        insert(payload) {
          this.operation = "insert";
          this.payload = payload;
          return this;
        },
        update(payload) {
          this.operation = "update";
          this.payload = payload;
          return this;
        },
        delete() {
          this.operation = "delete";
          return this;
        },
        eq(column, value) {
          this.filters.push([column, value]);
          return this;
        },
        then(resolve, reject) {
          writeNumber++;
          const call = {
            table: this.table,
            operation: this.operation,
            payload: this.payload,
            options: this.options,
            filters: [...this.filters],
          };
          calls.push(call);
          const result = failAt === writeNumber
            ? { error: { message: "fallo simulado" } }
            : { error: null };
          return Promise.resolve(result).then(resolve, reject);
        },
      };
      return query;
    },
  };
  return { client, calls };
}

console.log("\nMutaciones reales de planificación semanal");

await test("asignarTareaADia hace UPSERT con owner y conflicto correctos", async () => {
  const { client, calls } = fakeSupabase();
  await asignarTareaADia({
    anio: 2026, semana_iso: 51, tarea_id: "task-a", dia_semana: 3, orden: 2,
  }, client);
  eq(calls.length, 1, "número de escrituras");
  eq(calls[0].table, "plan_semanal_tareas", "tabla");
  eq(calls[0].operation, "upsert", "operación");
  eq(calls[0].payload, {
    owner_id: "owner-1", anio: 2026, semana_iso: 51,
    tarea_id: "task-a", dia_semana: 3, orden: 2,
  }, "payload");
  eq(calls[0].options, {
    onConflict: "owner_id,anio,semana_iso,tarea_id",
  }, "conflicto");
});

await test("aplicarPropuestaIA ejecuta el UPSERT real, conserva orden y descarta días inválidos", async () => {
  const { client, calls } = fakeSupabase({ userId: "user-7" });
  const n = await aplicarPropuestaIA({
    anio: 2026,
    semana_iso: 51,
    propuesta: { 1: ["a", "b"], 4: ["c"], 0: ["ignored"], 8: ["ignored-too"] },
  }, client);
  eq(n, 3, "filas devueltas");
  eq(calls.length, 1, "número de escrituras");
  eq(calls[0].table, "plan_semanal_tareas", "tabla");
  eq(calls[0].operation, "upsert", "operación");
  eq(calls[0].payload, [
    { owner_id: "user-7", anio: 2026, semana_iso: 51, tarea_id: "a", dia_semana: 1, orden: 0 },
    { owner_id: "user-7", anio: 2026, semana_iso: 51, tarea_id: "b", dia_semana: 1, orden: 1 },
    { owner_id: "user-7", anio: 2026, semana_iso: 51, tarea_id: "c", dia_semana: 4, orden: 0 },
  ], "filas UPSERT");
  eq(calls[0].options.onConflict, "owner_id,anio,semana_iso,tarea_id", "clave de conflicto");
});

console.log("\nMutaciones reales de las tres del día");

await test("guardarTresDelDia borra y después inserta las tareas ordenadas (máximo tres)", async () => {
  const { client, calls } = fakeSupabase();
  await guardarTresDelDia({
    anio: 2026, semana_iso: 51, dia_semana: 2, fecha: "2026-12-15",
    tarea_ids: ["a", "b", "c", "d"],
  }, client);
  eq(calls.length, 2, "número de escrituras");
  eq(calls[0].operation, "delete", "primera operación");
  eq(calls[0].table, "ritual_tareas_dia", "tabla de borrado");
  eq(calls[0].filters, [
    ["anio", 2026], ["semana_iso", 51], ["dia_semana", 2],
  ], "filtros del borrado");
  eq(calls[1].operation, "insert", "segunda operación");
  eq(calls[1].payload, [
    { anio: 2026, semana_iso: 51, dia_semana: 2, orden: 1, tarea_id: "a", fecha: "2026-12-15" },
    { anio: 2026, semana_iso: 51, dia_semana: 2, orden: 2, tarea_id: "b", fecha: "2026-12-15" },
    { anio: 2026, semana_iso: 51, dia_semana: 2, orden: 3, tarea_id: "c", fecha: "2026-12-15" },
  ], "payload de inserción");
});

await test("guardarTresDelDia con selección vacía solo limpia el día", async () => {
  const { client, calls } = fakeSupabase();
  await guardarTresDelDia({
    anio: 2026, semana_iso: 51, dia_semana: 2, fecha: "2026-12-15",
    tarea_ids: [],
  }, client);
  eq(calls.length, 1, "número de escrituras");
  eq(calls[0].operation, "delete", "operación");
});

await test("guardarTresDelDia informa del fallo de INSERT después del DELETE", async () => {
  const { client, calls } = fakeSupabase({ failAt: 2 });
  let message = "";
  try {
    await guardarTresDelDia({
      anio: 2026, semana_iso: 51, dia_semana: 2, fecha: "2026-12-15",
      tarea_ids: ["a"],
    }, client);
  } catch (error) {
    message = error.message;
  }
  eq(calls.length, 2, "escrituras intentadas");
  eq(message, "No se pudieron guardar las 3 del día: fallo simulado", "mensaje de error");
});

console.log("\nMutación real de WIGs de meta");

await test("guardarWigsMeta limpia y asigna ids únicos en orden, máximo tres", async () => {
  const { client, calls } = fakeSupabase();
  await guardarWigsMeta(["meta-a", "meta-a", "meta-b", "meta-c", "meta-d"], client);
  eq(calls.length, 4, "limpieza + tres asignaciones");
  eq(calls[0].operation, "update", "limpieza");
  eq(calls[0].table, "metas", "tabla");
  eq(calls[0].payload, { es_wig: false, wig_orden: null }, "payload de limpieza");
  eq(calls[1].payload, { es_wig: true, wig_orden: 1 }, "primera WIG");
  eq(calls[1].filters, [["id", "meta-a"]], "id primera WIG");
  eq(calls[2].payload, { es_wig: true, wig_orden: 2 }, "segunda WIG");
  eq(calls[2].filters, [["id", "meta-b"]], "id segunda WIG");
  eq(calls[3].payload, { es_wig: true, wig_orden: 3 }, "tercera WIG");
  eq(calls[3].filters, [["id", "meta-c"]], "id tercera WIG");
});

await test("guardarWigsMeta propaga el fallo intermedio y deja visible la escritura parcial", async () => {
  const { client, calls } = fakeSupabase({ failAt: 3 });
  let message = "";
  try {
    await guardarWigsMeta(["meta-a", "meta-b"], client);
  } catch (error) {
    message = error.message;
  }
  eq(calls.length, 3, "limpieza + dos intentos");
  eq(message, "No se pudo marcar la WIG: fallo simulado", "mensaje de error");
});

console.log(`\n${pass} pasan, ${fail} fallan`);
if (fail > 0) {
  for (const f of failures) console.error(`  ❌ ${f.name}: ${f.error}`);
  process.exit(1);
}
