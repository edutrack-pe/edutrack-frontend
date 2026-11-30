/**
 * Ficha del estudiante en pestañas (vista del personal del colegio).
 * Solo se muestran pestañas con datos que la API realmente entrega; donde falta, se explica.
 */
import FamilyIcon from "@mui/icons-material/FamilyRestroomOutlined";
import { Alert, Box, Chip, Stack, Tab, Tabs, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { actasApi, alertasApi } from "../../api/endpoints";
import type { Ficha, Rol } from "../../api/types";
import {
  ASISTENCIA_PERFECTA, asistenciaPerfecta, ComentariosFicha, CONDUCTA, NotasFicha, PautasFicha,
} from "../../pages/FichaEstudiante";
import { ESPACIO, MARCA, RADIO, SEMAFORO } from "../../theme";
import { Cargando, ErrorApi, Vacio } from "../comunes";
import { FilaMetricas, Metrica, Superficie } from "../Superficie";
import { ListaTareas } from "../Tareas";

type Clave = "resumen" | "rendimiento" | "asistencia" | "conducta" | "sociofamiliar" | "alertas" | "intervenciones";

const fecha = (iso: string) => new Date(iso.length > 10 ? iso : `${iso}T00:00:00`).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" });

function Rendimiento({ ficha, rol }: { ficha: Ficha; rol: Rol }) {
  const porBimestre = new Map<number, number[]>();
  for (const n of ficha.notas) porBimestre.set(n.bimestre, [...(porBimestre.get(n.bimestre) ?? []), n.valor]);
  const bimestres = [...porBimestre.entries()].sort(([a], [b]) => a - b);
  return (
    <Box sx={{ display: "grid", gap: ESPACIO.bloque }}>
      <Superficie titulo="Promedio por bimestre" detalle="Promedio de todos los cursos registrados">
        {bimestres.length ? (
          <FilaMetricas columnas={Math.min(4, bimestres.length)}>
            {bimestres.map(([b, v]) => {
              const prom = v.reduce((a, x) => a + x, 0) / v.length;
              return <Metrica key={b} etiqueta={`Bimestre ${b}`} valor={prom.toFixed(1)} detalle={`${v.length} cursos`} estado={prom < 11 ? "rojo" : null} />;
            })}
          </FilaMetricas>
        ) : <Typography color="text.secondary">Sin notas registradas.</Typography>}
      </Superficie>
      <ListaTareas estudianteId={ficha.estudiante.id} aulaId={ficha.estudiante.aula_id} docente={rol === "docente"} />
    </Box>
  );
}

function Asistencia({ ficha }: { ficha: Ficha }) {
  const pct = ficha.asistencia_pct != null ? Math.round(ficha.asistencia_pct) : null;
  return (
    <Superficie titulo="Asistencia" detalle="Sesiones registradas en el año escolar">
      {asistenciaPerfecta(ficha) && <Alert severity="success" sx={{ mb: 2.5 }}>{ASISTENCIA_PERFECTA}</Alert>}
      {pct != null && pct < 85 && (
        <Alert severity="warning" sx={{ mb: 2.5 }}>La asistencia está por debajo del 85 %. Conviene conversar con la familia.</Alert>
      )}
      <FilaMetricas>
        <Metrica etiqueta="Tasa de asistencia" valor={pct != null ? `${pct} %` : "–"} estado={pct != null && pct < 85 ? "amarillo" : null} />
        <Metrica etiqueta="Sesiones registradas" valor={ficha.asistencias_total} />
        <Metrica etiqueta="Faltas" valor={ficha.inasistencias} />
      </FilaMetricas>
    </Superficie>
  );
}

function Conducta({ ficha }: { ficha: Ficha }) {
  return (
    <Box sx={{ display: "grid", gap: ESPACIO.bloque }}>
      <Superficie titulo="Conducta por bimestre">
        {ficha.conducta.length ? (
          <Stack component="ul" direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ listStyle: "none", p: 0, m: 0 }}>
            {ficha.conducta.map((c) => (
              <li key={c.id}>
                <Chip variant="outlined" label={`Bimestre ${c.bimestre}: ${CONDUCTA[c.valor] ?? "–"}`}
                  sx={c.valor === 3 ? { bgcolor: SEMAFORO.amarillo.fondo, color: SEMAFORO.amarillo.texto, borderColor: SEMAFORO.amarillo.borde } : undefined} />
              </li>
            ))}
          </Stack>
        ) : <Typography color="text.secondary">Sin registros de conducta.</Typography>}
      </Superficie>
      <ComentariosFicha ficha={ficha} />
    </Box>
  );
}

function Sociofamiliar() {
  return (
    <Superficie titulo="Contexto sociofamiliar">
      <Vacio icono={<FamilyIcon />} componente="h3" compacto titulo="Detalle no disponible en esta vista"
        texto="El apoderado responde la encuesta familiar desde su portal y el modelo usa esas respuestas al estimar el riesgo. La API todavía no expone las respuestas para mostrarlas aquí." />
    </Superficie>
  );
}

