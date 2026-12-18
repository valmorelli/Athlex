import { useState } from "react";
import { guardarPerfil } from "../services/auth.service";
import { Editor, type Deporte, type Guardar } from "./ProfileEditor";

function Seleccion({ equipo }: { equipo: Deporte["equipo"] }) {
  const [id, elegir] = useState(equipo.find(e => e.rol === "PRINCIPAL")?.id ?? "");
  const principal = equipo.find(e => e.id === id);
  const opciones = equipo.filter(e => e.clubId === principal?.clubId && e.id !== id);
  return <>
    <label>Entrenador principal
      <select name="principal" required value={id} onChange={e => elegir(e.target.value)}>
        <option disabled value="">Elegí tu entrenador</option>
        {equipo.map(e => <option key={e.id} value={e.id}>{e.nombre} · {e.club}</option>)}
      </select>
    </label>
    <p>Al guardar, tu semana mostrará el plan del entrenador principal elegido.</p>
    {principal && <fieldset className="pf-coaches">
      <legend>Secundarios (opcional)</legend>
      {opciones.map(e => <label key={e.id}>
        <input type="checkbox" name="secundarios" value={e.id} defaultChecked={e.rol === "SECUNDARIO"}/>
        {e.nombre}
      </label>)}
      <p>{opciones.length ? "Los secundarios pueden consultar tus métricas. Solo el principal gestiona tu plan." :
        "No hay otros entrenadores habilitados en este club."}</p>
    </fieldset>}
  </>;
}

export function Equipo({ d, actualizar }: { d: Deporte; actualizar: Guardar }) {
  const secundarios = d.equipo.filter(e => e.rol === "SECUNDARIO");
  return <div className="pf-team">
    {secundarios.length > 0 && <p>Apoyo · {secundarios.map(e => e.nombre).join(", ")}</p>}
    {d.equipo.length ? <Editor titulo="Mis entrenadores" boton="Mis entrenadores"
      enviar={async form => actualizar(await guardarPerfil("entrenadores", {
        principal: form.get("principal"), secundarios: form.getAll("secundarios"),
      }))}>
      <Seleccion equipo={d.equipo}/>
    </Editor> : <p>No hay entrenadores disponibles. Consultá con tu club.</p>}
  </div>;
}
