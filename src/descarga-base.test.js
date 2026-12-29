// De qué serie sale el peso de la descarga (baseDeDescarga, en App.jsx),
// sacada como texto. Antes, con un plan, salía del pico del plan: trabado en
// 9 × 60 con un plan hasta 75, la descarga pedía 67,5 (consultor, 29/12).
import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cargaDeDescarga, historiaDeSerie, marcasDeLaSerie } from "./entrenamiento.js";
import { localDateStr, prScore, todayStr } from "./utils.js";

const src = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
const a = src.indexOf("function baseDeDescarga("), b = src.indexOf("// UNA VEZ POR DÍA", a);
const deps = { historiaDeSerie, marcasDeLaSerie, localDateStr, prScore, hoyEntrenando: todayStr, planTerminado: () => false };
const baseDeDescarga = new Function(...Object.keys(deps), `const CICLO_ACTUAL = 1; ${src.slice(a, b)}; return baseDeDescarga;`)(...Object.values(deps));

const plan = { repRange: "8-12", plannedProgression: [{ week: 1, kg: 60, reps: 10 }, { week: 7, kg: 75, reps: 10 }] };
const base = (hist, extra = {}) => baseDeDescarga({ id: "x", sets: [{ ...plan, ...extra }] }, 0, hist ? { x_0: hist } : {}, { trainingMode: "planned" }, 1);

describe("la base de la descarga con un plan", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-22T18:00:00")); });
  afterEach(() => vi.useRealTimers());

  it("sale de lo que levantaste, no del pico del plan", () => {
    const b1 = base([{ date: "2026-12-08", kg: 60, reps: 9 }, { date: "2026-12-15", kg: 60, reps: 9 }]);
    expect(b1).toMatchObject({ kg: 60, reps: 9, de: "reciente" });
    expect(cargaDeDescarga(b1, { pct: 0.9, salto: 2.5 }).kg).toBe(55);
  });
  it("si cumpliste el plan, es el pico", () => expect(base([{ date: "2026-12-15", kg: 75, reps: 10 }])).toMatchObject({ kg: 75, reps: 10 }));
  it("hace más de cuatro semanas, tu última vez", () => expect(base([{ date: "2026-10-01", kg: 60, reps: 9 }])).toMatchObject({ kg: 60, de: "ultima" }));
  it("sin historia, el pico del plan", () => expect(base(null)).toMatchObject({ kg: 75, reps: 10, de: "plan" }));
});
