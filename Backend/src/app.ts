import { autenticar } from "./middlewares/auth.middleware.js";
import { prisma } from "./prisma.js";
import { perfilRouter } from "./routes/perfil.routes.js";

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import { healthRouter } from "./routes/health.routes.js";
import { clubRouter } from "./routes/club.routes.js";
import { authRouter } from "./routes/auth.routes.js";

export const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

app.use("/api/health", healthRouter);
app.use("/api/clubes", clubRouter);
app.use("/api/auth", authRouter);

app.use("/api/perfil", perfilRouter);

app.get("/api/torneos", autenticar, async (_req, res) => {
  const usuario = await prisma.usuario.findUniqueOrThrow({
    where: { id: res.locals.usuarioId }, select: { tipoParticipante: true },
  });
  const torneos = await prisma.torneo.findMany({
    where: { estado: "ABIERTO", fin: { gte: new Date() }, club: { estado: "ACTIVO" } },
    select: { id: true, nombre: true, inicio: true, club: { select: { nombre: true } } },
    orderBy: { inicio: "asc" },
  });
  res.json({ externo: usuario.tipoParticipante === "EXTERNO", torneos });
});
