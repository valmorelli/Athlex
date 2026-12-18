import { expect, test } from "vitest";
import { registerSchema } from "../src/validators/register.schema.js";
import { randomUUID } from "node:crypto";

const datos = {
  nombre: "Ana", apellido: "Prueba", fechaNacimiento: "2001-01-01",
  email: "atleta@example.test", password: "prueba-atleta-2026",
  tipoParticipante: "INSTITUCIONAL",
};

test("el atleta institucional necesita una membresía válida", () => {
  expect(registerSchema.safeParse(datos).success).toBe(false);
  expect(registerSchema.safeParse({ ...datos, membresiaEntrenadorId: "abc" }).success).toBe(false);
  expect(registerSchema.safeParse({ ...datos, membresiaEntrenadorId: randomUUID() }).success).toBe(true);
});

test("un externo no puede asignarse un entrenador", () => {
  const externo = { ...datos, tipoParticipante: "EXTERNO" };
  expect(registerSchema.safeParse(externo).success).toBe(true);
  expect(registerSchema.safeParse({ ...externo, membresiaEntrenadorId: randomUUID() }).success).toBe(false);
});

test("rechaza fechas inexistentes", () => {
  expect(registerSchema.safeParse({ ...datos, tipoParticipante: "EXTERNO", fechaNacimiento: "2001-02-29" }).success).toBe(false);
});
