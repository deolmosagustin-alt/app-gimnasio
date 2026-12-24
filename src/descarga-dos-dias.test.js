import { describe, it, expect } from "vitest";
import { conSerieDeDescarga } from "./entrenamiento.js";

describe("marcar la descarga de un ejercicio que está en dos días", () => {
  const normal = { date: "2026-10-13", reps: 8, kg: 80 };
  const martes = { date: "2026-10-20", reps: 5, kg: 67.5, deload: true };
  const hoy = "2026-10-22";

  it("no borra la que hiciste el martes de esa misma semana", () => {
    const h = conSerieDeDescarga([normal, martes], { reps: 5, kg: 67.5 }, hoy, "pull");
    expect(h).toEqual([normal, martes, { reps: 5, kg: 67.5, date: hoy, deload: true, dia: "pull" }]);
  });
  it("desmarcar saca sólo la de hoy", () => {
    const h = conSerieDeDescarga([normal, martes], { reps: 5, kg: 67.5 }, hoy);
    expect(conSerieDeDescarga(h, null, hoy)).toEqual([normal, martes]);
  });
  it("marcar dos veces el mismo día no suma dos", () => {
    const una = conSerieDeDescarga([martes], { reps: 5, kg: 65 }, hoy);
    expect(conSerieDeDescarga(una, { reps: 6, kg: 65 }, hoy)).toEqual([martes, { reps: 6, kg: 65, date: hoy, deload: true }]);
  });
  it("no toca lo entrenado normal hoy, y sin historia anda igual", () => {
    const deHoy = { date: hoy, reps: 8, kg: 80 };
    expect(conSerieDeDescarga([deHoy], null, hoy)).toEqual([deHoy]);
    expect(conSerieDeDescarga(undefined, { minutes: 15 }, hoy)).toEqual([{ minutes: 15, date: hoy, deload: true }]);
  });
});
