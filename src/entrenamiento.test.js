// Las cuentas de la lógica de entrenamiento con casos conocidos (antes,
// scripts/probar-logica.mjs, que sacaba las funciones de App.jsx como texto).
// npm test
import { describe, expect, it } from "vitest";
import { siguientePaso, cargaDeDescarga, repsDeDescarga, seriesDeAdaptacion, seriesDeDescarga, ejerciciosEnBaja, esDelDia, mejorMarcaDeSerie, superaMarca, suenaLaCampana, serieQueSigue } from "./entrenamiento.js";

describe("siguientePaso (doble progresión)", () => {
  it("con el mismo peso, una rep más", () => {
    expect(siguientePaso(80, 9, "8-12", 2.5)).toEqual({ kg: 80, reps: 10, motivo: "rep" });
  });
  it("al tope del rango sube el peso (2,5 sobre 80 es 3 %)", () => {
    expect(siguientePaso(80, 12, "8-12", 2.5)).toEqual({ kg: 82.5, reps: 8, motivo: "peso" });
  });
  it("con un salto de más del 10 %, primero dos reps arriba del tope", () => {
    expect(siguientePaso(10, 12, "8-12", 2.5)).toEqual({ kg: 10, reps: 13, motivo: "rep" });
    expect(siguientePaso(10, 14, "8-12", 2.5)).toEqual({ kg: 12.5, reps: 8, motivo: "peso" });
  });
  it("al fallo (RPE 9,5 o más) se repite; con RPE 8 sigue normal", () => {
    expect(siguientePaso(80, 9, "8-12", 2.5, { rpe: 10 })).toEqual({ kg: 80, reps: 9, motivo: "fallo" });
    expect(siguientePaso(80, 9, "8-12", 2.5, { rpe: 8 })).toEqual({ kg: 80, reps: 10, motivo: "rep" });
  });
  it("a peso corporal, sólo reps", () => {
    expect(siguientePaso(0, 8, "6-10", 2.5)).toEqual({ kg: 0, reps: 9, motivo: "rep" });
  });
  it("sin rango o sin reps no propone nada", () => {
    expect(siguientePaso(80, 8, "", 2.5)).toBeNull();
    expect(siguientePaso(80, 0, "8-12", 2.5)).toBeNull();
  });
});

describe("cargaDeDescarga", () => {
  it("casi todo el peso, a un peso que se puede cargar, y menos reps", () => {
    expect(cargaDeDescarga({ kg: 77.5, reps: 5 }, { pct: 0.9, salto: 2.5, unit: "kg" })).toEqual({ reps: 3, kg: 70, kgVista: 70 });
    expect(cargaDeDescarga({ kg: 85, reps: 8 }, { pct: 0.9, salto: 2.5, unit: "kg" })).toEqual({ reps: 5, kg: 77.5, kgVista: 77.5 });
  });
  it("al 100 %, el mismo peso con menos reps (4 x 8 x 100 pasa a 2 x 5 x 100)", () => {
    expect(cargaDeDescarga({ kg: 100, reps: 8 }, { pct: 1, salto: 2.5, unit: "kg" })).toEqual({ reps: 5, kg: 100, kgVista: 100 });
  });
  it("en libras, de a 5 lb; en una máquina de a 7 kg", () => {
    expect(cargaDeDescarga({ kg: 85, reps: 8 }, { pct: 0.9, salto: 5, unit: "lbs" }).kgVista).toBe(170);
    expect(cargaDeDescarga({ kg: 70, reps: 10 }, { pct: 0.9, salto: 7, unit: "kg" }).kgVista).toBe(63);
  });
  it("nunca más pesado que lo de siempre", () => {
    expect(cargaDeDescarga({ kg: 2.5, reps: 12 }, { pct: 0.9, salto: 2.5, unit: "kg" })).toEqual({ reps: 8, kg: 2.5, kgVista: 2.5 });
    expect(cargaDeDescarga({ kg: 10, reps: 10 }, { pct: 0.95, salto: 5, unit: "kg" }).kgVista).toBe(10);
  });
  it("a peso corporal, menos reps", () => {
    expect(cargaDeDescarga({ kg: 0, reps: 10 }, { pct: 0.9 })).toEqual({ reps: 6, kg: 0, kgVista: 0 });
  });
  it("en cardio, menos minutos", () => {
    expect(cargaDeDescarga({ minutes: 20 }, { pct: 0.9, cardio: true })).toEqual({ minutes: 15 });
  });
});