function Alertas({ estudianteId }: { estudianteId: number }) {
  const q = useQuery({ queryKey: ["alertas", "todas"], queryFn: () => alertasApi.listar(false) });
  if (q.isLoading) return <Cargando filas={2} />;
  if (q.error) return <ErrorApi error={q.error} onReintentar={() => q.refetch()} />;
  const propias = (q.data ?? []).filter((a) => a.estudiante_id === estudianteId).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return (
    <Superficie titulo="Alertas del estudiante" detalle="Generadas cuando el riesgo estimado llega a alto">
      {propias.length ? (
        <Stack component="ul" spacing={1.25} sx={{ listStyle: "none", p: 0, m: 0 }}>
          {propias.map((a) => (
            <Box component="li" key={a.id} sx={{ p: 1.75, borderRadius: RADIO.md, bgcolor: MARCA.fondo, display: "flex", gap: 1.5 }}>
              <Box aria-hidden sx={{ width: 8, height: 8, mt: 0.9, borderRadius: "50%", bgcolor: (SEMAFORO[a.riesgo] ?? SEMAFORO.rojo).color, flexShrink: 0 }} />
              <Box sx={{ minWidth: 0 }}>
                <Typography fontSize={14.5}>{a.mensaje}</Typography>
                <Typography variant="auxiliar">{fecha(a.fecha)} · {a.leida ? "Leída" : "Sin leer"}</Typography>
              </Box>
            </Box>
          ))}
        </Stack>
      ) : <Typography color="text.secondary">Este estudiante no tiene alertas registradas.</Typography>}
    </Superficie>
  );
}

function Intervenciones({ estudianteId }: { estudianteId: number }) {
  const q = useQuery({ queryKey: ["actas", estudianteId], queryFn: () => actasApi.listar(estudianteId) });
  if (q.isLoading) return <Cargando filas={2} />;
  if (q.error) return <ErrorApi error={q.error} onReintentar={() => q.refetch()} />;
  const actas = q.data ?? [];
  return (
    <Superficie titulo="Intervenciones" detalle="Actas de atención a padres registradas por el tutor(a)">
      {actas.length ? (
        <Stack component="ul" spacing={1.25} sx={{ listStyle: "none", p: 0, m: 0 }}>
          {actas.map((a) => (
            <Box component="li" key={a.id} sx={{ p: 1.75, borderRadius: RADIO.md, bgcolor: MARCA.fondo }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                <Typography variant="etiqueta" component="p">{fecha(a.fecha)}</Typography>
                <Chip size="small" label={a.estado} variant="outlined" />
              </Stack>
              <Typography fontSize={14.5} sx={{ mt: 0.5 }}>{a.acuerdos}</Typography>
            </Box>
          ))}
        </Stack>
      ) : <Typography color="text.secondary">Aún no hay actas registradas para este estudiante.</Typography>}
    </Superficie>
  );
}

export function PestanasFicha({ ficha, rol }: { ficha: Ficha; rol: Rol }) {
  const [activa, setActiva] = useState<Clave>("resumen");
  const veGestion = rol === "tutor" || rol === "director";
  const pestanas: { clave: Clave; texto: string; contenido: () => ReactNode }[] = [
    { clave: "resumen", texto: "Resumen", contenido: () => (
      <Box sx={{ display: "grid", gap: ESPACIO.bloque, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.4fr) minmax(0, 1fr)" }, alignItems: "start" }}>
        <PautasFicha ficha={ficha} />
        <NotasFicha ficha={ficha} />
      </Box>
    ) },
    { clave: "rendimiento", texto: "Rendimiento", contenido: () => <Rendimiento ficha={ficha} rol={rol} /> },
    { clave: "asistencia", texto: "Asistencia", contenido: () => <Asistencia ficha={ficha} /> },
    { clave: "conducta", texto: "Conducta", contenido: () => <Conducta ficha={ficha} /> },
    { clave: "sociofamiliar", texto: "Sociofamiliar", contenido: () => <Sociofamiliar /> },
    ...(veGestion ? [
      { clave: "alertas" as const, texto: "Alertas", contenido: () => <Alertas estudianteId={ficha.estudiante.id} /> },
      { clave: "intervenciones" as const, texto: "Intervenciones", contenido: () => <Intervenciones estudianteId={ficha.estudiante.id} /> },
    ] : []),
  ];
  const actual = pestanas.find((p) => p.clave === activa) ?? pestanas[0];

  return (
    <Box sx={{ minWidth: 0 }}>
      <Tabs value={actual.clave} onChange={(_, v: Clave) => setActiva(v)} variant="scrollable" allowScrollButtonsMobile
        aria-label="Secciones de la ficha" sx={{ mb: 2.5, borderBottom: `1px solid ${MARCA.linea}` }}>
        {pestanas.map((p) => (
          <Tab key={p.clave} value={p.clave} label={p.texto} id={`ficha-tab-${p.clave}`} aria-controls={`ficha-panel-${p.clave}`} />
        ))}
      </Tabs>
      <Box role="tabpanel" id={`ficha-panel-${actual.clave}`} aria-labelledby={`ficha-tab-${actual.clave}`}>
        {actual.contenido()}
      </Box>
    </Box>
  );
}
