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
    expect(a.alertas.some((x) => /biceps: 51 días/.test(x))).toBe(true);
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
