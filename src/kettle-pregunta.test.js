import { describe, expect, it } from "vitest";
import { detalleDeLaPregunta, ejerciciosNombrados, periodoDe, respuestaExacta } from "./kettle-pregunta.js";

const HOY = "2026-12-14"; // lunes
const lista = [["press_banca", "Press Banca"], ["inclinado", "Press Inclinado con Mancuernas"], ["peso_muerto", "Peso Muerto"], ["sentadilla", "Sentadilla con Barra"], ["curl", "Curl Femoral Máquina"], ["biceps", "Curl de Bíceps con Barra"]].map(([id, nombre]) => ({ id, nombre }));
const s = (date, reps, kg, mas = {}) => ({ date, reps, kg, ...mas });
const logs = {
  press_banca_0: [s("2026-07-06", 5, 60), s("2026-09-07", 5, 65), s("2026-11-30", 5, 75), s("2026-12-05", 5, 75)],
  peso_muerto_0: [s("2026-11-16", 5, 100), s("2026-12-07", 6, 105)], peso_muerto_1: [s("2026-12-07", 4, 105)],
  sentadilla_0: [s("2026-12-09", 6, 95)],
};
const hoyIA = { leToca: "PUSH", sesionIniciada: false, series: { "Press Banca": "1 serie de 5 reps con 75 kg", "Press Inclinado con Mancuernas": "3 series de 10 reps con 24 kg" } };
const ctx = { logs, hoy: HOY, lista, hoyIA, marca: (h) => `${h.reps} × ${h.kg} kg`, peso: { valor: "77,1 kg", fecha: "2026-12-08" }, sesiones: [] };
const exacta = (t, mas) => respuestaExacta(t, { ...ctx, ...mas });

describe("periodoDe", () => {
  it.each([
    ["cuanto levantaba en banca en septiembre?", "2026-09-01", "2026-09-30"],
    ["qué hice la semana del 16 de noviembre?", "2026-11-16", "2026-11-22"],
    ["la semana del 18/11", "2026-11-16", "2026-11-22"],
    ["cuanto progresé desde julio?", "2026-07-01", HOY],
    ["la semana pasada", "2026-12-07", "2026-12-13"],
    ["el mes pasado", "2026-11-01", "2026-11-30"],
    ["en diciembre", "2026-12-01", HOY],
    ["en diciembre de 2025", "2025-12-01", "2025-12-31"],
    ["entre agosto y octubre", "2026-08-01", "2026-10-31"],
    ["que hice el 9 de noviembre", "2026-11-09", "2026-11-09"],
    ["que hice ayer", "2026-12-13", "2026-12-13"],
    ["hace dos meses", "2026-10-01", "2026-10-31"],
    ["los ultimos 3 meses", "2026-09-14", HOY],
    ["el año pasado", "2025-01-01", "2025-12-31"],
  ])("%s", (t, desde, hasta) => expect(periodoDe(t, HOY)).toEqual({ desde, hasta }));
  it.each(["como vengo en sentadilla?", "que me toca hoy?", "me da un pinchazo en el hombro", "3 dias por semana", ""])("sin fechas: %s", (t) => expect(periodoDe(t, HOY)).toBeNull());
});

describe("ejerciciosNombrados", () => {
  const ids = (t) => ejerciciosNombrados(t, lista).map((e) => e.id);
  it("encuentra el que nombra", () => {
    expect(ids("cuanto levantaba en banca en septiembre?")).toEqual(["press_banca"]);
    expect(ids("como vengo en sentadillas")).toEqual(["sentadilla"]);
    expect(ids("mi peso muerto")).toEqual(["peso_muerto"]);
  });
  it("una palabra genérica no alcanza", () => {
    expect(ids("cuanto peso?")).toEqual([]);
    expect(ids("que press hago")).toEqual([]);
    expect(ids("como vengo?")).toEqual([]);
  });
});

