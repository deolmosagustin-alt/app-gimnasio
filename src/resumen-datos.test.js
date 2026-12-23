import { describe, it, expect } from "vitest";
import { numeroDeSemana, rachaDeSemanas, pesoGrande, resumenPendiente } from "./resumen-datos.js";
import { notasDelAnio } from "./entrenamiento.js";

describe("numeroDeSemana", () => {
  const n = (a, m, d) => numeroDeSemana(new Date(a, m - 1, d, 12));
  it("es la semana ISO", () => {
    expect(n(2026, 12, 21)).toBe(52); expect(n(2026, 12, 28)).toBe(53);
    expect(n(2027, 1, 4)).toBe(1); expect(n(2027, 6, 7)).toBe(23); expect(n(2027, 12, 27)).toBe(52);
    expect(n(2025, 12, 29)).toBe(1); expect(n(2024, 12, 30)).toBe(1);
  });
  it("sube de a una cada lunes, sin saltos", () => {
    let antes = n(2026, 1, 5);
    for (let k = 1; k < 260; k++) {
      const s = numeroDeSemana(new Date(2026, 0, 5 + 7 * k, 12));
      expect(s === antes + 1 || (s === 1 && antes >= 52)).toBe(true);
      antes = s;
    }
  });
});
describe("rachaDeSemanas", () => {
  it("cuenta semanas seguidas, no días", () => {
    expect(rachaDeSemanas([])).toBe(0);
    expect(rachaDeSemanas(["2026-10-05", "2026-10-07"])).toBe(1);
    expect(rachaDeSemanas(["2026-10-11", "2026-10-12", "2026-10-25", "2026-11-09"])).toBe(3);
  });
});
describe("pesoGrande", () => {
  it("toneladas, miles de libras o lo que haya", () => {
    expect(pesoGrande(12400)).toMatchObject({ valor: 12.4, dec: 0, unidad: "toneladas" });
    expect(pesoGrande(40)).toMatchObject({ valor: 40, unidad: "kilos" });
    expect(pesoGrande(1000).unidad).toBe("tonelada");
    expect(pesoGrande(1000, "lbs")).toMatchObject({ unidad: "mil libras", dec: 1 });
    expect(pesoGrande(100, "lbs")).toMatchObject({ valor: 220, unidad: "libras" });
  });
});
describe("resumenPendiente", () => {
  const con = { diasDelAnio: () => 40, hayMes: () => true };
  it("en diciembre, Tu año una vez y después el mes", () => {
    const base = { hoy: "2026-12-05", mesVisto: "2026-10", anioVisto: "2025", ...con };
    expect(resumenPendiente(base)).toMatchObject({ tipo: "anio", anio: 2026 });
    expect(resumenPendiente({ ...base, tuAnioVisto: 2026 })).toMatchObject({ tipo: "mes", prefijo: "2026-11", marcar: { lastSeenMonthRecap: "2026-11" } });
    expect(resumenPendiente({ ...base, tuAnioVisto: 2026, mesVisto: "2026-11" }).tipo).toBe(null);
  });
  it("en enero no repite el año que ya salió en diciembre, y el mes no espera", () => {
    const r = resumenPendiente({ hoy: "2027-01-02", mesVisto: "2026-11", anioVisto: "2025", tuAnioVisto: 2026, ...con });
    expect(r).toMatchObject({ tipo: "mes", prefijo: "2026-12", marcar: { lastSeenYearRecap: "2026", lastSeenMonthRecap: "2026-12" } });
  });
  it("si no salió en diciembre, sale en enero", () => {
    expect(resumenPendiente({ hoy: "2027-01-02", mesVisto: "2026-12", anioVisto: "2025", ...con })).toMatchObject({ tipo: "anio", anio: 2026, marcar: { lastSeenYearRecap: "2026" } });
  });
  it("con menos de cinco días en el año no sale, y un mes vacío se da por visto", () => {
    const r = resumenPendiente({ hoy: "2027-02-02", mesVisto: "2026-12", anioVisto: "2025", diasDelAnio: () => 4, hayMes: () => false });
    expect(r).toEqual({ tipo: null, marcar: { lastSeenYearRecap: "2026", lastSeenMonthRecap: "2027-01" } });
  });
  it("lo que ya vio otro teléfono no se repite", () => {
    expect(resumenPendiente({ hoy: "2027-03-10", mesVisto: "2027-03", anioVisto: "2027", ...con })).toEqual({ tipo: null, marcar: {} });
  });
});
describe("notasDelAnio con el año sin terminar", () => {
  it("el mes que recién empieza no baja la carga", () => {
    const volumenPorMes = [0, 0, 0, 0, 0, 0, 100, 100, 100, 100, 100, 8];
    expect(notasDelAnio({ volumenPorMes, hasta: "2026-12-02" }).notas.carga).toBe(9.1);
    expect(notasDelAnio({ volumenPorMes, hasta: "2026-12-31" }).notas.carga).toBeLessThan(7);
  });
  it("con menos de tres notas no hay carta", () => {
    const r = notasDelAnio({ fechas: ["2026-10-26", "2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23"], hasta: "2026-11-29", racha: 5 });
    expect(r.cuantas).toBe(2);
  });
});
