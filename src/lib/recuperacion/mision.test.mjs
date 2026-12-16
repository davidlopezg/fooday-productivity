import { aplicarMisionManual } from "./mision.ts";

const tarea = (id) => ({ id, titulo: id });
const sel = (id, regla = "mejora_no_urgente") => ({
  tarea: tarea(id),
  minutosEstimados: null,
  motivo: { regla, motivo: "motivo automático", diasHastaVencer: null },
});
const propuesta = {
  nivel: "media",
  resumen: "Propuesta automática",
  resultado: {
    principal: sel("sistema", "riesgo_financiero"),
    secundarias: [sel("secundaria")],
    mantenimiento: null,
    bienestar: null,
    descartables: [{ tarea: tarea("mi-tarea"), motivo: "Sin urgencia", regla: "mejora_no_urgente" }],
    plan: [sel("sistema", "riesgo_financiero"), sel("secundaria")],
    avisos: [{ tipo: "pago_vencido", texto: "Pago vencido", nivel: 0 }],
  },
};

const manual = aplicarMisionManual(propuesta, "mi-tarea");
if (manual.resultado.principal.tarea.id !== "mi-tarea") throw new Error("La elección manual debe ser principal");
if (manual.resultado.secundarias[0]?.tarea.id !== "sistema") throw new Error("La principal automática debe pasar a secundaria");
if (manual.resultado.descartables.some((d) => d.tarea.id === "mi-tarea")) throw new Error("La misión no debe seguir en descartables");
if (manual.resultado.avisos.length !== 1) throw new Error("Los avisos de riesgo deben conservarse");
if (manual.resultado.plan[0].motivo.motivo !== "Elegida por ti como misión crítica de hoy.") throw new Error("Debe indicar que es elección manual");
if (aplicarMisionManual(propuesta, null) !== propuesta) throw new Error("null debe conservar la propuesta automática");
console.log("Misión manual: pruebas correctas.");
