// La meta de hoy (metaDeHoy, en App.jsx), sacada como texto para probarla sin
// React. Casos de la auditoría de la planificación (21/12).
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { propuestaDeSerie, marcasDeLaSerie, esDelDia, ladosDeMeta, huboParon, menosReps, vueltaDeParon, ultimaVezDe, fechasDelEjercicio, siguientePaso, redondearConReps, redondearAlSalto, rangoParaProgresar, copiasDeRutina, fechasDeSesiones, historiaDeCopia } from "./entrenamiento.js";
import { juntarSeries } from "./kettle-acciones.js";
import { estimate1RM, todayStr, displayToKg, kgToDisplay } from "./utils.js";

const src = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
const tomar = (ini, fin) => { const a = src.indexOf(ini); const b = src.indexOf(fin, a); if (a < 0 || b < 0) throw new Error(ini); return src.slice(a, b); };
const codigo = [
  "let CICLO_ACTUAL = null; const EXERCISE_LIBRARY_BY_ID = {}, TRAIN_WEEKS = 7; const cloneRoutineDef = structuredClone, buildRoutineModel = (m) => m; const conComa = (n) => String(n).replace('.', ','), weightLabel = (u) => (u === 'lbs' ? 'lb' : 'kg');",
  "const saltoDe = (s, id, u) => s?.saltos?.[id] ?? (u === 'lbs' ? 5 : 2.5);",
  tomar("function getPlannedTargetForWeek(", "/* ===="),
  tomar("function sellarPlan(", "// Planes cargados antes"),
  tomar("function cumpleMeta(", "// Lo que dice la serie cuando la meta se corrigió."),
  tomar("function planesParaSeguir(", "// Aplica una o varias propuestas"),
  tomar("function applyProgressionToRoutine(", "/* ===="),
  "return { metaDeHoy, textoDeMeta, applyProgressionToRoutine, summarizeRoutinePlan, planesParaSeguir, setExercisePlanPaused, removeExercisePlan, applyWeeklyPlanToRoutine };",
].join("\n");
const deps = { ladosDeMeta, huboParon, menosReps, vueltaDeParon, ultimaVezDe, fechasDelEjercicio, siguientePaso, redondearConReps, estimate1RM, todayStr, hoyEntrenando: todayStr, redondearAlSalto, rangoParaProgresar, copiasDeRutina, fechasDeSesiones, historiaDeCopia, displayToKg, kgToDisplay };
const { metaDeHoy, textoDeMeta, applyProgressionToRoutine, summarizeRoutinePlan, planesParaSeguir, setExercisePlanPaused, removeExercisePlan, applyWeeklyPlanToRoutine } = new Function(...Object.keys(deps), codigo)(...Object.values(deps));

const plan = { repRange: "8-10", plannedAt: 1, plannedProgression: [{ week: 1, kg: 60, reps: 8 }, { week: 2, kg: 60, reps: 9 }] };
const h = (date, kg, reps, meta, paso) => ({ date, kg, reps, meta, paso, planDe: 1 });
const meta = (historia, semana, hoy) => metaDeHoy(plan, historia, semana, "planned", { hoy, saltoKg: 2.5 });

describe("metaDeHoy después de la última semana del plan", () => {
  it("cumplida, sigue de a una rep", () => {
    expect(meta([h("2026-12-08", 60, 9, { kg: 60, reps: 9 }, 2)], 3, "2026-12-15")).toMatchObject({ kg: 60, reps: 10 });
  });
  it("al tope del rango, sube el peso", () => {
    expect(meta([h("2026-12-15", 60, 10, { kg: 60, reps: 10 }, 3)], 4, "2026-12-22")).toMatchObject({ kg: 62.5, reps: 8 });
  });
  it("sin llegar, repite la que tenía (no vuelve a la del plan)", () => {
    expect(meta([h("2026-12-15", 60, 9, { kg: 60, reps: 10 }, 3)], 4, "2026-12-22")).toMatchObject({ kg: 60, reps: 10, ajuste: "repite" });
  });
  it("dentro del plan, como siempre", () => {
    expect(meta([h("2026-12-01", 60, 8, { kg: 60, reps: 8 }, 1)], 2, "2026-12-08")).toMatchObject({ kg: 60, reps: 9 });
  });
  it("sin historia, la del plan", () => {
    expect(meta([], 1, "2026-12-01")).toMatchObject({ kg: 60, reps: 8 });
  });
});

