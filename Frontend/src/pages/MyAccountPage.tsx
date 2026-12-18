import { Equipo } from "./Equipo";
import { Navegacion } from "../components/ui/Navegacion";
import { Marcas, Fuerza } from "./Sports";
import { Datos } from "./ProfileEditor";

import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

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
  const { hash } = useLocation();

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
  const [mensaje, informar] = useState("");
  function actualizar(nuevo: UsuarioAutenticado) {
    setUsuario(nuevo);
    informar("Cambios guardados");
    window.setTimeout(() => informar(""), 3500);
  }
  const deporte = usuario?.deporte;
  useEffect(() => {
    if (deporte && hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, Boolean(deporte)]);
  const vinculo = deporte?.vinculo;
  const peso = deporte?.perfil?.peso;

  return (
    <main className="ax-profile">
      <div className="pf-wrap">
        {cargando && <p role="status">Cargando tu perfil…</p>}
        {error && <p role="alert">{error}</p>}
        {usuario && <>
          <header className="pf-head">
            <Navegacion externo={!deporte} usuario={usuario}/>
            <button className="pf-exit" onClick={handleLogout} disabled={cerrando}>{cerrando ? "Saliendo…" : "Cerrar sesión"}</button>
            <div className="pf-person">
            {deporte?.perfil?.foto ? <img src={deporte.perfil.foto} alt="Foto de perfil"/> : <span className="pf-avatar" aria-hidden="true">{usuario.nombre[0]}{usuario.apellido[0]}</span>}
            <div><h1>{usuario.nombre} {usuario.apellido}</h1><span>{usuario.email}</span></div>
            </div>
          </header>
          {deporte ? <>
            {mensaje && <p className="pf-feedback" role="status">{mensaje}</p>}
            <div className="pf-overview">
            <section className="pf-hero">
              <small>{vinculo?.club.nombre ?? "Perfil deportivo"}</small>
              <h2>{especialidadVisible(deporte.perfil?.especialidadPrincipal)}</h2>
              <p>{vinculo ? "Entrená con " + vinculo.entrenador.nombre + " " + vinculo.entrenador.apellido : "Sin entrenador asignado"}</p>
              <Equipo d={deporte} actualizar={actualizar}/>
              <div className="pf-tools">
                <b>{deporte.categoria ?? "Categoría sin definir"} · {deporte.anio}</b>
                <Datos usuario={usuario} actualizar={actualizar}/>
              </div>
            </section>
            <nav className="pf-shortcuts" aria-label="Accesos deportivos">
              <a href="#marcas" onClick={() => setTipo("PB")}>PBs</a>
              <a href="#marcas" onClick={() => setTipo("SB")}>SBs</a>
              <a href="#fuerza">Fuerza</a>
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
            </div>
            <div className="pf-records">
            <Marcas d={deporte} actualizar={actualizar} tipo={tipo} setTipo={setTipo}
              nacimiento={Number(usuario.fechaNacimiento?.slice(0,4) ?? deporte.anio)}/>
            <Fuerza d={deporte} actualizar={actualizar}/>
            </div>
          </> : <div className="pf-guest">
            <section className="pf-hero">
              <small>Mi perfil · Athlex</small>
              <h2>Participante externo</h2>
              <p>{usuario.nombre} {usuario.apellido} · {usuario.email}</p>
              {usuario.fechaNacimiento && <p>Fecha de nacimiento · {new Date(usuario.fechaNacimiento).toLocaleDateString("es-AR", {timeZone:"UTC"})}</p>}
            </section>
            <aside>
              <small>COMPETENCIAS</small>
              <h2>Torneos abiertos</h2>
              <p>Consultá las próximas competencias y sus fechas. La semana de entrenamiento está disponible para atletas institucionales.</p>
              <Link to="/torneos">Ver torneos →</Link>
            </aside>
          </div>}
        </>}
      </div>
    </main>
  );
}
