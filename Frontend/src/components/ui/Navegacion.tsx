import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import "../../styles/navigation.css";

const destinos = [
  { to: "/panel", texto: "Semana", icono: "M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 14h2m4 0h2m-8 3h2" },
  { to: "/torneos", texto: "Torneos", icono: "M7 4h10v6a5 5 0 0 1-10 0z M7 6H3q0 7 5 7m9-7h4q0 7-5 7M12 15v5m-4 1h8" },
  { to: "/mi-cuenta", texto: "Perfil", icono: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21a8 7 0 0 1 16 0" },
];

export function Navegacion({ externo = false }: { externo?: boolean }) {
  const [abierto, abrir] = useState(false);
  const zona = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const ruta = useLocation();
  useEffect(() => { abrir(false); }, [ruta]);
  useEffect(() => {
    if (!abierto) return;
    function cerrar(e: Event) {
      if (!zona.current?.contains(e.target as Node)) abrir(false);
    }
    function tecla(e: KeyboardEvent) {
      if (e.key === "Escape") { abrir(false); boton.current?.focus(); }
    }
    document.addEventListener("pointerdown", cerrar);
    document.addEventListener("focusin", cerrar);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", cerrar);
      document.removeEventListener("focusin", cerrar);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return <div className="site-menu" ref={zona}>
    <button className="site-toggle" aria-label="Menú" aria-expanded={abierto}
      aria-controls="destinos" ref={boton} onClick={() => abrir(!abierto)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={abierto ? "M5 5l14 14M5 19L19 5" : "M3 6h18M3 12h18M3 18h18"}/></svg>
    </button>
    <nav id="destinos" aria-label="Navegación principal" className={abierto ? "is-open" : ""}>
      {destinos.filter(d => !externo || d.to !== "/panel").map(d =>
        <NavLink key={d.to} to={d.to} onClick={() => abrir(false)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d.icono}/></svg>{d.texto}
        </NavLink>)}
    </nav>
  </div>;
}
