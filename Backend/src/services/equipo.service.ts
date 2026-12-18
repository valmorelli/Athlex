import type { Prisma } from "../generated/prisma/client.js";
import { disponibles } from "./register.service.js";

export async function equipoAtleta(db: Prisma.TransactionClient, atletaId: string) {
  const ahora = new Date();
  const vigentes = await db.asignacionEntrenador.findMany({
    where: { atletaId, hasta: null, desde: { lte: ahora } },
    orderBy: { desde: "desc" },
    select: { id: true, tipo: true, entrenadorId: true, clubId: true },
  });
  const principal = vigentes.find(a => a.tipo === "PRINCIPAL");
  const membresia = await db.membresiaClub.findFirst({
    where: {
      usuarioId: atletaId, estado: "ACTIVA", hasta: null, desde: { lte: ahora },
      club: { estado: "ACTIVO" }, ...(principal && { clubId: principal.clubId }),
    },
    orderBy: { desde: "desc" },
  });
  const clubId = membresia?.clubId;
  const puedeElegirClub = !clubId && !vigentes.length &&
    !(await db.membresiaClub.count({ where: { usuarioId: atletaId } }));
  const opciones = clubId || puedeElegirClub ? await db.membresiaClub.findMany({
    where: { ...disponibles(), ...(clubId && { clubId }), usuarioId: { not: atletaId } },
    distinct: ["clubId", "usuarioId"],
    select: {
      id: true, usuarioId: true, clubId: true, club: { select: { nombre: true } },
      usuario: { select: { nombre: true, apellido: true } },
    },
    orderBy: [{ club: { nombre: "asc" } }, { usuario: { apellido: "asc" } }],
  }) : [];
  const lista = opciones.map(m => ({
    id: m.id, clubId: m.clubId, club: m.club.nombre,
    nombre: m.usuario.nombre + " " + m.usuario.apellido,
    rol: vigentes.find(a => a.clubId === m.clubId && a.entrenadorId === m.usuarioId)?.tipo ?? null,
  }));
  return { opciones, vigentes, lista, puedeElegirClub };
}

export async function asignarEquipo(db: Prisma.TransactionClient, atletaId: string, ids: string[]) {
  const { vigentes, opciones, puedeElegirClub } = await equipoAtleta(db, atletaId);
  const principal = opciones.find(m => m.id === ids[0]);
  if (!principal || new Set(ids).size !== ids.length) return false;
  const clubId = principal.clubId;
  const nuevos = opciones.filter(m => m.clubId === clubId && ids.includes(m.id)).map(m => ({
    atletaId, clubId, entrenadorId: m.usuarioId,
    tipo: m.id === principal.id ? "PRINCIPAL" as const : "SECUNDARIO" as const,
  }));
  if (nuevos.length !== ids.length) return false;

  const desde = new Date();
  if (puedeElegirClub) {
    await db.membresiaClub.create({ data: { usuarioId: atletaId, clubId, desde } });
  }
  const anteriores = vigentes.filter(a => a.clubId === clubId);
  const conservar = (a: { entrenadorId: string; tipo: string }, b: typeof a) =>
    a.entrenadorId === b.entrenadorId && a.tipo === b.tipo;
  const bajas = anteriores.filter(a => !nuevos.some(n => conservar(a, n)));
  const altas = nuevos.filter(n => !anteriores.some(a => conservar(a, n)));
  if (bajas.length) await db.asignacionEntrenador.updateMany({
    where: { atletaId, id: { in: bajas.map(a => a.id) }, hasta: null }, data: { hasta: desde },
  });
  if (altas.length) await db.asignacionEntrenador.createMany({
    data: altas.map(a => ({ ...a, desde })),
  });
  return true;
}
