import ChevronLeftIcon from "@mui/icons-material/KeyboardDoubleArrowLeftRounded";
import ChevronRightIcon from "@mui/icons-material/ChevronRightRounded";
import ExpandIcon from "@mui/icons-material/KeyboardDoubleArrowRightRounded";
import LogoutIcon from "@mui/icons-material/LogoutRounded";
import MenuIcon from "@mui/icons-material/MenuRounded";
import NotificationsIcon from "@mui/icons-material/NotificationsNoneRounded";
import {
  Alert, AppBar, Avatar, Badge, BottomNavigation, BottomNavigationAction, Box, ButtonBase, Drawer, IconButton, List,
  ListItemButton, ListItemIcon, ListItemText, Paper, Snackbar, Toolbar, Tooltip, Typography, useMediaQuery, useTheme,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { USE_MOCKS } from "../api/client";
import { alertasApi } from "../api/endpoints";
import { useAuth } from "../auth/AuthContext";
import { ESPACIO, FUENTE_TITULO, iniciales, MARCA, MOVIMIENTO, OCULTO_VISUAL, RADIO, SEMAFORO, SOMBRA, TACTIL } from "../theme";
import { Encabezado } from "./Encabezado";
import { Isotipo, Logo } from "./Logo";
import { esRutaDe, GRUPOS, MENU, NOMBRE_ROL, type ItemMenu } from "./menu";
import { AvisoSinConexion, ID_CONTENIDO, SaltarAlContenido, useFocoAlNavegar } from "./navegacion";

const ANCHO = 252;
const ANCHO_COLAPSADO = 72;
const CLAVE_COLAPSADO = "edutrack.menu-colapsado";

/** Preferencia del visitante: no es un dato del sistema, solo comodidad. */
function leerColapsado() {
  try { return localStorage.getItem(CLAVE_COLAPSADO) === "1"; } catch { return false; }
}
function guardarColapsado(v: boolean) {
  try { localStorage.setItem(CLAVE_COLAPSADO, v ? "1" : "0"); } catch { /* sin almacenamiento */ }
}

/* Tintas del menú sobre navy (todas ≥ 4,5:1 sobre #101E35). */
const NAV = { texto: "#cbd5e1", icono: "#94a3b8", activo: MARCA.blanco, hover: alpha(MARCA.blanco, 0.06), seleccion: alpha(MARCA.blanco, 0.1) };

function ItemNav({ m, pendientes, onClick, compacto }: { m: ItemMenu; pendientes: number; onClick: () => void; compacto: boolean }) {
  const { pathname } = useLocation();
  // /dashboard y /dashboard-<rol> son el mismo «Panorama»: se marca activo aunque la URL sea el alias.
  const alias = m.ruta.startsWith("/dashboard") && esRutaDe(m.ruta, pathname) && pathname !== m.ruta;
  const boton = (
    <ListItemButton component={alias ? Link : NavLink} to={m.ruta} onClick={onClick}
      className={alias ? "active" : undefined} aria-current={alias ? "page" : undefined}
      sx={{
        position: "relative", borderRadius: RADIO.md, mb: 0.25, py: 0.75, px: compacto ? 0 : 1.5, color: NAV.texto,
        justifyContent: compacto ? "center" : "flex-start",
        transition: `background-color ${MOVIMIENTO.base}, color ${MOVIMIENTO.base}`,
        "& .MuiListItemIcon-root": { color: NAV.icono, minWidth: compacto ? 0 : 36, justifyContent: "center" },
        "&:hover": { bgcolor: NAV.hover, color: NAV.activo },
        "&.Mui-focusVisible": { bgcolor: NAV.hover, outline: `2px solid ${MARCA.acento}`, outlineOffset: -2 },
        "&.active": {
          bgcolor: NAV.seleccion, color: NAV.activo,
          "& .MuiListItemIcon-root": { color: MARCA.acento },
          "&::before": { content: '""', position: "absolute", left: compacto ? 4 : -8, top: 10, bottom: 10, width: 3, borderRadius: RADIO.pill, bgcolor: MARCA.acento },
        },
      }}>
      <ListItemIcon>
        {compacto && m.ruta === "/alertas" && pendientes > 0
          ? <Badge color="error" variant="dot">{m.icono}</Badge> : m.icono}
      </ListItemIcon>
      <ListItemText primary={m.texto} sx={compacto ? OCULTO_VISUAL : undefined} primaryTypographyProps={{ fontSize: 14, fontWeight: 500 }} />
      {m.ruta === "/alertas" && pendientes > 0 && (
        <>
          {!compacto && (
            <Box component="span" aria-hidden
              sx={{ minWidth: 22, height: 22, px: 0.75, borderRadius: RADIO.pill, bgcolor: SEMAFORO.rojo.color, color: MARCA.blanco,
                    fontSize: 12, fontWeight: 600, display: "grid", placeItems: "center" }}>
              {pendientes}
            </Box>
          )}
          <Box component="span" sx={OCULTO_VISUAL}>, {pendientes} sin leer</Box>
        </>
      )}
    </ListItemButton>
  );
  return compacto ? <Tooltip title={m.texto} placement="right">{boton}</Tooltip> : boton;
}

export function Layout() {
  const { sesion, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const movil = useMediaQuery(theme.breakpoints.down("md"));
  const [abierto, setAbierto] = useState(false);
  const [colapsadoPref, setColapsadoPref] = useState(leerColapsado);
  const colapsado = !movil && colapsadoPref;
  // HU01: saludo tras iniciar sesión. Se limpia el estado para que no reaparezca al recargar.
  const [bienvenida, setBienvenida] = useState(() => Boolean((location.state as { bienvenida?: boolean } | null)?.bienvenida));
  useEffect(() => {
    if (bienvenida) navigate(location.pathname, { replace: true, state: null });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const veAlertas = sesion?.rol === "tutor" || sesion?.rol === "director";
  const alertas = useQuery({ queryKey: ["alertas", "no-leidas"], queryFn: () => alertasApi.listar(true), enabled: veAlertas });
  const pendientes = alertas.data?.length ?? 0;

  const items = MENU.filter((m) => sesion && m.roles.includes(sesion.rol));
  const actual = items.find((m) => esRutaDe(m.ruta, location.pathname)) ?? MENU.find((m) => esRutaDe(m.ruta, location.pathname));
  const principales = items.slice(0, 3);
  const enBarra = principales.find((m) => esRutaDe(m.ruta, location.pathname))?.ruta ?? "mas";
  const salir = () => { logout(); navigate("/login"); };
  const cerrar = () => setAbierto(false);
  const alternar = () => setColapsadoPref((v) => { guardarColapsado(!v); return !v; });
  const contenido = useRef<HTMLElement>(null);
  useFocoAlNavegar(contenido, actual?.texto ?? "Inicio");
  const ancho = colapsado ? ANCHO_COLAPSADO : ANCHO;

  const menu = (
    <Box component="nav" aria-label="Menú principal"
      sx={{ display: "flex", flexDirection: "column", height: "100%", px: colapsado ? 1 : 1.5, pt: 2.5, pb: 1.5, color: NAV.texto }}>
      <Box sx={{ px: colapsado ? 0 : 1, mb: 3, display: "flex", alignItems: "center", justifyContent: colapsado ? "center" : "space-between", gap: 1 }}>
        {colapsado ? <Isotipo tamano={0.85} /> : (
          <Box>
            <Logo claro tamano={0.95} />
            <Typography sx={{ mt: 0.5, fontSize: 12.5, color: NAV.icono }}>Alerta temprana · UGEL 03</Typography>
          </Box>
        )}
      </Box>

      <Box sx={{ flex: 1, overflowY: "auto", overflowX: "hidden", mx: -0.5, px: 0.5 }}>
        {GRUPOS.map((g) => {
          const delGrupo = items.filter((m) => m.grupo === g.clave);
          if (!delGrupo.length) return null;
          return (
            <Box key={g.clave} sx={{ mb: 2 }}>
              <Typography variant="overline" component="p"
                sx={colapsado ? OCULTO_VISUAL : { px: 1.5, color: NAV.icono }}>{g.titulo}</Typography>
              <List disablePadding>
                {delGrupo.map((m) => <li key={m.ruta}><ItemNav m={m} pendientes={pendientes} onClick={cerrar} compacto={colapsado} /></li>)}
              </List>
            </Box>
          );
        })}
      </Box>

      {veAlertas && pendientes > 0 && !colapsado && (
        <ButtonBase onClick={() => { cerrar(); navigate("/alertas"); }}
          sx={{ display: "flex", alignItems: "center", gap: 1.25, textAlign: "left", mb: 1.5, p: 1.5, borderRadius: RADIO.md,
                bgcolor: alpha(SEMAFORO.rojo.color, 0.14), color: MARCA.blanco, border: `1px solid ${alpha(SEMAFORO.rojo.color, 0.4)}`,
                transition: `background-color ${MOVIMIENTO.base}`, "&:hover": { bgcolor: alpha(SEMAFORO.rojo.color, 0.22) } }}>
          <Box aria-hidden sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: SEMAFORO.rojo.color, flexShrink: 0 }} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography fontSize={14} fontWeight={600}>{pendientes} {pendientes === 1 ? "alerta sin leer" : "alertas sin leer"}</Typography>
            <Typography fontSize={12.5} sx={{ color: NAV.texto }}>Inicia el protocolo de tutoría</Typography>
          </Box>
          <ChevronRightIcon fontSize="small" />
        </ButtonBase>
      )}

      {!movil && (
        <Tooltip title={colapsado ? "Expandir menú" : ""} placement="right">
          <ButtonBase onClick={alternar} aria-expanded={!colapsado} aria-label={colapsado ? "Expandir menú" : "Contraer menú"}
            sx={{ minHeight: TACTIL, mb: 1, borderRadius: RADIO.md, color: NAV.icono, justifyContent: colapsado ? "center" : "flex-start", px: colapsado ? 0 : 1.5, gap: 1.5,
                  "&:hover": { bgcolor: NAV.hover, color: NAV.activo }, "&.Mui-focusVisible": { outline: `2px solid ${MARCA.acento}`, outlineOffset: -2 } }}>
            {colapsado ? <ExpandIcon fontSize="small" /> : <><ChevronLeftIcon fontSize="small" /><Typography fontSize={13.5}>Contraer menú</Typography></>}
          </ButtonBase>
        </Tooltip>
      )}

      <Box sx={{ pt: 1.5, borderTop: `1px solid ${alpha(MARCA.blanco, 0.1)}`, display: "flex", alignItems: "center", gap: 1.25, px: colapsado ? 0 : 0.5,
                 flexDirection: colapsado ? "column" : "row" }}>
        <Avatar sx={{ bgcolor: MARCA.acentoTexto, color: MARCA.blanco, fontWeight: 600, width: 36, height: 36, fontSize: 14 }}>
          {iniciales(sesion?.nombre ?? "")}
        </Avatar>
        <Box sx={colapsado ? OCULTO_VISUAL : { minWidth: 0, flex: 1 }}>
          <Typography fontSize={14} fontWeight={600} color={MARCA.blanco} noWrap>{sesion?.nombre}</Typography>
          <Typography fontSize={12.5} sx={{ color: NAV.icono }} noWrap>{sesion ? NOMBRE_ROL[sesion.rol] : ""}{USE_MOCKS ? " · demo" : ""}</Typography>
        </Box>
        <Tooltip title="Cerrar sesión" placement={colapsado ? "right" : "top"}>
          <IconButton onClick={salir} aria-label="Cerrar sesión" sx={{ color: NAV.icono, "&:hover": { bgcolor: NAV.hover, color: NAV.activo } }}>
            <LogoutIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100dvh" }}>
      <SaltarAlContenido />
      {movil && (
        <AppBar position="fixed">
          <Toolbar sx={{ gap: 1, minHeight: { xs: 60 } }}>
            <Isotipo tamano={0.85} />
            <Typography sx={{ flex: 1, fontFamily: FUENTE_TITULO, fontWeight: 700, fontSize: 17, letterSpacing: "-0.01em" }} noWrap>
              {actual?.texto ?? "EduTrack"}
            </Typography>
            {veAlertas && (
              <IconButton onClick={() => navigate("/alertas")} aria-label={`Alertas sin leer: ${pendientes}`}>
                <Badge color="error" badgeContent={pendientes} max={99}><NotificationsIcon /></Badge>
              </IconButton>
            )}
            <IconButton onClick={() => setAbierto(true)} aria-label="Abrir menú y perfil" sx={{ p: 0 }}>
              <Avatar sx={{ bgcolor: MARCA.acentoTexto, color: MARCA.blanco, width: 34, height: 34, fontSize: 13, fontWeight: 600 }}>
                {iniciales(sesion?.nombre ?? "")}
              </Avatar>
            </IconButton>
          </Toolbar>
        </AppBar>
      )}

      <Drawer variant={movil ? "temporary" : "permanent"} open={movil ? abierto : true} onClose={cerrar}
        anchor={movil ? "right" : "left"} ModalProps={{ keepMounted: true }}
        sx={{ width: movil ? undefined : ancho, flexShrink: 0, transition: `width ${MOVIMIENTO.base} ${MOVIMIENTO.curva}`,
              "& .MuiDrawer-paper": { width: movil ? "min(86vw, 320px)" : ancho, boxSizing: "border-box", bgcolor: MARCA.pizarra, borderRight: 0,
                                       overflowX: "hidden", transition: `width ${MOVIMIENTO.base} ${MOVIMIENTO.curva}` } }}>
        {menu}
      </Drawer>

      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {!movil && <Encabezado alertas={alertas.data ?? []} veAlertas={veAlertas} onSalir={salir} />}
        <Box component="main" id={ID_CONTENIDO} ref={contenido} tabIndex={-1}
          sx={{ flex: 1, minWidth: 0, px: ESPACIO.pagina, pt: { xs: 10, md: 4 }, outline: "none",
            pb: { xs: "calc(96px + env(safe-area-inset-bottom))", md: 8 } }}>
          <Box sx={{ maxWidth: 1280, mx: "auto" }}><AvisoSinConexion /><Outlet /></Box>
        </Box>
      </Box>

      <Snackbar open={bienvenida} autoHideDuration={4000} onClose={() => setBienvenida(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }} sx={{ bottom: { xs: 96, md: 24 } }}>
        <Alert role="status" severity="success" variant="filled" onClose={() => setBienvenida(false)}>
          Bienvenido al sistema, {sesion?.nombre}
        </Alert>
      </Snackbar>

      {movil && (
        <Paper component="nav" aria-label="Accesos principales" square
          sx={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: (t) => t.zIndex.appBar, borderTop: `1px solid ${MARCA.linea}`,
                boxShadow: SOMBRA.md, pb: "env(safe-area-inset-bottom)", borderRadius: 0 }}>
          <BottomNavigation showLabels value={enBarra}>
            {principales.map((m) => (
              <BottomNavigationAction key={m.ruta} value={m.ruta} label={m.texto} component={NavLink} to={m.ruta}
                sx={{ minHeight: TACTIL }}
                icon={m.ruta === "/alertas" ? <Badge color="error" badgeContent={pendientes} max={99}>{m.icono}</Badge> : m.icono} />
            ))}
            <BottomNavigationAction value="mas" label="Más" icon={<MenuIcon />} onClick={() => setAbierto(true)} />
          </BottomNavigation>
        </Paper>
      )}
    </Box>
  );
}
