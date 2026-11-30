/** Página «Modelo predictivo»: muestra la evaluación real del modelo publicado, sin maquillarla. */
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { FichaModelo } from "../api/types";
import { FICHA_MODELO } from "../mocks/datos";
import { responderCon, responderError } from "../test/msw";
import { renderApp } from "../test/utils";

const titular = () => screen.findByRole("heading", { name: "Modelo predictivo", level: 1 });

describe("Modelo predictivo", () => {
  it("el director ve versión, métricas de prueba y que el modelo cumple la meta", async () => {
    renderApp("/modelo", "director");
    expect(await titular()).toBeInTheDocument();
    expect(screen.getByText(/rf-20261127-7734085c/)).toBeInTheDocument();
    expect(screen.getByText("Cumple la meta de calidad: F1 0.755 (meta ≥ 0.75) y AUC 0.923 (meta > 0.8).")).toBeInTheDocument();

    const desempeno = screen.getByRole("region", { name: "Desempeño en la prueba" });
    expect(within(desempeno).getByText("0.755")).toBeInTheDocument();
    expect(within(desempeno).getByText("0.923")).toBeInTheDocument();
    expect(within(desempeno).getByText("77.6 %")).toBeInTheDocument();
    expect(within(desempeno).getByText("73.6 %")).toBeInTheDocument();
  });

  it("si F1 no alcanza la meta lo advierte y aclara lo que sí cumple", async () => {
    const ev = FICHA_MODELO.evaluacion!;
    const falla: FichaModelo = { ...FICHA_MODELO, evaluacion: { ...ev, cumple_rnf02: false, prueba: { ...ev.prueba, f1: 0.74 } } };
    responderCon("get", "/modelo", falla);
    renderApp("/modelo", "director");
    const aviso = await screen.findByText(/Aún no cumple la meta de calidad/);
    expect(aviso).toHaveTextContent("Aún no cumple la meta de calidad: F1 0.740 (meta ≥ 0.75)");
    expect(aviso).toHaveTextContent("El AUC 0.923 sí cumple");
  });

  it("muestra la matriz de confusión y la importancia de variables ordenada", async () => {
    renderApp("/modelo", "analista");
    await titular();
    const matriz = screen.getByRole("region", { name: "Matriz de confusión" });
    for (const valor of ["443", "128", "159", "1270"]) expect(within(matriz).getByText(valor)).toBeInTheDocument();
    expect(within(matriz).getByText(/128 estudiantes en riesgo pasaron como bajo riesgo/)).toBeInTheDocument();

    const importancia = screen.getByRole("region", { name: "Qué pesa más en la predicción" });
    const items = within(importancia).getAllByRole("listitem");
    expect(items).toHaveLength(10);
    expect(items[0]).toHaveTextContent("Promedio de notas45.6 %");
    expect(items[1]).toHaveTextContent("Cursos desaprobados23.4 %");
  });

  it("compara los umbrales (incluido el del modelo) y explica cómo se entrenó", async () => {
    renderApp("/modelo", "director");
    await titular();
    const umbrales = screen.getByRole("region", { name: "Cómo cambia según el umbral" });
    const filas = within(within(umbrales).getByRole("table")).getAllByRole("row").slice(1);
    expect(filas.map((f) => f.textContent)).toEqual([
      expect.stringContaining("0.40Límite bajo / moderado"),
      expect.stringContaining("0.49Decisión del modelo"),
      expect.stringContaining("0.50Referencia"),
      expect.stringContaining("0.70Riesgo alto y alerta al tutor"),
    ]);
    const entrenamiento = screen.getByRole("region", { name: "Cómo se entrenó" });
    expect(entrenamiento).toHaveTextContent("5 particiones · F1 0.748 ± 0.019 · AUC 0.912");
    expect(entrenamiento).toHaveTextContent("ninguna variable descartada");
    expect(entrenamiento).toHaveTextContent("datos sintéticos");
  });

  it("si el modelo no trae evaluación lo indica", async () => {
    responderCon("get", "/modelo", { ...FICHA_MODELO, evaluacion: null });
    renderApp("/modelo", "director");
    expect(await screen.findByText(/no incluye su evaluación/)).toBeInTheDocument();
  });

  it("separa las metas de calidad de los resultados medidos", async () => {
    renderApp("/modelo", "analista");
    await titular();
    const metas = screen.getByRole("region", { name: "Metas de calidad frente a resultados medidos" });
    expect(metas).toHaveTextContent("La meta es el objetivo del requisito RNF-02, no un resultado");
    const cabecera = within(metas).getAllByRole("columnheader").map((c) => c.textContent);
    expect(cabecera).toEqual(["Métrica", "Meta (objetivo)", "Resultado medido", "Estado"]);
    const filas = within(metas).getAllByRole("row").slice(1).map((f) => within(f).getAllByRole("cell").map((c) => c.textContent));
    expect(filas).toEqual([
      ["F1", "≥ 0.75 (75 %)", "0.755", "Cumple"],
      ["AUC‑ROC", "> 0.80", "0.923", "Cumple"],
    ]);
    expect(metas).toHaveTextContent("Resultado medido del modelo publicado");
  });

  it("si F1 no alcanza la meta, el estado lo dice en texto", async () => {
    const ev = FICHA_MODELO.evaluacion!;
    responderCon("get", "/modelo", { ...FICHA_MODELO, evaluacion: { ...ev, cumple_rnf02: false, prueba: { ...ev.prueba, f1: 0.74 } } });
    renderApp("/modelo", "director");
    const metas = await screen.findByRole("region", { name: "Metas de calidad frente a resultados medidos" });
    const [f1, auc] = within(metas).getAllByRole("row").slice(1);
    expect(f1).toHaveTextContent("0.740No cumple");
    expect(auc).toHaveTextContent("0.923Cumple");
  });

  it("sin evaluación muestra las metas pero ningún resultado", async () => {
    responderCon("get", "/modelo", { ...FICHA_MODELO, evaluacion: null });
    renderApp("/modelo", "director");
    const metas = await screen.findByRole("region", { name: "Metas de calidad frente a resultados medidos" });
    const filas = within(metas).getAllByRole("row").slice(1).map((f) => within(f).getAllByRole("cell").map((c) => c.textContent));
    expect(filas).toEqual([
      ["F1", "≥ 0.75 (75 %)", "–", "Sin medición"],
      ["AUC‑ROC", "> 0.80", "–", "Sin medición"],
    ]);
    expect(metas).toHaveTextContent("Sin resultado medido todavía");
  });

  it("informa si el servicio de ML no responde", async () => {
    responderError("get", "/modelo", 502, "El servicio de ML no respondió correctamente");
    renderApp("/modelo", "director");
    expect(await screen.findByText(/El servicio de ML no respondió correctamente/)).toBeInTheDocument();
  });
});
