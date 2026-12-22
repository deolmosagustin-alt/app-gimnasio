import { describe, expect, it } from "vitest";
import { anotarSeries, borrarSeries, buscarSeries, corregirSeries, fechasDe, firmaDe, medidaCorregida, moverSeries, origenDelRecord, parcheParaDeshacer, porFirma, queCambio, serieCorregida, sesionCorregida } from "./kettle-marcas.js";

const HOY = "2026-12-22"; // martes
const LUNES = "2026-12-21", LUNES14 = "2026-12-14";
const h = (date, reps, kg, mas = {}) => ({ date, reps, kg, exName: "Press Banca", ...mas });
const logs = () => ({
  banca_0: [h("2026-12-07", 8, 80), h(LUNES14, 8, 90), h(LUNES, 8, 82.5)],
  banca_1: [h("2026-12-07", 8, 77.5), h(LUNES14, 7, 80), h(LUNES, 7, 82.5)],
  remo_0: [h(LUNES14, 10, 60)],
});

describe("fechasDe: la fecha como la dice la persona", () => {
  const casos = {
    "hoy": [HOY], "ayer": [LUNES], "anteayer": ["2026-12-20"], "antes de ayer": ["2026-12-20"],
    "el lunes": [LUNES, LUNES14], "lunes": [LUNES, LUNES14], "martes": [HOY, "2026-12-15"], "el savado": ["2026-12-19", "2026-12-12"], "miercoles": ["2026-12-16", "2026-12-09"],
    "el lunes de la semana pasada": [LUNES14], "el domingo de la semana pasada": ["2026-12-20"],
    "14/12": [LUNES14], "14-12-26": [LUNES14], "30/12": ["2025-12-30"], "2026-12-14": [LUNES14], "el 14": [LUNES14], "lunes 14": [LUNES14], "lunes 7": ["2026-12-07"],
    "el 28": ["2026-11-28"], "14 de diciembre": [LUNES14], "3 de marzo": ["2026-03-03"], "hace 3 dias": ["2026-12-19"], "hace una semana": ["2026-12-15"],
  };
  Object.entries(casos).forEach(([t, r]) => it(t, () => expect(fechasDe(t, HOY)).toEqual(r)));
  it("sin fecha es null; una que no se entiende, no existe o es futura, vacía", () => {
    expect(fechasDe("", HOY)).toBeNull();
    expect(fechasDe(undefined, HOY)).toBeNull();
    expect(fechasDe("la última", HOY)).toBeNull();
    expect(fechasDe("el otro día", HOY)).toEqual([]);
    expect(fechasDe("31/02", HOY)).toEqual([]);
    expect(fechasDe("2027-01-01", HOY)).toEqual([]);
  });
});

describe("buscarSeries", () => {
  it("«la banca del lunes eran 80, no 90»: encuentra la de 90 aunque el último lunes sea otro", () => {
    const r = buscarSeries(logs(), "banca", { fechas: fechasDe("el lunes", HOY), antes: { kg: 90 } });
    expect(r.filas).toHaveLength(1);
    expect(r.filas[0].h.date).toBe(LUNES14);
  });
  it("si hay más de una posible, hay que preguntar", () => {
    expect(buscarSeries(logs(), "banca", { fechas: ["2026-12-21"] }).varias).toHaveLength(2);
    expect(buscarSeries(logs(), "banca", { fechas: ["2026-12-21"], antes: { kg: 82.5 } }).varias).toHaveLength(2);
    expect(buscarSeries(logs(), "banca", { antes: { kg: 80 } }).varias).toHaveLength(2);
  });
  it("con el número de serie, o todas", () => {
    expect(buscarSeries(logs(), "banca", { fechas: [LUNES], set: 1 }).filas[0].h.reps).toBe(7);
    expect(buscarSeries(logs(), "banca", { fechas: [LUNES], todas: true }).filas).toHaveLength(2);
  });
  it("«todas» nunca toca más de un día", () => {
    const r = buscarSeries(logs(), "banca", { antes: { reps: 8 }, todas: true });
    expect(new Set(r.filas.map((x) => x.h.date)).size).toBe(1);
  });
  it("sin nada ese día, dice cuándo sí", () => {
    expect(buscarSeries(logs(), "banca", { fechas: ["2026-12-20"] })).toEqual({ nada: "ese-dia", fechas: [LUNES, LUNES14, "2026-12-07"] });
    expect(buscarSeries(logs(), "curl", {}).nada).toBe("sin-marcas");
    expect(buscarSeries(logs(), "banca", { fechas: [LUNES], set: 5 }).nada).toBe("esa-serie");
  });
  it("un ejercicio cuyo id empieza igual no se mezcla", () => {
    const l = { ...logs(), banca_inclinada_0: [h(LUNES, 8, 60)] };
    expect(buscarSeries(l, "banca", { fechas: [LUNES], todas: true }).filas).toHaveLength(2);
  });
});