describe("detalleDeLaPregunta", () => {
  const d = (t, anterior) => detalleDeLaPregunta(t, { logs, hoy: HOY, lista, anterior });
  it("la marca vieja va con la pregunta", () => {
    const x = d("cuanto levantaba en banca en septiembre?");
    expect(x.texto).toContain("2026-09-07: 5x65");
    expect(x.mirando).toBe("Mirando tu historial de Press Banca");
  });
  it("lo de una semana, con todos sus ejercicios", () => {
    const x = d("que hice la semana del 16 de noviembre?");
    expect(x.texto).toContain("Peso Muerto 5x100");
    expect(x.texto).toContain("2026-11-16 y 2026-11-22: 1");
  });
  it("«¿y en julio?» sigue con el ejercicio de antes", () => expect(d("y en julio?", "cuanto levantaba en banca en septiembre?").texto).toContain("2026-07-06: 5x60"));
  it("sin nada que buscar, nada", () => { expect(d("como vengo?")).toBeNull(); expect(d("cuanta proteina como?")).toBeNull(); });
  it("nunca se pasa del tope", () => {
    const muchos = { press_banca_0: Array.from({ length: 900 }, (_, k) => s(`${2020 + (k % 7)}-0${1 + (k % 9)}-${10 + (k % 18)}`, 5, 60)), press_banca_1: [] };
    expect(detalleDeLaPregunta("historia de banca", { logs: muchos, hoy: HOY, lista }).texto.length).toBeLessThan(7100);
  });
});

describe("respuestaExacta", () => {
  it("el récord, con el día que lo hizo por primera vez", () => expect(exacta("Cuál es mi récord en press banca?")).toBe("Tu récord en **Press Banca** es **5 × 75 kg**, del lunes 30 de noviembre."));
  it("el cargado a mano lo dice", () => expect(exacta("mi record de banca", { logs: { ...logs, press_banca_0_pr_override: { kg: 90, reps: 5, manual: true } } })).toContain("5 × 90 kg**, el que cargaste a mano"));
  it("la última vez", () => expect(exacta("cuando fue la ultima vez que hice peso muerto?")).toBe("La última vez que hiciste **Peso Muerto** fue el lunes 7 de diciembre, hace 7 días: 6 × 105 kg, 4 × 105 kg."));
  it("lo de hoy", () => {
    expect(exacta("que me toca hoy?")).toContain("**PUSH**:\n- Press Banca: 1 serie");
    expect(exacta("que me toca hoy", { hoyIA: { leToca: "descanso" } })).toBe("Hoy te toca **descanso**.");
    expect(exacta("con cuanto peso arranco hoy la banca?")).toBe("Hoy en **Press Banca**: 1 serie de 5 reps con 75 kg.");
  });
  it("cuántos días", () => {
    expect(exacta("cuantos dias entrene en diciembre?")).toBe("Entrenaste **3 días** en diciembre.");
    expect(exacta("cuantas veces entrene esta semana")).toBe("No tenés entrenamientos anotados esta semana.");
  });
  it("el peso", () => expect(exacta("cuanto pesaba la ultima vez que me pese?")).toContain("**77,1 kg**"));
  it.each([
    "cual es mi record en curl?", // hay dos
    "cual es mi record en press?", "cual es mi record?", "cual es mi record en natacion?",
    "cual es mi record en banca y en sentadilla?", "cual es mi record en banca este mes?",
    "es bueno mi record en banca?", "me confundi en mi record de banca", "borra mi record en banca",
    "que me toca hoy si me duele el hombro?", "que me conviene hoy?", "cuanto peso?", "cuanto peso levanto en banca?",
    "cuando fue la ultima vez que hice peso muerto y cuanto levante",
    "cuantos dias entrene mal en diciembre?", "cuantos dias entrene en diciembre y en noviembre?", "con cuanto peso arranco la sentadilla?",
  ])("ante la duda, a la IA: %s", (t) => expect(exacta(t)).toBeNull());
  it("con la sesión iniciada, lo de hoy lo cuenta Kettle", () => expect(exacta("que me toca hoy?", { hoyIA: { ...hoyIA, sesionIniciada: "PUSH" } })).toBeNull());
});
