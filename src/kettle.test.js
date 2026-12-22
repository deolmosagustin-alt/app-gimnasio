import { describe, it, expect } from "vitest";
import { analisisParaKettle, consultaKettle, leerConsulta, lunesDe, serieCorta } from "./kettle";

const INFO = { press_banca: { nombre: "Press Banca", grupo: "pectoral_medio" }, dominadas: { nombre: "Dominadas", grupo: "dorsales" }, curl: { nombre: "Curl", grupo: "biceps" } };
const info = (id) => INFO[id] || null;
// Press banca: sube cuatro semanas y después se estanca seis.
const fechas = ["2026-10-05", "2026-10-12", "2026-10-19", "2026-10-26", "2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30", "2026-12-07"];
const kgs = [70, 72.5, 75, 77.5, 77.5, 77.5, 77.5, 77.5, 77.5, 77.5];
const logs = {
  press_banca_0: fechas.map((d, i) => ({ date: d, kg: kgs[i], reps: 8, rpe: i > 6 ? 9 : 7 })),
  press_banca_1: fechas.map((d, i) => ({ date: d, kg: kgs[i], reps: 7 })),
  dominadas_0: [{ date: "2026-12-07", kg: 0, reps: 8 }, { date: "2026-11-30", kg: 0, reps: 7 }],
  curl_0: [{ date: "2026-10-20", kg: 12, reps: 10 }],
};

describe("analisisParaKettle", () => {
  const a = analisisParaKettle({ logs, hoy: "2026-12-10", info, planeadosPorSemana: 3 });
  it("da las últimas veces serie por serie", () => {
    const pb = a.ejercicios.find((e) => e.n === "Press Banca");
    expect(pb.ult[0]).toBe("07/12: 8x77.5, 7x77.5 @9");
    expect(pb.veces).toBe(10);
  });
  it("detecta el estancamiento con números", () => {
    const pb = a.ejercicios.find((e) => e.n === "Press Banca");
    expect(pb.tendencia).toBe("estancado");
    expect(pb.semanasSinRecord).toBeGreaterThanOrEqual(6);
    expect(a.alertas.some((x) => /Press Banca: \d+ semanas sin récord/.test(x))).toBe(true);
  });
  it("el 1RM estimado por semana, null donde no entrenó", () => {
    const pb = a.ejercicios.find((e) => e.n === "Press Banca");
    expect(pb.e1rmPorSemana8).toHaveLength(8);
    expect(pb.e1rmPorSemana8.at(-1)).toBe(98.2);
  });
  it("a peso corporal cuenta reps", () => {
    const d = a.ejercicios.find((e) => e.n === "Dominadas");
    expect(d.mejor).toMatch(/^8 el 07\/12/);
    expect(d.repsPorSemana8.at(-1)).toBe(8);
  });
  it("avisa del músculo abandonado y la suba de esfuerzo", () => {
    expect(a.alertas.some((x) => /Sin entrenar hace dos semanas o más: .*biceps \(51 días\)/.test(x))).toBe(true);
    expect(a.recuperacion.rpe2sem).toBe(9);
  });
  it("asistencia contra el cronograma", () => {
    expect(a.asistencia.diasPorSemana6).toHaveLength(6);
    expect(a.asistencia.planeadosPorSemana).toBe(3);
  });
});

describe("la consulta", () => {
  it("historial de un ejercicio", () => {
    const t = consultaKettle({ tipo: "historial", ejercicio: "banca" }, { logs, info, buscar: (n) => (/banca/.test(n) ? "press_banca" : null), hoy: "2026-12-10" });
    expect(t).toMatch(/10 sesiones/);
    expect(t).toMatch(/2026-10-05: 8x70@7, 7x70/);
  });
  it("lo de un período", () => {
    const t = consultaKettle({ tipo: "periodo", desde: "2026-12-01", hasta: "2026-12-10" }, { logs, info, hoy: "2026-12-10" });
    expect(t).toMatch(/2026-12-07: /);
    expect(t).not.toMatch(/2026-11-30/);
  });
  it("lee el bloque", () => {
    const r = leerConsulta('Dejame ver.\n###CONSULTA###{"tipo":"historial","ejercicio":"Press Banca"}###FIN###');
    expect(r.consulta.ejercicio).toBe("Press Banca");
    expect(r.text).toBe("Dejame ver.");
    expect(leerConsulta("hola").consulta).toBe(null);
  });
});

describe("piezas", () => {
  it("lunes y series", () => {
    expect(lunesDe("2026-12-10")).toBe("2026-12-07");
    expect(serieCorta({ reps: 8, kg: 80 })).toBe("8x80");
    expect(serieCorta({ minutes: 20 })).toBe("20min");
    expect(serieCorta({ reps: 7, kg: 20, lados: { i: 8, d: 7 } })).toBe("8/7x20");
  });
});

