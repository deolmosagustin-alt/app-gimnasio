import { describe, expect, it } from "vitest";
import { apagarDescargas, cambioDeDescargas, cicloEnDatos, corregirInicio, empezarProximoCiclo, esSemanaDeAdaptacion, fechasDeCiclo, getWeekInfo, inicioDeSemana, salteoPendiente, semanasDelCiclo, ultimasSemanas } from "./ciclo.js";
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

// Apagar o prender, como lo hace App: los ajustes nuevos más lo que cambia.
const cambiar = (start, st, hay, ahora) => { const n = { ...st, deloadEnabled: hay }, c = cambioDeDescargas(start, st, n, ahora); return { ...c, st: { ...n, ...c.settings } }; };

describe("sin descarga no hay ciclo", () => {
  it("apagarla a mitad de camino: el número queda quieto y la semana sigue creciendo", () => {
    const r = cambiar(inicio, S, false, el(10, 22)); // semana 3
    expect(getWeekInfo(r.cycleStart, r.st, el(10, 22))).toMatchObject({ continuo: true, isDeload: false, cycleNumber: 1, weekInCycle: 3 });
    expect(getWeekInfo(r.cycleStart, r.st, el(12, 30))).toMatchObject({ cycleNumber: 1, weekInCycle: 13 });
  });
  it("en el segundo ciclo también, y conserva el inicio", () => {
    const r = cambiar(inicio, S, false, el(12, 1)); // ciclo 2, semana 2
    expect(r.cycleStart).toBe(inicio);
    expect(getWeekInfo(r.cycleStart, r.st, el(12, 1))).toMatchObject({ cycleNumber: 2, weekInCycle: 2 });
    expect(getWeekInfo(r.cycleStart, r.st, new Date(2027, 1, 23, 12))).toMatchObject({ cycleNumber: 2, weekInCycle: 14 });
  });
  it("apagada desde antes del 22/12: sigue en la semana que mostraba", () => {
    const viejo = { ...S, deloadEnabled: false }, antes = getWeekInfo(inicio, viejo, el(12, 1));
    const a = apagarDescargas(inicio, viejo, el(12, 1));
    expect(getWeekInfo(a.cycleStart, { ...viejo, ...a.settings }, el(12, 1))).toMatchObject({ cycleNumber: antes.cycleNumber, weekInCycle: antes.weekInCycle });
  });
  it("apagada sin fecha (la bienvenida): esta semana es la 1", () => {
    const a = apagarDescargas(null, { ...S, deloadEnabled: false }, el(10, 22));
    expect(getWeekInfo(a.cycleStart, { ...S, deloadEnabled: false, ...a.settings }, el(10, 22))).toMatchObject({ cycleNumber: 1, weekInCycle: 1 });
  });
  it("si no cambia nada, no toca nada; y prenderla sin fecha deja elegirla", () => {
    expect(cambioDeDescargas(inicio, S, { ...S, trainWeeks: 5 }, el(10, 22))).toBe(null);
    expect(cambioDeDescargas(null, { ...S, deloadEnabled: false }, S, el(10, 22))).toBe(null);
  });
  it("no hay cajones de ciclo ni datos de ciclo para Kettle", () => {
    const r = cambiar(inicio, S, false, el(10, 22));
    expect(semanasDelCiclo(r.cycleStart, r.st, { ahora: el(10, 22) })).toEqual([]);
    expect(cicloEnDatos(r.cycleStart, r.st, {}, el(10, 22))).not.toHaveProperty("semanaDelCiclo");
  });
});

describe("volver a prender la descarga", () => {
  it("dentro del mismo ciclo, sigue donde iba", () => {
    const a = cambiar(inicio, S, false, el(10, 14)), r = cambiar(a.cycleStart, a.st, true, el(10, 29));
    expect(getWeekInfo(r.cycleStart, r.st, el(10, 29))).toMatchObject({ cycleNumber: 1, weekInCycle: 4 });
    expect(localDateStr(r.cycleStart)).toBe("2026-10-05");
  });
  it("mucho después, esta semana es la 1 de otro y el de antes conserva su comienzo", () => {
    const a = cambiar(inicio, S, false, el(12, 1)), hoy = new Date(2027, 2, 3, 18); // ciclo 2 apagado; miércoles 3/3
    const r = cambiar(a.cycleStart, a.st, true, hoy);
    expect(getWeekInfo(r.cycleStart, r.st, hoy)).toMatchObject({ cycleNumber: 3, weekInCycle: 1, isDeload: false });
    expect(fechasDeCiclo(r.cycleStart, r.st, 1, hoy)).toMatchObject({ desde: "2026-10-05", hasta: "2026-11-23" });
    expect(fechasDeCiclo(r.cycleStart, r.st, 2, hoy)).toMatchObject({ desde: "2026-11-23", hasta: "2027-03-01" });
  });
  it("prenderla y apagarla la misma semana deja todo como estaba", () => {
    const a = cambiar(inicio, S, false, el(10, 14)), hoy = new Date(2027, 2, 3, 18);
    const b = cambiar(a.cycleStart, a.st, true, hoy), c = cambiar(b.cycleStart, b.st, false, hoy);
    expect(getWeekInfo(c.cycleStart, c.st, hoy)).toEqual(getWeekInfo(a.cycleStart, a.st, hoy));
  });
});