describe("repsDeDescarga y seriesDeAdaptacion", () => {
  it("saca 3 o 4 reps en las series largas y menos en las cortas", () => {
    expect([1, 2, 3, 5, 8, 10, 12, 15, 20].map(repsDeDescarga)).toEqual([1, 1, 2, 3, 5, 6, 8, 11, 16]);
  });
  it("tres cuartos de las series al volver de la descarga", () => {
    expect([1, 2, 3, 4, 5, 6].map(seriesDeAdaptacion)).toEqual([1, 2, 2, 3, 4, 5]);
  });
});

describe("seriesDeDescarga", () => {
  it("la mitad o un tercio, nunca menos de una", () => {
    expect([seriesDeDescarga(3, 2), seriesDeDescarga(4, 2), seriesDeDescarga(1, 2), seriesDeDescarga(5, 3)]).toEqual([2, 2, 1, 2]);
  });
});

describe("ejerciciosEnBaja", () => {
  const rutina = { push: { exercises: [
    { id: "banca", name: "Press banca", sets: [{}] },
    { id: "militar", name: "Press militar", sets: [{}] },
    { id: "fondos", name: "Fondos", sets: [{}] },
  ] } };
  const serie = (date, kg, reps) => ({ date, kg, reps });
  const logs = {
    banca_0: [serie("2026-10-08", 80, 8), serie("2026-10-15", 80, 9), serie("2026-10-22", 80, 7), serie("2026-10-29", 80, 6)],
    militar_0: [serie("2026-10-08", 40, 8), serie("2026-10-15", 40, 9), serie("2026-10-22", 37.5, 8), serie("2026-10-29", 37.5, 7)],
    // Subió el peso (la doble progresión): el 1RM estimado baja, pero no está en baja.
    fondos_0: [serie("2026-10-08", 20, 12), serie("2026-10-15", 20, 12), serie("2026-10-22", 22.5, 8), serie("2026-10-29", 22.5, 8)],
  };
  it("avisa en banca y militar, no en fondos (subió el peso)", () => {
    expect(ejerciciosEnBaja(logs, rutina, "2026-11-05")).toEqual(["Press banca", "Press militar"]);
  });
  it("sin sesiones de las dos últimas semanas, no avisa", () => {
    expect(ejerciciosEnBaja(logs, rutina, "2026-12-20")).toEqual([]);
  });
});

import { planDeEntrenador } from "./entrenamiento.js";
describe("planDeEntrenador", () => {
  it("el principiante da un paso por semana, sin saltos bruscos", () => {
    const p = planDeEntrenador({ kg: 80, reps: 8 }, { repRange: "8-10", salto: 2.5, semanas: 4, cadencia: "principiante" });
    expect(p.map((e) => `${e.reps}x${e.kg}`)).toEqual(["9x80", "10x80", "8x82.5", "9x82.5"]);
  });
  it("el intermedio consolida una de cada tres semanas", () => {
    const p = planDeEntrenador({ kg: 80, reps: 8 }, { repRange: "8-12", salto: 2.5, semanas: 3, cadencia: "intermedio", desde: 2 });
    expect(p.map((e) => [e.week, e.reps, e.kg])).toEqual([[2, 9, 80], [3, 10, 80], [4, 10, 80]]);
  });
  it("con una máquina de 15 lb y poco peso, suma reps antes de saltar", () => {
    const p = planDeEntrenador({ kg: 60, reps: 12 }, { repRange: "10-12", salto: 15, semanas: 3, cadencia: "principiante" });
    expect(p.map((e) => `${e.reps}x${e.kg}`)).toEqual(["13x60", "14x60", "10x75"]);
  });
  it("mantener no sube nada", () => {
    const p = planDeEntrenador({ kg: 50, reps: 10 }, { repRange: "8-12", semanas: 3, cadencia: "mantenimiento" });
    expect(new Set(p.map((e) => `${e.reps}x${e.kg}`)).size).toBe(1);
  });
});

