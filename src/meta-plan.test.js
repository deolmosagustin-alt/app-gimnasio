// La meta de hoy (metaDeHoy, en App.jsx), sacada como texto para probarla sin
// React. Casos de la auditoría de la planificación (21/12).
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { siguientePaso, redondearConReps, redondearAlSalto, rangoParaProgresar, copiasDeRutina, fechasDeSesiones, historiaDeCopia } from "./entrenamiento.js";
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
const deps = { siguientePaso, redondearConReps, estimate1RM, todayStr, redondearAlSalto, rangoParaProgresar, copiasDeRutina, fechasDeSesiones, historiaDeCopia, displayToKg, kgToDisplay };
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
  it("más de tres semanas: repite la última meta", () => {
    expect(m([h("2026-11-01", 60, 8, { kg: 60, reps: 8 }, 1)], 6, "2026-12-01")).toMatchObject({ kg: 60, reps: 8, ajuste: "vuelta" });
  });
  it("más de seis semanas: un 10 % menos", () => {
    const r = m([h("2026-10-01", 60, 8, { kg: 60, reps: 8 }, 1)], 8, "2026-12-01");
    expect(r.ajuste).toBe("vuelta");
    expect(r.kg).toBeLessThan(60);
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
