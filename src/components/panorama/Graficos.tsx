/**
 * Gráficos del panorama con recharts (ya era dependencia del proyecto).
 * Cada gráfico tiene un resumen textual para lectores de pantalla y leyenda con texto, no solo color.
 */
import TimelineIcon from "@mui/icons-material/TimelineRounded";
import { Box, Stack, Typography } from "@mui/material";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Dashboard, Riesgo } from "../../api/types";
import { MARCA, RADIO, SEMAFORO } from "../../theme";
import { Vacio } from "../comunes";
import { Superficie } from "../Superficie";

const NIVELES: Riesgo[] = ["rojo", "amarillo", "verde"];

function Leyenda({ items }: { items: { color: string; texto: string; valor: string }[] }) {
  return (
    <Stack component="ul" spacing={0.75} sx={{ m: 0, p: 0, listStyle: "none" }}>
      {items.map((i) => (
        <Box component="li" key={i.texto} sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: 13.5 }}>
          <Box aria-hidden sx={{ width: 10, height: 10, borderRadius: RADIO.xs, bgcolor: i.color, flexShrink: 0 }} />
          <Box component="span" sx={{ flex: 1, color: MARCA.grafito }}>{i.texto}</Box>
          <Box component="span" sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{i.valor}</Box>
        </Box>
      ))}
    </Stack>
  );
}

export function DistribucionRiesgo({ d }: { d: Dashboard }) {
  const datos = [
    ...NIVELES.map((r) => ({ nombre: SEMAFORO[r].etiqueta, valor: d[r], color: SEMAFORO[r].color })),
    { nombre: "Sin calcular", valor: d.sin_calcular, color: MARCA.sinCalcular },
  ].filter((x) => x.valor > 0);
  const resumen = datos.map((x) => `${x.valor} ${x.nombre.toLowerCase()}`).join(", ");

  return (
    <Superficie titulo="Distribución del riesgo" etiquetaId="titulo-distribucion" detalle="Estimación del modelo, no un diagnóstico">
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "160px minmax(0, 1fr)" }, alignItems: "center" }}>
        <Box role="img" aria-label={`Gráfico circular: ${resumen}`} sx={{ height: 160, width: 160, mx: "auto" }}>
          <Box aria-hidden sx={{ height: "100%" }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie rootTabIndex={-1} data={datos} dataKey="valor" nameKey="nombre" innerRadius={48} outerRadius={76} paddingAngle={2} stroke={MARCA.papel} isAnimationActive={false}>
                {datos.map((x) => <Cell key={x.nombre} fill={x.color} />)}
              </Pie>
              <Tooltip formatter={(v: number) => [`${v} estudiantes`, ""]} />
            </PieChart>
          </ResponsiveContainer>
          </Box>
        </Box>
        <Leyenda items={datos.map((x) => ({ color: x.color, texto: x.nombre, valor: String(x.valor) }))} />
      </Box>
    </Superficie>
  );
}

export function RiesgoPorGrado({ d }: { d: Dashboard }) {
  const porGrado = new Map<number, { grado: string; rojo: number; amarillo: number; verde: number }>();
  for (const a of d.aulas) {
    const g = porGrado.get(a.grado) ?? { grado: `${a.grado}°`, rojo: 0, amarillo: 0, verde: 0 };
    g.rojo += a.rojo; g.amarillo += a.amarillo; g.verde += a.verde;
    porGrado.set(a.grado, g);
  }
  const datos = [...porGrado.entries()].sort(([a], [b]) => a - b).map(([, v]) => v);
  const resumen = datos.map((g) => `${g.grado}: ${g.rojo} alto, ${g.amarillo} moderado, ${g.verde} bajo`).join("; ");

  return (
    <Superficie titulo="Riesgo por grado" etiquetaId="titulo-por-grado" detalle="Estudiantes evaluados por nivel">
      <Box role="img" aria-label={`Barras apiladas por grado. ${resumen}`} sx={{ height: 200 }}>
        <Box aria-hidden sx={{ height: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={datos} margin={{ top: 4, right: 8, left: -20, bottom: 0 }} barCategoryGap="30%">
            <CartesianGrid vertical={false} stroke={MARCA.linea} />
            <XAxis dataKey="grado" tickLine={false} axisLine={{ stroke: MARCA.lineaFuerte }} tick={{ fill: MARCA.grafito, fontSize: 12 }} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: MARCA.grafito, fontSize: 12 }} />
            <Tooltip cursor={{ fill: MARCA.fondoHundido }} />
            {NIVELES.map((r, i) => (
              <Bar key={r} dataKey={r} name={SEMAFORO[r].corto} stackId="riesgo" fill={SEMAFORO[r].color} isAnimationActive={false}
                radius={i === NIVELES.length - 1 ? [4, 4, 0, 0] : 0} />
            ))}
          </BarChart>
        </ResponsiveContainer>
        </Box>
      </Box>
      <Stack direction="row" spacing={2} sx={{ mt: 1.5, flexWrap: "wrap" }} aria-hidden>
        {NIVELES.map((r) => (
          <Stack key={r} direction="row" spacing={0.75} alignItems="center">
            <Box sx={{ width: 10, height: 10, borderRadius: RADIO.xs, bgcolor: SEMAFORO[r].color }} />
            <Typography variant="auxiliar">{SEMAFORO[r].etiqueta}</Typography>
          </Stack>
        ))}
      </Stack>
    </Superficie>
  );
}

/** La API solo entrega el corte actual: no se dibuja una tendencia inventada. */
export function EvolucionRendimiento() {
  return (
    <Superficie titulo="Evolución del rendimiento" etiquetaId="titulo-evolucion" detalle="Comparación entre bimestres">
      <Vacio icono={<TimelineIcon />} titulo="Aún no hay datos para comparar" componente="h3" compacto
        texto="La evolución aparecerá cuando existan predicciones de al menos dos bimestres. Hoy solo está registrado el bimestre 1." />
    </Superficie>
  );
}
