"use client";

// ============================================================================
// CalendarioSemanaDoc — el DOCUMENTO de la semana, para imprimir (o guardar
// como PDF).
// ----------------------------------------------------------------------------
// QUÉ ES
//   La semana del calendario en papel: un apartado por día (lunes a
//   domingo) con los 4 bloques fijos y lo que hay en cada uno (la tarea
//   asignada, las micro-tareas del bloque de operativas o el bloque fijo
//   del sistema).
//
// CÓMO SE DESCARGA
//   Con el mismo truco que el informe del ritual y el reporte de proyecto:
//   `window.print()` del navegador ("Guardar como PDF"). Cero librerías
//   externas: el CSS de impresión vive en `src/app/globals.css`
//   (clases `calendario-doc*`).
//
// LO QUE NO HACE
//   No consulta nada: recibe los datos ya cargados de la pantalla
//   /calendario.
// ============================================================================

import {
  BLOQUE_HORARIO,
  bloqueFijoDe,
  type DiaSemana,
  type NumeroBloque,
} from "@/lib/semana";
import type { CalendarioBloqueConTarea } from "@/lib/types";

const BLOQUES: NumeroBloque[] = [1, 2, 3, 4];

export type DiaDoc = {
  id: number;
  nombre: string;
  fecha: string;
};

export type Props = {
  dias: readonly DiaDoc[];
  /** Clave `${fecha}-${numero_bloque}` → filas de ese bloque. */
  mapaBloques: Map<string, CalendarioBloqueConTarea[]>;
  /** Rango de la semana, ya formateado ("9 – 15 nov 2026"). */
  rango: string;
  /** Etiqueta de la semana ("2026 · semana 48"). */
  etiqueta: string;
  /** Fecha de generación, ya formateada. */
  generado: string;
};

export default function CalendarioSemanaDoc({
  dias,
  mapaBloques,
  rango,
  etiqueta,
  generado,
}: Props) {
  return (
    <article className="calendario-doc">
      <header className="calendario-doc__portada">
        <h1>Calendario · time-blocking de la semana</h1>
        <p className="calendario-doc__subtitulo">
          {etiqueta} · {rango}
        </p>
        <p className="calendario-doc__meta">Generado el {generado}</p>
      </header>

      {dias.map((d) => (
        <section key={d.fecha} className="calendario-doc__dia">
          <h2 className="calendario-doc__h2">
            {d.nombre}{" "}
            <span className="calendario-doc__fecha">
              {new Date(`${d.fecha}T12:00:00`).toLocaleDateString("es-ES", {
                day: "numeric",
                month: "short",
              })}
            </span>
          </h2>
          <table className="calendario-doc__tabla">
            <tbody>
              {BLOQUES.map((n) => {
                const filas = mapaBloques.get(`${d.fecha}-${n}`) ?? [];
                const fijo = bloqueFijoDe(d.id as DiaSemana, n);
                const tareas = filas
                  .map((f) => f.tarea)
                  .filter((t): t is NonNullable<typeof t> => !!t);
                return (
                  <tr key={n}>
                    <th scope="row" className="calendario-doc__bloque">
                      Bloque {n}
                      <span className="calendario-doc__hora">
                        {BLOQUE_HORARIO[n]}
                      </span>
                    </th>
                    <td className="calendario-doc__celda">
                      {fijo ? (
                        <span className="calendario-doc__fijo">
                          {fijo.emoji} {fijo.titulo}
                        </span>
                      ) : tareas.length === 0 ? (
                        <span className="calendario-doc__libre">— libre —</span>
                      ) : (
                        <ul className="calendario-doc__lista">
                          {tareas.map((t) => (
                            <li key={t.id}>
                              {t.prioridad === "critica" ? "🚩 " : ""}
                              {t.titulo}
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}

      <footer className="calendario-doc__pie">
        Fooday·productivity · 4 bloques al día, máximo 4 h de foco profundo
        (pilar 5).
      </footer>
    </article>
  );
}