describe("metaDeHoy después de un parón", () => {
  const larga = { ...plan, plannedProgression: [1, 2, 3, 4, 5, 6, 7, 8].map((week) => ({ week, kg: 60, reps: 7 + week })) };
  const m = (historia, semana, hoy) => metaDeHoy(larga, historia, semana, "planned", { hoy, saltoKg: 2.5 });
  it("una semana sin venir: avanza como siempre", () => {
    expect(m([h("2026-12-01", 60, 8, { kg: 60, reps: 8 }, 1)], 3, "2026-12-15")).toMatchObject({ reps: 9, ajuste: "sigue" });
  });
  const antes = h("2026-11-10", 60, 8, { kg: 60, reps: 8 }, 1);
  const rebajada = { week: 1, kg: 52.5, reps: 9, paso: 1, ajuste: "vuelta" };
  it("a los 20 días sigue; desde los 21, un 10 % menos", () => {
    expect(m([antes], 4, "2026-11-30")).toMatchObject({ kg: 60, reps: 9, ajuste: "sigue" });
    expect(m([antes], 4, "2026-12-01")).toEqual(rebajada);
    expect(m([antes], 8, "2027-01-20")).toEqual(rebajada);
  });
  const vuelta = (date, kg, reps) => ({ ...h(date, kg, reps, { kg: 52.5, reps: 9 }, 1), vuelta: true });
  it("una sola vez: volvió y cumplió, retoma la meta que tenía; y de ahí, el plan", () => {
    expect(m([antes, vuelta("2026-12-01", 52.5, 9)], 5, "2026-12-08")).toMatchObject({ kg: 60, reps: 8, paso: 1, ajuste: "sigue" });
    expect(m([antes, vuelta("2026-12-01", 52.5, 9), h("2026-12-08", 60, 8, { kg: 60, reps: 8 }, 1)], 6, "2026-12-15")).toMatchObject({ kg: 60, reps: 9 });
  });
  it("si al volver ya hizo la meta de antes, avanza; si no cumplió, repite la rebajada", () => {
    expect(m([antes, vuelta("2026-12-01", 60, 8)], 5, "2026-12-08")).toMatchObject({ kg: 60, reps: 9, paso: 2 });
    expect(m([antes, vuelta("2026-12-01", 52.5, 7)], 5, "2026-12-08")).toMatchObject({ kg: 52.5, reps: 9, ajuste: "repite" });
  });
  it("no se saltea la meta que había quedado pendiente", () => {
    const fallada = h("2026-11-10", 60, 7, { kg: 60, reps: 9 }, 2);
    const v = { ...h("2026-12-01", 52.5, 10, { kg: 52.5, reps: 10 }, 2), vuelta: true };
    expect(m([fallada, v], 6, "2026-12-08")).toMatchObject({ kg: 60, reps: 9, paso: 2 });
  });
  it("si hizo el ejercicio en otro día o en la descarga, no hubo parón", () => {
    expect(metaDeHoy(larga, [antes], 4, "planned", { hoy: "2026-12-01", fechas: ["2026-11-10", "2026-11-24"] })).toMatchObject({ kg: 60, reps: 9 });
    expect(m([antes, { date: "2026-11-24", kg: 55, reps: 5, deload: true }], 4, "2026-12-01")).toMatchObject({ kg: 60, reps: 9 });
  });
  it("un plan sin estrenar también vuelve de a poco, y sin historia no", () => {
    const hecha = { date: "2026-10-01", kg: 60, reps: 7 };
    expect(m([hecha], 1, "2026-12-01")).toMatchObject({ kg: 52.5, ajuste: "vuelta" });
    expect(m([{ ...hecha, kg: 80 }], 1, "2026-12-01")).toMatchObject({ kg: 60, reps: 8, ajuste: null });
    expect(m([], 1, "2026-12-01")).toMatchObject({ kg: 60, reps: 8, ajuste: null });
  });
  it("en cardio, menos minutos", () => {
    const p = { plannedAt: 1, plannedProgression: [{ week: 1, minutes: 30 }] };
    expect(metaDeHoy(p, [{ date: "2026-11-01", minutes: 30, meta: { minutes: 30 }, paso: 1, planDe: 1 }], 1, "planned", { hoy: "2026-12-01" })).toMatchObject({ minutes: 27, ajuste: "vuelta" });
  });
});

