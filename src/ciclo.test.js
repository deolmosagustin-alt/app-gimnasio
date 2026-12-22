import { describe, expect, it } from "vitest";
import { empezarProximoCiclo, esSemanaDeAdaptacion, fechasDeCiclo, getWeekInfo, inicioDeSemana, salteoPendiente } from "./ciclo.js";
import { localDateStr } from "./utils.js";

const S = { trainWeeks: 6, deloadWeeks: 1, deloadEnabled: true };
const inicio = new Date(2026, 9, 5, 12); // lunes 5/10
const el = (mes, dia) => new Date(2026, mes - 1, dia, 18, 30);
const enDescarga = el(11, 18); // semana 7 del ciclo 1 (del 16 al 22/11)
const pasar = (start = inicio, st = S, ahora = enDescarga) => { const r = empezarProximoCiclo(start, st, ahora); return { ...r, st: { ...st, ...r.settings } }; };

describe("saltear la descarga es pasar de ciclo", () => {
  it("esta semana pasa a ser la 1 del siguiente", () => {
    const r = pasar();
    expect(r.ciclo).toBe(2);
    expect(getWeekInfo(r.cycleStart, r.st, enDescarga)).toMatchObject({ cycleNumber: 2, weekInCycle: 1, isDeload: false });
    expect(getWeekInfo(r.cycleStart, r.st, el(11, 23))).toMatchObject({ cycleNumber: 2, weekInCycle: 2 });
    expect(localDateStr(inicioDeSemana(r.cycleStart, getWeekInfo(r.cycleStart, r.st, enDescarga), 1))).toBe("2026-11-16");
  });
  it("el ciclo que cerraste conserva sus fechas de verdad", () => {
    const r = pasar();
    expect(fechasDeCiclo(r.cycleStart, r.st, 1, enDescarga)).toMatchObject({ numero: 1, desde: "2026-10-05", hasta: "2026-11-16" });
    expect(fechasDeCiclo(r.cycleStart, r.st, 2, enDescarga)).toMatchObject({ desde: "2026-11-16", hasta: "2027-01-04", enCurso: true });
  });
  it("dos salteadas seguidas: los dos ciclos quedan bien", () => {
    const a = pasar(), ahora = el(12, 29); // semana 7 del ciclo 2 (28/12)
    const b = pasar(a.cycleStart, a.st, ahora);
    expect(b.ciclo).toBe(3);
    expect(fechasDeCiclo(b.cycleStart, b.st, 1, ahora)).toMatchObject({ desde: "2026-10-05", hasta: "2026-11-16" });
    expect(fechasDeCiclo(b.cycleStart, b.st, 2, ahora)).toMatchObject({ desde: "2026-11-16", hasta: "2026-12-28" });
  });
  it("con dos semanas de descarga, desde la primera o desde la segunda", () => {
    const st = { ...S, deloadWeeks: 2 };
    [el(11, 18), el(11, 25)].forEach((ahora) => {
      const r = pasar(inicio, st, ahora);
      expect(getWeekInfo(r.cycleStart, r.st, ahora)).toMatchObject({ cycleNumber: 2, weekInCycle: 1 });
      expect(fechasDeCiclo(r.cycleStart, r.st, 1, ahora).desde).toBe("2026-10-05");
    });
  });
  it("el último ciclo terminado es el mismo antes y después: su resumen no sale dos veces", () => {
    const terminado = (start, st) => { const i = getWeekInfo(start, st, enDescarga); return i.isDeload ? i.cycleNumber : i.cycleNumber - 1; };
    const r = pasar();
    expect(terminado(r.cycleStart, r.st)).toBe(terminado(inicio, S));
  });
  it("fuera de la semana de descarga no hace nada, tampoco dos veces", () => {
    expect(empezarProximoCiclo(inicio, S, el(11, 10))).toBe(null);
    const r = pasar();
    expect(empezarProximoCiclo(r.cycleStart, r.st, enDescarga)).toBe(null);
    expect(empezarProximoCiclo(inicio, { ...S, deloadEnabled: false }, enDescarga)).toBe(null);
  });
});

describe("la adaptación", () => {
  const con = (date) => ({ x_0: [{ date, reps: 5, kg: 70, deload: true }] });
  it("si te la salteás no hay, aunque hayas anotado un día de descarga esta semana", () => {
    const r = pasar();
    expect(esSemanaDeAdaptacion(r.cycleStart, r.st, con("2026-11-16"), enDescarga)).toBe(false);
  });
  it("si la hiciste, sí", () => {
    expect(esSemanaDeAdaptacion(inicio, S, con("2026-11-18"), el(11, 24))).toBe(true);
  });
});

describe("lo guardado con la versión anterior", () => {
  it("en esa semana, pasa de ciclo", () => expect(salteoPendiente(inicio, { ...S, descargaSalteada: 1 }, enDescarga)).toBe("empezar"));
  it("marcada de antes, espera a que llegue", () => expect(salteoPendiente(inicio, { ...S, descargaSalteada: 1 }, el(11, 10))).toBe(null));
  it("ya pasada, se olvida sin mover nada", () => expect(salteoPendiente(inicio, { ...S, descargaSalteada: 1 }, el(12, 1))).toBe("limpiar"));
  it("sin nada guardado, nada", () => expect(salteoPendiente(inicio, S, enDescarga)).toBe(null));
});
