import { describe, it, expect } from "vitest";
import { fechaDeSesion, hoyDeEntrenar, sesionTerminada, sesionQueSeCierra, sinSesion } from "./sesiones.js";

const d = (s) => new Date(s); // hora local
const activa = { dayKey: "push", startedAt: d("2026-12-20T23:30:00").toISOString() };
const s = (date, extra = {}) => ({ date, kg: 80, reps: 8, ...extra });

describe("fechaDeSesion (2.14: pasar la medianoche)", () => {
  it("queda en el día que empezó si ahí está el trabajo", () => {
    const logs = { press_0: [s("2026-12-20")], press_1: [s("2026-12-20")], press_2: [s("2026-12-21")] };
    expect(fechaDeSesion(activa.startedAt, logs, ["press"], d("2026-12-21T00:20:00"))).toBe("2026-12-20");
  });
  it("si empezó 23:58 y todo fue después, queda en el nuevo", () => {
    expect(fechaDeSesion(activa.startedAt, { press_0: [s("2026-12-21")] }, ["press"], d("2026-12-21T00:50:00"))).toBe("2026-12-21");
  });
  it("una olvidada dos días no se corre a hoy", () => {
    expect(fechaDeSesion(activa.startedAt, { press_0: [s("2026-12-20")] }, ["press"], d("2026-12-22T10:00:00"))).toBe("2026-12-20");
  });
  it("sin series, el día que empezó; sin inicio o con la hora del teléfono atrasada, hoy", () => {
    expect(fechaDeSesion(activa.startedAt, {}, ["press"], d("2026-12-21T00:20:00"))).toBe("2026-12-20");
    expect(fechaDeSesion(null, {}, [], d("2026-12-21T10:00:00"))).toBe("2026-12-21");
    expect(fechaDeSesion(activa.startedAt, {}, [], d("2026-12-19T10:00:00"))).toBe("2026-12-19");
  });
});

describe("sesionQueSeCierra (2.12: iniciar otro día)", () => {
  const ahora = d("2026-12-21T00:20:00");
  it("guarda la de antes con su rutina y sus ejercicios", () => {
    const r = sesionQueSeCierra(activa, { logs: { press_0: [s("2026-12-20")] }, exerciseIds: ["press"], routineId: "r1", ahora });
    expect(r).toEqual({ date: "2026-12-20", dayKey: "push", startedAt: activa.startedAt, endedAt: ahora.toISOString(), routineId: "r1", dayExerciseIds: ["press"] });
  });
  it("sin nada anotado no inventa un día entrenado", () => {
    expect(sesionQueSeCierra(activa, { logs: { press_0: [s("2026-12-20", { noSession: true })], remo_0: [s("2026-12-20")] }, exerciseIds: ["press"], ahora })).toBe(null);
    expect(sesionQueSeCierra(null, { logs: {}, ahora })).toBe(null);
  });
  it("una olvidada no suma horas", () => {
    const r = sesionQueSeCierra(activa, { logs: { press_0: [s("2026-12-20")] }, exerciseIds: ["press"], ahora: d("2026-12-21T19:00:00") });
    expect(r.endedAt).toBe(activa.startedAt);
  });
  it("la de descarga queda marcada", () => expect(sesionTerminada({ ...activa, deload: true }, { ahora }).deload).toBe(true));
});

describe("hoyDeEntrenar (pasar la medianoche entrenando)", () => {
  it("sigue siendo el día en que empezaste", () => {
    expect(hoyDeEntrenar(activa, d("2026-12-20T23:50:00"))).toBe("2026-12-20");
    expect(hoyDeEntrenar(activa, d("2026-12-21T00:10:00"))).toBe("2026-12-20");
  });
  it("una olvidada desde anoche ya no cuenta", () => expect(hoyDeEntrenar(activa, d("2026-12-21T09:00:00"))).toBe("2026-12-21"));
  it("sin sesión, o con una fecha rota o futura, es hoy", () => {
    for (const a of [null, {}, { startedAt: "x" }, { startedAt: d("2026-12-22T10:00:00").toISOString() }]) expect(hoyDeEntrenar(a, d("2026-12-21T00:10:00"))).toBe("2026-12-21");
  });
});

describe("sinSesion (corregir una serie después de finalizar)", () => {
  it("la que ya contaba sigue contando", () => expect(sinSesion(false, s("2026-12-20"))).toBe(false));
  it("sin sesión y sin nada guardado, no cuenta", () => {
    expect(sinSesion(false, null)).toBe(true);
    expect(sinSesion(false, s("2026-12-20", { noSession: true }))).toBe(true);
  });
  it("con una sesión en curso, cuenta siempre", () => {
    expect(sinSesion(true, null)).toBe(false);
    expect(sinSesion(true, s("2026-12-20", { noSession: true }))).toBe(false);
  });
});