import { equilibrarReps, redondearConReps } from "./entrenamiento.js";
describe("redondeos coherentes", () => {
  it("si el peso sube al redondear, baja una rep", () => {
    // 8 × 76 → 77,5: mismo esfuerzo con una rep menos (≈7,4 → 7)
    expect(equilibrarReps(76, 77.5, 8)).toBe(7);
  });
  it("si baja mucho, sube una rep", () => {
    expect(equilibrarReps(40, 37.5, 10)).toBe(12);
  });
  it("una diferencia chica no toca las reps", () => {
    expect(equilibrarReps(63.75, 62.5, 8)).toBe(8);
  });
  it("nunca cambia más de dos reps ni baja de una", () => {
    expect(equilibrarReps(20, 30, 5)).toBe(3);
    expect(equilibrarReps(20, 30, 1)).toBe(1);
  });
  it("redondea al salto de una máquina de 7 kg y ajusta", () => {
    expect(redondearConReps(66, 10, 7)).toEqual({ kg: 63, reps: 12 });
  });
  it("un múltiplo justo no baja otro salto (consultor, 22/12)", () => {
    expect(redondearConReps(45, 8, 2.5, { hacia: "abajo" })).toEqual({ kg: 45, reps: 8 });
    expect(redondearConReps(40, 8, 5, { hacia: "abajo" })).toEqual({ kg: 40, reps: 8 });
    expect(redondearConReps(22.5, 8, 2.5, { hacia: "abajo" })).toEqual({ kg: 22.5, reps: 8 });
    expect(redondearConReps(45, 8, 2.5, { hacia: "arriba" }).kg).toBe(45);
    expect(redondearConReps(46, 8, 2.5, { hacia: "abajo" }).kg).toBe(45);
    expect(redondearConReps(44, 8, 2.5, { hacia: "arriba" }).kg).toBe(45);
  });
});

import { resumenDeCiclo } from "./entrenamiento.js";
describe("resumenDeCiclo", () => {
  const logs = {
    press_0: [{ date: "2026-08-01", kg: 70, reps: 8 }, { date: "2026-09-20", kg: 75, reps: 8 }],
    press_1: [{ date: "2026-08-01", kg: 72.5, reps: 6 }, { date: "2026-09-25", kg: 60, reps: 8, deload: true }],
    remo_0: [{ date: "2026-08-10", kg: 60, reps: 10 }, { date: "2026-09-18", kg: 55, reps: 10 }],
    fondos_0: [{ date: "2026-09-19", kg: 0, reps: 12 }],
    cinta_0: [{ date: "2026-09-19", minutes: 20 }],
    viejo_0: [{ date: "2026-07-01", kg: 40, reps: 10 }],
  };
  const r = resumenDeCiclo(logs, "2026-09-14", "2026-11-02");
  it("compara lo mejor de antes con lo mejor del ciclo, sin la descarga ni el cardio", () => {
    const press = r.filas.find((f) => f.id === "press");
    expect(press.antes).toMatchObject({ kg: 70, reps: 8 });
    expect(press.ahora).toMatchObject({ kg: 75, reps: 8 });
    expect(press.esRecord).toBe(true);
    expect(press.cambio).toBeGreaterThan(6);
    expect(r.filas.some((f) => f.id === "cinta")).toBe(false);
    expect(r.filas.some((f) => f.id === "viejo")).toBe(false);
  });
  it("lo que bajó no es récord, y lo nuevo se marca como nuevo", () => {
    expect(r.filas.find((f) => f.id === "remo").esRecord).toBe(false);
    expect(r.filas.find((f) => f.id === "fondos")).toMatchObject({ nuevo: true, corporal: true });
    expect(r.records).toBe(1);
    expect(r.filas[0].id).toBe("press");
  });
  it("no mezcla kilos con reps a peso corporal", () => {
    const uno = (l) => resumenDeCiclo({ dominadas_0: l }, "2026-09-14", "2026-11-02").filas[0];
    const antes = { date: "2026-08-01", kg: 0, reps: 10 };
    // Sumó lastre: no hay con qué comparar, no "bajó un 50 %".
    expect(uno([antes, { date: "2026-09-20", kg: 5, reps: 5 }])).toMatchObject({ nuevo: true, cambio: null, corporal: false });
    // Hizo de las dos: se compara lo que tiene en los dos lados.
    expect(uno([antes, { date: "2026-09-20", kg: 5, reps: 5 }, { date: "2026-09-21", kg: 0, reps: 12 }])).toMatchObject({ corporal: true, cambio: 20, esRecord: true });
  });
});

