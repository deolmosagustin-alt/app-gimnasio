import { describe, it, expect } from "vitest";
import { nombreParaGrabar, grabadosDeLaSemana } from "./grabado.js";
const semana = (...ls) => [...grabadosDeLaSemana(ls).values()];

describe("el nombre grabado en la pesa", () => {
  it("lo corto va entero", () => {
    for (const t of ["PUSH", "Día 1", "Push/Pull", "Full body", "💪", "—"]) expect(nombreParaGrabar(t)).toBe(t);
  });
  it("acorta sin lo que no distingue", () => {
    expect(nombreParaGrabar("Día 1 Pecho")).toBe("Pecho");
    expect(nombreParaGrabar("Cuerpo completo")).toBe("Cuerpo");
    expect(nombreParaGrabar("🔥 Piernas 🔥")).toBe("Piernas");
    expect(nombreParaGrabar("Hombros (deltoides laterales)")).toBe("Hombros");
    expect(nombreParaGrabar("ESTERNOCLEIDOMASTOIDEO")).toBe("ESTERNOCL");
  });
  it("no rompe con vacíos ni con sólo emojis", () => {
    for (const t of [undefined, null, "", "   "]) expect(nombreParaGrabar(t)).toBe("");
    expect(Array.from(nombreParaGrabar("🔥".repeat(14)))).toHaveLength(9);
    expect(semana("", null, "  ", "Pecho")).toEqual(["Pecho"]);
  });
  it("dos días distintos no quedan iguales", () => {
    expect(semana("Pecho y espalda", "Pecho y brazos")).toEqual(["Espalda", "Brazos"]);
    expect(semana("Día 1 - Pecho", "Día 2 - Pecho")).toEqual(["Pecho 1", "Pecho 2"]);
    expect(semana("Upper body A", "Upper body B")).toEqual(["Upper A", "Upper B"]);
    expect(semana("Empuje pesado largo", "Empuje liviano largo")).toEqual(["Empuje 1", "Empuje 2"]);
    const g = semana("Pecho", "Pecho y espalda", "Pecho y brazos", "Espalda");
    expect(new Set(g).size).toBe(4);
  });
  it("siempre entra: diez letras o menos", () => {
    for (const g of semana("Entrenamiento funcional 12", "Entrenamiento funcional 13", "Piernas y glúteos fuerza", "Piernas y glúteos volumen")) expect(Array.from(g).length).toBeLessThanOrEqual(10);
  });
});
