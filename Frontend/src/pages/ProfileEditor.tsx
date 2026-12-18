import { Especialidad } from "../components/ui/Especialidad";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { especialidadVisible, guardarPerfil, type UsuarioAutenticado } from "../services/auth.service";

export type Deporte = NonNullable<UsuarioAutenticado["deporte"]>;
export type Guardar = (usuario: UsuarioAutenticado) => void;

export function Editor({ titulo, boton, children, enviar, ocupado = false }: {
  titulo: string; boton: string; children: ReactNode; ocupado?: boolean;
  enviar: (datos: FormData) => Promise<void>;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [error, aviso] = useState("");
  const [guardando, guardar] = useState(false);
  const [abierto, abrir] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (guardando || ocupado) return;
    guardar(true);
    aviso("");
    try {
      await enviar(new FormData(e.currentTarget));
      modal.current?.close();
    } catch (err) {
      aviso(err instanceof Error ? err.message : "No pudimos guardar los datos.");
    } finally { guardar(false); }
  }
  return <>
    <button type="button" onClick={() => {
      aviso(""); abrir(true); modal.current?.showModal();
    }}>{boton}</button>
    <dialog ref={modal} aria-label={titulo} onCancel={e => { if (guardando) e.preventDefault(); }}
      onClose={() => abrir(false)}>
      {abierto && <form onSubmit={submit}>
        <h2>{titulo}</h2>
        {children}
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" disabled={guardando} onClick={() => modal.current?.close()}>Cancelar</button>
          <button disabled={guardando || ocupado}>{guardando ? "Guardando…" : "Guardar"}</button>
        </footer>
      </form>}
    </dialog>
  </>;
}

async function miniatura(archivo: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type) || archivo.size > 5242880) {
    throw new Error("Usá JPG, PNG o WebP de hasta 5 MB.");
  }
  const imagen = await createImageBitmap(archivo);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const lado = Math.min(imagen.width, imagen.height);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, 256, 256);
  imagen.close();
  return canvas.toDataURL("image/jpeg", 0.78);
}

function Foto({ inicial, procesar }: { inicial: string | null; procesar: (v: boolean) => void }) {
  const [foto, cambiar] = useState(inicial);
  const [error, aviso] = useState("");
  const [cargando, esperar] = useState(false);
  const selector = useRef<HTMLInputElement>(null);
  return <div className="pf-photo">
    {foto && <img src={foto} alt="Vista previa" />}
    <input type="hidden" name="foto" value={foto ?? ""} />
    <div className="pf-photo-actions">
      <input hidden ref={selector} type="file" accept="image/jpeg,image/png,image/webp" disabled={cargando} onChange={async e => {
        const archivo = e.target.files?.[0];
        e.target.value = "";
        if (!archivo) return;
        procesar(true); esperar(true); aviso("");
        try { cambiar(await miniatura(archivo)); }
        catch { aviso("Elegí una imagen válida de hasta 5 MB."); }
        finally { procesar(false); esperar(false); }
      }}/>
      <button type="button" disabled={cargando} onClick={() => selector.current?.click()}>
        {cargando ? "Procesando…" : "Elegir foto"}
      </button>
      {foto && <button className="pf-remove" type="button" disabled={cargando}
        onClick={() => { cambiar(null); aviso(""); }}>Quitar foto</button>}
      <small>JPG, PNG o WebP · Hasta 5 MB</small>
    </div>
    {error && <p role="alert">{error}</p>}
  </div>;
}

function Correo({ actual }: { actual: string }) {
  const [correo, cambiar] = useState(actual);
  return <>
    <label>Correo electrónico<input required type="email" name="email" value={correo}
      onChange={e => cambiar(e.target.value)}/></label>
    {correo.trim().toLowerCase() !== actual.toLowerCase() &&
      <label>Confirmá el cambio de correo con tu contraseña actual
        <input required type="password" name="password" autoComplete="current-password"/>
      </label>}
  </>;
}

export function Datos({ usuario, actualizar }: { usuario: UsuarioAutenticado; actualizar: Guardar }) {
  const d = usuario.deporte!;
  const [ocupado, procesar] = useState(false);
  return <Editor titulo="Datos personales" boton="Editar perfil" ocupado={ocupado}
    enviar={async form => {
      actualizar(await guardarPerfil("datos", {
        nombre: form.get("nombre"), apellido: form.get("apellido"), email: form.get("email"), password: form.get("password") || undefined,
        fechaNacimiento: form.get("fechaNacimiento"), especialidadPrincipal: form.get("especialidadPrincipal"), foto: form.get("foto") || null,
        peso: form.get("peso") ? Number(form.get("peso")) : null,
      }));
    }}>
    <Foto inicial={d.perfil?.foto ?? null} procesar={procesar}/>
    <div className="pf-pair">
      <label>Nombre<input required name="nombre" minLength={2} maxLength={80} defaultValue={usuario.nombre}/></label>
      <label>Apellido<input required name="apellido" minLength={2} maxLength={80} defaultValue={usuario.apellido}/></label>
    </div>
    <Correo actual={usuario.email}/>
    <label>📅 Fecha de nacimiento<input required type="date" name="fechaNacimiento" min="1900-01-01" max={d.hoy} defaultValue={usuario.fechaNacimiento?.slice(0,10)}/></label>
    <div className="pf-pair">
      <label>Especialidad<Especialidad inicial={d.perfil?.especialidadPrincipal ? especialidadVisible(d.perfil.especialidadPrincipal) : ""}/></label>
      <label>⚖️ Peso (kg)<input type="number" name="peso" min="0.01" step="0.01" max="9999" defaultValue={d.perfil?.peso ?? ""}/></label>
    </div>
  </Editor>;
}
