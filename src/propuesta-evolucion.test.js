import { describe, expect, it } from "vitest";
import { alPie, porSemana, rotulos, tramos } from "./propuesta-evolucion.js";
const p = (fecha, v, x = {}) => ({ fecha, v, ...x });
describe("los tramos", () => {
  it("por semana, sin contar la descarga", () => {
    const r = tramos([p("2026-10-05", 60), p("2026-10-08", 62), p("2026-10-13", 40, { descarga: true }), p("2026-10-21", 64)]);
    expect(r.map((t) => [t.texto, t.v, t.n])).toEqual([["5/10", 61, 2], ["19/10", 64, 1]]);
  });
  it("cada dos semanas y por mes, según lo que abarca", () => {
    expect(tramos([p("2026-08-03", 60), p("2026-08-12", 62), p("2026-10-01", 64)]).map((t) => [t.texto, t.v])).toEqual([["3/8", 61], ["28/9", 64]]);
    expect(tramos([p("2025-12-01", 50), p("2026-01-05", 60), p("2026-06-01", 64)]).map((t) => t.largo)).toEqual(["diciembre de 2025", "enero", "junio"]);
  });
  it("sólo descargas o nada, no rompe", () => { expect(tramos([])).toEqual([]); expect(tramos([p("2026-10-05", 4, { descarga: true })])).toEqual([]); });
});
describe("muchas sesiones", () => {
  it("queda la mejor de cada semana y las descargas", () => {
    const ps = Array.from({ length: 60 }, (_, i) => p(new Date(Date.UTC(2026, 0, 5 + i, 12)).toISOString().slice(0, 10), i % 7 === 3 ? 90 : 60 + (i % 7), i === 58 ? { descarga: true } : {}));
    const q = porSemana(ps); expect(q.filter((x) => x.v === 90)).toHaveLength(9); expect(q).toHaveLength(10);
    expect(porSemana(ps.slice(0, 30))).toHaveLength(30);
  });
});
describe("los números sobre la línea", () => {
  const ps = [p("a", 60), p("b", 62), p("c", 70, { record: true }), p("d", 66)];
  it("el primero y el récord, y uno solo si se pisan", () => {
    expect(rotulos(ps, [0, 100, 200, 300], 300).map((x) => x.i)).toEqual([2, 0]);
    expect(rotulos(ps, [0, 10, 40, 300], 300).map((x) => x.i)).toEqual([2]);
  });
  it("si el récord es el último, ya está en el número grande", () => {
    expect(rotulos([p("a", 60), p("b", 62, { record: true })], [0, 300], 300).map((x) => [x.i, !!x.ultimo])).toEqual([[1, true], [0, false]]);
  });
});

describe("la crítica del 22/12", () => {
  it("si la primera sigue siendo la mejor, se rotula como récord", () => {
    expect(rotulos([p("a", 70, { record: true }), p("b", 62), p("c", 66)], [0, 100, 200], 300)).toEqual([{ i: 0, record: true }]);
  });
  it("un empate en la misma semana no se come el récord", () => {
    const ps = Array.from({ length: 60 }, (_, i) => p(new Date(Date.UTC(2026, 0, 5 + i, 12)).toISOString().slice(0, 10), i === 57 || i === 58 ? 90 : 60, i === 57 ? { record: true } : {}));
    expect(porSemana(ps).filter((x) => x.record)).toHaveLength(1);
  });
  it("al pie, la palabra entera si entra y si no la letra", () => {
    const d = (x) => ({ x, texto: "descarga", corto: "D" });
    expect(alPie([d(40), { x: 180, texto: "viaje", corto: "" }], 300).map((m) => m.dice)).toEqual(["descarga", "viaje"]);
    expect(alPie([d(40), d(80), d(120)], 300).map((m) => m.dice)).toEqual(["D", "D", "D"]);
  });
});
