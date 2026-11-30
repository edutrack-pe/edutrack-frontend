/**
 * Cabecera de escritorio: migas de pan, centro de notificaciones y menú de perfil.
 * En móvil la reemplaza la barra superior compacta del Layout.
 */
import ChevronRightIcon from "@mui/icons-material/ChevronRightRounded";
import LogoutIcon from "@mui/icons-material/LogoutRounded";
import NotificationsIcon from "@mui/icons-material/NotificationsNoneRounded";
import {
  Avatar, Badge, Box, Breadcrumbs, Button, Divider, IconButton, Link, List, ListItemButton, ListItemIcon, Menu, MenuItem,
  Popover, Tooltip, Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { useState } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import type { Alerta } from "../api/types";
import { inicioPorRol, useAuth } from "../auth/AuthContext";
import { iniciales, MARCA, RADIO, SEMAFORO } from "../theme";
import { esRutaDe, MENU, NOMBRE_ROL } from "./menu";

/** Migas: Inicio › sección › detalle. El último nivel no es enlace (es la página actual). */
function Migas() {
  const { sesion } = useAuth();
  const { pathname } = useLocation();
  const inicio = sesion ? inicioPorRol(sesion.rol) : "/";
  const seccion = MENU.find((m) => sesion && m.roles.includes(sesion.rol) && esRutaDe(m.ruta, pathname));
  const esDetalle = /^\/estudiantes\/\d+/.test(pathname);
  const enInicio = seccion?.ruta === inicio;

  return (
    <Breadcrumbs aria-label="Ruta de navegación" separator={<ChevronRightIcon sx={{ fontSize: 16, color: MARCA.grafitoSuave }} />}
      sx={{ "& .MuiBreadcrumbs-li": { fontSize: 14 } }}>
      {enInicio && !esDetalle ? (
        <Typography fontSize={14} fontWeight={600} color="text.primary" aria-current="page">Inicio</Typography>
      ) : (
        <Link component={RouterLink} to={inicio} underline="hover" color="text.secondary">Inicio</Link>
      )}
      {seccion && !enInicio && (esDetalle ? (
        <Link component={RouterLink} to={seccion.ruta} underline="hover" color="text.secondary">{seccion.texto}</Link>
      ) : (
        <Typography fontSize={14} fontWeight={600} color="text.primary" aria-current="page">{seccion.texto}</Typography>
      ))}
      {esDetalle && <Typography fontSize={14} fontWeight={600} color="text.primary" aria-current="page">Ficha del estudiante</Typography>}
    </Breadcrumbs>
  );
}

/** Centro de notificaciones: alertas sin leer, primero las de mayor probabilidad. */
function Notificaciones({ alertas }: { alertas: Alerta[] }) {
  const navigate = useNavigate();
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  const ordenadas = [...alertas].sort((a, b) => (b.probabilidad ?? 0) - (a.probabilidad ?? 0)).slice(0, 5);
  const ir = (ruta: string) => { setAncla(null); navigate(ruta); };

  return (
    <>
      <Tooltip title="Notificaciones">
        <IconButton onClick={(e) => setAncla(e.currentTarget)} aria-haspopup="dialog" aria-expanded={!!ancla}
          aria-label={`Centro de notificaciones: ${alertas.length} ${alertas.length === 1 ? "nueva" : "nuevas"}`}>
          <Badge color="error" badgeContent={alertas.length} max={99}><NotificationsIcon /></Badge>
        </IconButton>
      </Tooltip>
      <Popover open={!!ancla} anchorEl={ancla} onClose={() => setAncla(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { role: "dialog", "aria-label": "Notificaciones", sx: { width: 360, maxWidth: "calc(100vw - 32px)", mt: 1 } } }}>
        <Box sx={{ px: 2, py: 1.5, borderBottom: `1px solid ${MARCA.linea}` }}>
          <Typography fontWeight={600}>Notificaciones</Typography>
          <Typography variant="auxiliar">{alertas.length ? `${alertas.length} pendientes, ordenadas por prioridad` : "Estás al día"}</Typography>
        </Box>
        {ordenadas.length > 0 ? (
          <List disablePadding sx={{ py: 0.5 }}>
            {ordenadas.map((a) => {
              const s = SEMAFORO[a.riesgo] ?? SEMAFORO.rojo; // las alertas se generan por riesgo alto
              const p = a.probabilidad != null ? `${Math.round(a.probabilidad * 100)} %` : null;
              return (
                <li key={a.id}>
                  <ListItemButton onClick={() => ir("/alertas")} sx={{ gap: 1.5, alignItems: "flex-start", mx: 0.5, borderRadius: RADIO.md }}>
                    <Box aria-hidden sx={{ width: 8, height: 8, mt: 0.9, borderRadius: "50%", bgcolor: s.color, flexShrink: 0 }} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontSize={14} fontWeight={600} noWrap>{a.estudiante ?? "Estudiante"}</Typography>
                      <Typography variant="auxiliar">{s.etiqueta}{p ? ` · ${p} estimado` : ""}{a.aula ? ` · Aula ${a.aula}` : ""}</Typography>
                    </Box>
                  </ListItemButton>
                </li>
              );
            })}
          </List>
        ) : (
          <Typography variant="auxiliar" sx={{ px: 2, py: 2 }}>No hay alertas nuevas.</Typography>
        )}
        <Divider />
        <Box sx={{ p: 1 }}>
          <Button fullWidth onClick={() => ir("/alertas")}>Ver todas las alertas</Button>
        </Box>
      </Popover>
    </>
  );
}

function Perfil({ onSalir }: { onSalir: () => void }) {
  const { sesion } = useAuth();
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  return (
    <>
      <IconButton onClick={(e) => setAncla(e.currentTarget)} aria-haspopup="menu" aria-expanded={!!ancla} aria-label="Perfil de usuario"
        sx={{ width: "auto", px: 0.75, gap: 1, borderRadius: RADIO.md }}>
        <Avatar sx={{ bgcolor: MARCA.acentoTexto, color: MARCA.blanco, width: 32, height: 32, fontSize: 13, fontWeight: 600 }}>
          {iniciales(sesion?.nombre ?? "")}
        </Avatar>
        <Box sx={{ textAlign: "left", display: { xs: "none", lg: "block" } }}>
          <Typography fontSize={13.5} fontWeight={600} color="text.primary" lineHeight={1.2}>{sesion?.nombre}</Typography>
          <Typography fontSize={12} color="text.secondary" lineHeight={1.2}>{sesion ? NOMBRE_ROL[sesion.rol] : ""}</Typography>
        </Box>
      </IconButton>
      <Menu anchorEl={ancla} open={!!ancla} onClose={() => setAncla(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}>
        <Box sx={{ px: 2, py: 1 }}>
          <Typography fontSize={14} fontWeight={600}>{sesion?.nombre}</Typography>
          <Typography variant="auxiliar">{sesion ? NOMBRE_ROL[sesion.rol] : ""}</Typography>
        </Box>
        <Divider sx={{ my: 0.5 }} />
        <MenuItem onClick={() => { setAncla(null); onSalir(); }}>
          <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>Salir de la cuenta
        </MenuItem>
      </Menu>
    </>
  );
}

export function Encabezado({ alertas, veAlertas, onSalir }: { alertas: Alerta[]; veAlertas: boolean; onSalir: () => void }) {
  return (
    <Box component="header"
      sx={{ position: "sticky", top: 0, zIndex: (t) => t.zIndex.appBar, height: 60, px: { md: 3, lg: 4 }, display: "flex", alignItems: "center", gap: 2,
            bgcolor: alpha(MARCA.fondo, 0.9), backdropFilter: "blur(8px)", borderBottom: `1px solid ${MARCA.linea}` }}>
      <Box sx={{ flex: 1, minWidth: 0 }}><Migas /></Box>
      {veAlertas && <Notificaciones alertas={alertas} />}
      <Perfil onSalir={onSalir} />
    </Box>
  );
}
