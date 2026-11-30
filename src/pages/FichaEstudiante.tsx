import ArrowBackIcon from "@mui/icons-material/ArrowBackRounded";
import EditIcon from "@mui/icons-material/EditOutlined";
import LightbulbIcon from "@mui/icons-material/LightbulbOutlined";
import { Alert, Avatar, Box, Button, Chip, LinearProgress, Snackbar, Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { estudiantesApi } from "../api/endpoints";
import type { Ficha, Riesgo } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { Cargando, ErrorApi, MedidorRiesgo, NOMBRE_FACTOR, SemaforoChip } from "../components/comunes";
import { PestanasFicha } from "../components/ficha/PestanasFicha";
import { FormularioEstudiante, PUEDEN_EDITAR } from "../components/FormularioEstudiante";
import { FilaMetricas, Metrica, Superficie } from "../components/Superficie";
import { ESPACIO, iniciales, MARCA, RADIO, SEMAFORO } from "../theme";

export const CONDUCTA: Record<number, string> = { 1: "Buena", 2: "Regular", 3: "Por mejorar" };
const nivelNota = (v: number): Riesgo => (v < 11 ? "rojo" : v < 14 ? "amarillo" : "verde");
export const ASISTENCIA_PERFECTA = "Asistencia perfecta: 100% de asistencia registrada";
const FICHA_ACTUALIZADA = "Ficha actualizada correctamente";

export const asistenciaPerfecta = (f: Ficha) => f.asistencias_total > 0 && f.inasistencias === 0;

/** Cabecera: quién es, su semáforo, por qué y los indicadores clave. Siempre visible. */
export function CabeceraFicha({ ficha, paraPadres = false }: { ficha: Ficha; paraPadres?: boolean }) {
  const p = ficha.prediccion;
  const s = p ? SEMAFORO[p.riesgo] : null;
  const notas = ficha.notas;
  const promedio = notas.length ? notas.reduce((acc, n) => acc + n.valor, 0) / notas.length : null;
  const asistencia = ficha.asistencia_pct != null ? Math.round(ficha.asistencia_pct) : null;
  const conducta = ficha.conducta.at(-1);
  const tareas = ficha.tareas_entregadas_pct != null ? Math.round(ficha.tareas_entregadas_pct * 100) : null;
  const e = ficha.estudiante;

  return (
    <Superficie component="article" sx={{ p: { xs: 2.5, md: 4 } }}>
      <Box sx={{ display: "grid", gap: { xs: 3, md: 5 }, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) minmax(0, 1.2fr)" }, alignItems: "center" }}>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0 }}>
          <Avatar sx={{ width: { xs: 56, md: 72 }, height: { xs: 56, md: 72 }, fontSize: { xs: 20, md: 24 }, fontWeight: 700,
            bgcolor: s?.fondo ?? MARCA.pizarraTenue, color: s?.texto ?? MARCA.pizarra }}>
            {iniciales(`${e.nombres} ${e.apellidos}`)}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h2" component={paraPadres ? "h2" : "h1"} sx={{ overflowWrap: "anywhere" }}>{e.nombres} {e.apellidos}</Typography>
            <Typography variant="auxiliar" sx={{ mt: 0.5 }}>{e.codigo} · Aula {ficha.aula}</Typography>
            <Box sx={{ mt: 1.25 }}><SemaforoChip riesgo={p?.riesgo ?? null} probabilidad={paraPadres ? null : p?.probabilidad} /></Box>
          </Box>
        </Stack>

        {p ? (
          <Stack spacing={2.5}>
            {!paraPadres && (
              <Box>
                <Typography variant="etiqueta" component="p">Probabilidad de riesgo · bimestre {p.bimestre}</Typography>
                <Box sx={{ mt: 2 }}><MedidorRiesgo probabilidad={p.probabilidad} /></Box>
                <Typography variant="auxiliar" sx={{ mt: 1.5 }}>
                  Estimación del modelo, no un diagnóstico · calculado el {new Date(p.fecha).toLocaleDateString("es-PE")}
                  {p.modelo_version && ` · modelo ${p.modelo_version}`}
                </Typography>
              </Box>
            )}
            {p.riesgo !== "verde" && (
              <Box>
                <Typography variant="etiqueta" component="p">{paraPadres ? "Aspectos a reforzar" : "Factores que más influyen"}</Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                  {p.factores.map((f) => (
                    <Chip key={f} label={NOMBRE_FACTOR[f] ?? f} sx={{ bgcolor: s!.fondo, color: s!.texto, border: `1px solid ${s!.borde}` }} />
                  ))}
                </Stack>
              </Box>
            )}
          </Stack>
        ) : (
          <Alert severity="info">Aún no se ha calculado el riesgo de este estudiante.</Alert>
        )}
      </Box>

      <Box sx={{ mt: { xs: 3, md: 4 }, pt: { xs: 2.5, md: 3 }, borderTop: `1px solid ${MARCA.linea}` }}>
        {paraPadres && asistenciaPerfecta(ficha) && <Alert severity="success" sx={{ mb: 2.5 }}>{ASISTENCIA_PERFECTA}</Alert>}
        <FilaMetricas columnas={conducta ? 4 : 3}>
          <Metrica etiqueta="Promedio" valor={promedio != null ? promedio.toFixed(1) : "–"} detalle="Escala vigesimal (0 a 20)"
            estado={promedio != null && promedio < 11 ? "rojo" : null} />
          <Metrica etiqueta="Asistencia" valor={asistencia != null ? `${asistencia} %` : "–"} detalle={`${ficha.inasistencias} faltas`}
            estado={asistencia != null && asistencia < 85 ? "amarillo" : null} />
          <Metrica etiqueta="Tareas entregadas" valor={tareas != null ? `${tareas} %` : "–"} detalle="Del bimestre en curso"
            estado={tareas != null && tareas < 70 ? "amarillo" : null} />
          {conducta && (
            <Metrica etiqueta="Conducta" valor={CONDUCTA[conducta.valor] ?? "–"} detalle={`Bimestre ${conducta.bimestre}`}
              estado={conducta.valor === 3 ? "amarillo" : null} />
          )}
        </FilaMetricas>
      </Box>
    </Superficie>
  );
}

export function PautasFicha({ ficha, paraPadres = false }: { ficha: Ficha; paraPadres?: boolean }) {
  return (
    <Superficie titulo={paraPadres ? "Recomendaciones para el hogar" : "Pautas pedagógicas sugeridas"}
      detalle={paraPadres ? "Acciones sencillas para apoyar a su hijo(a) desde casa" : "Generadas según los factores de riesgo detectados"}>
      {ficha.pautas.length ? (
        <Stack component="ol" spacing={1.25} sx={{ listStyle: "none", p: 0, m: 0 }}>
          {ficha.pautas.map((pa, i) => (
            <Stack component="li" key={i} direction="row" spacing={1.5} sx={{ p: 1.75, borderRadius: RADIO.md, bgcolor: MARCA.fondo }}>
              <Box aria-hidden sx={{ width: 32, height: 32, borderRadius: RADIO.sm, bgcolor: MARCA.acentoTenue, color: MARCA.acentoTexto,
                display: "grid", placeItems: "center", flexShrink: 0 }}>
                <LightbulbIcon fontSize="small" />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography fontSize={14.5}>{pa.texto}</Typography>
                {!paraPadres && pa.factor !== "general" && (
                  <Typography variant="auxiliar" sx={{ mt: 0.25 }}>{NOMBRE_FACTOR[pa.factor] ?? pa.factor}</Typography>
                )}
              </Box>
            </Stack>
          ))}
        </Stack>
      ) : (
        <Alert severity="info">Las pautas aparecerán cuando se calcule el riesgo.</Alert>
      )}
    </Superficie>
  );
}

export function NotasFicha({ ficha }: { ficha: Ficha }) {
  const notas = ficha.notas;
  return (
    <Superficie titulo="Notas por curso" detalle="Desaprobado bajo 11 · en proceso de 11 a 13">
      <Stack spacing={2}>
        {notas.map((n) => {
          const nivel = SEMAFORO[nivelNota(n.valor)];
          return (
            <Box key={n.id}>
              <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 0.75 }}>
                <Typography fontSize={14} fontWeight={600}>
                  {n.curso}
                  <Typography component="span" variant="auxiliar"> · bimestre {n.bimestre}</Typography>
                </Typography>
                <Typography fontSize={15} fontWeight={700} sx={{ color: nivel.texto }}>{n.valor}</Typography>
              </Stack>
              <LinearProgress variant="determinate" value={(n.valor / 20) * 100} aria-label={`${n.curso}: ${n.valor} de 20`}
                sx={{ height: 8, "& .MuiLinearProgress-bar": { bgcolor: nivel.color } }} />
            </Box>
          );
        })}
        {!notas.length && <Typography color="text.secondary">Sin notas registradas.</Typography>}
      </Stack>
    </Superficie>
  );
}

