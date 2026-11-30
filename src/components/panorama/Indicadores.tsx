/** Cuatro KPI del panorama: total, riesgo alto, moderado y bajo. El color solo acompaña al nivel de riesgo. */
import CheckIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import ErrorIcon from "@mui/icons-material/ErrorOutlineRounded";
import PeopleIcon from "@mui/icons-material/PeopleAltOutlined";
import WarningIcon from "@mui/icons-material/WarningAmberRounded";
import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";
import type { Dashboard, Riesgo } from "../../api/types";
import { MARCA, OCULTO_VISUAL, RADIO, SEMAFORO, SOMBRA } from "../../theme";

export const ICONO_RIESGO: Record<Riesgo, ReactNode> = {
  rojo: <ErrorIcon fontSize="small" />,
  amarillo: <WarningIcon fontSize="small" />,
  verde: <CheckIcon fontSize="small" />,
};

function Kpi({ titulo, valor, detalle, icono, riesgo }: { titulo: string; valor: number; detalle: string; icono: ReactNode; riesgo?: Riesgo }) {
  const s = riesgo ? SEMAFORO[riesgo] : null;
  return (
    <Box component="li" sx={{ listStyle: "none", bgcolor: MARCA.papel, border: `1px solid ${MARCA.linea}`, borderRadius: RADIO.lg,
      boxShadow: SOMBRA.xs, p: 2.25, display: "grid", gap: 1, minWidth: 0 }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Typography variant="etiqueta" component="h3">{titulo}</Typography>
        <Box aria-hidden sx={{ width: 32, height: 32, borderRadius: RADIO.md, display: "grid", placeItems: "center", flexShrink: 0,
          bgcolor: s?.fondo ?? MARCA.pizarraTenue, color: s?.texto ?? MARCA.pizarra }}>
          {icono}
        </Box>
      </Box>
      <Typography variant="metrica" component="p" sx={{ color: MARCA.tinta }}>{valor}</Typography>
      <Typography variant="auxiliar">{detalle}</Typography>
    </Box>
  );
}

export function Indicadores({ d }: { d: Dashboard }) {
  const det = (r: Riesgo) => (d.evaluados ? `${d.porcentajes[r]} % de ${d.evaluados} evaluados` : "Sin predicciones aún");
  return (
    <Box component="section" aria-labelledby="titulo-indicadores">
      <Typography id="titulo-indicadores" component="h2" sx={OCULTO_VISUAL}>
        Indicadores de riesgo
      </Typography>
      <Box component="ul" sx={{ m: 0, p: 0, display: "grid", gap: 2, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" } }}>
        <Kpi titulo="Total de estudiantes" valor={d.total_estudiantes} icono={<PeopleIcon fontSize="small" />}
          detalle={d.sin_calcular ? `${d.sin_calcular} sin riesgo calculado` : "Todos con riesgo calculado"} />
        <Kpi titulo="Riesgo alto" valor={d.rojo} riesgo="rojo" icono={ICONO_RIESGO.rojo} detalle={det("rojo")} />
        <Kpi titulo="Riesgo moderado" valor={d.amarillo} riesgo="amarillo" icono={ICONO_RIESGO.amarillo} detalle={det("amarillo")} />
        <Kpi titulo="Riesgo bajo" valor={d.verde} riesgo="verde" icono={ICONO_RIESGO.verde} detalle={det("verde")} />
      </Box>
    </Box>
  );
}