describe("qué es cada semana del ciclo", () => {
  const con = (date) => ({ x_0: [{ date, reps: 5, kg: 70, deload: true }] });
  const tipos = (...a) => semanasDelCiclo(...a).map((s) => s.tipo[0]).join("");
  it("la primera es de adaptación sólo si venís de una descarga, y se sigue viendo después", () => {
    expect(tipos(inicio, S, { logs: con("2026-11-18"), ahora: el(12, 10) })).toBe("aeeeeed");
    expect(tipos(inicio, S, { logs: {}, ahora: el(12, 10) })).toBe("eeeeeed");
    expect(tipos(inicio, { ...S, adaptacionTrasDescarga: false }, { logs: con("2026-11-18"), ahora: el(12, 10) })).toBe("eeeeeed");
  });
  it("una descarga a pedido se ve en su semana", () => {
    expect(tipos(inicio, { ...S, descargaManual: 3 }, { ahora: el(10, 22) })).toBe("eedeeed");
  });
  it("cuenta los días de cada una", () => {
    const s = semanasDelCiclo(inicio, S, { dias: new Set(["2026-10-05", "2026-10-07", "2026-10-22"]), ahora: el(10, 22) });
    expect(s.map((x) => x.sesiones)).toEqual([2, 0, 1, 0, 0, 0, 0]);
  });
});

describe("sin descarga, tus últimas semanas", () => {
  const hoy = el(10, 22); // jueves de la semana del lunes 19/10
  it("ocho, la última es ésta, y las cerradas se suman aparte", () => {
    const u = ultimasSemanas(new Set(["2026-07-01", "2026-10-12", "2026-10-14", "2026-10-16", "2026-10-20"]), 3, hoy);
    expect(u.semanas).toHaveLength(8);
    expect(u.semanas.at(-1)).toMatchObject({ desde: "2026-10-19", estado: "actual", sesiones: 1, cumplida: false });
    expect(u.semanas.at(-2)).toMatchObject({ sesiones: 3, cumplida: true });
    expect(u).toMatchObject({ esta: 1, desde: "2026-08-31", hasta: "2026-10-26", antes: { semanas: 7, fuiste: 3, planeados: 21 } });
  });
  it("quien empezó hace dos semanas tiene lugar por delante, no ceros detrás", () => {
    const u = ultimasSemanas(new Set(["2026-10-13", "2026-10-20"]), 3, hoy);
    expect(u.semanas.map((s) => s.estado[0]).join("")).toBe("paffffff");
    expect(u.antes).toEqual({ semanas: 1, fuiste: 1, planeados: 3 });
  });
  it("sin nada anotado o sin cronograma, no inventa", () => {
    expect(ultimasSemanas(new Set(), 3, hoy)).toMatchObject({ esta: 0, antes: null });
    expect(ultimasSemanas(new Set(["2026-10-13"]), null, hoy).antes.planeados).toBe(null);
  });
});

describe("corregir cuándo empezó el ciclo en curso", () => {
  it("sigue siendo el mismo ciclo, con otra semana", () => {
    const hoy = el(12, 9); // ciclo 2 (desde el 23/11), semana 3
    const nuevo = corregirInicio(inicio, S, new Date(2026, 10, 30), hoy);
    expect(getWeekInfo(nuevo, S, hoy)).toMatchObject({ cycleNumber: 2, weekInCycle: 2 });
    expect(fechasDeCiclo(nuevo, S, 2, hoy).desde).toBe("2026-11-30");
  });
  it("sin ciclo todavía, es esa fecha", () => {
    const d = new Date(2026, 10, 30);
    expect(corregirInicio(null, S, d)).toBe(d);
  });
});
