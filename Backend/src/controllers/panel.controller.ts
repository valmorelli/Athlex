import type { Response } from "express";
import { prisma } from "../prisma.js";

export function semanaLocal(ahora: Date) {
  const hoy = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(ahora);
  const lunes = new Date(hoy + "T00:00:00Z");
  lunes.setUTCDate(lunes.getUTCDate() - (lunes.getUTCDay() + 6) % 7);
  const fin = new Date(lunes);
  fin.setUTCDate(fin.getUTCDate() + 7);
  return { hoy, lunes, fin };
}

export async function panelAtleta(res: Response) {
  const ahora = new Date();
  const { hoy, lunes, fin } = semanaLocal(ahora);
  // El panel llega hasta el sábado inclusive.
  fin.setUTCDate(fin.getUTCDate() - 1);
  const atletaId: string = res.locals.usuarioId;
  const atleta = await prisma.usuario.findFirst({
    where: {
      id: atletaId, estadoCuenta: "ACTIVA",
      tipoParticipante: "INSTITUCIONAL", perfilAtleta: { isNot: null },
    },
    select: {
      nombre: true,
      perfilAtleta: { select: { especialidadPrincipal: true } },
      comoAtleta: {
        where: {
          tipo: "PRINCIPAL", desde: { lte: ahora }, hasta: null,
          club: { estado: "ACTIVO" }, entrenador: { estadoCuenta: "ACTIVA" },
        },
        orderBy: { desde: "desc" }, take: 1,
        select: {
          clubId: true, entrenadorId: true, club: { select: { nombre: true } },
          entrenador: { select: { nombre: true, apellido: true } },
        },
      },
    },
  });
  if (!atleta) return res.sendStatus(403);

  const asignacion = atleta.comoAtleta[0];
  const perfil = {
    nombre: atleta.nombre, especialidad: atleta.perfilAtleta?.especialidadPrincipal,
    hoy, lunes: lunes.toISOString().slice(0, 10),
  };
  if (!asignacion) return res.json({ ...perfil, club: null, entrenador: null, dias: [], registros: [] });

  const { clubId, entrenadorId, entrenador, club } = asignacion;
  const [plan, registros] = await Promise.all([
    prisma.planSemanal.findFirst({
      where: {
        entrenadorPrincipalId: entrenadorId, lunesInicio: lunes, estado: "PUBLICADO",
        fuente: { clubId, activa: true },
      },
      select: { id: true, numeroVersionVigente: true },
    }),
    prisma.registroDiario.findMany({
      where: { atletaId, clubId, fecha: { gte: lunes, lt: fin } },
      select: { fecha: true, estado: true },
    }),
  ]);
  const dias = plan?.numeroVersionVigente == null ? [] : await prisma.diaPlanificado.findMany({
    where: {
      version: { planSemanalId: plan.id, numeroVersion: plan.numeroVersionVigente },
      fecha: { gte: lunes, lt: fin },
    },
    select: { fecha: true, contenidoGeneral: true, notaEntrenador: true },
  });
  return res.json({
    ...perfil, club: club.nombre, entrenador: entrenador.nombre + " " + entrenador.apellido,
    dias, registros,
  });
}
