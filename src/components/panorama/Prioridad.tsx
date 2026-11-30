/**
 * Atención prioritaria: tabla de estudiantes en riesgo alto y moderado, de mayor a menor probabilidad,
 * con búsqueda por nombre o código. Cada fila abre la ficha (≤ 2 clics desde el panorama).
 */
import ChevronRightIcon from "@mui/icons-material/ChevronRightRounded";
import SearchIcon from "@mui/icons-material/SearchRounded";
import {
  Box, Button, ButtonBase, InputAdornment, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import { useState } from "react";
import type { Estudiante } from "../../api/types";
import { MARCA, OCULTO_VISUAL, RADIO, SEMAFORO, TACTIL } from "../../theme";
import { Superficie } from "../Superficie";
import { ICONO_RIESGO } from "./Indicadores";

const VISIBLES = 8;
const normalizar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function Semaforo({ e }: { e: Estudiante }) {
  const s = SEMAFORO[e.riesgo ?? "verde"];
  const p = Math.round((e.probabilidad ?? 0) * 100);
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 150 }}>
      <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, px: 1, py: 0.25, borderRadius: RADIO.pill,
        bgcolor: s.fondo, color: s.texto, border: `1px solid ${s.borde}`, fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap",
        "& svg": { fontSize: 15 } }}>
        {ICONO_RIESGO[e.riesgo ?? "verde"]}{s.corto}
      </Box>
      <Box sx={{ flex: 1, minWidth: 48 }} aria-hidden>
        <Box sx={{ height: 6, bgcolor: MARCA.fondoHundido, borderRadius: RADIO.pill, overflow: "hidden" }}>
          <Box sx={{ width: `${p}%`, height: "100%", bgcolor: s.color, borderRadius: RADIO.pill }} />
        </Box>
      </Box>
      <Typography component="span" fontSize={13.5} fontWeight={600} sx={{ width: 40, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{p}%</Typography>
    </Box>
  );
}

export function Prioridad({ prioridad, nombreAula, onAbrir, onVerTodos }: {
  /** Estudiantes en riesgo alto y moderado, ya ordenados por probabilidad. */
  prioridad: Estudiante[];
  nombreAula: (id: number) => string;
  onAbrir: (id: number) => void;
  onVerTodos: () => void;
}) {
  const [busqueda, setBusqueda] = useState("");
  const q = normalizar(busqueda.trim());
  const filtrados = q ? prioridad.filter((e) => normalizar(`${e.nombres} ${e.apellidos} ${e.codigo}`).includes(q)) : prioridad;
  const altos = prioridad.filter((e) => e.riesgo === "rojo").length;

  return (
    <Superficie titulo="Atención prioritaria" etiquetaId="titulo-prioridad" sx={{ scrollMarginTop: 80 }}
      detalle="Riesgo alto y moderado, de mayor a menor probabilidad estimada"
      accion={altos > 0 ? <Button size="small" onClick={onVerTodos} sx={{ whiteSpace: "nowrap" }}>Ver los {altos}</Button> : undefined}>
      {prioridad.length ? (
        <>
          <TextField size="small" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre o código"
            sx={{ mb: 1.5, width: { xs: "100%", sm: 320 } }}
            slotProps={{ htmlInput: { "aria-label": "Buscar en atención prioritaria" },
              input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" sx={{ color: MARCA.grafitoSuave }} /></InputAdornment> } }} />
          <TableContainer sx={{ position: "relative", border: `1px solid ${MARCA.linea}`, borderRadius: RADIO.lg }}>
            <Table size="small" aria-labelledby="titulo-prioridad">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: 40 }}>#</TableCell>
                  <TableCell>Estudiante</TableCell>
                  <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Aula</TableCell>
                  <TableCell>Riesgo estimado</TableCell>
                  <TableCell sx={{ width: 48 }}><Box component="span" sx={OCULTO_VISUAL}>Ficha</Box></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtrados.slice(0, VISIBLES).map((e, i) => {
                  const p = Math.round((e.probabilidad ?? 0) * 100);
                  const aula = nombreAula(e.aula_id);
                  return (
                    <TableRow key={e.id} hover>
                      <TableCell sx={{ color: MARCA.grafito, fontVariantNumeric: "tabular-nums" }}>{i + 1}</TableCell>
                      <TableCell sx={{ minWidth: 0 }}>
                        <ButtonBase onClick={() => onAbrir(e.id)} aria-label={`${e.nombres} ${e.apellidos}, aula ${aula}, probabilidad ${p}%`}
                          sx={{ display: "block", textAlign: "left", borderRadius: RADIO.sm, minHeight: TACTIL, width: "100%" }}>
                          <Typography fontWeight={600} fontSize={14} sx={{ color: MARCA.tinta }}>{e.apellidos}, {e.nombres}</Typography>
                          <Typography variant="auxiliar">{e.codigo}<Box component="span" sx={{ display: { md: "none" } }}> · Aula {aula}</Box></Typography>
                        </ButtonBase>
                      </TableCell>
                      <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>{aula}</TableCell>
                      <TableCell><Semaforo e={e} /></TableCell>
                      <TableCell aria-hidden><ChevronRightIcon sx={{ color: MARCA.grafitoSuave, display: "block" }} /></TableCell>
                    </TableRow>
                  );
                })}
                {!filtrados.length && (
                  <TableRow><TableCell colSpan={5}><Typography variant="auxiliar">Ningún estudiante coincide con «{busqueda}».</Typography></TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <Typography variant="auxiliar" sx={{ mt: 1.25 }}>
            El promedio y la asistencia de cada estudiante se revisan en su ficha. La probabilidad es una estimación del modelo, no un diagnóstico.
          </Typography>
        </>
      ) : (
        <Typography color="text.secondary">Nadie está en riesgo alto ni moderado. Sigue registrando notas y asistencia para mantener el seguimiento.</Typography>
      )}
    </Superficie>
  );
}