describe("esDelDia", () => {
  const fechas = { piernas1: new Set(["2026-11-02"]), piernas2: new Set(["2026-11-05"]) };
  it("una serie nueva va con su día", () => {
    expect(esDelDia({ date: "2026-11-09", dia: "piernas1" }, "piernas1", fechas)).toBe(true);
    expect(esDelDia({ date: "2026-11-09", dia: "piernas1" }, "piernas2", fechas)).toBe(false);
  });
  it("una de antes se ubica por la sesión de esa fecha", () => {
    expect(esDelDia({ date: "2026-11-05" }, "piernas2", fechas)).toBe(true);
    expect(esDelDia({ date: "2026-11-05" }, "piernas1", fechas)).toBe(false);
  });
  it("la que no se puede ubicar cuenta para los dos", () => {
    expect(esDelDia({ date: "2026-10-01" }, "piernas1", fechas)).toBe(true);
    expect(esDelDia({ date: "2026-10-01" }, "piernas2", fechas)).toBe(true);
  });
});

import { puntajeAsistencia, puntajeMejorVersion, fechaDelAnio, puntajeCarga, puntajeConstancia, notaDeLaSemana } from "./entrenamiento";
describe("los puntajes de la semana", () => {
  it("asistencia: todos los días planeados y completos es 10", () => {
    expect(puntajeAsistencia({ planeados: 4, sesiones: [1, 2, 3, 4].map((d) => ({ date: `2026-11-0${d}`, completionPct: 100 })) }).puntaje).toBe(10);
  });
  it("asistencia: 3 de 4 días al 80 %", () => {
    const r = puntajeAsistencia({ planeados: 4, sesiones: [1, 2, 3].map((d) => ({ date: `2026-11-0${d}`, completionPct: 80 })) });
    expect(r.puntaje).toBe(7.7); expect(r.dias).toBe(3);
  });
  it("asistencia: ir de más no pasa de 10, y sin ir es 0", () => {
    expect(puntajeAsistencia({ planeados: 2, sesiones: [1, 2, 3].map((d) => ({ date: `2026-11-0${d}` })) }).puntaje).toBe(10);
    expect(puntajeAsistencia({ planeados: 3, sesiones: [] }).puntaje).toBe(0);
  });
  it("mejor versión: igualar tu récord es 10; 10 % abajo es 5", () => {
    const logs = {
      press_0: [{ date: "2026-10-01", reps: 5, kg: 100 }, { date: "2026-11-03", reps: 5, kg: 100 }],
      sentadilla_0: [{ date: "2026-10-01", reps: 5, kg: 100 }, { date: "2026-11-04", reps: 5, kg: 90 }],
      remo_0: [{ date: "2026-10-01", reps: 8, kg: 60 }],
    };
    const r = puntajeMejorVersion(logs, "2026-11-02", "2026-11-08");
    expect(r.ejercicios).toBe(2); expect(r.enSuMejor).toBe(1); expect(r.puntaje).toBe(7.5);
  });
  it("mejor versión: no cuenta la descarga ni lo de después", () => {
    const logs = { press_0: [{ date: "2026-10-01", reps: 5, kg: 100 }, { date: "2026-11-03", reps: 5, kg: 80, deload: true }, { date: "2026-11-20", reps: 5, kg: 120 }] };
    expect(puntajeMejorVersion(logs, "2026-11-02", "2026-11-08").puntaje).toBe(null);
  });
  it("la fecha de tu año, como Spotify", () => {
    expect(fechaDelAnio(2024)).toBe("2024-12-04"); expect(fechaDelAnio(2025)).toBe("2025-12-03"); expect(fechaDelAnio(2023)).toBe("2023-11-29"); expect(fechaDelAnio(2026)).toBe("2026-12-02");
  });
});

