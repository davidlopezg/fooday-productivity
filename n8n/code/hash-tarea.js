// ============================================================================
// n8n/code/hash-tarea.js — hash de contenido de una tarea (idempotencia).
//
//QUÉ HACE
//   Convierte la cadena canónica `hash_input` que devuelve la RPC
//   `prep_tareas_del_dia` en un hash SHA-256 hexadecimal. Ese hash es el
//   `source_task_hash` que se guarda en `task_preparations` y que decide si
//   una preparación sigue siendo válida.
//
// POR QUÉ ESTÁ EN UN FICHERO Y NO EN EL NODO
//   · Es LA ÚNICA implementación del hash (D10). Si el hash lo calculara el
//     SQL y también el flujo, ambos tendrían que coincidir byte a byte.
//   · Es versionado y tiene test: se puede cambiar sin tocar el workflow.
//   · La lista de campos que entran en el hash la define la RPC; este
//     fichero solo hashea. Así, si mañana cambia el conjunto de campos, el
//     cambio está en un solo sitio (la migración) y no en dos.
//
// CÓMO USARLO EN n8n
//   Opción A (recomendada, sin nada que configurar): el nodo **Crypto**
//   con operación *Hash*, algoritmo *SHA-256*, sobre `{{ $json.task.hash_input }}`.
//   Opción B (este fichero): un nodo Code con
//       const crypto = require('crypto');
//       return { json: { source_task_hash: crypto.createHash('sha256')
//           .update($json.task.hash_input, 'utf8').digest('hex') } };
//   En la opción B, el contenedor n8n debe permitir el módulo `crypto`
//   (variable `NODE_FUNCTION_ALLOW_BUILTIN=crypto` si la tienes restringida).
//
// ESTABILIDAD
//   `hash_input` NO incluye el estado ni la fecha de modificación de la
//   tarea: si el usuario mueve la tarea de "pendiente" a "en progreso", la
//   preparación sigue siendo válida y no se vuelve a generar (ni a gastar
//   tokens otra vez).
// ============================================================================

const crypto = require("crypto");

/** Calcula el hash de contenido de una tarea a partir de su hash_input. */
function hashTarea(hashInput) {
  if (typeof hashInput !== "string" || hashInput.length === 0) {
    // Sin cadena canónica no hay hash: se devuelve un valor explícito para
    // que la comparación de idempotencia falle (y se regenere) en vez de
    // compararse con "undefined" y dar un falso positivo.
    return null;
  }
  return crypto.createHash("sha256").update(hashInput, "utf8").digest("hex");
}

module.exports = { hashTarea };

// --- Versión para n8n Code node (pegar el bloque de abajo en el nodo) ------
// const crypto = require('crypto');
// const hash = ($json.task && $json.task.hash_input)
//   ? crypto.createHash('sha256').update($json.task.hash_input, 'utf8').digest('hex')
//   : null;
// return { json: { ...$json, source_task_hash: hash } };
// ---------------------------------------------------------------------------
