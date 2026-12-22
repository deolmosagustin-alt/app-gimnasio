// Las marcas de punta a punta (22/12): la vez pasada, el récord, la meta y la
// campana en las combinaciones que se cruzan. Lo de la pantalla, en
// .taste-skill/marcas-combos.mjs.
import { describe, expect, it } from "vitest";
import { historiaDeSerie, kgDeLoEscrito, logsDelDia, marcasDeLaSerie, mejorMarcaDeSerie, recordDeSerie, recordPrestado, suenaLaCampana, superaMarca, textoDeMarca } from "./entrenamiento.js";
import { displayToKg, kgToDisplay } from "./utils.js";

const HOY = "2026-12-22";
const m = (date, reps, kg, mas = {}) => ({ date, reps, kg, ...mas });
const suena = (logs, gen, i, marca, mas = {}) => suenaLaCampana({ marca, mejor: mejorMarcaDeSerie(historiaDeSerie(logs, gen, "x", i, HOY), HOY), ...mas });

describe("las dos marcas nunca quedan vacías si el ejercicio tiene historia", () => {
  const todos = { x_0: [m("2026-12-01", 8, 80, { dia: "a" }), m("2026-12-08", 6, 80, { dia: "a" })], x_1: [m("2026-12-08", 5, 80, { dia: "a" })] };
  const casos = {
    "un solo día": [todos, null, 0],
    "el segundo día, la primera vez": [logsDelDia(todos, "x", 2, "b", {}), todos, 0],
    "una serie nueva": [todos, null, 3],
    "una serie nueva en el segundo día": [logsDelDia(todos, "x", 2, "b", {}), todos, 3],
    "sólo anotaste la segunda serie": [{ x_1: todos.x_1 }, null, 0],
    "este día sólo tiene descargas": [{ x_0: [m("2026-12-15", 5, 70, { dia: "b", deload: true })] }, todos, 0],
    "sólo a peso corporal": [{ x_0: [m("2026-12-08", 12, 0)] }, null, 0],
    "a un lado": [{ x_0: [m("2026-12-08", 5, 20, { lados: { i: 7, d: 5 } })] }, null, 0],
    "la semana de adaptación": [{ x_0: [m("2026-12-01", 8, 80), m("2026-12-15", 8, 80, { adapt: true })] }, null, 0],
    "dos meses sin entrenar": [{ x_0: [m("2026-10-01", 8, 80)] }, null, 0],
  };
  Object.entries(casos).forEach(([nombre, [logs, gen, i]]) => it(nombre, () => {
    const antes = marcasDeLaSerie(logs, gen, "x", i, HOY);
    const record = recordDeSerie(logs, gen, "x", i, HOY) || recordPrestado(logs, gen, "x", i, HOY);
    expect(textoDeMarca(antes)).toMatch(/\d/);
    expect(textoDeMarca(record)).toMatch(/\d/);
    expect(antes.deload).toBeFalsy();
    // Las dos vienen de la misma serie.
    expect(antes.deSerie).toBe(record.deSerie);
  }));
  it("la de abajo sólo si no hay ninguna arriba", () => {
    expect(marcasDeLaSerie({ x_0: [m("2026-12-01", 8, 60)], x_2: [m("2026-12-01", 8, 70)] }, null, "x", 1, HOY)).toMatchObject({ kg: 60, deSerie: 1 });
  });
  it("sin nada, vacías", () => {
    expect(recordDeSerie({}, null, "x", 0, HOY)).toBe(null);
    expect(recordPrestado({}, null, "x", 0, HOY)).toBe(null);
  });
});

describe("el récord de una serie", () => {
  it("lo de hoy y las descargas no cuentan", () => {
    expect(recordDeSerie({ x_0: [m("2026-12-01", 8, 80), m("2026-12-15", 8, 200, { deload: true }), m(HOY, 8, 625)] }, null, "x", 0, HOY)).toMatchObject({ kg: 80 });
  });
  it("uno corregido a mano manda, aunque sea menor", () => {
    expect(recordDeSerie({ x_0: [m("2026-12-01", 8, 80)], x_0_pr_override: { kg: 70, reps: 8, manual: true } }, null, "x", 0, HOY)).toMatchObject({ kg: 70 });
  });
  it("en cardio, la sesión más larga de la historia y no la que quedó pegada", () => {
    const logs = { x_0: [{ date: "2026-12-01", minutes: 30 }, { date: "2026-12-08", minutes: 25 }], x_0_pr_override: { minutes: 300 } };
    expect(recordDeSerie(logs, null, "x", 0, HOY)).toMatchObject({ minutes: 30 });
    expect(recordDeSerie({ x_0_pr_override: { minutes: 20 } }, null, "x", 0, HOY)).toMatchObject({ minutes: 20 });
  });
});

describe("en libras, repetir lo que se lee es la misma marca", () => {
  it("con historia en kilos no suena y cumple la meta", () => {
    for (let kg = 20; kg <= 200; kg += 1.25) {
      const logs = { x_0: [m("2026-12-08", 8, kg)] };
      const escrito = kgDeLoEscrito(kgToDisplay(kg, "lbs"), "lbs", [{ kg, reps: 8 }]);
      expect(escrito).toBe(kg);
      expect(suena(logs, null, 0, m(HOY, 8, escrito))).toBe(false);
      expect(suena(logs, null, 0, m(HOY, 9, escrito))).toBe(true);
    }
  });
  it("lo anotado en libras se lee redondo en kilos y vuelve igual", () => {
    const kg = displayToKg(100, "lbs");
    expect(kgToDisplay(kg, "kg")).toBe(45.36);
    expect(kgDeLoEscrito(45.36, "kg", [{ kg }])).toBe(kg);
    expect(kgToDisplay(kg, "lbs")).toBe(100);
  });
  it("un peso nuevo se convierte como siempre; 0 es peso corporal", () => {
    expect(kgDeLoEscrito(105, "lbs", [{ kg: 45.359 }])).toBe(displayToKg(105, "lbs"));
    expect(kgDeLoEscrito(0, "lbs", [{ kg: 0 }])).toBe(0);
  });
});

describe("la campana en las combinaciones", () => {
  const todos = { x_0: [m("2026-12-01", 5, 100, { dia: "a" }), m("2026-12-03", 5, 80, { dia: "b" })] };
  const b = logsDelDia(todos, "x", 1, "b", {});
  it("en el segundo día, contra la marca de ese día; el récord del ejercicio es otro", () => {
    expect(suena(b, todos, 0, m(HOY, 6, 80))).toBe(true);
    expect(superaMarca(m(HOY, 6, 80), mejorMarcaDeSerie(todos.x_0, HOY))).toBe(false);
  });
  it("la primera vez en un día nuevo, contra la del ejercicio", () => {
    const c = logsDelDia(todos, "x", 1, "c", {});
    expect(suena(c, todos, 0, m(HOY, 5, 90))).toBe(false);
    expect(suena(c, todos, 0, m(HOY, 6, 100))).toBe(true);
  });
  it("una serie nueva no suena: no hay contra qué", () => {
    expect(suena(todos, null, 3, m(HOY, 9, 100))).toBe(false);
  });
  it("con lastre no le gana a peso corporal ni al revés", () => {
    expect(suena({ x_0: [m("2026-12-01", 5, 20)] }, null, 0, m(HOY, 15, 0))).toBe(false);
  });
  it("en la adaptación no suena", () => {
    expect(suena(todos, null, 0, m(HOY, 9, 100), { adaptacion: true })).toBe(false);
  });
});