describe("las otras notas de la semana", () => {
  it("la carga: el promedio es 10 y cada 10 % abajo resta un punto", () => {
    expect(puntajeCarga(1000, [1000, 1000]).puntaje).toBe(10);
    expect(puntajeCarga(800, [1000, 1000, 0]).puntaje).toBe(8);
    expect(puntajeCarga(1500, [1000, 1000]).puntaje).toBe(10);
    expect(puntajeCarga(500, [1000]).puntaje).toBe(null);
  });
  it("la constancia: cuatro semanas seguidas es 10", () => {
    expect(puntajeConstancia(1).puntaje).toBe(2.5);
    expect(puntajeConstancia(6).puntaje).toBe(10);
  });
  it("la nota: el promedio y la más baja si no es casi 10", () => {
    expect(notaDeLaSemana({ a: 8, b: 6, c: null })).toEqual({ nota: 7, masBaja: "b" });
    expect(notaDeLaSemana({ a: 10, b: 9.6 }).masBaja).toBe(null);
  });
});

import { notasDelAnio } from "./entrenamiento";
describe("notasDelAnio", () => {
  it("cuenta la asistencia desde la primera semana del año", () => {
    // Del lunes 5/10 al domingo 1/11: cuatro semanas posibles, cuatro activas.
    const r = notasDelAnio({ fechas: ["2026-10-05", "2026-10-13", "2026-10-21", "2026-10-29"], hasta: "2026-11-01" });
    expect(r.notas.asistencia).toBe(10);
    const media = notasDelAnio({ fechas: ["2026-10-05", "2026-10-21"], hasta: "2026-11-01" });
    expect(media.notas.asistencia).toBeCloseTo(5.6, 1);
    expect(notasDelAnio({ fechas: ["2026-10-19"], hasta: "2026-11-01" }).notas.asistencia).toBe(null);
  });
  it("rendimiento: qué parte de los ejercicios superó su marca", () => {
    const filas = [{ antes: {}, esRecord: true }, { antes: {}, esRecord: false }, { antes: {}, esRecord: true }, { antes: {}, esRecord: false }, { antes: null, esRecord: false }];
    expect(notasDelAnio({ filas }).notas.mejor).toBe(5);
    expect(notasDelAnio({ filas: filas.slice(0, 2) }).notas.mejor).toBe(null);
  });
  it("carga: los últimos meses contra los primeros", () => {
    expect(notasDelAnio({ volumenPorMes: [100, 100, 100, 0, 120, 120, 120] }).notas.carga).toBe(10);
    expect(notasDelAnio({ volumenPorMes: [100, 100, 100, 100] }).notas.carga).toBe(9.1);
    // Un mes parado al final cuenta.
    expect(notasDelAnio({ volumenPorMes: [100, 100, 100, 0, 0, 50] }).notas.carga).toBeLessThan(5);
    expect(notasDelAnio({ volumenPorMes: [100, 100, 100] }).notas.carga).toBe(null);
  });
  it("constancia y la nota", () => {
    const r = notasDelAnio({ fechas: ["2026-01-05"], hasta: "2026-12-31", racha: 6 });
    expect(r.notas.constancia).toBe(5);
    // Empezó hace 8 semanas y fue las 8: constancia 10.
    expect(notasDelAnio({ fechas: ["2026-11-02"], hasta: "2026-12-27", racha: 8 }).notas.constancia).toBe(10);
  });
});

