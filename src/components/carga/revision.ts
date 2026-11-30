/**
 * Revisión preliminar de un CSV en el navegador, antes de enviarlo.
 * Es orientativa: la validación definitiva (y transaccional) la hace el servidor al importar.
 */
export type TipoCarga = "notas" | "asistencias";

/** Columnas de las plantillas oficiales (docs/ejemplos-carga del backend). */
export const COLUMNAS: Record<TipoCarga, string[]> = {
  notas: ["codigo_estudiante", "curso", "bimestre", "nota"],
  asistencias: ["codigo_estudiante", "fecha", "presente"],
};

export interface Revision {
  cabecera: string[];
  filas: string[][];
  totalFilas: number;
  faltantes: string[];
  observaciones: string[];
}

const MAX_OBSERVACIONES = 10;

function separar(linea: string, sep: string): string[] {
  const celdas: string[] = [];
  let actual = "";
  let comillas = false;
  for (const c of linea) {
    if (c === '"') comillas = !comillas;
    else if (c === sep && !comillas) { celdas.push(actual.trim()); actual = ""; }
    else actual += c;
  }
  celdas.push(actual.trim());
  return celdas;
}

export function revisarCsv(texto: string, tipo: TipoCarga, vistaPrevia = 5): Revision {
  const lineas = texto.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  const primera = lineas[0] ?? "";
  const sep = (primera.match(/;/g)?.length ?? 0) > (primera.match(/,/g)?.length ?? 0) ? ";" : ",";
  const cabecera = separar(primera, sep).map((c) => c.toLowerCase());
  const datos = lineas.slice(1).map((l) => separar(l, sep));
  const faltantes = COLUMNAS[tipo].filter((c) => !cabecera.includes(c));
  const observaciones: string[] = [];

  if (!faltantes.length) {
    const col = (nombre: string) => cabecera.indexOf(nombre);
    datos.forEach((fila, i) => {
      if (observaciones.length >= MAX_OBSERVACIONES) return;
      const n = i + 2; // fila del archivo, contando la cabecera
      if (!fila[col("codigo_estudiante")]) observaciones.push(`Fila ${n}: falta el código del estudiante`);
      if (tipo === "notas") {
        const nota = Number(fila[col("nota")]);
        if (fila[col("nota")] === "" || Number.isNaN(nota) || nota < 0 || nota > 20) observaciones.push(`Fila ${n}: la nota debe ser un número de 0 a 20`);
        const b = Number(fila[col("bimestre")]);
        if (!Number.isInteger(b) || b < 1 || b > 4) observaciones.push(`Fila ${n}: el bimestre debe ser 1, 2, 3 o 4`);
      } else {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(fila[col("fecha")] ?? "")) observaciones.push(`Fila ${n}: la fecha debe tener el formato AAAA-MM-DD`);
        if (!["0", "1"].includes(fila[col("presente")] ?? "")) observaciones.push(`Fila ${n}: «presente» debe ser 1 o 0`);
      }
    });
  }

  return { cabecera, filas: datos.slice(0, vistaPrevia), totalFilas: datos.length, faltantes, observaciones: observaciones.slice(0, MAX_OBSERVACIONES) };
}
