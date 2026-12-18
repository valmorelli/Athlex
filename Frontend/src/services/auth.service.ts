const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000")
  .replace(/[/]$/, "").replace(/[/]api$/, "");

export function especialidadVisible(valor?: string | null) {
  const nombre = valor?.trim();
  return /^vallistas?$/i.test(nombre ?? "") ? "Vallas" : nombre || "Sin especialidad";
}

export type UsuarioAutenticado = {
  fechaNacimiento?: string;
  deporte?: {
    equipo: { id: string; clubId: string; club: string; nombre: string; rol: "PRINCIPAL" | "SECUNDARIO" | null }[];
    hoy: string;
    categoria: string | null;
    disciplinas: { id: string; nombre: string; unidadPredeterminada: string }[];
    ejercicios: { id: string; nombre: string; categoria: string }[];
    tests: { ejercicioId: string; fechaTest: string; valor1RM: string }[];
    perfil: { foto: string | null; peso: string | null; especialidadPrincipal: string | null } | null;
    anio: number;
    asistencias: number;
    vinculo: { club: { nombre: string }; entrenador: { nombre: string; apellido: string } } | null;
    marcas: {
      disciplinaId: string; temporadaAnio: number | null; evento: string | null; viento: string | null;
      tipoMarca: "PB" | "SB"; disciplina: { nombre: string };
      unidad: string; valor: string; fechaMarca: string | null;
    }[];
  };
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  tipoParticipante: "INSTITUCIONAL" | "EXTERNO";
};

type RespuestaLogin = {
  mensaje: string;
  usuario: UsuarioAutenticado;
};

type RespuestaUsuario = {
  usuario: UsuarioAutenticado;
};

export async function iniciarSesion(
  email: string,
  password: string
): Promise<RespuestaLogin> {
  const response = await fetch(
    `${API_URL}/api/auth/login`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      credentials: "include",

      body: JSON.stringify({
        email,
        password,
      }),
    }
  );

  const datos = await response.json();

  if (!response.ok) {
    throw new Error(
      datos.mensaje ?? "No se pudo iniciar sesión"
    );
  }

  return datos as RespuestaLogin;
}

export async function obtenerSesion():
  Promise<UsuarioAutenticado | null> {
  const response = await fetch(
    `${API_URL}/api/auth/me`,
    {
      credentials: "include",
    }
  );

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(
      "No se pudo consultar la sesión"
    );
  }

  const datos =
    (await response.json()) as RespuestaUsuario;

  return datos.usuario;
}

export async function cerrarSesion(): Promise<void> {
  const response = await fetch(
    `${API_URL}/api/auth/logout`,
    {
      method: "POST",
      credentials: "include",
    }
  );

  if (!response.ok) {
    throw new Error("No se pudo cerrar sesión");
  }
}

export type Entrenador = {
  id: string;
  club: { nombre: string };
  usuario: { nombre: string; apellido: string };
};

export async function entrenadores(): Promise<Entrenador[]> {
  const res = await fetch(API_URL + "/api/auth/entrenadores");
  if (!res.ok) throw new Error();
  return res.json();
}

export async function registrar(datos: FormData) {
  const res = await fetch(API_URL + "/api/auth/register", { method: "POST", body: datos });
  if (!res.ok) {
    const error = await res.json();
    return error.mensaje || "Revisá los datos del formulario.";
  }
  return null;
}

export type Panel = {
  nombre: string;
  especialidad: string | null;
  entrenador: string | null;
  club: string | null;
  lunes: string;
  hoy: string;
  dias: { fecha: string; contenidoGeneral: string; notaEntrenador: string | null }[];
  registros: { fecha: string; estado: "COMPLETADO" | "NO_REALIZADO" | "SIN_REGISTRAR" }[];
};

export async function obtenerPanel(): Promise<Panel | 401 | 403> {
  const response = await fetch(API_URL + "/api/auth/panel", { credentials: "include" });
  if (response.status === 401 || response.status === 403) return response.status;
  if (!response.ok) throw new Error("No se pudo cargar la semana");
  return response.json();
}

export async function guardarPerfil(seccion: "entrenadores" | "datos" | "marcas" | "fuerza", datos: object) {
  const respuesta = await fetch(API_URL + "/api/perfil/" + seccion, {
    method: seccion === "datos" ? "PUT" : "POST",
    credentials: "include", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
  if (respuesta.status === 401) throw new Error("Tu sesión venció. Volvé a ingresar.");
  if (!respuesta.ok) {
    const detalle = await respuesta.json().catch(() => null);
    throw new Error(detalle?.mensaje ?? "No se pudo guardar. Revisá los datos.");
  }
  const usuario = await obtenerSesion();
  if (!usuario) throw new Error("Volvé a iniciar sesión.");
  return usuario;
}

export type Calendario = {
  externo: boolean;
  torneos: { id: string; nombre: string; inicio: string; club: { nombre: string } }[];
};

export async function obtenerTorneos(): Promise<Calendario | null> {
  const res = await fetch(API_URL + "/api/torneos", { credentials: "include" });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error("No se pudieron consultar los torneos");
  return res.json();
}
