/** RF-09 · Vista previa del reporte PDF antes de descargarlo. */
import DownloadIcon from "@mui/icons-material/FileDownloadOutlined";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography, useMediaQuery, useTheme } from "@mui/material";
import { MARCA, RADIO } from "../theme";

export interface DocumentoPdf { url: string; nombre: string; aula: string }

export function descargarArchivo(url: string, nombre: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
}

export function VistaPdf({ doc, onCerrar }: { doc: DocumentoPdf | null; onCerrar: () => void }) {
  const theme = useTheme();
  const pantallaCompleta = useMediaQuery(theme.breakpoints.down("sm"));
  return (
    <Dialog open={!!doc} onClose={onCerrar} fullScreen={pantallaCompleta} fullWidth maxWidth="md" aria-labelledby="titulo-vista-pdf">
      <DialogTitle id="titulo-vista-pdf">
        Reporte bimestral · {doc?.aula}
        <Typography variant="auxiliar" component="span" sx={{ display: "block", mt: 0.25 }}>{doc?.nombre}</Typography>
      </DialogTitle>
      <DialogContent>
        {doc && (
          <Box component="iframe" src={doc.url} title={`Vista previa de ${doc.nombre}`}
            sx={{ width: "100%", height: { xs: "70vh", md: "72vh" }, border: `1px solid ${MARCA.linea}`, borderRadius: RADIO.md }} />
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onCerrar}>Cerrar</Button>
        <Button variant="contained" startIcon={<DownloadIcon />} onClick={() => doc && descargarArchivo(doc.url, doc.nombre)}>
          Descargar PDF
        </Button>
      </DialogActions>
    </Dialog>
  );
}
