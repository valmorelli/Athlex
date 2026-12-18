import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navegacion } from "../components/ui/Navegacion";
import { obtenerTorneos, type Calendario } from "../services/auth.service";
import "../styles/panel.css";

export function TorneosPage() {
  const [datos, cambiar] = useState<Calendario>();
  const [error, fallo] = useState(false);
  const navegar = useNavigate();
  useEffect(() => {
    let activo = true;
    obtenerTorneos().then(r => {
      if (!activo) return;
      if (!r) navegar("/login", { replace: true });
      else cambiar(r);
    }).catch(() => { if (activo) fallo(true); });
    return () => { activo = false; };
  }, [navegar]);
  return <main className="ath-panel"><div className="ath-wrap">
    <header><b>ATHLEX</b><Navegacion externo={datos?.externo ?? true}/></header>
    <section className="ath-intro">
      <small>Calendario de competencias</small><h1>Torneos</h1>
      {error ? <p role="alert">No pudimos consultar los torneos.</p> : !datos ? <p>Cargando…</p>
        : !datos.torneos.length ? <p>Por ahora no hay torneos abiertos.</p>
        : datos.torneos.map(t => <article key={t.id}>
          <h2>{t.nombre}</h2>
          <p>{t.club.nombre} · {new Date(t.inicio).toLocaleDateString("es-AR", {
            dateStyle: "long", timeZone: "America/Argentina/Buenos_Aires",
          })}</p>
        </article>)}
    </section>
  </div></main>;
}
