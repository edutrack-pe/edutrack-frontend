/** Escenarios de la matriz de trazabilidad: RF-02, RF-07, RF-08, RF-09 y RF-11 (HTTP simulado con MSW). */
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Ficha } from "../api/types";
import { MapaAula } from "../components/MapaAula";
import { crearBackendDemo } from "../mocks/datos";
import { espiarPeticiones, responderCon } from "../test/msw";
import { renderApp, renderCon } from "../test/utils";

describe("Portal familiar · progreso, tareas y avisos (RF-07, RF-11)", () => {
  it("muestra la pestaña «Progreso de mi Hijo», los avisos de los próximos 8 días y los comentarios del tutor", async () => {
    renderApp("/portal", "padre");
    expect(await screen.findByRole("tab", { name: "Progreso de mi Hijo", selected: true })).toBeInTheDocument();
    const avisos = await screen.findByRole("region", { name: "Avisos de los próximos 8 días" });
    expect(within(avisos).getAllByText(/^Aviso preventivo: «Evaluación bimestral de .+» de .+ es en \d+ días/).length).toBeGreaterThan(0);
    expect(within(avisos).getAllByText(/^Tarea pendiente: «Tarea 4 de .+» de .+ vence/).length).toBeGreaterThan(0);
    expect(await screen.findByRole("heading", { name: "Comentarios del tutor" })).toBeInTheDocument();
    expect(screen.getByText(/conversaremos con la familia|cumple los acuerdos del aula/)).toBeInTheDocument();
  });

  it("lista las tareas pendientes y entregadas del hijo(a)", async () => {
    const { usuario } = renderApp("/portal", "padre");
    await usuario.click(await screen.findByRole("tab", { name: "Tareas" }));
    const seccion = await screen.findByRole("region", { name: "Tareas de mi hijo(a)" });
    expect(within(seccion).getByRole("heading", { name: /^Pendientes \(\d+\)$/ })).toBeInTheDocument();
    expect(within(seccion).getByRole("heading", { name: /^Entregadas \(\d+\)$/ })).toBeInTheDocument();
    expect(within(seccion).getAllByText(/^Vence (hoy|mañana|en \d+ días)$/).length).toBeGreaterThan(0);
    await usuario.click(within(seccion).getByRole("button", { name: "Mostrar" }));
    expect(within(seccion).getAllByText("Entregada").length).toBeGreaterThan(0);
    expect(within(seccion).queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("si el docente marca la tarea, el portal la muestra como entregada", async () => {
    const peticiones = espiarPeticiones();
    const { usuario, unmount } = renderApp("/estudiantes/5", "docente");
    await usuario.click(await screen.findByRole("tab", { name: "Rendimiento" }));
    const seccion = await screen.findByRole("region", { name: "Tareas" });
    const casilla = await within(seccion).findByRole("checkbox", { name: "Marcar «Tarea 4 de Matemática» como entregada" });
    expect(within(seccion).queryByRole("checkbox", { name: /Tarea 4 de Comunicación/ })).not.toBeInTheDocument();
    await usuario.click(casilla);
    await waitFor(() => expect(peticiones.some((p) => p.metodo === "PATCH" && /^\/tareas\/\d+\/entrega$/.test(p.ruta))).toBe(true));
    expect(peticiones.find((p) => p.metodo === "PATCH")?.cuerpo).toEqual({ entregada: true });
    unmount();

    const portal = renderApp("/portal", "padre");
    await portal.usuario.click(await screen.findByRole("tab", { name: "Tareas" }));
    const lista = await screen.findByRole("region", { name: "Tareas de mi hijo(a)" });
    await portal.usuario.click(within(lista).getByRole("button", { name: "Mostrar" }));
    expect(within(lista).getByText("Tarea 4 de Matemática").closest("li")).toHaveTextContent("Entregada");
    expect(screen.queryByText(/Tarea pendiente: «Tarea 4 de Matemática»/)).not.toBeInTheDocument();
  });

  it("muestra «Asistencia perfecta» cuando no hay inasistencias", async () => {
    const ficha = crearBackendDemo().responder({ metodo: "get", ruta: "/estudiantes/5", autorizacion: "Bearer demo.padre" }).data as Ficha;
    responderCon("get", "/estudiantes/5", { ...ficha, inasistencias: 0, asistencia_pct: 100 });
    renderApp("/portal", "padre");
    expect(await screen.findByText("Asistencia perfecta: 100% de asistencia registrada")).toBeInTheDocument();
  });
});

describe("Ficha del estudiante (RF-02)", () => {
  it("al guardar la edición confirma «Ficha actualizada correctamente»", async () => {
    const { usuario } = renderApp("/estudiantes/1", "tutor");
    await usuario.click(await screen.findByRole("button", { name: "Editar datos" }));
    const nombres = await screen.findByLabelText(/^Nombres/);
    await usuario.clear(nombres);
    await usuario.type(nombres, "Ana Lucía");
    await usuario.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Ficha actualizada correctamente");
  });

  it("el tutor recibe el mensaje del escenario al modificar un alumno fuera de su tutoría", () => {
    const r = crearBackendDemo().responder({ metodo: "put", ruta: "/estudiantes/40", autorizacion: "Bearer demo.tutor",
      cuerpo: { nombres: "Ana", apellidos: "Rojas", aula_id: 2, apoderado_id: null } });
    expect(r).toEqual({ status: 403, data: { detail: "No tiene permisos para modificar alumnos fuera de su tutoría" } });
  });
});

describe("Atención a Padres (RF-08)", () => {
  it("el acta se registra «En Seguimiento» y puede marcarse «Cumplido»", async () => {
    const { usuario } = renderApp("/actas", "tutor");
    expect(await screen.findByRole("heading", { level: 1, name: "Atención a Padres" })).toBeInTheDocument();
    await usuario.click(await screen.findByRole("combobox", { name: "Estudiante" }));
    await usuario.click((await screen.findAllByRole("option"))[0]);
    await usuario.type(screen.getByLabelText(/^Acuerdos/), "Revisar la agenda cada noche");
    await usuario.click(screen.getByRole("button", { name: "Guardar acta" }));
    const historial = await screen.findByRole("list", { name: "Historial de actas" });
    expect(await within(historial).findByText("En Seguimiento")).toBeInTheDocument();
    await usuario.click(within(historial).getByRole("button", { name: /^Marcar como cumplida/ }));
    expect(await within(historial).findByText("Cumplido")).toBeInTheDocument();
    expect(within(historial).getByRole("button", { name: /^Reabrir el seguimiento/ })).toBeInTheDocument();
  });
});

describe("Reporte PDF (RF-09)", () => {
  it("el botón se deshabilita y explica el motivo cuando el aula no tiene datos", () => {
    renderCon(<MapaAula nombre="5° Z" estudiantes={[]} onSeleccionar={() => {}} onPdf={() => {}} />);
    const boton = screen.getByRole("button", { name: "Reporte PDF de 5° Z" });
    expect(boton).toBeDisabled();
    expect(boton).toHaveAccessibleDescription("No hay datos para generar el documento PDF");
  });
});