// LAS MARCAS SON SAGRADAS (21/12): la vez pasada sale siempre que haya algo.
import { marcasDeLaSerie, ultimaVezDe, textoDeMarca } from "./entrenamiento.js";
describe("marcasDeLaSerie", () => {
  const hoy = "2026-12-21";
  it("lo último antes de hoy, sin descargas", () => {
    const h = [{ date: "2026-12-10", reps: 8, kg: 80 }, { date: "2026-12-14", reps: 5, kg: 60, deload: true }, { date: hoy, reps: 9, kg: 80 }];
    expect(ultimaVezDe(h, hoy)).toMatchObject({ date: "2026-12-10", reps: 8 });
  });
  it("un día sin historia usa la del ejercicio entero", () => {
    const delDia = { press_0: [] };
    const todos = { press_0: [{ date: "2026-12-15", reps: 8, kg: 70, dia: "dia1" }] };
    expect(marcasDeLaSerie(delDia, todos, "press", 0, hoy)).toMatchObject({ reps: 8, kg: 70 });
  });
  it("una serie nueva usa la anterior más cercana y lo marca", () => {
    const logs = { press_0: [{ date: "2026-12-15", reps: 10, kg: 70 }], press_1: [{ date: "2026-12-15", reps: 8, kg: 75 }] };
    expect(marcasDeLaSerie(logs, null, "press", 3, hoy)).toMatchObject({ reps: 8, kg: 75, deSerie: 2 });
  });
  it("sin nada, null", () => {
    expect(marcasDeLaSerie({}, null, "press", 0, hoy)).toBe(null);
  });
  it("el cardio cuenta por minutos", () => {
    expect(ultimaVezDe([{ date: "2026-12-01", minutes: 25 }], hoy)).toMatchObject({ minutes: 25 });
  });
});
describe("textoDeMarca", () => {
  it("con peso, a un lado, a peso corporal, cardio y libras", () => {
    expect(textoDeMarca({ reps: 8, kg: 82.5 })).toBe("8 × 82,5");
    expect(textoDeMarca({ reps: 5, kg: 20, lados: { i: 7, d: 5 } })).toBe("7/5 × 20");
    expect(textoDeMarca({ reps: 12, kg: 0 })).toBe("12 reps");
    expect(textoDeMarca({ minutes: 25 })).toBe("25 min");
    expect(textoDeMarca({ reps: 8, kg: 100 }, (k) => Math.round(k * 2.20462 * 4) / 4)).toBe("8 × 220,5");
  });
});
import { planDeEntrenador as planEnt } from "./entrenamiento.js";
describe("planDeEntrenador sin rango", () => {
  it("el rango queda fijo y el peso sube", () => {
    const plan = planEnt({ kg: 60, reps: 8 }, { repRange: null, salto: 2.5, semanas: 6, cadencia: "principiante" });
    expect(Math.max(...plan.map((e) => e.reps))).toBeLessThanOrEqual(10);
    expect(plan.some((e) => e.kg > 60)).toBe(true);
  });
});

import { kgToDisplay as aLb, displayToKg as aKg } from "./utils.js";
describe("libras de ida y vuelta", () => {
  it("toda carga de 45 a 315 lb vuelve igual", () => {
    for (let lb = 45; lb <= 315; lb += 2.5) expect(aLb(aKg(lb, "lbs"), "lbs")).toBe(lb);
  });
});