export function ComentariosFicha({ ficha }: { ficha: Ficha }) {
  const comentarios = ficha.conducta.filter((c) => c.observacion?.trim());
  return (
    <Superficie titulo="Comentarios del tutor" etiquetaId={`comentarios-${ficha.estudiante.id}`} detalle="Observaciones registradas cada bimestre">
      {comentarios.length ? (
        <Stack component="ul" spacing={1.25} sx={{ listStyle: "none", p: 0, m: 0 }}>
          {comentarios.map((c) => (
            <Box component="li" key={c.id} sx={{ p: 1.75, borderRadius: RADIO.md, bgcolor: MARCA.fondo }}>
              <Typography variant="etiqueta" component="p">Bimestre {c.bimestre}</Typography>
              <Typography fontSize={14.5} sx={{ mt: 0.25 }}>{c.observacion}</Typography>
            </Box>
          ))}
        </Stack>
      ) : (
        <Typography color="text.secondary">Aún no hay comentarios del tutor.</Typography>
      )}
    </Superficie>
  );
}

/** Vista sin pestañas del portal de padres: menos técnica y en una sola lectura. */
export function DetalleFicha({ ficha, paraPadres = false }: { ficha: Ficha; paraPadres?: boolean }) {
  return (
    <Box sx={{ display: "grid", gap: ESPACIO.bloque }}>
      {paraPadres && (
        <Alert severity="info" variant="outlined">
          El nivel de acompañamiento es una <strong>señal preventiva, no un diagnóstico</strong>. Sirve para que el colegio y la familia
          actúen a tiempo. Ante cualquier duda, converse con el tutor(a).
        </Alert>
      )}
      <CabeceraFicha ficha={ficha} paraPadres={paraPadres} />
      <Box sx={{ display: "grid", gap: ESPACIO.bloque, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.4fr) minmax(0, 1fr)" }, alignItems: "start" }}>
        <PautasFicha ficha={ficha} paraPadres={paraPadres} />
        <NotasFicha ficha={ficha} />
      </Box>
      <ComentariosFicha ficha={ficha} />
    </Box>
  );
}

export default function FichaEstudiante() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { sesion } = useAuth();
  const [editando, setEditando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["ficha", id], queryFn: () => estudiantesApi.ficha(Number(id)) });

  if (isLoading) return <Cargando />;
  if (error || !data) return <ErrorApi error={error} onReintentar={() => refetch()} />;

  return (
    <>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ ml: -1 }}>Volver</Button>
        {sesion && PUEDEN_EDITAR.includes(sesion.rol) && (
          <Button variant="outlined" startIcon={<EditIcon />} onClick={() => setEditando(true)}>Editar datos</Button>
        )}
      </Stack>
      {editando && sesion && (
        <FormularioEstudiante abierto rol={sesion.rol} estudiante={data.estudiante} onCerrar={() => setEditando(false)}
          onGuardado={() => setGuardado(true)} />
      )}
      <Snackbar open={guardado} autoHideDuration={4000} onClose={() => setGuardado(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }} sx={{ bottom: { xs: 96, md: 24 } }}>
        <Alert role="status" severity="success" variant="filled" onClose={() => setGuardado(false)}>{FICHA_ACTUALIZADA}</Alert>
      </Snackbar>
      <Box sx={{ display: "grid", gap: ESPACIO.bloque, gridTemplateColumns: "minmax(0, 1fr)" }}>
        <CabeceraFicha ficha={data} />
        {sesion && <PestanasFicha ficha={data} rol={sesion.rol} />}
      </Box>
    </>
  );
}
