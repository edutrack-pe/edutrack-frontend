/** RF-11 · Tareas del estudiante: pendientes y entregadas. El docente del curso puede marcar la entrega. */
import { Alert, Box, Button, Checkbox, Chip, FormControlLabel, LinearProgress, Stack, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { mensajeError } from "../api/client";
import { cursosApi, tareasApi } from "../api/endpoints";
import type { Tarea } from "../api/types";
import { MARCA, RADIO, SEMAFORO } from "../theme";
import { ErrorApi } from "./comunes";
import { Superficie } from "./Superficie";

const fechaCorta = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("es-PE", { weekday: "short", day: "numeric", month: "short" });

export function plazo(t: Pick<Tarea, "entregada" | "dias_restantes">): string {
  if (t.entregada) return "Entregada";
  const d = t.dias_restantes;
  if (d < 0) return d === -1 ? "Venció ayer" : `Venció hace ${-d} días`;
  return d === 0 ? "Vence hoy" : d === 1 ? "Vence mañana" : `Vence en ${d} días`;
}

function FilaTarea({ t, editable, onMarcar, ocupado }: {
  t: Tarea; editable: boolean; onMarcar: (entregada: boolean) => void; ocupado: boolean;
}) {
  const vencida = !t.entregada && t.dias_restantes < 0;
  const estilo = t.entregada ? SEMAFORO.verde : vencida ? SEMAFORO.amarillo : null;
  return (
    <Stack component="li" direction="row" spacing={1.5} alignItems="center"
      sx={{ py: 1.25, borderBottom: `1px solid ${MARCA.linea}`, "&:last-of-type": { borderBottom: 0 } }}>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography fontSize={14.5} fontWeight={700} sx={{ overflowWrap: "anywhere" }}>{t.titulo}</Typography>
        <Typography variant="auxiliar">{t.curso ?? "Curso"} · entrega {fechaCorta(t.fecha_entrega)}</Typography>
      </Box>
      <Chip size="small" label={plazo(t)} variant={estilo ? "filled" : "outlined"}
        sx={estilo ? { bgcolor: estilo.fondo, color: estilo.texto, border: `1px solid ${estilo.borde}` } : undefined} />
      {editable && (
        <FormControlLabel sx={{ mr: 0 }} label="Entregada"
          control={<Checkbox checked={t.entregada} disabled={ocupado} onChange={(e) => onMarcar(e.target.checked)}
            inputProps={{ "aria-label": `Marcar «${t.titulo}» como entregada` }} />} />
      )}
    </Stack>
  );
}

export function ListaTareas({ estudianteId, aulaId, docente = false, paraPadres = false }: {
  estudianteId: number;
  aulaId?: number;
  /** El docente solo puede marcar las tareas de sus cursos. */
  docente?: boolean;
  paraPadres?: boolean;
}) {
  const qc = useQueryClient();
  const [verEntregadas, setVerEntregadas] = useState(false);
  const tareas = useQuery({ queryKey: ["tareas", estudianteId], queryFn: () => tareasApi.listar(estudianteId) });
  const misCursos = useQuery({ queryKey: ["cursos", aulaId], queryFn: () => cursosApi.listar(aulaId), enabled: docente });
  const marcar = useMutation({
    mutationFn: ({ id, entregada }: { id: number; entregada: boolean }) => tareasApi.marcar(id, entregada),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tareas", estudianteId] });
      qc.invalidateQueries({ queryKey: ["ficha"] });
      qc.invalidateQueries({ queryKey: ["avisos"] });
    },
  });

  const propios = new Set((misCursos.data ?? []).map((c) => c.id));
  const lista = tareas.data ?? [];
  const pendientes = lista.filter((t) => !t.entregada).sort((a, b) => a.fecha_entrega.localeCompare(b.fecha_entrega));
  const entregadas = lista.filter((t) => t.entregada).sort((a, b) => b.fecha_entrega.localeCompare(a.fecha_entrega));
  const fila = (t: Tarea) => (
    <FilaTarea key={t.id} t={t} editable={docente && propios.has(t.curso_id)} ocupado={marcar.isPending}
      onMarcar={(entregada) => marcar.mutate({ id: t.id, entregada })} />
  );

  return (
    <Superficie titulo={paraPadres ? "Tareas de mi hijo(a)" : "Tareas"} etiquetaId={`tareas-${estudianteId}`}
      detalle={paraPadres ? "Se actualiza cuando el docente registra la entrega." : "Pendientes y entregadas por curso"}>
      {tareas.isLoading ? <LinearProgress aria-label="Cargando tareas" /> : tareas.error ? <ErrorApi error={tareas.error} onReintentar={() => tareas.refetch()} /> : (
        <Stack spacing={2.5}>
          {marcar.isError && <Alert severity="error">{mensajeError(marcar.error)}</Alert>}
          <Box>
            <Typography variant="etiqueta" component="h3">Pendientes ({pendientes.length})</Typography>
            {pendientes.length ? (
              <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, mt: 0.5 }}>{pendientes.map(fila)}</Box>
            ) : (
              <Typography sx={{ mt: 1, p: 1.5, borderRadius: RADIO.md, bgcolor: MARCA.fondo }} fontSize={14.5}>
                No hay tareas pendientes.
              </Typography>
            )}
          </Box>
          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="etiqueta" component="h3">Entregadas ({entregadas.length})</Typography>
              {entregadas.length > 0 && (
                <Button size="small" onClick={() => setVerEntregadas((v) => !v)} aria-expanded={verEntregadas}>
                  {verEntregadas ? "Ocultar" : "Mostrar"}
                </Button>
              )}
            </Stack>
            {verEntregadas && <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, mt: 0.5 }}>{entregadas.map(fila)}</Box>}
          </Box>
        </Stack>
      )}
    </Superficie>
  );
}