describe("metaDeHoy, cada lado con lo suyo", () => {
  const p = { repRange: "6-10", plannedAt: 1, plannedProgression: [{ week: 1, kg: 20, reps: 8 }, { week: 2, kg: 20, reps: 9 }, { week: 3, kg: 22.5, reps: 6 }] };
  const l = (date, i, d, meta, paso, mas = {}) => ({ ...h(date, 20, Math.min(i, d), { kg: 20, reps: meta }, paso), lados: { i, d }, ...mas });
  const m = (historia, semana, hoy = "2026-12-08", porLado = true) => metaDeHoy(p, historia, semana, "planned", { hoy, porLado });
  it("7 y 5 con meta de 8: pide 7 y 6, sin perder la meta", () => {
    expect(m([l("2026-12-01", 7, 5, 8, 1)], 2)).toMatchObject({ kg: 20, reps: 8, lados: { i: 7, d: 6 }, sube: "d" });
    expect(m([l("2026-12-01", 7, 5, 8, 1)], 2, "2026-12-08", false).lados).toBeUndefined();
  });
  it("al fallo, lo mismo de cada lado", () => {
    expect(m([l("2026-12-01", 7, 5, 8, 1, { rpe: 9.5 })], 2)).toMatchObject({ lados: { i: 7, d: 5 } });
  });
  it("el fuerte no baja aunque la meta sea menor, y el peso sube con los dos", () => {
    expect(m([l("2026-12-01", 11, 8, 8, 1)], 2)).toMatchObject({ kg: 20, lados: { i: 11, d: 9 } });
    expect(m([l("2026-12-01", 11, 9, 9, 2)], 3)).toMatchObject({ kg: 22.5, reps: 6 });
    expect(m([l("2026-12-01", 11, 8, 9, 2)], 3)).toMatchObject({ kg: 20, lados: { i: 11, d: 9 } });
  });
  it("al volver de un parón bajan los dos, y la meta es la del débil", () => {
    expect(m([l("2026-11-01", 7, 5, 8, 1)], 2)).toMatchObject({ kg: 17.5, reps: 5, lados: { i: 7, d: 5 }, ajuste: "vuelta" });
  });
});

// Auditoría del 22/12: peso corporal, libras, planes pausados y sin rango.
describe("metaDeHoy a peso corporal", () => {
  const corporal = { repRange: "8-12", plannedAt: 1, plannedProgression: [1, 2, 3, 4].map((week) => ({ week, kg: 0, reps: 9 + week })) };
  const f = (date, reps, m, paso = 3) => h(date, 0, reps, { kg: 0, reps: m }, paso);
  const m = (historia, semana, hoy, p = corporal) => metaDeHoy(p, historia, semana, "planned", { hoy, saltoKg: 2.5 });
  it("cumplida, el escalón que sigue: una rep más y sin kilos", () => {
    expect(m([f("2026-12-01", 10, 10, 1)], 2, "2026-12-08")).toMatchObject({ kg: 0, reps: 11 });
  });
  it("a una rep tres veces, la repite", () => {
    expect(m([f("2026-12-01", 11, 12), f("2026-12-03", 11, 12), f("2026-12-05", 11, 12)], 3, "2026-12-08")).toMatchObject({ reps: 12, ajuste: "repite" });
  });
  it("lejos tres veces, bajan las reps", () => {
    expect(m([f("2026-12-01", 8, 12), f("2026-12-03", 8, 12), f("2026-12-05", 8, 12)], 3, "2026-12-08")).toEqual({ week: 3, kg: 0, reps: 10, paso: 3, ajuste: "baja" });
  });
  it("después de más de seis semanas, menos reps", () => {
    expect(m([f("2026-10-01", 12, 12)], 4, "2026-12-08")).toMatchObject({ kg: 0, reps: 10, ajuste: "vuelta" });
  });
  it("pasado el plan, sigue de a una rep", () => {
    expect(m([f("2026-12-01", 13, 13, 4)], 5, "2026-12-08")).toMatchObject({ kg: 0, reps: 14 });
  });
});

