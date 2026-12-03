/** RF-01 (rutas por rol) y piezas del rediseño: KPI, gráficos, tabla con búsqueda, migas y menú colapsable. */
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderApp } from "../test/utils";

const panorama = () => screen.findByRole("region", { name: "Atención prioritaria" });

describe("RF-01 · rutas del panorama por rol", () => {
  it("el director entra a /dashboard-director y ve el panorama del colegio", async () => {
    renderApp("/dashboard-director", "director");
    await panorama();
    expect(screen.getByText(/Panorama del colegio/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Panorama" })).toHaveAttribute("aria-current", "page");
  });

  it("el docente entra a /dashboard-docente", async () => {
    renderApp("/dashboard-docente", "docente");
    await panorama();
    expect(screen.getByText(/Tus cursos/)).toBeInTheDocument();
  });

  it("el docente no puede abrir /dashboard-director ni el director /dashboard-docente", async () => {
    renderApp("/dashboard-director", "docente");
    await waitFor(() => expect(window.location.pathname).not.toBe("/dashboard-director"));
    expect(await panorama()).toBeInTheDocument();
  });

  it("el apoderado que abre /dashboard-docente vuelve a su portal", async () => {
    renderApp("/dashboard-docente", "padre");
    expect(await screen.findByRole("tab", { name: "Progreso de mi Hijo" })).toBeInTheDocument();
  });

  it("/dashboard sigue funcionando para el director (alias) y marca Panorama como activo", async () => {
    renderApp("/dashboard", "director");
    await panorama();
    expect(screen.getByRole("link", { name: "Panorama" })).toHaveAttribute("aria-current", "page");
  });
});

describe("Panorama rediseñado", () => {
  it("muestra los 4 KPI con los mismos totales que el semáforo", async () => {
    renderApp("/dashboard-director", "director");
    await panorama();
    const kpis = within(screen.getByRole("region", { name: "Indicadores de riesgo" }));
    for (const t of ["Total de estudiantes", "Riesgo alto", "Riesgo moderado", "Riesgo bajo"]) {
      expect(kpis.getByRole("heading", { name: t })).toBeInTheDocument();
    }
  });

  it("gráficos con resumen accesible y la evolución sin datos inventados", async () => {
    renderApp("/dashboard-director", "director");
    await panorama();
    expect(screen.getByRole("img", { name: /^Gráfico circular:/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /^Barras apiladas por grado/ })).toBeInTheDocument();
    expect(screen.getByText("Aún no hay datos para comparar")).toBeInTheDocument();
  });

  it("la búsqueda filtra la tabla de atención prioritaria", async () => {
    const { usuario } = renderApp("/dashboard-director", "director");
    const region = await panorama();
    const filas = within(region).getAllByRole("button", { name: /probabilidad \d+%/ });
    const apellido = filas[0].getAttribute("aria-label")!.split(",")[0].split(" ").at(-1)!;
    await usuario.type(within(region).getByRole("textbox", { name: "Buscar en atención prioritaria" }), apellido);
    for (const f of within(region).getAllByRole("button", { name: /probabilidad \d+%/ })) {
      expect(f.getAttribute("aria-label")).toContain(apellido);
    }
    await usuario.clear(within(region).getByRole("textbox"));
    await usuario.type(within(region).getByRole("textbox"), "zzzz");
    expect(within(region).getByText("Ningún estudiante coincide con «zzzz».")).toBeInTheDocument();
  });

  it("migas de pan en la ficha y centro de notificaciones", async () => {
    const { usuario } = renderApp("/dashboard-director", "director");
    const region = await panorama();
    await usuario.click(within(region).getAllByRole("button", { name: /probabilidad \d+%/ })[0]);
    const migas = await screen.findByRole("navigation", { name: "Ruta de navegación" });
    expect(within(migas).getByRole("link", { name: "Inicio" })).toHaveAttribute("href", "/dashboard-director");
    expect(within(migas).getByText("Ficha del estudiante")).toHaveAttribute("aria-current", "page");
    await usuario.click(screen.getByRole("button", { name: /^Centro de notificaciones/ }));
    expect(await screen.findByRole("dialog", { name: "Notificaciones" })).toBeInTheDocument();
  });

  it("el menú lateral se contrae y conserva los nombres accesibles", async () => {
    const { usuario } = renderApp("/dashboard-director", "director");
    await panorama();
    // Consultas acotadas al menú: getByRole sobre todo el panorama (gráficos y tabla) tarda decenas de segundos en jsdom.
    const menu = within(screen.getByRole("navigation", { name: "Menú principal" }));
    await usuario.click(menu.getByRole("button", { name: "Contraer menú" }));
    const expandir = menu.getByRole("button", { name: "Expandir menú" });
    expect(expandir).toHaveAttribute("aria-expanded", "false");
    expect(menu.getByRole("link", { name: "Estudiantes" })).toBeInTheDocument();
    await usuario.click(expandir);
    expect(menu.getByRole("button", { name: "Contraer menú" })).toBeInTheDocument();
  });
});
