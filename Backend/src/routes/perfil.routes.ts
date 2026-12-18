import { asignarEquipo } from "../services/equipo.service.js";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { autenticar } from "../middlewares/auth.middleware.js";
import { semanaLocal } from "../controllers/panel.controller.js";

export const perfilRouter = Router();

const nombre = z.string().trim().min(2).max(80);
const fecha = z.iso.date().refine(d => d >= "1900-01-01" && d <= semanaLocal(new Date()).hoy,
  "Revisá la fecha. No puede ser futura.");
const kilos = z.number().positive().max(9999).multipleOf(0.01);
const datos = z.object({
  nombre, apellido: nombre, email: z.email().toLowerCase(),
  password: z.string().max(64).optional(), fechaNacimiento: fecha,
  especialidadPrincipal: z.string().trim().max(100),
  peso: kilos.nullable(),
  foto: z.string().max(85000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/).nullable(),
});
const marca = z.object({
  disciplinaId: z.uuid(), tipoMarca: z.enum(["PB", "SB"]),
  fechaMarca: fecha, valor: z.number().positive().max(99999999).multipleOf(0.001),
  evento: z.string().trim().max(120), viento: z.number().min(-99).max(99).multipleOf(0.01).nullable(),
});
const fuerza = z.object({
  ejercicioId: z.uuid(), fechaTest: fecha, valor1RM: kilos,
});

perfilRouter.use(autenticar, async (req, res, next) => {
  if (!req.is("application/json")) return res.sendStatus(415);
  const usuario = await prisma.usuario.findFirst({
    where: { id: res.locals.usuarioId, tipoParticipante: "INSTITUCIONAL", perfilAtleta: { isNot: null } },
    select: { id: true, email: true, hashClave: true, fechaNacimiento: true },
  });
  if (!usuario) return res.sendStatus(403);
  res.locals.atleta = usuario;
  next();
});

perfilRouter.post("/entrenadores", async (req, res) => {
  const datos = z.object({ principal: z.uuid(), secundarios: z.array(z.uuid()) }).parse(req.body);
  const ok = await prisma.$transaction(tx => asignarEquipo(tx, res.locals.usuarioId,
    [datos.principal, ...datos.secundarios]), { isolationLevel: "Serializable" });
  if (!ok) return res.status(400).json({ mensaje: "Revisá los entrenadores. Deben estar habilitados, ser distintos y pertenecer al mismo club." });
  res.sendStatus(204);
});

perfilRouter.put("/datos", async (req, res) => {
  const atleta = res.locals.atleta;
  const d = datos.parse(req.body);
  if (d.email !== atleta.email && (!d.password || !await bcrypt.compare(d.password, atleta.hashClave))) {
    return res.status(400).json({ mensaje: "Confirmá tu contraseña actual para cambiar el correo." });
  }
  await prisma.usuario.update({
    where: { id: atleta.id },
    data: {
      nombre: d.nombre, apellido: d.apellido, email: d.email, fechaNacimiento: new Date(d.fechaNacimiento),
      perfilAtleta: { update: {
        foto: d.foto, peso: d.peso, especialidadPrincipal: d.especialidadPrincipal || null,
      } },
    },
  });
  res.sendStatus(204);
});

perfilRouter.post("/marcas", async (req, res) => {
  const atletaId = res.locals.usuarioId;
  const d = marca.parse(req.body);
  const temporadaAnio = d.tipoMarca === "PB" ? null : Number(d.fechaMarca.slice(0, 4));
  const disciplina = await prisma.disciplina.findUnique({ where: { id: d.disciplinaId } });
  if (!disciplina || new Date(d.fechaMarca) < res.locals.atleta.fechaNacimiento) {
    return res.status(400).json({ mensaje: "Revisá la prueba y la fecha de la marca." });
  }
  const clave = { atletaId, disciplinaId: d.disciplinaId, tipoMarca: d.tipoMarca, temporadaAnio };
  const anterior = await prisma.marcaDeportivaActual.findFirst({ where: clave });
  const valores = {
    valor: d.valor, unidad: disciplina.unidadPredeterminada, fechaMarca: new Date(d.fechaMarca),
    viento: d.viento, evento: d.evento || null,
  };
  if (anterior) {
    await prisma.marcaDeportivaActual.update({ where: { id: anterior.id, atletaId }, data: valores });
  } else {
    await prisma.marcaDeportivaActual.create({ data: { ...clave, ...valores } });
  }
  res.sendStatus(204);
});

perfilRouter.post("/fuerza", async (req, res) => {
  const atletaId = res.locals.usuarioId;
  const d = fuerza.parse(req.body);
  const fechaTest = new Date(d.fechaTest);
  if (fechaTest < res.locals.atleta.fechaNacimiento) {
    return res.status(400).json({ mensaje: "El test es anterior al nacimiento." });
  }
  const clave = { atletaId, ejercicioId: d.ejercicioId, fechaTest };
  await prisma.$transaction(async tx => {
    const previo = await tx.testFuerza.findFirst({ where: clave });
    if (previo) {
      await tx.testFuerza.update({ where: { id: previo.id, atletaId }, data: { valor1RM: d.valor1RM } });
    } else {
      await tx.testFuerza.create({ data: { ...clave, valor1RM: d.valor1RM } });
    }
  }, { isolationLevel: "Serializable" });
  res.sendStatus(204);
});

perfilRouter.use((error: unknown, _req: import("express").Request, res: import("express").Response,
  _next: import("express").NextFunction) => {
  if (error instanceof z.ZodError) {
    return res.status(400).json({ mensaje: "Revisá el campo " + error.issues[0].path.join(".") + "." });
  }
  if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
    return res.status(409).json({ mensaje: "Ya existe ese correo o registro." });
  }
  return res.status(500).json({ mensaje: "No pudimos guardar los cambios. Intentá de nuevo." });
});
