import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { cerrarSesion, obtenerSesion, type UsuarioAutenticado } from "../../services/auth.service";
import "../../styles/navigation.css";

const destinos = [
  { to: "/panel", texto: "Semana", icono: "M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 14h2m4 0h2m-8 3h2" },
  { to: "/torneos", texto: "Torneos", icono: "M7 4h10v6a5 5 0 0 1-10 0z M7 6H3q0 7 5 7m9-7h4q0 7-5 7M12 15v5m-4 1h8" },
  { to: "/mi-cuenta", texto: "Perfil", icono: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21a8 7 0 0 1 16 0" },
];

export function Navegacion({ externo = false, usuario }: { externo?: boolean; usuario?: UsuarioAutenticado }) {
  const menu = useRef<HTMLDialogElement>(null);
  const [perfil, cambiar] = useState<UsuarioAutenticado | null>(null);
  const [error, aviso] = useState("");
  const navegar = useNavigate();
  const cuenta = usuario ?? perfil;
  const cerrar = () => menu.current?.close();
  function mostrar() {
    aviso("");
    menu.current?.showModal();
    if (!usuario) obtenerSesion().then(cambiar).catch(() => aviso("No se pudo cargar el perfil."));
  }
  async function salir() {
    try {
      await cerrarSesion();
      cerrar();
      navegar("/login", { replace: true });
    } catch { aviso("No se pudo cerrar la sesión."); }
  }
  const enlaces = destinos.filter(d => !externo || d.to !== "/panel").map(d =>
    <NavLink key={d.to} to={d.to} onClick={cerrar}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d.icono}/></svg>{d.texto}
    </NavLink>);
  return <div className="site-menu">
    <button className="site-toggle" aria-label="Abrir menú" aria-haspopup="dialog" onClick={mostrar}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
    </button>
    {createPortal(<dialog ref={menu} className="ath-drawer" aria-label="Menú principal"
      onClick={e => { if (e.target === e.currentTarget) cerrar(); }}>
      <div className="drawer-sheet">
        <div className="drawer-user">
          {cuenta?.deporte?.perfil?.foto ? <img src={cuenta.deporte.perfil.foto} alt=""/> :
            <b>{cuenta ? cuenta.nombre[0] + cuenta.apellido[0] : "A"}</b>}
          <strong>{cuenta ? cuenta.nombre + " " + cuenta.apellido : "Athlex"}</strong>
          <button onClick={salir}>Cerrar sesión</button>
          <button aria-label="Cerrar menú" onClick={cerrar}>×</button>
        </div>
        {error && <p role="alert">{error}</p>}
        <nav aria-label="Páginas">{enlaces}</nav>
        {!externo && <div className="drawer-more">
          <Link to="/mi-cuenta#marcas" onClick={cerrar}>Mis marcas <span>›</span></Link>
          <Link to="/mi-cuenta#fuerza" onClick={cerrar}>Fuerza <span>›</span></Link>
        </div>}
      </div>
    </dialog>, document.body)}
    <nav className="ath-dock" aria-label="Accesos rápidos">{enlaces}</nav>
  </div>;
}
