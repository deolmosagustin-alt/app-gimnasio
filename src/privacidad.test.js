import { describe, it, expect } from "vitest";
import { ajustesDePrivacidad, comparteDe, conPrivacidadDe, COSAS, leerPrivacidad, loCompartido, perfilPublicoBasico, perfilPublicoFull, resumenDePrivacidad } from "./privacidad.js";

const FECHA = "2026-12-21", HORA = `${FECHA}T21:05:00.000Z`;
const RUTINA = { name: "PPL", dayOrder: ["push"], days: { push: { label: "Push", exercises: [{ libId: "press_banca", sets: [{ repRange: "6-8", pr: { kg: 91, reps: 5 }, plannedProgression: [{ kg: 92.5, reps: 6 }], plannedAt: HORA, plannedCycle: 3 }] }] } } };
const perfil = (settings = {}) => ({
  name: "Ana Paz", username: "ana_1234", avatarData: "data:x", sex: "F", cycleStart: "2026-11-02T15:00:00.000Z",
  settings: { bodyWeightKg: 61.5, trainWeeks: 6, deloadWeeks: 1, deloadEnabled: true, ...settings },
  logs: { press_banca_0: [{ date: "2026-12-14", kg: 80, reps: 8, rpe: 9 }, { date: FECHA, kg: 85, reps: 8, dia: "push", meta: { kg: 85, reps: 8 } }, { date: FECHA, kg: 200, reps: 1, deload: true }], dominadas_0: [{ date: FECHA, kg: 0, reps: 12 }], cinta_0: [{ date: FECHA, minutes: 30, km: 5 }], press_banca_0_pr_override: { kg: 90, reps: 5, manual: true, date: FECHA } },
  trainingSessions: [{ date: FECHA, dayKey: "push", routineId: "ppl", dayExerciseIds: ["press_banca"], startedAt: HORA, endedAt: HORA }],
  activeSession: { dayKey: "push", startedAt: HORA },
  measurements: { waist: [{ date: "2026-12-01", value: 73.4 }] },
});
const armar = (settings) => perfilPublicoFull(perfil(settings), RUTINA, { edad: 29, ahora: new Date(HORA) });
const solo = (cosa) => ajustesDePrivacidad({}, Object.fromEntries(COSAS.map((c) => [c, c === cosa])));
const texto = (x) => JSON.stringify(x);

describe("de fábrica y lo ya elegido", () => {
  it("de fábrica se comparte todo, como antes", () => {
    expect(loCompartido({})).toEqual({ entrenos: true, marcas: true, medidas: true, rutina: true });
    const f = armar({}), p = perfil();
    expect(f.logs).toEqual(p.logs);
    expect(f.trainingSessions).toEqual(p.trainingSessions);
    expect(f.activeRoutineSnapshot).toEqual(RUTINA);
    expect(f.measurements).toEqual(p.measurements);
    expect([f.sex, f.age, f.settings.bodyWeightKg]).toEqual(["F", 29, 61.5]);
  });
  it("quien apagó marcas conserva entrenamientos, marcas y medidas apagados, y la rutina prendida", () => {
    expect(loCompartido({ shareStatsWithFriends: false })).toEqual({ entrenos: false, marcas: false, medidas: false, rutina: true });
  });
  it("quien apagó la rutina conserva sólo eso", () => {
    expect(loCompartido({ shareRoutineWithFriends: false })).toEqual({ entrenos: true, marcas: true, medidas: true, rutina: false });
  });
  it("prender una sola cosa no prende las otras", () => {
    const s = { shareStatsWithFriends: false, ...ajustesDePrivacidad({ shareStatsWithFriends: false }, { marcas: true }) };
    expect(loCompartido(s)).toEqual({ entrenos: false, marcas: true, medidas: false, rutina: true });
  });
  it("una versión vieja de la app en otro teléfono queda del lado reservado", () => {
    expect(ajustesDePrivacidad({}, { medidas: false })).toMatchObject({ shareStatsWithFriends: false, shareRoutineWithFriends: true });
    expect(ajustesDePrivacidad({}, { privado: true })).toMatchObject({ shareStatsWithFriends: false, shareRoutineWithFriends: false });
  });
});

describe("perfil privado", () => {
  const s = ajustesDePrivacidad({}, { privado: true });
  it("no sube nada más que la ficha", () => {
    const f = armar(s);
    expect(f).toEqual({ comparte: { entrenos: false, marcas: false, medidas: false, rutina: false, privado: true }, activeRoutineSnapshot: null, logs: {}, trainingSessions: [], enCurso: null, measurements: {}, cycleStart: null, sex: null, age: null, settings: { bodyWeightKg: 0 }, updatedAt: null });
    expect(perfilPublicoBasico(perfil(s), { tier: "Oro" }, new Date(HORA))).toEqual({ username: "ana_1234", name: "Ana Paz", avatarData: "data:x", topRank: { tier: "Oro" }, updatedAt: null });
  });
  it("al apagarlo vuelve lo que tenías elegido", () => {
    const con = ajustesDePrivacidad({}, { medidas: false });
    const priv = { ...con, ...ajustesDePrivacidad(con, { privado: true }) };
    expect(loCompartido({ ...priv, ...ajustesDePrivacidad(priv, { privado: false }) })).toEqual({ entrenos: true, marcas: true, medidas: false, rutina: true });
  });
});

