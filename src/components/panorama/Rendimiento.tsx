/** RF-05 · Tasa de asistencia e histograma de promedios del conjunto filtrado. */
import { Box, Stack, Typography } from "@mui/material";
import type { Dashboard } from "../../api/types";
import { MARCA, RADIO } from "../../theme";
import { Metrica, Superficie } from "../Superficie";

export function Rendimiento({ d }: { d: Dashboard }) {
  const rangos = d.distribucion_notas ?? [];
  const maximo = Math.max(1, ...rangos.map((r) => r.estudiantes));
  const asistencia = d.asistencia_pct;
  const resumen = rangos.map((r) => `${r.estudiantes} con promedio ${r.rango}`).join(", ");

  return (
    <Superficie titulo="Notas y asistencia" etiquetaId="titulo-rendimiento" detalle="Promedio de cada estudiante en la escala vigesimal">
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "200px minmax(0, 1fr)" }, alignItems: "end" }}>
        <Metrica etiqueta="Tasa de asistencia" valor={asistencia != null ? `${asistencia} %` : "–"}
          estado={asistencia != null && asistencia < 85 ? "amarillo" : null}
          detalle={asistencia != null ? "Sesiones con asistencia registrada" : "Sin registros de asistencia"} />
        {rangos.length > 0 && (
          <Box role="img" aria-label={`Histograma de promedios: ${resumen}`}>
            <Stack direction="row" spacing={1.5} alignItems="flex-end" sx={{ height: 120 }}>
              {rangos.map((r) => (
                <Stack key={r.rango} alignItems="center" justifyContent="flex-end" sx={{ flex: 1, height: "100%" }}>
                  <Typography fontSize={13} fontWeight={800}>{r.estudiantes}</Typography>
                  <Box sx={{ width: "100%", maxWidth: 72, mt: 0.5, height: `${(r.estudiantes / maximo) * 85}%`, minHeight: 4,
                    bgcolor: MARCA.pizarraClara, borderRadius: `${RADIO.xs} ${RADIO.xs} 0 0` }} />
                </Stack>
              ))}
            </Stack>
            <Stack direction="row" spacing={1.5} sx={{ borderTop: `1px solid ${MARCA.lineaFuerte}`, pt: 0.75 }}>
              {rangos.map((r) => (
                <Typography key={r.rango} variant="auxiliar" sx={{ flex: 1, textAlign: "center" }}>{r.rango}</Typography>
              ))}
            </Stack>
          </Box>
        )}
      </Box>
    </Superficie>
  );
}
