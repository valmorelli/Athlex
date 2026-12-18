import { Navegacion } from "../components/ui/Navegacion";
import { especialidadVisible } from "../services/auth.service";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { obtenerPanel, type Panel } from "../services/auth.service";
import "../styles/panel.css";

const fecha = (dia: Date, opciones: Intl.DateTimeFormatOptions) =>
  dia.toLocaleDateString("es-AR", { ...opciones, timeZone: "UTC" });

export function AthletePage() {
  const navigate = useNavigate();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [seleccion, elegir] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let activo = true;
    async function cargar() {
      try {
        const datos = await obtenerPanel();
        if (!activo) return;
        if (datos === 401) return navigate("/login", { replace: true });
        if (datos === 403) return navigate("/mi-cuenta", { replace: true });
        setPanel(datos);
        setError(false);
      } catch {
        if (activo) setError(true);
      }
    }
    void cargar();
    window.addEventListener("focus", cargar);
    return () => { activo = false; window.removeEventListener("focus", cargar); };
  }, [navigate]);

  if (error) return <main className="ath-panel" role="alert">No se pudo cargar tu semana. <button onClick={() => location.reload()}>Reintentar</button></main>;
  if (!panel) return <main className="ath-panel" role="status">Cargando tu semana…</main>;

  const semana = Array.from({ length: 6 }, (_, i) => {
    const dia = new Date(panel.lunes);
    dia.setUTCDate(dia.getUTCDate() + i);
    return dia;
  });
  const dia = semana.find(d => d.toISOString().startsWith(seleccion || panel.hoy)) ?? semana[5];
  const clave = dia.toISOString().slice(0, 10);
  const plan = panel.dias.find(d => d.fecha.startsWith(clave));
  const registro = panel.registros.find(d => d.fecha.startsWith(clave));
  const completos = panel.registros.filter(d => d.estado === "COMPLETADO").length;
  const rango = semana.map(d => fecha(d, { day: "numeric", month: "short" }));

  return <main className="ath-panel">
    <div className="ath-wrap">
      <header><b>ATHLEX</b><Navegacion/></header>
      <section className="ath-intro">
        <small>{panel.club ?? "Atletismo"}</small>
        <h1>¡Hola, {panel.nombre}!</h1>
        <p>{especialidadVisible(panel.especialidad)} · {panel.entrenador ?  "Entrená con " + panel.entrenador : "Sin entrenador asignado"}</p>
      </section>
      <div className="ath-range"><h2>Mi semana</h2><span>{rango[0]} – {rango[5]}</span></div>
      <div className="ath-days" role="group" aria-label="Día de entrenamiento">
        {semana.map(d => {
          const iso = d.toISOString().slice(0, 10);
          const hoy = iso === panel.hoy;
          return <button key={iso} aria-pressed={clave === iso} aria-current={hoy ? "date" : undefined}
            onClick={() => elegir(iso)}>
            {hoy ? "Hoy" : fecha(d, { weekday: "short" })}<strong>{d.getUTCDate()}</strong>
          </button>;
        })}
      </div>
      <div className="ath-grid">
        <article aria-live="polite">
          <small>{fecha(dia, { weekday: "long", day: "numeric", month: "long" })}</small>
          <h2>{plan ? "Entrenamiento" : !panel.entrenador ? "Falta asignar tu entrenador" : "Sin plan publicado"}</h2>
          <p>{plan?.contenidoGeneral ?? (panel.entrenador
            ? "Cuando tu entrenador publique el trabajo de este día, vas a verlo acá."
            : "Pedile a tu club que vincule tu cuenta con un entrenador.")}</p>
          {plan?.notaEntrenador && <blockquote>{plan.notaEntrenador}</blockquote>}
          {registro && <strong>{{ COMPLETADO: "Completado", NO_REALIZADO: "No realizado", SIN_REGISTRAR: "Sin registrar" }[registro.estado]}</strong>}
        </article>
        <aside>
          <small>Actividad semanal</small>
          <h2>{completos} {completos === 1 ? "día completado" : "días completados"}</h2>
          <p>{panel.dias.length} {panel.dias.length === 1 ? "día planificado" : "días planificados"}</p>
          {new Date(panel.hoy).getUTCDay() !== 0 && (
            <Link to="/panel" onClick={() => elegir(panel.hoy)}>Volver a hoy →</Link>
          )}
        </aside>
      </div>
    </div>
  </main>;
}
