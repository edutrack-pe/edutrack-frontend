/** Rediseño: ficha en pestañas y carga masiva con vista previa y revisión preliminar. */
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { revisarCsv } from "../components/carga/revision";
import { espiarPeticiones } from "../test/msw";
import { renderApp } from "../test/utils";

const pestanas = () => screen.findByRole("tablist", { name: "Secciones de la ficha" });

describe("Ficha del estudiante en pestañas", () => {
  it("el director ve las 7 pestañas y Resumen está activa", async () => {
    renderApp("/estudiantes/5", "director");
    const lista = within(await pestanas());
    expect(lista.getAllByRole("tab").map((t) => t.textContent))
      .toEqual(["Resumen", "Rendimiento", "Asistencia", "Conducta", "Sociofamiliar", "Alertas", "Intervenciones"]);
    expect(lista.getByRole("tab", { name: "Resumen" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "ficha-tab-resumen");
  });

  it("el docente no ve Alertas ni Intervenciones", async () => {
    renderApp("/estudiantes/5", "docente");
    const lista = within(await pestanas());
    expect(lista.queryByRole("tab", { name: "Alertas" })).not.toBeInTheDocument();
    expect(lista.queryByRole("tab", { name: "Intervenciones" })).not.toBeInTheDocument();
  });

  it("cada pestaña muestra su contenido con datos de la API", async () => {
    const { usuario } = renderApp("/estudiantes/5", "director");
    await pestanas();
    await usuario.click(screen.getByRole("tab", { name: "Rendimiento" }));
    expect(await screen.findByRole("heading", { name: "Promedio por bimestre" })).toBeInTheDocument();
    await usuario.click(screen.getByRole("tab", { name: "Asistencia" }));
    expect(screen.getByText("Sesiones registradas")).toBeInTheDocument();
    await usuario.click(screen.getByRole("tab", { name: "Conducta" }));
    expect(screen.getByRole("heading", { name: "Comentarios del tutor" })).toBeInTheDocument();
    await usuario.click(screen.getByRole("tab", { name: "Sociofamiliar" }));
    expect(screen.getByText("Detalle no disponible en esta vista")).toBeInTheDocument();
    await usuario.click(screen.getByRole("tab", { name: "Alertas" }));
    expect(await screen.findByRole("heading", { name: "Alertas del estudiante" })).toBeInTheDocument();
    await usuario.click(screen.getByRole("tab", { name: "Intervenciones" }));
    expect(await screen.findByRole("heading", { name: "Intervenciones" })).toBeInTheDocument();
  });
});

describe("Revisión preliminar del CSV", () => {
  it("acepta la plantilla de notas y detecta columnas faltantes y valores fuera de rango", () => {
    const ok = revisarCsv("codigo_estudiante,curso,bimestre,nota\nA0001,Matemática,1,15\n", "notas");
    expect(ok).toMatchObject({ totalFilas: 1, faltantes: [], observaciones: [] });
    expect(revisarCsv("codigo,curso\nA1,M\n", "notas").faltantes).toEqual(["codigo_estudiante", "bimestre", "nota"]);
    expect(revisarCsv("codigo_estudiante;curso;bimestre;nota\nA1;M;5;21\n", "notas").observaciones)
      .toEqual(["Fila 2: la nota debe ser un número de 0 a 20", "Fila 2: el bimestre debe ser 1, 2, 3 o 4"]);
    expect(revisarCsv("codigo_estudiante,fecha,presente\nA1,16/03/2026,si\n", "asistencias").observaciones)
      .toEqual(["Fila 2: la fecha debe tener el formato AAAA-MM-DD", "Fila 2: «presente» debe ser 1 o 0"]);
  });
});

describe("Carga masiva por pasos", () => {
  it("muestra la vista previa y la revisión antes de importar; no envía nada hasta confirmar", async () => {
    const peticiones = espiarPeticiones();
    const { usuario, container } = renderApp("/carga", "docente");
    await screen.findByRole("heading", { level: 1, name: "Carga masiva CSV / Excel" });
    const csv = new File(["codigo_estudiante,curso,bimestre,nota\nA0001,Matemática,1,15\nA0002,Matemática,1,25\n"], "notas.csv", { type: "text/csv" });
    await usuario.upload(container.querySelector('input[type="file"]') as HTMLInputElement, csv);
    const vista = await screen.findByRole("region", { name: "Vista previa" });
    expect(within(vista).getByText("2 filas de datos", { exact: false })).toBeInTheDocument();
    expect(within(vista).getAllByRole("row")).toHaveLength(3);
    expect(screen.getByText("Fila 3: la nota debe ser un número de 0 a 20")).toBeInTheDocument();
    expect(peticiones.some((p) => p.ruta === "/ingesta/csv")).toBe(false);
    await usuario.click(screen.getByRole("button", { name: "Importar" }));
    await waitFor(() => expect(peticiones.some((p) => p.ruta === "/ingesta/csv")).toBe(true));
  });

  it("un Excel no tiene vista previa y lo valida el servidor", async () => {
    const { usuario, container } = renderApp("/carga", "docente");
    await screen.findByRole("heading", { level: 1, name: "Carga masiva CSV / Excel" });
    await usuario.upload(container.querySelector('input[type="file"]') as HTMLInputElement, new File(["x"], "notas.xlsx"));
    expect(screen.getByText(/La vista previa está disponible para archivos CSV/)).toBeInTheDocument();
  });
});
