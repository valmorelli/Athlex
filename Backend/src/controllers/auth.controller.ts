import { equipoAtleta } from "../services/equipo.service.js";

import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodError } from "zod";
import { prisma } from "../prisma.js";
import { loginSchema } from "../validators/auth.schema.js";
import { verificarCredenciales } from "../services/auth.service.js";
import {
  COOKIE_SESION,
  obtenerClaveJWT,
} from "../middlewares/auth.middleware.js";

const DURACION_SESION = 2 * 60 * 60 * 1000;

const opcionesCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export async function login(
  req: Request,
  res: Response
) {
  try {
    const datos = loginSchema.parse(req.body);

    const usuario = await verificarCredenciales(datos);

    if (!usuario) {
      res.status(401).json({
        mensaje: "Correo o contraseña incorrectos",
      });
      return;
    }

    const token = jwt.sign(
      {},
      obtenerClaveJWT(),
      {
        subject: usuario.id,
        expiresIn: "2h",
        algorithm: "HS256",
      }
    );

    res.cookie(COOKIE_SESION, token, {
      ...opcionesCookie,
      maxAge: DURACION_SESION,
    });

    res.json({
      mensaje: "Sesión iniciada correctamente",
      usuario,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({
        mensaje: "Datos de inicio de sesión inválidos",
        errores: error.issues.map((issue) => ({
          campo: issue.path.join("."),
          mensaje: issue.message,
        })),
      });
      return;
    }

    console.error("Error en login:", error);

    res.status(500).json({
      mensaje: "Error interno del servidor",
    });
  }
}

export async function obtenerMiUsuario(
  res: Response
) {
  try {
    const usuarioId = res.locals.usuarioId as string;

    const usuario = await prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        tipoParticipante: true,
        estadoCuenta: true,
        fechaNacimiento: true,
      },
    });

    if (!usuario) {
      res.status(404).json({
        mensaje: "Usuario no encontrado",
      });
      return;
    }

    if (usuario.tipoParticipante !== "INSTITUCIONAL") {
      res.json({ usuario });
      return;
    }

    const hoy = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "America/Argentina/Buenos_Aires",
    }).format(new Date());
    const anio = Number(hoy.slice(0, 4));
    const [perfil, marcas, asistencias, vinculo, categorias, disciplinas, ejercicios, tests, equipo] = await Promise.all([
      prisma.perfilAtleta.findUnique({
        where: { usuarioId },
        select: { foto: true, peso: true, especialidadPrincipal: true },
      }),
      prisma.marcaDeportivaActual.findMany({
        where: { atletaId: usuarioId },
        select: {
          tipoMarca: true, temporadaAnio: true, disciplinaId: true, evento: true, viento: true, disciplina: { select: { nombre: true } },
          valor: true, unidad: true, fechaMarca: true,
        },
        orderBy: { disciplina: { nombre: "asc" } },
      }),
      prisma.registroDiario.count({
        where: {
          atletaId: usuarioId, estado: "COMPLETADO",
          fecha: { gte: new Date(anio + "-01-01"), lte: new Date(hoy) },
        },
      }),
      prisma.asignacionEntrenador.findFirst({
        where: { atletaId: usuarioId, tipo: "PRINCIPAL", hasta: null,
          desde: { lte: new Date() }, club: { estado: "ACTIVO" }, entrenador: { estadoCuenta: "ACTIVA" } },
        orderBy: { desde: "desc" },
        select: { club: { select: { nombre: true } },
          entrenador: { select: { nombre: true, apellido: true } } },
      }),
      prisma.categoria.findMany({ orderBy: { edadMin: "desc" } }),
      prisma.disciplina.findMany({ select: { id: true, nombre: true, unidadPredeterminada: true }, orderBy: { nombre: "asc" } }),
      prisma.ejercicio.findMany({ select: { id: true, nombre: true, categoria: true }, orderBy: { nombre: "asc" } }),
      prisma.testFuerza.findMany({
        where: { atletaId: usuarioId },
        select: { ejercicioId: true, fechaTest: true, valor1RM: true },
        orderBy: { fechaTest: "desc" },
      }),
      equipoAtleta(prisma, usuarioId),
    ]);
    const edad = anio - usuario.fechaNacimiento.getUTCFullYear();
    const categoria = categorias.find(c => edad >= c.edadMin && (c.edadMax === null || edad <= c.edadMax));
    res.set("Cache-Control", "no-store");
    res.json({ usuario: { ...usuario, deporte: {
      equipo: equipo.lista, hoy, categoria: categoria?.nombre ?? null, disciplinas, ejercicios, tests,
      perfil, marcas, asistencias, anio, vinculo,
    } } });
  } catch (error) {
    console.error("Error al consultar usuario:", error);

    res.status(500).json({
      mensaje: "Error interno del servidor",
    });
  }
}

export function logout(
  _req: Request,
  res: Response
) {
  res.clearCookie(COOKIE_SESION, opcionesCookie);

  res.json({
    mensaje: "Sesión cerrada correctamente",
  });
}