describe("los casos límite del 22/12", () => {
  it("sin historial: nada de faltas ni alertas", () => {
    const a = analisisParaKettle({ logs: {}, hoy: "2026-12-10", planeadosPorSemana: 3 });
    expect(a.alertas).toEqual([]);
    expect(a.ejercicios).toEqual([]);
    expect(a.asistencia.semanasCompletas).toBeUndefined();
    expect(analisisParaKettle({ logs: null, sesiones: null, hoy: "2026-12-10" }).ejercicios).toEqual([]);
  });
  it("quien empezó hace dos semanas no faltó las tres de antes", () => {
    const l = { x_0: ["2026-11-30", "2026-12-02", "2026-12-04", "2026-12-07"].map((date) => ({ date, kg: 40, reps: 8 })) };
    const a = analisisParaKettle({ logs: l, hoy: "2026-12-10", planeadosPorSemana: 3 });
    expect(a.asistencia.semanasCompletas).toBe("1 de 1");
    expect(a.alertas.some((x) => /Asistencia/.test(x))).toBe(false);
  });
  it("lo general va primero, aunque haya muchos ejercicios con alertas", () => {
    const l = {};
    for (let k = 0; k < 14; k++) l[`e${k}_0`] = fechas.map((date) => ({ date, kg: 60, reps: 8 }));
    const a = analisisParaKettle({ logs: l, hoy: "2026-12-10", planeadosPorSemana: 3 });
    expect(a.alertas).toHaveLength(10);
    expect(a.alertas[0]).toMatch(/^Asistencia/);
  });
  it("en libras, los números como los ve la persona", () => {
    const l = { press_banca_0: [{ date: "2026-12-07", kg: 45.359, reps: 8 }] };
    const e = analisisParaKettle({ logs: l, hoy: "2026-12-10", info, unidad: "lbs" }).ejercicios[0];
    expect(e.ult[0]).toBe("07/12: 8x100");
    expect(e.mejor).toMatch(/^8x100 /);
    expect(consultaKettle({ tipo: "historial" }, { logs: l, info, buscar: () => "press_banca", hoy: "2026-12-10", unidad: "lbs" })).toMatch(/reps x lb.*\n2026-12-07: 8x100/);
  });
  it("en dos días dice de cuál es cada vez", () => {
    const e = analisisParaKettle({ logs: { curl_0: [{ date: "2026-12-07", kg: 12, reps: 8, dia: "a" }] }, hoy: "2026-12-10", info, diaDe: (id, d, h) => (h.dia === "a" ? "Brazos A" : null) }).ejercicios[0];
    expect(e.ult[0]).toBe("07/12 (Brazos A): 8x12");
  });
  it("a un lado y a peso corporal, y registros rotos", () => {
    expect(serieCorta({ reps: 7, kg: 0, lados: { i: 8, d: 7 } })).toBe("8/7");
    const a = analisisParaKettle({ logs: { curl_0: [{ date: "nada", kg: 12, reps: 8 }, null, { date: "2026-12-07", kg: 12, reps: 8 }] }, hoy: "2026-12-10", info });
    expect(a.ejercicios[0].veces).toBe(1);
    expect(JSON.stringify(a)).not.toMatch(/NaN/);
  });
  it("una consulta sin registros dice de qué sí hay", () => {
    expect(consultaKettle({ tipo: "historial", ejercicio: "remo" }, { logs, info, hoy: "2026-12-10" })).toMatch(/Tiene registros de: .*Press Banca/);
    expect(consultaKettle({ tipo: "periodo", desde: "ayer", hasta: "x" }, { logs, info, hoy: "2026-12-10" })).toMatch(/entre 2026-11-27 y 2026-12-10/);
    expect(leerConsulta('###CONSULTA###{"tipo":"historial","ejercicio":"Remo"}').consulta.ejercicio).toBe("Remo");
  });
  it("los músculos olvidados, en un solo aviso", () => {
    const l = { curl_0: [{ date: "2026-12-08", kg: 12, reps: 8 }], press_banca_0: [{ date: "2026-11-20", kg: 80, reps: 8 }] };
    const una = analisisParaKettle({ logs: { ...l, dominadas_0: [{ date: "2026-11-18", kg: 0, reps: 8 }] }, hoy: "2026-12-10", info });
    expect(una.alertas.filter((x) => /Sin entrenar hace/.test(x))).toEqual(["Sin entrenar hace dos semanas o más: dorsales (22 días), pectoral_medio (20 días)"]);
    expect(una.musculos.biceps).toBe("0, 0, 0, 1 (hace 2 días)");
    const parado = analisisParaKettle({ logs: { press_banca_0: [{ date: "2026-11-20", kg: 80, reps: 8 }] }, hoy: "2026-12-10", info });
    expect(parado.alertas.filter((x) => /días sin entrenar nada/.test(x))).toHaveLength(1);
  });
});
