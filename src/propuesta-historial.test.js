import { describe, expect, it } from "vitest";
import { carriles, haceCuanto, loQueSigue, planContraHecho } from "./propuesta-historial.js";
const cronograma = { mon: "push", wed: "pull", fri: "legs" };
describe("lo planeado contra lo hecho", () => {
  const base = { cronograma, desde: "2026-10-05", semanas: 2, hoy: "2026-10-16" };
  it("cambiar el día dentro de la semana cuenta igual", () => {
    const r = planContraHecho({ ...base, fechas: ["2026-10-05", "2026-10-07", "2026-10-10", "2026-10-12"] });
    expect([r.plan, r.cumplidas, r.hechas]).toEqual([5, 4, 4]);
    expect(r.faltas).toEqual(["2026-10-14"]);
  });
  it("hoy sin ir no es una falta y una de más no tapa otra semana", () => {
    const r = planContraHecho({ ...base, fechas: ["2026-10-05", "2026-10-06", "2026-10-07", "2026-10-09", "2026-10-12"] });
    expect(r.filas.flatMap((f) => f.cuentan)).toHaveLength(4);
    expect([r.plan, r.cumplidas, r.hechas]).toEqual([5, 4, 5]);
  });
  it("si el lunes pasó al martes, lo que faltó es el viernes", () => {
    expect(planContraHecho({ ...base, fechas: ["2026-10-01", "2026-10-06", "2026-10-07"], semanas: 1 }).faltas).toEqual(["2026-10-09"]);
  });
  it("no cuenta lo planeado antes de la primera sesión, ni rompe sin cronograma", () => {
    expect(planContraHecho({ ...base, fechas: ["2026-10-14"] }).plan).toBe(1);
    expect(planContraHecho({ ...base, cronograma: null, fechas: ["2026-10-14"] })).toMatchObject({ plan: 0, hechas: 1 });
  });
});
describe("los carriles y lo que sigue", () => {
  it("uno por día, en el orden del cronograma, con hace cuánto", () => {
    const r = carriles({ sesiones: [{ date: "2026-10-12", dayKeys: ["pull"] }, { date: "2026-10-15", dayKeys: [] }], cronograma, hoy: "2026-10-16", desde: "2026-10-05", hasta: "2026-10-18" });
    expect(r.map((x) => [x.dayKey, haceCuanto(x.hace)])).toEqual([["push", "todavía no"], ["pull", "hace 4 días"], ["legs", "todavía no"], ["otro", "ayer"]]);
  });
  it("el próximo del cronograma", () => {
    expect(loQueSigue({ fechas: ["2026-10-16"], cronograma, hoy: "2026-10-16" })).toEqual({ date: "2026-10-19", dayKey: "push" });
    expect(loQueSigue({ fechas: [], cronograma: {}, hoy: "2026-10-16" })).toBeNull();
  });
});
