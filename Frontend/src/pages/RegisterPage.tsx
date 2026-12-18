import { Especialidad } from "../components/ui/Especialidad";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthBackground } from "../components/ui/AuthBackground";
import { entrenadores, registrar, type Entrenador } from "../services/auth.service";
import "../styles/auth.css";
import "../styles/register.css";

export function RegisterPage() {
  const [paso, setPaso] = useState(1);
  const [tipo, setTipo] = useState("");
  const institucional = tipo === "INSTITUCIONAL";
  const [lista, setLista] = useState<Entrenador[]>([]);
  const [estado, setEstado] = useState("cargando");
  const [intento, setIntento] = useState(0);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let activo = true;
    setEstado("cargando");
    entrenadores().then(datos => {
      if (!activo) return;
      setLista(datos);
      setEstado("listo");
    }).catch(() => { if (activo) setEstado("error"); });
    return () => { activo = false; };
  }, [intento]);

  const disponible = estado === "listo" && lista.length > 0;

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enviando) return;
    setError("");
    if (paso === 1) {
      setPaso(2);
      return;
    }
    const datos = new FormData(event.currentTarget);
    const archivo = datos.get("aptoMedico");
    if (!(archivo instanceof File) || archivo.size > 5 * 1024 * 1024) {
      setError("Elegí un archivo de hasta 5 MB.");
      return;
    }
    setEnviando(true);
    try {
      const mensaje = await registrar(datos);
      if (mensaje) setError(mensaje);
      else setPaso(3);
    } catch {
      setError("No pudimos confirmar el registro. Revisá la conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="auth-page registration">
      <AuthBackground />
      <div className="auth-content">
        <section className="auth-main">
          <div className="auth-heading" aria-live="polite">
            <span className="auth-eyebrow">ATHLEX {paso < 3 && " · PASO " + paso + " DE 2"}</span>
            <h1>{paso === 1 ? "Creá tu cuenta" : paso === 2 ? (institucional ? "Tu club y entrenador" : "Atleta externo") : "¡Cuenta creada!"}</h1>
            <div className="auth-title-line" />
            {paso === 3 && <p>Ya podés ingresar con tu correo y contraseña.</p>}
          </div>
          {paso < 3 && <form className="auth-form" onSubmit={enviar}>
            <fieldset hidden={paso !== 1}>
              <div className="reg-types" role="radiogroup" aria-label="Tipo de atleta">
                <label>
                  <input type="radio" required name="tipoParticipante" value="INSTITUCIONAL"
                    checked={institucional} onChange={e => setTipo(e.target.value)} />
                  <span>Atleta de la institución<small>Entrenamientos y torneos</small></span>
                </label>
                <label>
                  <input type="radio" required name="tipoParticipante" value="EXTERNO"
                    checked={tipo === "EXTERNO"} onChange={e => setTipo(e.target.value)} />
                  <span>Atleta externo<small>Perfil y torneos</small></span>
                </label>
              </div>
              <div className="names">
                <label>Nombre<input name="nombre" autoComplete="given-name" minLength={2} maxLength={80} pattern=".*\S.*\S.*" required /></label>
                <label>Apellido<input name="apellido" autoComplete="family-name" minLength={2} maxLength={80} pattern=".*\S.*\S.*" required /></label>
              </div>
              <label>Fecha de nacimiento<input type="date" name="fechaNacimiento" max={new Date().toISOString().slice(0, 10)} required /></label>
              <label>Correo electrónico<input name="email" type="email" autoComplete="email" required /></label>
              <label>Contraseña (8 a 64 caracteres)<input name="password" type="password" minLength={8} maxLength={64} autoComplete="new-password" required /></label>
            </fieldset>
            <fieldset hidden={paso !== 2} disabled={paso !== 2}>
              {institucional && <>
                {disponible ? <label>Entrenador principal y club
                  <select name="membresiaEntrenadorId" required defaultValue="">
                    <option value="" disabled>Elegí tu entrenador</option>
                    {lista.map(e => <option key={e.id} value={e.id}>{e.usuario.apellido}, {e.usuario.nombre} · {e.club.nombre}</option>)}
                  </select>
                </label> : <p role="status">{estado === "cargando" ? "Buscando entrenadores…" : estado === "error" ? "No se pudo cargar la lista." : "Todavía no hay entrenadores habilitados. Consultá con tu club."}</p>}
                <button type="button" disabled={estado === "cargando"} onClick={() => setIntento(i => i + 1)}>Actualizar lista</button>
                <label>Especialidad (opcional)<Especialidad /></label>
              </>}
              <label>Apto médico · PDF, JPG o PNG de hasta 5 MB
                <input type="file" name="aptoMedico" accept="application/pdf,image/jpeg,image/png" required />
              </label>
            </fieldset>
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button className="auth-submit" disabled={enviando || (paso === 2 && institucional && !disponible)}>
              {paso === 1 ? "Continuar" : enviando ? "Creando cuenta…" : "Crear cuenta"}
            </button>
            {paso === 2 && <button type="button" disabled={enviando} onClick={() => { setPaso(1); setError(""); }}>Volver a mis datos</button>}
          </form>}
          <p className="auth-footer"><Link to="/login">Iniciar sesión</Link></p>
        </section>
      </div>
    </main>
  );
}
