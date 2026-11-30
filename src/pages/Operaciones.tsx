/** Páginas operativas: carga CSV (RF-03), predicción (RF-04), alertas (RF-06) y umbrales (RF-10). */
import UploadFileIcon from "@mui/icons-material/UploadFile";
import {
  Alert, Box, Button, Card, CardContent, Chip, FormControl, InputLabel, LinearProgress, List, ListItem, ListItemButton,
  ListItemText, MenuItem, Select, Slider, Stack, Step, StepLabel, Stepper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import { revisarCsv, type Revision, type TipoCarga } from "../components/carga/revision";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { mensajeError } from "../api/client";
import { alertasApi, aulasApi, FORMATOS_CARGA, formatoPermitido, ingestaApi, MENSAJE_FORMATO, riesgoApi } from "../api/endpoints";
import { Cargando, ErrorApi, NOMBRE_FACTOR, Titulo } from "../components/comunes";
import { MARCA, OCULTO_VISUAL, RADIO, SEMAFORO } from "../theme";

const PASOS_CARGA = ["Seleccionar", "Vista previa", "Validar", "Confirmar", "Resultado"];

/** Vista previa y revisión preliminar (solo CSV; un .xlsx se valida en el servidor). */
function RevisionArchivo({ archivo, revision }: { archivo: File; revision: Revision | null | "xlsx" }) {
  if (revision === "xlsx") {
    return <Alert severity="info">La vista previa está disponible para archivos CSV. El servidor revisará el Excel al importarlo.</Alert>;
  }
  if (!revision) return <LinearProgress aria-label="Leyendo el archivo" />;
  const ok = !revision.faltantes.length && !revision.observaciones.length;
  return (
    <Stack spacing={1.5}>
      <Box component="section" aria-labelledby="vista-previa-titulo">
        <Typography id="vista-previa-titulo" variant="h6" component="h2">Vista previa</Typography>
        <Typography variant="auxiliar" sx={{ mb: 1 }}>
          {archivo.name} · {revision.totalFilas} {revision.totalFilas === 1 ? "fila" : "filas"} de datos
          {revision.totalFilas > revision.filas.length ? ` · se muestran las primeras ${revision.filas.length}` : ""}
        </Typography>
        <TableContainer sx={{ position: "relative", border: `1px solid ${MARCA.linea}`, borderRadius: RADIO.lg }}>
          <Table size="small" aria-labelledby="vista-previa-titulo">
            <TableHead><TableRow>{revision.cabecera.map((c, i) => <TableCell key={`${c}-${i}`}>{c}</TableCell>)}</TableRow></TableHead>
            <TableBody>
              {revision.filas.map((f, i) => (
                <TableRow key={i}>{revision.cabecera.map((_, j) => <TableCell key={j}>{f[j] ?? ""}</TableCell>)}</TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Box component="section" aria-labelledby="revision-titulo">
        <Typography id="revision-titulo" variant="h6" component="h2" sx={OCULTO_VISUAL}>Revisión preliminar</Typography>
        {ok ? (
          <Alert severity="success">Revisión preliminar sin observaciones. El servidor hará la validación definitiva al importar.</Alert>
        ) : (
          <Alert severity="warning">
            <strong>Revisión preliminar:</strong> {revision.faltantes.length
              ? `faltan las columnas ${revision.faltantes.join(", ")}. Usa la plantilla oficial.`
              : "revisa estas filas antes de importar. Si hay errores, el servidor no importará ningún registro."}
            {revision.observaciones.length > 0 && (
              <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2 }}>{revision.observaciones.map((o) => <li key={o}>{o}</li>)}</Box>
            )}
          </Alert>
        )}
      </Box>
    </Stack>
  );
}

export function CargaCSV() {
  const [tipo, setTipo] = useState<TipoCarga>("notas");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [texto, setTexto] = useState<string | null>(null);
  const [formatoInvalido, setFormatoInvalido] = useState(false);
  const subir = useMutation({ mutationFn: () => ingestaApi.subir(tipo, archivo!) });
  const elegir = (f: File | null) => {
    subir.reset();
    setTexto(null);
    setFormatoInvalido(!!f && !formatoPermitido(f.name));
    const valido = f && formatoPermitido(f.name) ? f : null;
    setArchivo(valido);
    if (valido && valido.name.toLowerCase().endsWith(".csv")) {
      const lector = new FileReader();
      lector.onload = () => setTexto(typeof lector.result === "string" ? lector.result : "");
      lector.onerror = () => setTexto("");
      lector.readAsText(valido);
    }
  };
  const selector = useRef<HTMLInputElement>(null);
  const esXlsx = !!archivo && archivo.name.toLowerCase().endsWith(".xlsx");
  const revision = esXlsx ? "xlsx" as const : texto != null ? revisarCsv(texto, tipo) : null;
  const paso = subir.data || subir.isError ? 4 : archivo ? (revision ? 3 : 1) : 0;
  const conObservaciones = typeof revision === "object" && !!revision && (revision.faltantes.length + revision.observaciones.length > 0);

  return (
    <>
      <Titulo antetitulo="Gestión" subtitulo="Importa las notas o asistencias de tus cursos sin digitarlas una por una.">Carga masiva CSV / Excel</Titulo>
      <Card sx={{ maxWidth: 760 }}>
        <CardContent>
          <Stack spacing={2.5}>
            <Stepper activeStep={paso} alternativeLabel aria-label="Pasos de la carga"
              sx={{ "& .MuiStepLabel-label": { fontSize: 12.5, mt: 0.75 }, "& .MuiStepIcon-root.Mui-active, & .MuiStepIcon-root.Mui-completed": { color: MARCA.acentoTexto } }}>
              {PASOS_CARGA.map((p, i) => (
                <Step key={p} completed={i < paso || (i === 4 && !!subir.data && !subir.data.errores.length)}>
                  <StepLabel error={(i === 2 && conObservaciones) || (i === 4 && (subir.isError || !!subir.data?.errores.length))}
                    optional={i === 2 && conObservaciones ? <Typography variant="auxiliar" component="span">Con observaciones</Typography> : undefined}>
                    {p}
                  </StepLabel>
                </Step>
              ))}
            </Stepper>
            <ToggleButtonGroup exclusive aria-label="Tipo de carga" value={tipo} onChange={(_, v) => v && setTipo(v)} size="small">
              <ToggleButton value="notas">Notas</ToggleButton>
              <ToggleButton value="asistencias">Asistencias</ToggleButton>
            </ToggleButtonGroup>
            <Alert severity="info">
              Usa la plantilla oficial. <a href={ingestaApi.plantillaUrl(tipo)} download>Descargar plantilla de {tipo}</a>
            </Alert>
            {/* Botón real (no <label>) para que el selector de archivo sea operable y anunciado correctamente. */}
            <Button variant="outlined" startIcon={<UploadFileIcon />} onClick={() => selector.current?.click()}
              sx={{ minHeight: 88, borderStyle: "dashed", borderWidth: 1.5, justifyContent: "center", "&:hover": { borderStyle: "dashed", borderWidth: 1.5 } }}>
              {archivo ? archivo.name : "Seleccionar archivo (.csv o .xlsx)"}
            </Button>
            <input ref={selector} hidden type="file" accept={FORMATOS_CARGA.join(",")}
              onChange={(e) => { elegir(e.target.files?.[0] ?? null); e.target.value = ""; }} />
            {formatoInvalido && <Alert severity="error">{MENSAJE_FORMATO}</Alert>}
            {archivo && !subir.data && <RevisionArchivo archivo={archivo} revision={revision} />}
            <Button variant="contained" size="large" disabled={!archivo || subir.isPending} onClick={() => subir.mutate()}>
              {subir.isPending ? "Importando…" : "Importar"}
            </Button>
            {subir.isError && <Alert severity="error">{mensajeError(subir.error)}</Alert>}
            {subir.data && (subir.data.errores.length ? (
              <Alert severity="error">
                <strong>No se importó ningún registro.</strong> Corrige {subir.data.errores.length === 1 ? "este error" : "estos errores"} y
                vuelve a subir el archivo completo:
                <Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2 }}>
                  {subir.data.errores.slice(0, 20).map((e) => <li key={e}>{e}</li>)}
                </Box>
                {subir.data.errores.length > 20 && <Typography variant="body2">… y {subir.data.errores.length - 20} errores más.</Typography>}
              </Alert>
            ) : (
              <Alert severity="success">
                <strong>{subir.data.insertados}</strong> de {subir.data.filas} registros importados.
              </Alert>
            ))}
          </Stack>
        </CardContent>
      </Card>
    </>
  );
}

