
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  obtenerSesion,
  cerrarSesion,
} from "../services/auth.service";

import type {
  UsuarioAutenticado,
} from "../services/auth.service";

import { especialidadVisible } from "../services/auth.service";

import "../styles/profile.css";

export function MyAccountPage() {
  const navigate = useNavigate();

  const [usuario, setUsuario] =
    useState<UsuarioAutenticado | null>(null);

  const [cargando, setCargando] = useState(true);
  const [cerrando, setCerrando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;

    async function comprobarSesion() {
      try {
        const datos = await obtenerSesion();

        if (!activo) return;

        if (!datos) {
          navigate("/login", { replace: true });
          return;
        }

        setUsuario(datos);
      } catch {
        if (activo) {
          setError(
            "No pudimos verificar tu sesión."
          );
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    void comprobarSesion();

    return () => {
      activo = false;
    };
  }, [navigate]);

  async function handleLogout() {
    setError("");
    setCerrando(true);

    try {
      await cerrarSesion();
      navigate("/login", { replace: true });
    } catch {
      setError(
        "No se pudo cerrar la sesión. Intentá nuevamente."
      );
      setCerrando(false);
    }
  }

  const [tipo, setTipo] = useState<"PB" | "SB">("PB");
  const deporte = usuario?.deporte;
  const vinculo = deporte?.vinculo;
  const marcas = deporte?.marcas.filter(m => m.tipoMarca === tipo) ?? [];
  const peso = deporte?.perfil?.peso;

  return (
    <main className="ax-profile">
      <div className="pf-wrap">
        {cargando && <p role="status">Cargando tu perfil…</p>}
        {error && <p role="alert">{error}</p>}
        {usuario && <>
          <header>
            <span className="pf-avatar" aria-hidden="true">{usuario.nombre[0]}{usuario.apellido[0]}</span>
            <div><h1>{usuario.nombre} {usuario.apellido}</h1><span>{usuario.email}</span></div>
            <button onClick={handleLogout} disabled={cerrando}>{cerrando ? "Saliendo…" : "Cerrar sesión"}</button>
          </header>
          {deporte ? <>
            <section className="pf-hero">
              <small>{vinculo?.club.nombre ?? "Perfil deportivo"}</small>
              <h2>{especialidadVisible(deporte.perfil?.especialidadPrincipal)}</h2>
              <p>{vinculo ? "Entrená con " + vinculo.entrenador.nombre + " " + vinculo.entrenador.apellido : "Sin entrenador asignado"}</p>
            </section>
            <nav aria-label="Accesos deportivos">
              <Link to="/panel">← Mi semana</Link>
              <a href="#marcas" onClick={() => setTipo("PB")}>Mis PB</a>
              <a href="#marcas" onClick={() => setTipo("SB")}>Mis SB</a>
            </nav>
            <div className="pf-stats">
              <section>
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 10h18M9 15l2 2 4-4"/></svg>
                <small>Asistencias · {deporte.anio}</small>
                <strong>{deporte.asistencias}</strong>
                <span>{deporte.asistencias === 1 ? "Entrenamiento completado" : "Entrenamientos completados"}</span>
              </section>
              <section>
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M6 9q6-6 12 0l-3 4H9zM12 13l2-4"/></svg>
                <small>Peso corporal</small>
                <strong>{peso ? Number(peso).toLocaleString("es-AR") + " kg" : "—"}</strong>
                <span>{peso ? "Último valor registrado" : "Sin registrar"}</span>
              </section>
            </div>
            <section id="marcas">
              <div className="pf-tabs">
                <h2>Mis marcas</h2>
                {(["PB", "SB"] as const).map(t => <button key={t} aria-pressed={tipo === t} onClick={() => setTipo(t)}>{t}</button>)}
              </div>
              <p>{tipo === "PB" ? "Mejores marcas personales" : "Mejores marcas de la temporada " + deporte.anio}</p>
              <div aria-live="polite">
                {marcas.length === 0 && <p className="pf-empty">Todavía no registraste marcas {tipo === "PB" ? "personales" : "esta temporada"}.</p>}
                {marcas.map(m => <div className="pf-row" key={m.disciplina.nombre}>
                  <div>{m.disciplina.nombre}
                    {m.fechaMarca && <span>{new Date(m.fechaMarca).toLocaleDateString("es-AR", { timeZone: "UTC" })}</span>}
                  </div>
                  <strong>{m.valor.replace(".", ",")} {m.unidad}</strong>
                </div>)}
              </div>
            </section>
          </> : <p>Participante externo</p>}
        </>}
      </div>
    </main>
  );
}