import { copiasDeRutina, fechasDeSesiones, historiaDeCopia, ultimaDeCopia, suenaAPesoCorporal, redondearAlSalto, planDeEntrenador as planCorporal } from "./entrenamiento.js";
describe("el plan a peso corporal, sin salto y en libras (22/12)", () => {
  it("a peso corporal suma reps y nunca kilos", () => {
    const p = planCorporal({ kg: 0, reps: 10 }, { repRange: "8-12", desde: 1, semanas: 4, nivel: "principiante" });
    expect(p.every((e) => e.kg === 0)).toBe(true);
    expect(p[3].reps).toBeGreaterThan(p[0].reps);
  });
  it("sin salto, al tope se queda", () => {
    expect(siguientePaso(60, 12, "8-12", 0)).toMatchObject({ kg: 60, reps: 12 });
  });
  it("en libras no redondea a cuartos de kilo", () => {
    expect(aLb(siguientePaso(aKg(100, "lbs"), 10, "8-10", aKg(5, "lbs")).kg, "lbs")).toBe(105);
    expect(redondearAlSalto(61.13, 2.5)).toBe(61.25);
    expect(aLb(redondearConReps(aKg(100, "lbs") * 0.9, 8, aKg(5, "lbs"), { hacia: "abajo" }).kg, "lbs")).toBe(90);
  });
});
describe("las copias de un ejercicio en dos días", () => {
  const model = { dayOrder: ["a", "b"], days: { a: { exercises: [{ id: "x" }, { id: "x" }, { id: "y" }] }, b: { exercises: [{ id: "x" }] } } };
  const [xa, y, xb] = copiasDeRutina(model);
  it("una por día, y sólo el que está en dos se marca", () => {
    expect([xa.pk, y.pk, xb.pk]).toEqual(["a|x", "a|y", "b|x"]);
    expect([xa.repetido, y.repetido, xb.repetido]).toEqual([true, false, true]);
    expect(copiasDeRutina(null)).toEqual([]);
  });
  it("cada una con su historia; lo viejo sin día, por las sesiones", () => {
    const logs = { x_0: [{ date: "2026-12-01", kg: 30, reps: 8 }, { date: "2026-12-03", kg: 20, reps: 12, dia: "b" }] };
    const fechas = fechasDeSesiones([{ dayKey: "a", date: "2026-12-01" }]);
    expect(historiaDeCopia(logs, xa, 0, fechas).map((h) => h.kg)).toEqual([30]);
    expect(historiaDeCopia(logs, xb, 0, fechas).map((h) => h.kg)).toEqual([20]);
  });
  it("si ese día no la hizo nunca, parte de lo del ejercicio", () => {
    const logs = { x_0: [{ date: "2026-12-03", kg: 20, reps: 12, dia: "b" }] };
    expect(ultimaDeCopia(logs, xa, 0, {})).toMatchObject({ kg: 20 });
    expect(ultimaDeCopia({}, xa, 0, {})).toBe(null);
  });
  it("reconoce los de peso corporal por el nombre", () => {
    expect(["Dominadas", "Fondos en paralelas", "Flexiones"].every(suenaAPesoCorporal)).toBe(true);
    expect(["Dominadas asistidas", "Press Banca", "Crunch en polea", undefined].some(suenaAPesoCorporal)).toBe(false);
  });
});

