/** RF-11 · Avisos preventivos al apoderado: evaluaciones y tareas de los próximos 8 días. */
import NotificationsIcon from "@mui/icons-material/NotificationsActiveOutlined";
import { Alert, AlertTitle, Box } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { avisosApi } from "../api/endpoints";

export function AvisosApoderado({ estudianteId }: { estudianteId: number }) {
  const { data } = useQuery({ queryKey: ["avisos"], queryFn: avisosApi.listar });
  const avisos = (data ?? []).filter((a) => a.estudiante_id === estudianteId);
  if (!avisos.length) return null;

  return (
    <Alert severity="info" icon={<NotificationsIcon />} variant="outlined" role="region" aria-label="Avisos de los próximos 8 días">
      <AlertTitle>Avisos de los próximos 8 días</AlertTitle>
      <Box component="ul" sx={{ m: 0, pl: 2.25, display: "grid", gap: 0.5 }}>
        {avisos.map((a) => <li key={`${a.tipo}-${a.titulo}-${a.fecha}`}>{a.mensaje}</li>)}
      </Box>
    </Alert>
  );
}
