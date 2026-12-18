import { expect, test, vi } from "vitest";
vi.mock("../src/prisma.js", () => ({ prisma: {} }));
import { semanaLocal } from "../src/controllers/panel.controller.js";

test("la semana cambia el lunes a medianoche de La Plata", () => {
  const previa = semanaLocal(new Date("2027-01-04T02:59:59Z"));
  expect(previa.hoy).toBe("2027-01-03");
  expect(previa.lunes.toISOString().slice(0, 10)).toBe("2026-12-28");
  const siguiente = semanaLocal(new Date("2027-01-04T03:00:00Z"));
  expect(siguiente.lunes).toEqual(previa.fin);
  expect(siguiente.hoy).toBe("2027-01-04");
});
