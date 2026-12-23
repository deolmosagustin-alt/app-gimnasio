import { describe, expect, it } from "vitest";
import { conRecords, marcasRedondas, porSemana } from "./propuesta-evolucion.js";
const dia = (i) => new Date(Date.UTC(2026, 0, 5 + i, 12)).toISOString().slice(0, 10);
describe("muchas sesiones", () => {
  it("queda la mejor de cada semana y las descargas", () => {
    const ps = Array.from({ length: 60 }, (_, i) => ({ fecha: dia(i), v: i % 7 === 3 ? 90 : 60 + (i % 7), ...(i === 58 ? { descarga: true } : {}) }));
    const q = porSemana(ps); expect(q.filter((x) => x.v === 90)).toHaveLength(9); expect(q).toHaveLength(10); expect(porSemana(ps.slice(0, 30))).toHaveLength(30);
  });
  it("un empate en la misma semana no se come el récord", () => {
    const ps = Array.from({ length: 60 }, (_, i) => ({ fecha: dia(i), v: i === 57 || i === 58 ? 90 : 60, record: i === 57 }));
    expect(porSemana(ps).filter((x) => x.record)).toHaveLength(1);
  });
});
describe("la escala", () => {
  it("números redondos con todo adentro", () => {
    for (const [a, b] of [[88.7, 98.2], [5, 10], [1200, 1931], [0.4, 0.9], [77, 77.6]]) { const m = marcasRedondas(a, b); expect(m[0]).toBeLessThanOrEqual(a); expect(m[m.length - 1]).toBeGreaterThanOrEqual(b); expect(m.length).toBeGreaterThan(1); expect(m.length).toBeLessThan(6); }
  });
  it("la descarga nunca es récord", () => { expect(conRecords([{ x: 5 }, { x: 9, deload: true }, { x: 6 }], (d) => d.x)).toEqual([true, false, true]); });
});
