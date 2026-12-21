// La meta de hoy (metaDeHoy, en App.jsx), sacada como texto para probarla sin
// React. Casos de la auditoría de la planificación (21/12).
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { siguientePaso, redondearConReps } from "./entrenamiento.js";
import { estimate1RM, todayStr } from "./utils.js";

const src = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
const tomar = (ini, fin) => { const a = src.indexOf(ini); const b = src.indexOf(fin, a); if (a < 0 || b < 0) throw new Error(ini); return src.slice(a, b); };
const codigo = [
  "let CICLO_ACTUAL = null; const roundKg = (kg) => Math.round(kg * 4) / 4;",
  tomar("function getPlannedTargetForWeek(", "/* ===="),
  tomar("function cumpleMeta(", "// Lo que dice la serie cuando la meta se corrigió."),
  "return { metaDeHoy };",
].join("\n");
const { metaDeHoy } = new Function("siguientePaso", "redondearConReps", "estimate1RM", "todayStr", codigo)(siguientePaso, redondearConReps, estimate1RM, todayStr);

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
