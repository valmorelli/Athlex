import { useState } from "react";
import { guardarPerfil } from "../services/auth.service";
import { Editor, type Deporte, type Guardar } from "./ProfileEditor";

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-AR", { timeZone: "UTC" });
const resultado = (valor: string, unidad: string) => Number(valor).toLocaleString("es-AR", {
  minimumFractionDigits: unidad === "s" ? 2 : 0, maximumFractionDigits: 3, useGrouping: false,
});
const decimal = (valor: string) => valor.replace(".", ",");

function CamposMarca({ d, tipo, anio, inicio }: {
  d: Deporte; tipo: "PB" | "SB"; anio: number; inicio: string;
}) {
  const [id, elegir] = useState(inicio);
  const anterior = d.marcas.find(m => m.disciplinaId === id && m.tipoMarca === tipo &&
    (tipo === "PB" || m.temporadaAnio === anio));
  const unidad = d.disciplinas.find(p => p.id === id)?.unidadPredeterminada;
  return <>
    <label>🏁 Prueba<select required name="disciplinaId" value={id} onChange={e => elegir(e.target.value)}>
      <option value="">Elegí una prueba</option>
      {d.disciplinas.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
    </select></label>
    <div className="pf-fields" key={id}>
      {anterior && <p>Al guardar vas a actualizar tu {tipo} de {resultado(anterior.valor, anterior.unidad)} {anterior.unidad}.</p>}
      <label>{unidad === "m" ? "📏" : "⏱️"} Marca {unidad === "s" ? "en segundos" : unidad === "m" ? "en metros" : unidad}
        <input required type="number" name="valor" step={unidad === "s" ? "0.01" : "0.001"} min={unidad === "s" ? "0.01" : "0.001"} max="99999999" defaultValue={anterior?.valor}/>
      </label>
      <label>📅 Fecha de la marca<input required name="fechaMarca" type="date"
        min={tipo === "SB" ? anio + "-01-01" : "1900-01-01"}
        max={tipo === "SB" && anio < d.anio ? anio + "-12-31" : d.hoy}
        defaultValue={anterior?.fechaMarca?.slice(0,10) ?? (tipo === "PB" || anio === d.anio ? d.hoy : "")}/></label>
      <label>🏆 Evento (opcional)<input name="evento" maxLength={120} defaultValue={anterior?.evento ?? ""}/></label>
      <label>💨 Viento en m/s (si corresponde)<input type="number" name="viento" step="0.01" min="-99" max="99" defaultValue={anterior?.viento ?? ""}/></label>
    </div>
  </>;
}

export function Marcas({ d, actualizar, tipo, setTipo, nacimiento }: {
  d: Deporte; actualizar: Guardar; tipo: "PB" | "SB"; setTipo: (tipo: "PB" | "SB") => void; nacimiento: number;
}) {
  const [anio, temporada] = useState(d.anio);
  const marcas = d.marcas.filter(m => m.tipoMarca === tipo && (tipo === "PB" || m.temporadaAnio === anio));
  function editor(id = "") {
    return <Editor boton={id ? "Editar" : "+ Cargar " + tipo} titulo={tipo === "PB" ? "Mejor marca personal" : "Mejor marca de " + anio}
      enviar={async f => actualizar(await guardarPerfil("marcas", {
        tipoMarca: tipo, disciplinaId: f.get("disciplinaId"), valor: Number(f.get("valor")),
        evento: f.get("evento"), fechaMarca: f.get("fechaMarca"),
        viento: f.get("viento") ? Number(f.get("viento")) : null,
      }))}>
      <CamposMarca d={d} tipo={tipo} anio={anio} inicio={id}/>
    </Editor>;
  }
  return <section id="marcas">
    <div className="pf-tabs">
      <h2>Mis marcas</h2>
      {(["PB", "SB"] as const).map(t => <button key={t} aria-pressed={tipo === t} onClick={() => setTipo(t)}>{t}</button>)}
    </div>
    <p>{tipo === "PB" ? "Mejores marcas personales" : "Mejores marcas por temporada"} · Autodeclaradas</p>
    <div className="pf-tools pf-season">
      {editor()}
      {tipo === "SB" && <label>Temporada<select value={anio} onChange={e => temporada(Number(e.target.value))}>
        {Array.from({length: Math.max(1,d.anio - nacimiento + 1)}, (_,i) =>
          <option key={i}>{d.anio - i}</option>)}
      </select></label>}
    </div>
    <div aria-live="polite">
      {!marcas.length && <p className="pf-empty">Todavía no registraste {tipo === "PB" ? "marcas personales" : "marcas en " + anio}.</p>}
      {marcas.map(m => <div className="pf-row" key={m.disciplinaId}>
        <div>{m.disciplina.nombre}
          <span>{[m.fechaMarca && fecha(m.fechaMarca), m.evento, m.viento !== null && decimal(m.viento) + " m/s"].filter(Boolean).join(" · ")}</span>
        </div>
        <strong>{resultado(m.valor, m.unidad)} {m.unidad}</strong>{editor(m.disciplinaId)}
      </div>)}
    </div>
  </section>;
}

export function Fuerza({ d, actualizar }: { d: Deporte; actualizar: Guardar }) {
  const [porcentajes, ajustar] = useState<Record<string, string>>({});
  const ultimos = d.ejercicios.filter(e => d.tests.some(t => t.ejercicioId === e.id));
  const [ejercicio, seleccionar] = useState("");
  const [dia, cambiarDia] = useState(d.hoy);
  const previo = d.tests.find(t => t.ejercicioId === ejercicio && t.fechaTest.slice(0,10) === dia);
  return <section id="fuerza">
    <div className="pf-tools">
      <h2>Fuerza · 1RM</h2>
      <Editor titulo="Test de fuerza" boton="+ Registrar test" enviar={async f => {
        actualizar(await guardarPerfil("fuerza", { ejercicioId: ejercicio, fechaTest: dia, valor1RM: Number(f.get("kg")) }));
        seleccionar(""); cambiarDia(d.hoy);
      }}>
        <label>💪 Ejercicio<select required value={ejercicio} onChange={e => seleccionar(e.target.value)}>
          <option value="">Elegí un ejercicio</option>
          {d.ejercicios.map(e => <option key={e.id} value={e.id}>{e.nombre} · {e.categoria}</option>)}
        </select></label>
        <label>📅 Fecha del test<input type="date" required min="1900-01-01" max={d.hoy} value={dia} onChange={e => cambiarDia(e.target.value)}/></label>
        <label>🏋️ Máximo para una repetición (kg)<input key={ejercicio + dia} required type="number" name="kg"
          min="0.01" max="9999" step="0.01" defaultValue={previo?.valor1RM}/></label>
        {previo && <p>Ya hay un test de este ejercicio en esa fecha. Al guardar se actualizará el valor.</p>}
      </Editor>
    </div>
    <p>Tu 1RM es el peso máximo registrado para una repetición de cada ejercicio.</p>
    {!ultimos.length ? <p className="pf-empty">Registrá tu primer test para calcular cargas.</p> : <>
      {ultimos.map(e => {
        const tests = d.tests.filter(t => t.ejercicioId === e.id);
        const ultimo = tests[0];
        const porcentaje = porcentajes[e.id] ?? "80";
        const carga = Number(porcentaje);
        return <div key={e.id} className="pf-lift">
          <details>
            <summary>{e.nombre} · {decimal(ultimo.valor1RM)} kg</summary>
            {tests.map(t => <p key={t.fechaTest}>{fecha(t.fechaTest)} · {decimal(t.valor1RM)} kg</p>)}
          </details>
          <label><input aria-label={"Porcentaje de " + e.nombre} type="number" min="1" max="100"
            step="any" value={porcentaje} onChange={ev => {
              const valor = ev.target.value;
              ajustar(actual => ({ ...actual, [e.id]: valor }));
            }}/> %</label>
          <output>{carga >= 1 && carga <= 100
            ? (Number(ultimo.valor1RM) * carga / 100).toLocaleString("es-AR", { maximumFractionDigits: 2 }) + " kg"
            : "Usá 1 a 100%"}</output>
        </div>;
      })}
    </>}
  </section>;
}