describe("lo oculto no se filtra por otro lado, en las 16 combinaciones", () => {
  for (let n = 0; n < 16; n++) {
    const c = Object.fromEntries(COSAS.map((k, i) => [k, !!(n & (1 << i))]));
    it(COSAS.filter((k) => c[k]).join(" + ") || "nada", () => {
      const s = ajustesDePrivacidad({}, c);
      const f = armar(s), todo = texto(f) + texto(perfilPublicoBasico(perfil(s), null, new Date(HORA)));
      expect(f.comparte).toEqual({ ...c, privado: false });
      if (!c.entrenos) { // ni un día ni una hora, ni en las marcas ni en la rutina
        expect(todo).not.toContain(FECHA);
        expect(todo).not.toContain("2026-12-14");
        expect(todo).not.toContain("2026-11-02");
      }
      if (!c.marcas) { // ni un kilo, tampoco los del plan, ni el sexo ni la edad
        ["\"kg\"", "\"reps\"", "\"rpe\"", "92.5"].forEach((x) => expect(todo).not.toContain(x));
        expect([f.sex, f.age]).toEqual([null, null]);
      }
      if (!c.medidas) ["61.5", "73.4", "waist"].forEach((x) => expect(todo).not.toContain(x));
      if (!c.rutina) ["PPL", "Push", "\"push\"", "dayExerciseIds", "routineId", "\"meta\""].forEach((x) => expect(todo).not.toContain(x));
      if (c.entrenos) expect(f.trainingSessions).toHaveLength(1);
      if (c.rutina) expect(f.activeRoutineSnapshot.name).toBe("PPL");
      if (c.medidas) expect(f.settings.bodyWeightKg).toBe(61.5);
    });
  }
  it("las marcas sin entrenamientos: la mejor de cada serie, sin la descarga ni cuántas hiciste", () => {
    const f = armar(ajustesDePrivacidad({}, { entrenos: false }));
    expect(f.logs).toEqual({
      press_banca_0: [{ date: "2000-01-01", kg: 85, reps: 8 }],
      dominadas_0: [{ date: "2000-01-01", kg: 0, reps: 12 }],
      cinta_0: [{ date: "2000-01-01", minutes: 30, km: 5 }],
      press_banca_0_pr_override: { kg: 90, reps: 5, manual: true },
    });
  });
  it("no cambia el perfil ni la rutina propios", () => {
    const p = perfil(solo("rutina")), antes = texto(p), r = texto(RUTINA);
    perfilPublicoFull(p, RUTINA);
    expect(texto(p)).toBe(antes);
    expect(texto(RUTINA)).toBe(r);
  });
});

describe("lo que lee el otro y el resumen", () => {
  it("un perfil de una versión anterior se toma como compartido", () => {
    expect(comparteDe({})).toEqual({ ...loCompartido({}), privado: false });
    expect(comparteDe({ comparte: { marcas: false, medidas: "x" } })).toEqual({ entrenos: true, marcas: false, medidas: true, rutina: true, privado: false });
  });
  it("una subida que salió antes usa la privacidad de ahora, y una vieja no pisa la nueva", () => {
    const ahora = ajustesDePrivacidad({}, { privado: true }, new Date("2026-12-22T10:00:00Z"));
    expect(conPrivacidadDe({ a: 1 }, ahora)).toEqual({ a: 1, ...ahora });
    const despues = { a: 1, ...ajustesDePrivacidad({}, {}, new Date("2026-12-22T11:00:00Z")) };
    expect(conPrivacidadDe(despues, ahora)).toBe(despues);
    expect(conPrivacidadDe({ a: 1 }, {})).toEqual({ a: 1 });
  });
  it("dice lo que hay", () => {
    expect(resumenDePrivacidad({})).toBe("Tus amigos ven todo");
    expect(resumenDePrivacidad(ajustesDePrivacidad({}, { privado: true }))).toBe("Perfil privado");
    expect(resumenDePrivacidad(ajustesDePrivacidad({}, { medidas: false }))).toBe("Tus medidas: oculto");
    expect(resumenDePrivacidad({ shareStatsWithFriends: false })).toBe("3 cosas ocultas");
    expect(leerPrivacidad(null).privado).toBe(false);
  });
});