describe("metaDeHoy, casos sueltos del 22/12", () => {
  it("con el plan en pausa seguiste entrenando: al reanudarlo no es una vuelta", () => {
    const historia = [h("2026-10-01", 60, 8, { kg: 60, reps: 8 }, 1), { date: "2026-12-05", kg: 60, reps: 8 }];
    expect(meta(historia, 2, "2026-12-08")).toMatchObject({ kg: 60, reps: 9, ajuste: null });
  });
  it("una serie sin rango no se clava pasado el plan", () => {
    const sin = { ...plan, repRange: undefined };
    expect(metaDeHoy(sin, [h("2026-12-08", 60, 9, { kg: 60, reps: 9 }, 2)], 3, "planned", { hoy: "2026-12-15", saltoKg: 2.5 })).toMatchObject({ kg: 60, reps: 10 });
  });
  it("en libras: 100 pasa a 105, y tres veces lejos baja a 90", () => {
    const lb = (x) => displayToKg(x, "lbs");
    const p = { repRange: "8-10", plannedAt: 1, plannedProgression: [{ week: 1, kg: lb(100), reps: 10 }] };
    const con = (historia, semana) => metaDeHoy(p, historia, semana, "planned", { hoy: "2026-12-15", saltoKg: lb(5) });
    expect(kgToDisplay(con([h("2026-12-08", lb(100), 10, { kg: lb(100), reps: 10 }, 1)], 2).kg, "lbs")).toBe(105);
    const mal = (d) => h(d, lb(100), 4, { kg: lb(100), reps: 10 }, 1);
    const baja = con([mal("2026-12-08"), mal("2026-12-10"), mal("2026-12-12")], 1);
    expect(baja.ajuste).toBe("baja");
    expect(kgToDisplay(baja.kg, "lbs")).toBe(90);
  });
  it("la meta escrita: kilos, libras, reps y minutos", () => {
    expect(textoDeMeta({ kg: 62.5, reps: 8 }, "kg")).toBe("8 × 62,5 kg");
    expect(textoDeMeta({ kg: displayToKg(100, "lbs"), reps: 8 }, "lbs")).toBe("8 × 100 lb");
    expect(textoDeMeta({ kg: 0, reps: 12 }, "kg")).toBe("12 reps");
    expect(textoDeMeta({ minutes: 25 }, "kg")).toBe("25 min");
  });
});

