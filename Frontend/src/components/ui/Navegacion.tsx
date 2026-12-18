import { useRef, useState, type MouseEvent } from "react";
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
  const hoja = useRef<HTMLDivElement>(null);
  const movimiento = useRef<Animation | null>(null);
  const cerrando = useRef(false);

  async function cerrar(destino?: string, reemplazar = false) {
    const dialogo = menu.current;
    if (!dialogo?.open || cerrando.current) return;
    cerrando.current = true;
    dialogo.classList.remove("visible");
    const animacion = movimiento.current;
    if (animacion) {
      animacion.reverse();
      try { await animacion.finished; } catch { /* Se desmontó el menú. */ }
    }
    if (!dialogo.isConnected) return;
    dialogo.close();
    animacion?.cancel();
    movimiento.current = null;
    cerrando.current = false;
    if (destino) navegar(destino, { replace: reemplazar });
  }

  function seguir(e: MouseEvent<HTMLAnchorElement>) {
    if (!menu.current?.open || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const { pathname, search, hash } = e.currentTarget;
    void cerrar(pathname + search + hash);
  }
  function mostrar() {
    aviso("");
    const dialogo = menu.current;
    if (!dialogo || !hoja.current || dialogo.open) return;
    dialogo.showModal();
    dialogo.classList.add("visible");
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      movimiento.current = hoja.current.animate(
        [{ transform: "translateX(-100%)" }, { transform: "translateX(0)" }],
        { duration: 280, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "both" },
      );
    }
    if (!usuario) obtenerSesion().then(cambiar).catch(() => aviso("No se pudo cargar el perfil."));
  }
  async function salir() {
    try {
      await cerrarSesion();
      await cerrar("/login", true);
    } catch { aviso("No se pudo cerrar la sesión."); }
  }
  const enlaces = destinos.filter(d => !externo || d.to !== "/panel").map(d =>
    <NavLink key={d.to} to={d.to} onClick={seguir}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d.icono}/></svg>{d.texto}
    </NavLink>);
  return <div className="site-menu">
    <button className="site-toggle" aria-label="Abrir menú" aria-haspopup="dialog" onClick={mostrar}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
    </button>
    {createPortal(<dialog ref={menu} className="ath-drawer" aria-label="Menú principal"
      onCancel={e => { e.preventDefault(); void cerrar(); }}
      onClick={e => { if (e.target === e.currentTarget) cerrar(); }}>
      <div ref={hoja} className="drawer-sheet">
        <div className="drawer-user">
          {cuenta?.deporte?.perfil?.foto ? <img src={cuenta.deporte.perfil.foto} alt=""/> :
            <b>{cuenta ? cuenta.nombre[0] + cuenta.apellido[0] : "A"}</b>}
          <strong>{cuenta ? cuenta.nombre + " " + cuenta.apellido : "Athlex"}</strong>
          <button aria-label="Cerrar menú" onClick={() => void cerrar()}>×</button>
        </div>
        {error && <p role="alert">{error}</p>}
        <nav aria-label="Páginas">{enlaces}</nav>
        {!externo && <div className="drawer-more">
          <Link to="/mi-cuenta#marcas" onClick={seguir}>Mis marcas <span>›</span></Link>
          <Link to="/mi-cuenta#fuerza" onClick={seguir}>Fuerza <span>›</span></Link>
        </div>}
        <footer className="drawer-footer">
          <button type="button" onClick={salir}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5M10 12h11m-5-5 5 5-5 5"/>
            </svg>
            Cerrar sesión
          </button>
        </footer>
      </div>
    </dialog>, document.body)}
    <nav className="ath-dock" aria-label="Accesos rápidos">{enlaces}</nav>
  </div>;
}
