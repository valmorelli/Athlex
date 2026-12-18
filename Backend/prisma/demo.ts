import { prisma } from "../src/prisma.js";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";

const url = new URL(process.env.DATABASE_URL!);
if (!["localhost", "127.0.0.1"].includes(url.hostname) || process.env.NODE_ENV === "production") {
  throw new Error("Solo para desarrollo local");
}

const clubId = "ed0214a6-539c-49e4-a281-26f937ab8771";
const password = randomBytes(12).toString("base64url");
const hashClave = await bcrypt.hash(password, 12);
const email = "atleta@athlex.example";
const comunes = {
  fechaNacimiento: new Date("2000-01-01"),
  tipoParticipante: "INSTITUCIONAL" as const,
  membresiasClub: { create: { clubId } },
};

try {
  const creada = await prisma.$transaction(async tx => {
    await tx.club.upsert({
      where: { id: clubId }, update: {},
      create: { id: clubId, nombre: "UNLP · Atletismo" },
    });
    const entrenadores = [];
    for (const nombre of ["Julia", "Martín"]) {
      const correo = nombre === "Julia" ? "julia@athlex.example" : "martin@athlex.example";
      const entrenador = await tx.usuario.upsert({
        where: { email: correo }, update: {},
        create: {
          ...comunes, nombre, apellido: "Demo", email: correo,
          hashClave: "sin-acceso",
          perfilEntrenador: { create: { estadoValidacion: "VALIDADO" } },
        },
        include: { membresiasClub: { where: { clubId } }, perfilEntrenador: true },
      });
      if (!entrenador.membresiasClub.length || !entrenador.perfilEntrenador) {
        throw new Error("Correo de prueba ocupado por otra cuenta");
      }
      entrenadores.push(entrenador);
    }
    if (await tx.usuario.findUnique({ where: { email } })) return false;
    await tx.usuario.create({
      data: {
        ...comunes, nombre: "Sofía", apellido: "Demo", email, hashClave,
        perfilAtleta: { create: { especialidadPrincipal: "Vallistas" } },
        comoAtleta: { create: { clubId, tipo: "PRINCIPAL", entrenadorId: entrenadores[0].id } },
      },
    });
    return true;
  });
  if (creada) console.log("Acceso local", email, password);
  else console.log("Carga existente conservada");
} finally {
  await prisma.$disconnect();
}