describe("un ejercicio en dos días", () => {
  const ej = (id, name, sets, mas) => ({ id, name, sets, ...mas });
  const rutina = () => ({ dayOrder: ["a", "b"], days: {
    a: { label: "Piernas A", exercises: [ej("bul", "Búlgaras", [{ repRange: "8-10" }]), ej("cinta", "Cinta", [{}], { cardio: true })] },
    b: { label: "Piernas B", exercises: [ej("bul", "Búlgaras", [{ repRange: "12-15" }])] },
  } });
  const serie = (r, d, i = 0) => r.days[d].exercises[i].sets[0];
  const entradas = (kg, reps) => [{ week: 1, kg, reps }];
  it("con día, el plan entra sólo en ese día", () => {
    const r = applyProgressionToRoutine(rutina(), { exerciseId: "bul", setIndex: 0, dia: "b", entries: entradas(20, 12) });
    expect(serie(r, "a").plannedProgression).toBeUndefined();
    expect(serie(r, "b").plannedProgression).toEqual(entradas(20, 12));
  });
  it("sin día (los de antes, Kettle), en todos y con el mismo sello", () => {
    const r = applyProgressionToRoutine(rutina(), { exerciseId: "bul", setIndex: 0, entries: entradas(20, 12) });
    expect(serie(r, "a").plannedProgression).toEqual(entradas(20, 12));
    expect(serie(r, "a").plannedAt).toBe(serie(r, "b").plannedAt);
  });
  it("si ese día ya no lo tiene, va a donde esté", () => {
    const r = applyProgressionToRoutine(rutina(), { exerciseId: "cinta", setIndex: 0, dia: "b", entries: [{ week: 1, minutes: 20 }] });
    expect(serie(r, "a", 1).plannedProgression).toHaveLength(1);
  });
  it("pausar y quitar, el de un día o varios de una vez", () => {
    const r = applyProgressionToRoutine(rutina(), { exerciseId: "bul", setIndex: 0, entries: entradas(20, 12) });
    const pausada = setExercisePlanPaused(r, "bul", true, "a");
    expect([!!serie(pausada, "a").plannedPaused, !!serie(pausada, "b").plannedPaused]).toEqual([true, false]);
    const todas = setExercisePlanPaused(setExercisePlanPaused(r, "bul", true), [{ id: "bul", dia: "a" }, { id: "bul", dia: "b" }], false);
    expect([serie(todas, "a").plannedPaused, serie(todas, "b").plannedPaused]).toEqual([false, false]);
    const sin = removeExercisePlan(r, "bul", "b");
    expect(serie(sin, "a").plannedProgression).toBeDefined();
    expect(serie(sin, "b").plannedProgression).toBeUndefined();
  });
  it("la hoja: una fila por día con su meta, y el cardio con sus minutos", () => {
    let r = applyProgressionToRoutine(rutina(), [
      { exerciseId: "bul", setIndex: 0, dia: "a", entries: entradas(30, 8) },
      { exerciseId: "bul", setIndex: 0, dia: "b", entries: entradas(20, 12) },
      { exerciseId: "cinta", setIndex: 0, entries: [{ week: 1, minutes: 25 }] },
    ]);
    const { planificados, sinPlan } = summarizeRoutinePlan(r, 1, { logs: {}, cicloActual: null });
    expect(sinPlan).toHaveLength(0);
    expect(planificados.map((e) => [e.pk, textoDeMeta(e.meta, "kg")])).toEqual([["a|bul", "8 × 30 kg"], ["a|cinta", "25 min"], ["b|bul", "12 × 20 kg"]]);
  });
  it("seguir el plan en otro ciclo: cada día desde lo suyo, y a peso corporal por reps", () => {
    const r = rutina();
    const viejo = (kg, reps) => ({ plannedAt: 1, plannedCycle: 1, plannedProgression: entradas(kg, reps) });
    Object.assign(serie(r, "a"), viejo(30, 8));
    Object.assign(serie(r, "b"), viejo(0, 12));
    const logs = { bul_0: [{ date: "2026-12-01", kg: 30, reps: 8, dia: "a" }, { date: "2026-12-03", kg: 0, reps: 12, dia: "b" }] };
    const p = planesParaSeguir(r, logs, { trainWeeks: 2 }, 2, 1, {});
    expect(p.map((x) => [x.dia, x.entries])).toEqual([
      ["a", [{ week: 1, kg: 30, reps: 9 }, { week: 2, kg: 30, reps: 10 }]],
      ["b", [{ week: 1, kg: 0, reps: 13 }, { week: 2, kg: 0, reps: 14 }]],
    ]);
  });
});

