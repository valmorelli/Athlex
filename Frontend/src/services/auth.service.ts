const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000")
  .replace(/[/]$/, "").replace(/[/]api$/, "");

export type UsuarioAutenticado = {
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
