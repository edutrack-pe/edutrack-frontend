import InsightsIcon from "@mui/icons-material/InsightsOutlined";
import { Box, Card, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { mensajeError } from "../api/client";
import { aulasApi, calendarioApi, estudiantesApi, riesgoApi } from "../api/endpoints";
import type { FiltrosDashboard } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { Cargando, ErrorApi, Vacio } from "../components/comunes";
import { MapaAula } from "../components/MapaAula";
import { Agenda } from "../components/panorama/Agenda";
import { Diagnostico } from "../components/panorama/Diagnostico";
import { FiltrosPanorama, SIN_INFORMACION } from "../components/panorama/FiltrosPanorama";
import { DistribucionRiesgo, EvolucionRendimiento, RiesgoPorGrado } from "../components/panorama/Graficos";
import { Indicadores } from "../components/panorama/Indicadores";
import { Prioridad } from "../components/panorama/Prioridad";
import { Rendimiento } from "../components/panorama/Rendimiento";
import { VistaPdf, type DocumentoPdf } from "../components/VistaPdf";
import { ESPACIO } from "../theme";

export default function Dashboard() {
  const { sesion } = useAuth();
  const navigate = useNavigate();
  const [filtros, setFiltros] = useState<FiltrosDashboard>({});
  const [documento, setDocumento] = useState<DocumentoPdf | null>(null);
  const resumen = useQuery({ queryKey: ["dashboard", filtros], queryFn: () => riesgoApi.dashboard(filtros), placeholderData: (previo) => previo });
  const aulas = useQuery({ queryKey: ["aulas"], queryFn: aulasApi.listar });
  const estudiantes = useQuery({ queryKey: ["estudiantes", undefined], queryFn: () => estudiantesApi.listar() });
  const calendario = useQuery({ queryKey: ["calendario", "proximos"], queryFn: () => calendarioApi.listar(true) });
  const puedePdf = sesion?.rol === "director" || sesion?.rol === "tutor";
  const puedeCalcular = sesion?.rol === "director" || sesion?.rol === "tutor" || sesion?.rol === "analista";

  if (resumen.isLoading || estudiantes.isLoading) return <Cargando filas={3} />;
  // Si falla la lista de estudiantes no se muestra el panorama: la lista prioritaria diría "nadie en riesgo" sin serlo.
  if (resumen.error || estudiantes.error || !resumen.data) {
    return <ErrorApi error={resumen.error ?? estudiantes.error} onReintentar={() => { resumen.refetch(); estudiantes.refetch(); }} />;
  }

  const d = resumen.data;
  const visibles = new Set(d.aulas.map((a) => a.aula_id));
  const lista = (estudiantes.data ?? []).filter((e) => visibles.has(e.aula_id));
  const filtrable = (aulas.data?.length ?? 0) > 1;
  const eventos = calendario.data ?? [];
  const proxima = [...eventos].sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  const orden = { rojo: 0, amarillo: 1, verde: 2 } as const;
  const prioridad = lista.filter((e) => e.riesgo === "rojo" || e.riesgo === "amarillo")
    .sort((a, b) => orden[a.riesgo!] - orden[b.riesgo!] || (b.probabilidad ?? 0) - (a.probabilidad ?? 0));
  const nombreAula = (id: number) => d.aulas.find((a) => a.aula_id === id)?.aula ?? "";

  const pdf = async (aulaId: number, aula: string) => {
    try {
      const archivo = await riesgoApi.obtenerPdf(aulaId, aula);
      if (archivo) setDocumento({ ...archivo, aula });
    } catch (e) {
      alert(mensajeError(e));
    }
  };
  const cerrarPdf = () => {
    if (documento) URL.revokeObjectURL(documento.url);
    setDocumento(null);
  };

  const filtrosUi = filtrable && <FiltrosPanorama aulas={aulas.data!} filtros={filtros} onCambiar={setFiltros} />;

  if (d.total_estudiantes === 0) {
    return (
      <Box sx={{ display: "grid", gap: ESPACIO.bloque }}>
        {filtrosUi}
        <Card><Vacio icono={<InsightsIcon />} titulo={SIN_INFORMACION}
          texto="Prueba con otro grado o sección, o quita los filtros para ver todo el panorama." /></Card>
      </Box>
    );
  }

  return (
    <Box sx={{ display: "grid", gap: ESPACIO.bloque }}>
      {filtrosUi}
      <Diagnostico d={d} proxima={proxima} ambito={sesion?.rol === "tutor" ? "Tu aula" : sesion?.rol === "docente" ? "Tus cursos" : "Panorama del colegio"}
        puedeCalcular={puedeCalcular}
        onCalcular={() => navigate("/prediccion")}
        onVerEstudiantes={() => navigate("/estudiantes")}
        onVerPrioridad={() => document.getElementById("titulo-prioridad")?.scrollIntoView({ behavior: "smooth", block: "start" })} />
      <VistaPdf doc={documento} onCerrar={cerrarPdf} />

      <Indicadores d={d} />

      <Box sx={{ display: "grid", gap: ESPACIO.bloque, alignItems: "stretch",
        gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", xl: "repeat(3, minmax(0, 1fr))" } }}>
        <DistribucionRiesgo d={d} />
        <RiesgoPorGrado d={d} />
        <Box sx={{ gridColumn: { md: "1 / -1", xl: "auto" }, display: "grid" }}><EvolucionRendimiento /></Box>
      </Box>

      <Prioridad prioridad={prioridad} nombreAula={nombreAula}
        onAbrir={(id) => navigate(`/estudiantes/${id}`)} onVerTodos={() => navigate("/estudiantes?riesgo=rojo")} />

      <Box>
        <Box component="section" aria-labelledby="titulo-mapa" sx={{ minWidth: 0 }}>
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", columnGap: 2, rowGap: 0.5, mb: 1.5 }}>
            <Typography id="titulo-mapa" variant="h6" component="h2">Mapa de aulas</Typography>
            <Typography variant="auxiliar">Cada carpeta es un estudiante. Tócala para ver su ficha.</Typography>
          </Box>
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 228px), 1fr))" }}>
            {d.aulas.map((a, i) => (
              <MapaAula key={a.aula_id} nombre={a.aula} retraso={i * 90}
                estudiantes={lista.filter((e) => e.aula_id === a.aula_id)}
                onSeleccionar={(id) => navigate(`/estudiantes/${id}`)}
                onPdf={puedePdf ? () => pdf(a.aula_id, a.aula) : undefined} />
            ))}
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: "grid", gap: ESPACIO.bloque, alignItems: "start", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) minmax(0, 1fr)" } }}>
        <Rendimiento d={d} />
        <Agenda eventos={eventos} />
      </Box>
    </Box>
  );
}