describe("la semana de Kettle, por día (22/12)", () => {
  const ejer = (n) => ({ id: "bulgara", name: "Búlgara", sets: Array.from({ length: n }, () => ({ repRange: "8-10" })) });
  const rutina = () => ({ source: "preset", dayOrder: ["a", "b"], days: { a: { label: "A", exercises: [ejer(2)] }, b: { label: "B", exercises: [ejer(2)] } } });
  const metas = (r, d) => r.days[d].exercises[0].sets.map((x) => x.plannedProgression || null);
  it("con `dia` toca sólo ese día y conserva las otras semanas", () => {
    let r = applyWeeklyPlanToRoutine(rutina(), [{ exerciseId: "bulgara", setIndex: 0, week: 2, kg: 30, reps: 9, dia: "a" }]);
    r = applyWeeklyPlanToRoutine(r, [{ exerciseId: "bulgara", setIndex: 0, week: 3, kg: 30, reps: 10, dia: "a" }]);
    expect(metas(r, "a")).toEqual([[{ week: 2, kg: 30, reps: 9 }, { week: 3, kg: 30, reps: 10 }], null]);
    expect(metas(r, "b")).toEqual([null, null]);
    expect(r.source).toBe("custom");
  });
  it("sin `dia`, o si el día ya no lo tiene, a todas las copias", () => {
    const uno = { exerciseId: "bulgara", setIndex: 1, week: 1, kg: 20, reps: 8 };
    [applyWeeklyPlanToRoutine(rutina(), [uno]), applyWeeklyPlanToRoutine(rutina(), [{ ...uno, dia: "z" }])].forEach((r) => {
      expect(metas(r, "a")[1]).toHaveLength(1);
      expect(metas(r, "b")[1]).toHaveLength(1);
    });
  });
});

// Lo que lee Kettle ("hoy.series") sale de las mismas cuentas que la serie.
describe("Kettle dice lo mismo que Rutina", () => {
  const codigoKettle = [
    "const saltoDe = () => 2.5, seAnotaPorLado = (s, ex) => typeof s?.entreLados?.[ex?.id] === 'number' && !ex?.cardio;",
    "const modeloActivo = (p) => ({ model: p.model }), getWeekInfo = () => ({ weekInCycle: 2 }), esSemanaDeAdaptacion = () => false, todayStr = () => '2026-12-22';",
    tomar("function seriesDeHoyParaIA(", "// Los ajustes que le sirven"),
    "return seriesDeHoyParaIA;",
  ].join("\n");
  const d = { ...deps, metaDeHoy: (st, hist, w, modo, o) => metaDeHoy(st, hist, w, modo, { hoy: "2026-12-22", ...o }), propuestaDeSerie, marcasDeLaSerie, esDelDia, juntarSeries };
  delete d.todayStr;
  const series = new Function(...Object.keys(d), codigoKettle)(...Object.values(d));
  const decir = (st, marca, settings = {}) => {
    const model = { dayOrder: ["a"], days: { a: { exercises: [{ id: "x", name: "X", sets: [st] }] } } };
    return series({ profile: { model }, logs: { x_0: [marca] }, settings: { trainingMode: "planned", ...settings }, dayKey: "a" }).X;
  };
  const lados = { entreLados: { x: 0 } }, l = { lados: { i: 7, d: 5 } };
  const conPlan = { repRange: "8-10", plannedAt: 1, plannedProgression: [{ week: 1, kg: 20, reps: 8 }, { week: 2, kg: 20, reps: 9 }] };
  it("cada lado, sin plan y con plan", () => {
    const dicho = "1 serie de 7 reps el izquierdo y 6 el derecho con 20 kg";
    expect(decir({ repRange: "8-10" }, { date: "2026-12-15", kg: 20, reps: 5, ...l }, lados)).toBe(dicho);
    expect(decir(conPlan, { ...h("2026-12-15", 20, 5, { kg: 20, reps: 8 }, 1), ...l }, lados)).toBe(dicho);
  });
  it("la vuelta de un parón, sin plan y con plan", () => {
    const dicho = "1 serie de 8 reps con 90 kg";
    expect(decir({ repRange: "8-10" }, { date: "2026-11-15", kg: 100, reps: 8 })).toBe(dicho);
    expect(decir(conPlan, h("2026-11-15", 100, 8, { kg: 100, reps: 8 }, 1))).toBe(dicho);
  });
});
