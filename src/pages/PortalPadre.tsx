import { Alert, Box, Button, Stack, Tab, Tabs } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { estudiantesApi } from "../api/endpoints";
import { AvisosApoderado } from "../components/Avisos";
import { Cargando, ErrorApi, Titulo } from "../components/comunes";
import { ListaTareas } from "../components/Tareas";
import { DetalleFicha } from "./FichaEstudiante";

type Seccion = "progreso" | "tareas";

/** RF-07 / RF-11 · El apoderado consulta el progreso de su hijo(a), sus tareas y los avisos de los próximos 8 días. */
export default function PortalPadre() {
  const navigate = useNavigate();
  const hijos = useQuery({ queryKey: ["estudiantes"], queryFn: () => estudiantesApi.listar() });
  const [seleccion, setSeleccion] = useState(0);
  const [seccion, setSeccion] = useState<Seccion>("progreso");
  const hijo = hijos.data?.[seleccion];
  const ficha = useQuery({
    queryKey: ["ficha", hijo?.id],
    queryFn: () => estudiantesApi.ficha(hijo!.id),
    enabled: !!hijo && seccion === "progreso",
  });

  if (hijos.isLoading) return <Cargando />;
  if (hijos.error) return <ErrorApi error={hijos.error} />;
  if (!hijos.data?.length || !hijo) return <Alert severity="info">No tiene estudiantes asociados. Comuníquese con el colegio.</Alert>;

  return (
    <>
      <Titulo
        antetitulo="Portal familiar"
        subtitulo="Resumen del avance escolar, tareas y recomendaciones para el hogar."
        accion={<Button variant="outlined" onClick={() => navigate("/encuesta")}>Completar encuesta familiar</Button>}
      >
        Seguimiento de mi hijo(a)
      </Titulo>
      {hijos.data.length > 1 && (
        <Tabs value={seleccion} onChange={(_, v) => setSeleccion(v)} sx={{ mb: 2 }} variant="scrollable" aria-label="Hijo(a)">
          {hijos.data.map((h) => <Tab key={h.id} label={h.nombres} />)}
        </Tabs>
      )}
      <Stack spacing={2}>
        <AvisosApoderado estudianteId={hijo.id} />
        <Tabs value={seccion} onChange={(_, v: Seccion) => setSeccion(v)} aria-label="Secciones del portal" variant="fullWidth"
          sx={{ maxWidth: 520 }}>
          <Tab value="progreso" label="Progreso de mi Hijo" id="tab-progreso" aria-controls="panel-progreso" />
          <Tab value="tareas" label="Tareas" id="tab-tareas" aria-controls="panel-tareas" />
        </Tabs>
        <Box role="tabpanel" id={`panel-${seccion}`} aria-labelledby={`tab-${seccion}`}>
          {seccion === "progreso"
            ? (ficha.isLoading ? <Cargando /> : ficha.error ? <ErrorApi error={ficha.error} /> : ficha.data && <DetalleFicha ficha={ficha.data} paraPadres />)
            : <ListaTareas estudianteId={hijo.id} paraPadres />}
        </Box>
      </Stack>
    </>
  );
}