export function Prediccion() {
  const qc = useQueryClient();
  const aulas = useQuery({ queryKey: ["aulas"], queryFn: aulasApi.listar });
  const [aula, setAula] = useState<number | "">("");
  const [bimestre, setBimestre] = useState(1);
  const predecir = useMutation({
    mutationFn: () => riesgoApi.predecirAula(Number(aula), bimestre),
    onSuccess: () => qc.invalidateQueries(),
  });

  return (
    <>
      <Titulo antetitulo="Gestión" subtitulo="Ejecuta el modelo Random Forest sobre las notas, asistencia y encuestas del bimestre.">Calcular riesgo</Titulo>
      <Card sx={{ maxWidth: 640 }}>
        <CardContent>
          <Stack spacing={2}>
            <FormControl>
              <InputLabel id="prediccion-aula-etiqueta">Aula</InputLabel>
              <Select labelId="prediccion-aula-etiqueta" id="prediccion-aula" label="Aula" value={aula} onChange={(e) => setAula(e.target.value as number)}>
                {aulas.data?.map((a) => <MenuItem key={a.id} value={a.id}>{a.nombre}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl>
              <InputLabel id="prediccion-bimestre-etiqueta">Bimestre</InputLabel>
              <Select labelId="prediccion-bimestre-etiqueta" id="prediccion-bimestre" label="Bimestre" value={bimestre} onChange={(e) => setBimestre(Number(e.target.value))}>
                {[1, 2, 3, 4].map((b) => <MenuItem key={b} value={b}>Bimestre {b}</MenuItem>)}
              </Select>
            </FormControl>
            <Button variant="contained" size="large" disabled={!aula || predecir.isPending} onClick={() => predecir.mutate()}>
              {predecir.isPending ? "Calculando…" : "Calcular riesgo del bimestre"}
            </Button>
            {predecir.isError && <Alert severity="error">{mensajeError(predecir.error)}</Alert>}
            {predecir.data && (
              <Alert severity="success">
                <strong>Evaluación predictiva completada.</strong>{" "}
                {predecir.data.procesados} estudiantes evaluados{predecir.data.alertas_generadas > 0
                  && ` · ${predecir.data.alertas_generadas} ${predecir.data.alertas_generadas === 1 ? "alerta nueva" : "alertas nuevas"} para el tutor(a)`}.
                {predecir.data.modelo_version && <Typography variant="body2">Modelo {predecir.data.modelo_version}</Typography>}
                <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
                  {(["rojo", "amarillo", "verde"] as const).map((r) => (
                    <Chip key={r} label={`${SEMAFORO[r].etiqueta}: ${predecir.data.resumen[r]}`}
                      sx={{ bgcolor: SEMAFORO[r].fondo, color: SEMAFORO[r].texto, fontWeight: 700 }} />
                  ))}
                </Stack>
                {predecir.data.sin_datos.length > 0 && (
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    Sin notas en el bimestre: {predecir.data.sin_datos.join(", ")}
                  </Typography>
                )}
              </Alert>
            )}
          </Stack>
        </CardContent>
      </Card>
    </>
  );
}

export function Alertas() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery({ queryKey: ["alertas"], queryFn: () => alertasApi.listar() });
  const leer = useMutation({ mutationFn: alertasApi.leer, onSuccess: () => qc.invalidateQueries({ queryKey: ["alertas"] }) });

  if (isLoading) return <Cargando />;
  if (error) return <ErrorApi error={error} />;

  return (
    <>
      <Titulo antetitulo="Seguimiento" subtitulo="Estudiantes clasificados en riesgo alto: inicia el protocolo de tutoría.">Alertas</Titulo>
      {!data?.length ? <Alert severity="success">No tienes alertas pendientes.</Alert> : (
        <Card>
          <List disablePadding>
            {data.map((a) => (
              <ListItem key={a.id} divider disablePadding
                secondaryAction={!a.leida && <Button size="small" onClick={() => leer.mutate(a.id)}>Marcar leída</Button>}>
                <ListItemButton onClick={() => navigate(`/estudiantes/${a.estudiante_id}`)} sx={{ pr: { xs: 15, sm: 18 }, py: 1.5, gap: 1.5, alignItems: "flex-start" }}>
                  <Box role="img" aria-label={a.leida ? "Leída" : "Sin leer"} sx={{ width: 10, height: 10, mt: 0.75, borderRadius: "50%", flexShrink: 0,
                    bgcolor: a.leida ? "transparent" : SEMAFORO.rojo.color, border: a.leida ? `1.5px solid ${MARCA.sinCalcular}` : "none" }} />
                  <ListItemText
                    primary={a.estudiante ? `${a.estudiante} · ${a.aula}` : a.mensaje}
                    primaryTypographyProps={{ fontWeight: a.leida ? 400 : 700 }}
                    secondaryTypographyProps={{ component: "div" }}
                    secondary={<>
                      {SEMAFORO[a.riesgo].etiqueta}{a.probabilidad != null && ` (${Math.round(a.probabilidad * 100)} %)`}
                      {" · "}{new Date(a.fecha).toLocaleString("es-PE")}
                      {a.factores.length > 0 && (
                        <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ mt: 0.75 }} aria-label="Factores de riesgo">
                          {a.factores.map((f) => <Chip key={f} size="small" label={NOMBRE_FACTOR[f] ?? f}
                            sx={{ bgcolor: SEMAFORO[a.riesgo].fondo, color: SEMAFORO[a.riesgo].texto }} />)}
                        </Stack>
                      )}
                    </>}
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Card>
      )}
    </>
  );
}

export function ConfigRiesgo() {
  const config = useQuery({ queryKey: ["config"], queryFn: riesgoApi.config });
  const [valores, setValores] = useState<number[]>([0.4, 0.7]);
  const guardar = useMutation({ mutationFn: () => riesgoApi.guardarConfig({ umbral_amarillo: valores[0], umbral_rojo: valores[1] }) });

  useEffect(() => {
    if (config.data) setValores([config.data.umbral_amarillo, config.data.umbral_rojo]);
  }, [config.data]);

  if (config.isLoading) return <Cargando />;
  if (config.error) return <ErrorApi error={config.error} />;

  return (
    <>
      <Titulo antetitulo="Gestión" subtitulo="Ajusta la sensibilidad de las alertas según los criterios del año académico.">Umbrales de riesgo</Titulo>
      <Card sx={{ maxWidth: 640 }}>
        <CardContent>
          <Typography gutterBottom>Probabilidad de riesgo que el modelo debe superar para cada color:</Typography>
          <Box sx={{ px: 2, pt: 4 }}>
            <Slider value={valores} min={0.05} max={0.95} step={0.05} disableSwap valueLabelDisplay="on"
              getAriaLabel={(i) => (i === 0 ? "Umbral de riesgo moderado" : "Umbral de riesgo alto")}
              getAriaValueText={(v) => `${Math.round(v * 100)}%`}
              valueLabelFormat={(v) => `${Math.round(v * 100)}%`} onChange={(_, v) => setValores(v as number[])} />
          </Box>
          <Stack spacing={0.5} sx={{ my: 2 }}>
            {([
              ["verde", `Riesgo bajo: menos de ${Math.round(valores[0] * 100)}%`],
              ["amarillo", `Riesgo moderado: de ${Math.round(valores[0] * 100)}% a ${Math.round(valores[1] * 100)}%`],
              ["rojo", `Riesgo alto: ${Math.round(valores[1] * 100)}% o más`],
            ] as const).map(([r, texto]) => (
              <Stack key={r} direction="row" spacing={1} alignItems="center">
                <Box aria-hidden sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: SEMAFORO[r].color }} />
                <Typography sx={{ color: SEMAFORO[r].texto, fontWeight: 700 }}>{texto}</Typography>
              </Stack>
            ))}
          </Stack>
          <Button variant="contained" onClick={() => guardar.mutate()} disabled={guardar.isPending}>Guardar</Button>
          {guardar.isSuccess && <Alert severity="success" sx={{ mt: 2 }}>Umbrales guardados. Se aplicarán en el próximo cálculo de riesgo.</Alert>}
          {guardar.isError && <Alert severity="error" sx={{ mt: 2 }}>{mensajeError(guardar.error)}</Alert>}
        </CardContent>
      </Card>
    </>
  );
}