describe("corregir, borrar, mover y anotar", () => {
  const una = (l, f, set) => buscarSeries(l, "banca", { fechas: [f], set }).filas;
  it("corrige sólo esa serie y no toca las demás", () => {
    const l = logs(), n = corregirSeries(l, una(l, LUNES14, 0), { kg: 80 });
    expect(n.banca_0.map((x) => x.kg)).toEqual([80, 80, 82.5]);
    expect(n.banca_1).toBe(l.banca_1);
    expect(l.banca_0[1].kg).toBe(90);
  });
  it("el récord vuelve al que era", () => {
    const l = logs();
    expect(origenDelRecord(l, "banca").h.kg).toBe(90);
    expect(origenDelRecord(corregirSeries(l, una(l, LUNES14, 0), { kg: 80 }), "banca").h).toMatchObject({ kg: 82.5, reps: 8 });
  });
  it("el récord cargado a mano con el mismo error se va; uno distinto queda", () => {
    const l = { ...logs(), banca_0_pr_override: { kg: 90, reps: 8, manual: true } };
    expect(corregirSeries(l, una(l, LUNES14, 0), { kg: 80 }).banca_0_pr_override).toBeUndefined();
    const m = { ...logs(), banca_0_pr_override: { kg: 100, reps: 3, manual: true } };
    expect(corregirSeries(m, una(m, LUNES14, 0), { kg: 80 }).banca_0_pr_override.kg).toBe(100);
  });
  it("el cardio: el récord de minutos se recalcula", () => {
    const l = { cinta_0: [{ date: "2026-12-01", minutes: 20 }, { date: LUNES, minutes: 300 }], cinta_0_pr_override: { minutes: 300, date: LUNES } };
    const n = corregirSeries(l, buscarSeries(l, "cinta", { fechas: [LUNES] }).filas, { minutes: 30 });
    expect(n.cinta_0_pr_override.minutes).toBe(30);
  });
  it("a un lado: un solo lado, y cuenta el menor", () => {
    expect(serieCorregida(h(LUNES, 7, 20, { lados: { i: 7, d: 8 } }), { repsDer: 5 })).toMatchObject({ reps: 5, lados: { i: 7, d: 5 } });
    expect(serieCorregida(h(LUNES, 8, 20), { repsIzq: 8, repsDer: 6 })).toMatchObject({ reps: 6, lados: { i: 8, d: 6 } });
    expect(serieCorregida(h(LUNES, 7, 20, { lados: { i: 7, d: 8 } }), { reps: 9 })).toMatchObject({ reps: 9, lados: { i: 9, d: 9 } });
  });
  it("conserva el esfuerzo, el día y la meta", () => {
    expect(serieCorregida(h(LUNES, 8, 90, { rpe: 9, dia: "d1", meta: { kg: 80, reps: 8 } }), { kg: 80 })).toMatchObject({ rpe: 9, dia: "d1", meta: { kg: 80, reps: 8 } });
  });
  it("rechaza números imposibles", () => {
    [{ kg: -5 }, { kg: 5000 }, { reps: 0 }, { reps: 9000 }, { rpe: 14 }, { minutes: 10 }].forEach((c) => expect(serieCorregida(h(LUNES, 8, 80), c)).toBeNull());
    expect(serieCorregida({ date: LUNES, minutes: 20 }, { kg: 80 })).toBeNull();
  });
  it("borrar la única serie saca la clave", () => {
    const l = logs();
    expect(borrarSeries(l, buscarSeries(l, "remo", {}).filas).remo_0).toBeUndefined();
  });
  it("mover al ejercicio correcto sin pisar lo que ya había", () => {
    const l = logs(), n = moverSeries(l, buscarSeries(l, "banca", { fechas: [LUNES14], todas: true }).filas, { exId: "remo", nombre: "Remo", musculo: "Dorsal" });
    expect(n.banca_0).toHaveLength(2);
    expect(n.remo_0).toEqual(l.remo_0);
    expect([n.remo_1, n.remo_2].map((x) => x[0].kg)).toEqual([80, 90].sort((a) => (n.remo_1[0].kg === a ? -1 : 1)));
    expect(n.remo_1[0].exName).toBe("Remo");
  });
  it("mover de día", () => {
    const l = logs(), n = moverSeries(l, una(l, LUNES14, 0), { fecha: "2026-12-15" });
    expect(n.banca_0.map((x) => x.date)).toEqual(["2026-12-07", "2026-12-15", LUNES]);
  });
  it("anotar un día olvidado: en orden, sin pisar y con la fecha", () => {
    const l = logs(), r = anotarSeries(l, "2026-12-16", [{ exId: "banca", nombre: "Press Banca", reps: 8, kg: 80 }, { exId: "banca", reps: 7, kg: 80 }, { exId: "curl", reps: 12, kg: 15 }]);
    expect(r.logs.banca_0.map((x) => x.date)).toEqual(["2026-12-07", LUNES14, "2026-12-16", LUNES]);
    expect(r.logs.banca_1.map((x) => x.reps)).toEqual([8, 7, 7, 7]);
    expect(r.logs.curl_0).toHaveLength(1);
    const otra = anotarSeries(l, LUNES, [{ exId: "banca", reps: 5, kg: 60 }]);
    expect(otra.puestas[0].set).toBe(2);
    expect(otra.logs.banca_0).toBe(l.banca_0);
  });
  it("la firma: si la serie cambió, ya no la encuentra", () => {
    const l = logs(), f = una(l, LUNES14, 0).map(firmaDe);
    expect(porFirma(l, f)).toHaveLength(1);
    expect(porFirma(corregirSeries(l, una(l, LUNES14, 0), { kg: 85 }), f)).toBeNull();
  });
});

