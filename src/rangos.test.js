import { describe, it, expect, vi } from "vitest";
import { faltaParaSubir, masCerca, recordarPorLogs } from "./rangos.js";
const igual = (x) => x;
const info = { hasData: true, threshold: 95, nextThreshold: 106, best1RM: 101.3, bestKg: 80, bestReps: 8, bestWeight: 1, bestLoadFactor: 1 };

describe("faltaParaSubir", () => {
  it("dice la serie que te sube, con peso y con reps", () => {
    const f = faltaParaSubir(info, { peso: 80, salto: 2.5, aKg: igual });
    expect(f.conPeso).toEqual({ reps: 8, peso: 85 });
    expect(f.conReps).toEqual({ reps: 10, peso: 80 });
    expect(f.llevas).toBeCloseTo(0.573, 2);
  });
  it("en libras va al disco que existe", () => {
    const f = faltaParaSubir({ ...info, bestKg: 80 }, { peso: 176.25, salto: 5, aKg: (lb) => lb / 2.20462 });
    expect(f.conPeso.peso).toBe(186.25);
  });
  it("con dos mancuernas y un músculo que trabaja de ayuda", () => {
    const f = faltaParaSubir({ ...info, bestKg: 20, bestLoadFactor: 2, bestWeight: 0.5, threshold: 20, nextThreshold: 30, best1RM: 25.3 }, { peso: 20, salto: 2, aKg: igual });
    expect(f.conPeso).toEqual({ reps: 8, peso: 24 });
  });
  it("sin reps absurdas, sin marca propia y en lo más alto", () => {
    expect(faltaParaSubir({ ...info, nextThreshold: 200 }, { peso: 80, salto: 2.5, aKg: igual }).conReps).toBeNull();
    expect(faltaParaSubir({ ...info, bestKg: 0 }, { peso: 0, salto: 2.5, aKg: igual })).toMatchObject({ conPeso: null, conReps: null });
    expect(faltaParaSubir({ ...info, nextThreshold: null }, { peso: 80, salto: 2.5, aKg: igual })).toBeNull();
    expect(faltaParaSubir({ hasData: false }, { peso: 0, salto: 2.5, aKg: igual })).toBeNull();
  });
});

it("masCerca ordena por lo que falta y saltea los que no tienen marca", () => {
  const r = { a: { ...info }, b: { ...info, best1RM: 105 }, c: { hasData: false }, d: { ...info, nextThreshold: null } };
  expect(masCerca(r).map((x) => x.key)).toEqual(["b", "a"]);
  expect(masCerca(null)).toEqual([]);
});

it("recordarPorLogs calcula una vez por historial y por ajustes", () => {
  const f = vi.fn((l, x) => ({ l, x })), g = recordarPorLogs(f), logs = {};
  expect(g(logs, 1)).toBe(g(logs, 1));
  g(logs, 2); g({}, 1); g(null, 1);
  expect(f).toHaveBeenCalledTimes(4);
});