describe("la campana, serie por serie", () => {
  const HOY = "2026-12-22";
  const antes = (kg, reps, extra = {}) => ({ date: "2026-12-15", kg, reps, ...extra });
  const suena = (marca, historia, extra = {}) => suenaLaCampana({ marca, mejor: mejorMarcaDeSerie(historia, HOY, extra.manual), ...extra });
  it("el ejemplo del pedido: 100 × 3 donde tenías 100 × 2, con 100 × 5 en la primera", () => {
    const primera = [antes(100, 4)], segunda = [antes(100, 2)];
    expect(suena({ kg: 100, reps: 5 }, primera)).toBe(true);
    expect(suena({ kg: 100, reps: 3 }, segunda)).toBe(true);
    // Y no es récord del ejercicio entero: no lleva la imagen ni el magnesio.
    expect(superaMarca({ kg: 100, reps: 3 }, mejorMarcaDeSerie([...primera, ...segunda], HOY))).toBe(false);
  });
  it("igualar o bajar no suena, y sin marca previa tampoco", () => {
    expect(suena({ kg: 100, reps: 2 }, [antes(100, 2)])).toBe(false);
    expect(suena({ kg: 95, reps: 2 }, [antes(100, 2)])).toBe(false);
    expect(suena({ kg: 100, reps: 3 }, [])).toBe(false);
  });
  it("la descarga no cuenta, ni suena; la adaptación tampoco suena", () => {
    expect(suena({ kg: 80, reps: 5 }, [antes(60, 5, { deload: true })])).toBe(false);
    expect(suena({ kg: 80, reps: 5 }, [antes(100, 2), antes(120, 5, { deload: true })].slice(1))).toBe(false);
    expect(suena({ kg: 100, reps: 3, deload: true }, [antes(100, 2)])).toBe(false);
    expect(suena({ kg: 100, reps: 3 }, [antes(100, 2)], { adaptacion: true })).toBe(false);
  });
  it("corregir una serie que ya sonó no vuelve a sonar; si no había sonado, sí", () => {
    expect(suena({ kg: 100, reps: 4 }, [antes(100, 2)], { guardadaHoy: { kg: 100, reps: 3 } })).toBe(false);
    expect(suena({ kg: 100, reps: 4 }, [antes(100, 2)], { guardadaHoy: { kg: 100, reps: 1 } })).toBe(true);
  });
  it("lo de hoy no es la marca a superar", () => {
    expect(suena({ kg: 100, reps: 3 }, [antes(100, 2), { date: HOY, kg: 625, reps: 3 }])).toBe(true);
  });
  it("a peso corporal se compara en reps, y no se mezcla con lo que lleva kilos", () => {
    expect(suena({ kg: 0, reps: 9 }, [antes(0, 8)])).toBe(true);
    expect(suena({ kg: 0, reps: 9 }, [antes(20, 5)])).toBe(false);
    expect(suena({ kg: 20, reps: 5 }, [antes(0, 12)])).toBe(false);
  });
  it("el récord corregido a mano manda", () => {
    expect(suena({ kg: 100, reps: 3 }, [antes(100, 2)], { manual: { kg: 110, reps: 5 } })).toBe(false);
    expect(suena({ kg: 100, reps: 3 }, [antes(120, 5)], { manual: { kg: 100, reps: 2 } })).toBe(true);
  });
});

describe("serieQueSigue (el widget Hoy, entrenando)", () => {
  const ej = (id, n) => ({ id, sets: Array(n).fill({}) });
  const [a, b, c] = [ej("a", 2), ej("b", 2), ej("c", 1)];
  const con = (...k) => (ex, i) => k.includes(`${ex.id}${i}`);
  const cual = (g, ...k) => { const r = serieQueSigue(g, con(...k)); return r && `${r.ex.id}${r.i}`; };
  it("arranca por la primera y sigue en el mismo ejercicio", () => {
    expect(cual([[a], [b], [c]])).toBe("a0");
    expect(cual([[a], [b], [c]], "a0")).toBe("a1");
    expect(cual([[a], [b], [c]], "a0", "a1")).toBe("b0");
  });
  it("en desorden: primero los de abajo que faltan, después los de arriba", () => {
    expect(cual([[a], [b], [c]], "b0", "b1")).toBe("c0");
    expect(cual([[a], [b], [c]], "b0", "b1", "c0")).toBe("a0");
  });
  it("una superserie va por vueltas", () => {
    expect(cual([[a, b], [c]], "a0")).toBe("b0");
    expect(cual([[a, b], [c]], "a0", "b0")).toBe("a1");
  });
  it("sin nada pendiente, null", () => {
    expect(cual([[c]], "c0")).toBeNull();
    expect(serieQueSigue([], () => false)).toBeNull();
  });
});
