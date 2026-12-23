// Volver de un parón y cada lado con lo suyo, sin plan (23/12). Con plan, en
// meta-plan.test.js.
import { describe, expect, it } from "vitest";
import { fechasDelEjercicio, huboParon, marcasDeLaSerie, pasoPorLado, propuestaDeSerie, siguientePaso, vueltaDeParon } from "./entrenamiento.js";

const HOY = "2026-12-22";
const op = (mas = {}) => ({ repRange: "8-12", salto: 2.5, hoy: HOY, ...mas });
const marca = (date, reps, kg, mas = {}) => ({ date, reps, kg, ...mas });

describe("huboParon", () => {
  it("desde los 21 días", () => {
    expect(huboParon([], "2026-12-02", HOY)).toBe(false);
    expect(huboParon([], "2026-12-01", HOY)).toBe(true);
  });
  it("la descarga y otro día de la rutina cuentan como haberlo hecho", () => {
    const logs = { banca_0: [marca("2026-12-01", 8, 60)], banca_1: [marca("2026-12-15", 5, 55, { deload: true })], banca_plana_0: [marca("2026-12-21", 8, 60)] };
    const fechas = fechasDelEjercicio(logs, "banca", HOY);
    expect(fechas).toEqual(["2026-12-01", "2026-12-15"]);
    expect(huboParon(fechas, "2026-12-01", HOY)).toBe(false);
  });
  it("una serie salteada no es un parón; la que no hiciste al volver, sí", () => {
    const seguidas = ["2026-11-24", "2026-12-01", "2026-12-08", "2026-12-15"];
    expect(huboParon(seguidas, "2026-11-20", HOY)).toBe(false);
    expect(huboParon(["2026-11-10", "2026-12-18"], "2026-11-10", HOY)).toBe(true);
    expect(huboParon(["2026-11-10", "2026-12-18"], "2026-12-18", HOY)).toBe(false);
  });
  it("sin historia no hay parón", () => expect(huboParon([], undefined, HOY)).toBe(false));
});

describe("vueltaDeParon", () => {
  it("al salto, hacia abajo", () => {
    expect(vueltaDeParon({ kg: 100, reps: 8 }, 2.5)).toEqual({ kg: 90, reps: 8 });
    expect(vueltaDeParon({ kg: 60, reps: 8 }, 2.5)).toEqual({ kg: 52.5, reps: 9 });
  });
  it("nunca pesa igual o más que antes sin bajar las reps", () => {
    for (const salto of [1, 2.5, 5, 7]) for (let kg = 1; kg <= 120; kg += 0.5) {
      const r = vueltaDeParon({ kg, reps: 8 }, salto);
      expect(r.kg).toBeLessThanOrEqual(kg);
      if (r.kg === kg) expect(r.reps).toBeLessThan(8);
    }
  });
  it("a peso corporal, menos reps; en cardio, menos minutos", () => {
    expect(vueltaDeParon({ kg: 0, reps: 12 }, 2.5)).toEqual({ kg: 0, reps: 10 });
    expect(vueltaDeParon({ kg: 0, reps: 1 }, 2.5).reps).toBe(1);
    expect(vueltaDeParon({ minutes: 30 }, 2.5)).toEqual({ minutes: 27 });
  });
});

describe("propuestaDeSerie", () => {
  it("vuelve una vez y después suma de a una", () => {
    expect(propuestaDeSerie(marca("2026-11-20", 10, 100), op())).toMatchObject({ kg: 90, reps: 10, motivo: "vuelta" });
    expect(propuestaDeSerie(marca("2026-12-15", 10, 90), op({ fechas: ["2026-11-20", "2026-12-15"] }))).toMatchObject({ kg: 90, reps: 11, motivo: "rep" });
  });
  it("en libras, a un peso que se puede cargar", () => {
    expect(propuestaDeSerie(marca("2026-11-20", 10, 45.359), op({ unit: "lbs", salto: 5 }))).toMatchObject({ kg: 90, reps: 10 });
  });
  it("lo prestado de otra serie va tal cual, salvo al volver", () => {
    const logs = { x_0: [marca("2026-12-15", 8, 60)] }, viejo = { x_0: [marca("2026-11-01", 8, 60)] };
    expect(propuestaDeSerie(marcasDeLaSerie(logs, null, "x", 2, HOY), op())).toBeNull();
    expect(propuestaDeSerie(marcasDeLaSerie(viejo, null, "x", 2, HOY), op())).toMatchObject({ kg: 52.5, motivo: "vuelta" });
  });
  it("el cardio sólo cambia al volver", () => {
    expect(propuestaDeSerie({ date: "2026-12-15", minutes: 30 }, op())).toBeNull();
    expect(propuestaDeSerie({ date: "2026-11-15", minutes: 30 }, op())).toEqual({ minutes: 27, motivo: "vuelta" });
  });
  it("los dos lados: al volver bajan los dos, y en la adaptación repiten", () => {
    const l = { lados: { i: 7, d: 5 } };
    expect(propuestaDeSerie(marca("2026-11-15", 5, 100, l), op({ porLado: true }))).toMatchObject({ kg: 90, lados: { i: 7, d: 5 } });
    expect(propuestaDeSerie(marca("2026-12-15", 5, 100, l), op({ porLado: true, adaptacion: true }))).toMatchObject({ kg: 100, lados: { i: 7, d: 5 } });
    expect(propuestaDeSerie(marca("2026-12-15", 5, 100, l), op())).toEqual({ kg: 100, reps: 6, motivo: "rep" });
  });
});

describe("pasoPorLado", () => {
  it("7 y 5: 7 y 6", () => {
    expect(pasoPorLado(20, { i: 7, d: 5 }, "8-10", 2.5)).toMatchObject({ kg: 20, lados: { i: 7, d: 6 }, sube: "d" });
    expect(pasoPorLado(20, { i: 5, d: 7 }, "8-10", 2.5)).toMatchObject({ kg: 20, lados: { i: 6, d: 7 }, sube: "i" });
  });
  it("el peso sube cuando los dos llegan al tope", () => {
    expect(pasoPorLado(40, { i: 12, d: 9 }, "8-10", 2.5)).toMatchObject({ kg: 40, lados: { i: 12, d: 10 } });
    expect(pasoPorLado(40, { i: 12, d: 10 }, "8-10", 2.5)).toMatchObject({ kg: 42.5, lados: { i: 8, d: 8 }, motivo: "peso" });
  });
  it("al fallo, cada uno repite lo suyo", () => expect(pasoPorLado(40, { i: 9, d: 7 }, "8-10", 2.5, { rpe: 9.5 })).toMatchObject({ kg: 40, lados: { i: 9, d: 7 }, motivo: "fallo" }));
  it("parejos, lo de siempre; y con el mismo peso nadie recibe menos", () => {
    for (const kg of [0, 10, 40]) for (let i = 1; i < 16; i++) for (let d = 1; d < 16; d++) {
      const p = pasoPorLado(kg, { i, d }, "8-10", 2.5);
      if (i === d) expect(p.lados).toEqual({ i: siguientePaso(kg, i, "8-10", 2.5).reps, d: siguientePaso(kg, i, "8-10", 2.5).reps });
      if (p.kg === kg) { expect(p.lados.i).toBeGreaterThanOrEqual(i); expect(p.lados.d).toBeGreaterThanOrEqual(d); } else expect(Math.min(i, d)).toBeGreaterThanOrEqual(10);
    }
  });
});