describe("deshacer", () => {
  it("vuelve exactamente a lo de antes y no toca lo que anotaste después", () => {
    const antes = { logs: { ...logs(), banca_0_pr_override: { kg: 90, reps: 8, manual: true } } };
    const despues = { logs: corregirSeries(antes.logs, buscarSeries(antes.logs, "banca", { fechas: [LUNES14], set: 0 }).filas, { kg: 80 }) };
    const c = JSON.parse(JSON.stringify(queCambio(antes, despues)));
    expect(parcheParaDeshacer(despues, c).logs).toEqual(antes.logs);
    const luego = { logs: { ...despues.logs, banca_0: [...despues.logs.banca_0, h(HOY, 9, 82.5)] } };
    const v = parcheParaDeshacer(luego, c).logs;
    expect(v.banca_0.at(-1)).toMatchObject({ date: HOY, reps: 9 });
    expect(v.banca_0[1].kg).toBe(90);
  });
  it("si volviste a tocar esa serie, no la pisa", () => {
    const antes = { logs: logs() };
    const despues = { logs: corregirSeries(antes.logs, buscarSeries(antes.logs, "banca", { fechas: [LUNES14], set: 0 }).filas, { kg: 80 }) };
    const luego = { logs: corregirSeries(despues.logs, buscarSeries(despues.logs, "banca", { fechas: [LUNES14], set: 0 }).filas, { kg: 85 }) };
    expect(parcheParaDeshacer(luego, queCambio(antes, despues))).toBeNull();
  });
  it("ajustes, rutinas, medidas y lo que no estaba", () => {
    const antes = { settings: { theme: "dark" }, routines: { a: { name: "A" } }, activeRoutineId: "a", measurements: {} };
    const despues = { settings: { theme: "light", modoGimnasio: true }, routines: {}, activeRoutineId: null, measurements: { waist: [{ date: HOY, value: 80 }] } };
    const c = JSON.parse(JSON.stringify(queCambio(antes, despues)));
    expect(parcheParaDeshacer({ ...despues, settings: { ...despues.settings, weightUnit: "lbs" } }, c)).toEqual({ settings: { theme: "dark", weightUnit: "lbs" }, routines: { a: { name: "A" } }, activeRoutineId: "a", measurements: {} });
    expect(queCambio(antes, { ...antes })).toBeNull();
  });
});

describe("medidas y sesiones", () => {
  it("corrige o borra la de una fecha", () => {
    const m = [{ date: LUNES14, value: 80 }, { date: LUNES, value: 800 }];
    expect(medidaCorregida(m, LUNES, 80.5)).toEqual([m[0], { date: LUNES, value: 80.5 }]);
    expect(medidaCorregida(m, LUNES, null)).toEqual([m[0]]);
    expect(medidaCorregida(undefined, LUNES, 70)).toHaveLength(1);
  });
  it("la duración: la entrada queda, cambia la salida", () => {
    const s = { date: LUNES, dayKey: "d1", startedAt: "2026-12-21T21:00:00.000Z", endedAt: "2026-12-22T03:00:00.000Z" };
    expect(sesionCorregida(s, { minutos: 60 })).toMatchObject({ startedAt: s.startedAt, endedAt: "2026-12-21T22:00:00.000Z" });
    expect(sesionCorregida(s, { minutos: 0 })).toBeNull();
    expect(sesionCorregida({ date: LUNES }, { minutos: 60 })).toBeNull();
  });
});

describe("fechas que confundían (el repaso)", () => {
  it("el martes pasado, dicho un martes, no es hoy", () => { expect(fechasDe("el martes pasado", "2026-12-22")).toEqual(["2026-12-15"]); expect(fechasDe("el martes", "2026-12-22")[0]).toBe("2026-12-22"); });
  it("respeta el año", () => { expect(fechasDe("3 de marzo de 2025", "2026-12-22")).toEqual(["2025-03-03"]); expect(fechasDe("3 de marzo", "2026-12-22")).toEqual(["2026-03-03"]); });
});
