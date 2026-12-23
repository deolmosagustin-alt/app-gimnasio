import { normalizarAccion, sinInventar } from "./kettle-acciones.js";
import { describe, it, expect } from "vitest";
import { accionEnKilos, agruparPlanes, borradorVisible, buscarDias, buscarPorTitulo, copiasParaPlan, indiceDeSerie, juntarSeries, leerBloque, numero, planesDesdeMetas, seriesCortas, sinBloques, textoDeSeries } from "./kettle-acciones";
import { fechasDeSesiones } from "./entrenamiento";

describe("leer los bloques de la IA", () => {
  it("el bloque bien escrito, con texto de los dos lados", () => {
    const r = leerBloque('Dale.\n###ACCION###{"type":"navegar","destino":"perfil"}###FIN###\nSaludos', "ACCION");
    expect(r).toMatchObject({ datos: { type: "navegar", destino: "perfil" }, roto: false });
    expect(r.text).not.toMatch(/###/);
  });
  it("sin el ###FIN###, con una coma de más o entre ```", () => {
    expect(leerBloque('Va.\n###ACCION###{"type":"a"}', "ACCION")).toMatchObject({ text: "Va.", datos: { type: "a" }, roto: false });
    expect(leerBloque('###ACCION###{"type":"a","l":[1,2,],}###FIN###', "ACCION").datos).toEqual({ type: "a", l: [1, 2] });
    expect(leerBloque('Va.\n```json\n###ACCION###\n{"type":"a"}\n###FIN###\n```', "ACCION")).toMatchObject({ text: "Va.", datos: { type: "a" } });
    expect(leerBloque('### ACCIÓN ### {"type":"a"} ### FIN ###', "ACCION")).toMatchObject({ text: "", datos: { type: "a" } });
  });
  it("una llave adentro de un texto no lo confunde", () => {
    expect(leerBloque('###ACCION###{"type":"nota","nota":"ojo } con \\"esto\\" ###"}###FIN###', "ACCION").datos.nota).toBe('ojo } con "esto" ###');
  });
  it("cortado: no se ve el JSON y avisa que está roto", () => {
    expect(leerBloque('Te armo la rutina.\n###ACCION###{"type":"crear_rutina","days":[{"label":"Día 1","exer', "ACCION")).toEqual({ text: "Te armo la rutina.", datos: null, roto: true });
    expect(leerBloque("Va.\n###ACCION###", "ACCION")).toEqual({ text: "Va.", datos: null, roto: true });
  });
  it("sin bloque, el texto como vino", () => {
    expect(leerBloque("Hola ### título", "ACCION")).toEqual({ text: "Hola ### título", datos: null, roto: false });
    expect(leerBloque(undefined, "ACCION").text).toBe("");
  });
  it("sinBloques saca los de más", () => {
    expect(sinBloques('A ###ACCION###{"type":"x"}###FIN### B ###CONSULTA###{"tipo":"y"}###FIN###')).toBe("A B");
  });
  it("el borrador se corta en el bloque, no en un título", () => {
    expect(borradorVisible('Dale.\n###ACCION###{"ty')).toBe("Dale.");
    expect(borradorVisible("Dale.\n###ACC")).toBe("Dale.");
    expect(borradorVisible("Dale.\n#")).toBe("Dale.");
    expect(borradorVisible("### Pecho\nPress banca")).toBe("### Pecho\nPress banca");
  });
});

describe("números, unidades y nombres", () => {
  it("lee números escritos de cualquier forma", () => {
    expect([numero("82,5"), numero("82.5 kg"), numero(8), numero("ocho"), numero(null), numero(NaN)]).toEqual([82.5, 82.5, 8, null, null, null]);
    expect([indiceDeSerie("1"), indiceDeSerie(0), indiceDeSerie(-1), indiceDeSerie(undefined), indiceDeSerie(1.5)]).toEqual([1, 0, null, null, null]);
  });
  it("en libras, la acción se guarda en kilos; en kilos no cambia", () => {
    const a = { type: "x", kg: 100, metas: [{ semana: 1, kg: "105", reps: 8 }], sets: [{ exercise: "Cinta", minutes: 20 }], bodyWeightKg: 180 };
    const k = accionEnKilos(a, "lbs");
    expect(k.kg).toBeCloseTo(45.359, 2);
    expect(k.metas[0].kg).toBeCloseTo(47.627, 2);
    expect(k.sets[0]).toEqual({ exercise: "Cinta", minutes: 20 });
    expect(k.bodyWeightKg).toBeCloseTo(81.647, 2);
    expect(accionEnKilos(a, "kg")).toBe(a);
  });
  it("encuentra el día aunque venga con otra tilde o con palabras de más", () => {
    const dias = { a: { label: "Día 1" }, b: { label: "Día 10" }, c: { label: "Piernas A" }, d: { label: "Piernas B" }, e: { label: "Push" } };
    const o = Object.keys(dias);
    expect(buscarDias(dias, o, "dia 1")).toEqual(["a"]);
    expect(buscarDias(dias, o, "piernas")).toEqual(["c", "d"]);
    expect(buscarDias(dias, o, "PIERNAS b")).toEqual(["d"]);
    expect(buscarDias(dias, o, "Día de Push")).toEqual(["e"]);
    expect(buscarDias(dias, o, "")).toEqual([]);
    expect(buscarDias(dias, o, "brazos")).toEqual([]);
  });
  it("una rutina con el nombre igual gana; si no, todas las parecidas", () => {
    const l = [{ name: "Fuerza 2" }, { name: "Fuerza" }];
    expect(buscarPorTitulo(l, "fuerza")).toEqual([{ name: "Fuerza" }]);
    expect(buscarPorTitulo(l, "fuer")).toHaveLength(2);
  });
  it("junta las series iguales con palabras", () => {
    expect(juntarSeries(["9 reps con 80 kg", "9 reps con 80 kg", "8 reps con 80 kg"])).toBe("2 series de 9 reps con 80 kg, 1 serie de 8 reps con 80 kg");
    expect(juntarSeries(["sin marca", "sin marca"])).toBe("2 series sin marca");
  });
  it("las series cortas", () => {
    expect(seriesCortas([{ repRange: "3-5" }, { repRange: "3-5" }, { repRange: "8-10" }])).toBe("2x3-5, 1x8-10");
    expect(seriesCortas([{}])).toBe("1");
    expect([textoDeSeries([0]), textoDeSeries([1, 0]), textoDeSeries([0, 1, 2]), textoDeSeries([0, 2, 3])]).toEqual(["serie 1", "series 1 y 2", "series 1 a 3", "series 1, 3 y 4"]);
  });
});

// La búlgara en dos días, con marcas distintas en cada uno.
const s = (repRange, n = 3) => Array.from({ length: n }, () => ({ repRange }));
const ej = (id, name, sets) => ({ id, name, sets });
const model = { dayOrder: ["a", "b"], days: {
  a: { label: "Piernas A", exercises: [ej("bulgara", "Sentadilla Búlgara", s("8-10")), ej("dominadas", "Dominadas", s("8-12", 2))] },
  b: { label: "Piernas B", exercises: [ej("bulgara", "Sentadilla Búlgara", s("12-15", 2))] },
} };
const de = (lista) => lista;
const marcas = de([{ date: "2026-10-15", kg: 30, reps: 8, dia: "a" }, { date: "2026-10-16", kg: 20, reps: 12, dia: "b" }]);
const logs = { bulgara_0: marcas, bulgara_1: marcas, bulgara_2: marcas.slice(0, 1), dominadas_0: [{ date: "2026-10-15", kg: 0, reps: 8 }], dominadas_1: [{ date: "2026-10-15", kg: 0, reps: 6 }] };
const metas = [3, 4, 5].map((week, i) => ({ week, kg: 30, reps: 9 + i }));
const armar = (id, dia, extra = {}) => planesDesdeMetas({ metas, copias: copiasParaPlan(model, id, dia).copias, logs, fechasPorDia: fechasDeSesiones([]), salto: 2.5, ...extra });

describe("el plan de Kettle, por día", () => {
  it("con el día, sólo esa copia y desde las marcas de ese día", () => {
    const p = armar("bulgara", "piernas b");
    expect(p.map((x) => [x.dia, x.setIndex])).toEqual([["b", 0], ["b", 1]]);
    // Pidió 30 kg, pero ese día va por 12 × 20: a lo sumo un paso.
    expect(p[0].entries[0]).toEqual({ week: 3, kg: 20, reps: 13 });
    expect(p[0].entries[2]).toEqual({ week: 5, kg: 20, reps: 15 });
  });
  it("sin día, un plan por cada uno, cada cual desde lo suyo", () => {
    const p = armar("bulgara", null);
    expect(p).toHaveLength(5);
    expect(p.find((x) => x.dia === "a").entries[0]).toEqual({ week: 3, kg: 30, reps: 9 });
    expect(p.find((x) => x.dia === "b").entries[0]).toEqual({ week: 3, kg: 20, reps: 13 });
  });
  it("en un solo día no lleva `dia` (como siempre)", () => {
    const p = armar("dominadas", null, { metas: metas.map((m) => ({ ...m, kg: 0 })) });
    expect(p.every((x) => !("dia" in x))).toBe(true);
    expect(p[0].entries[0]).toEqual({ week: 3, kg: 0, reps: 9 });
    expect(p[1].entries[0].reps).toBe(7);
  });
  it("un día que no lo tiene lo dice; si está en uno solo, no importa", () => {
    expect(copiasParaPlan(model, "bulgara", "brazos")).toEqual({ copias: [], sinDia: true });
    expect(copiasParaPlan(model, "dominadas", "brazos").copias).toHaveLength(1);
  });
  it("una serie puntual", () => { expect(armar("bulgara", "Piernas A", { setIndex: 2 }).map((x) => x.setIndex)).toEqual([2]); });
  it("sin kilos en un ejercicio con peso no arma nada", () => { expect(armar("bulgara", "Piernas A", { metas: [{ week: 3, kg: 0, reps: 9 }] })).toEqual([]); });
  it("en libras queda cargable", () => {
    const lb = { x_0: [{ date: "2026-10-15", kg: 45.359, reps: 10 }] };
    const m2 = { dayOrder: ["a"], days: { a: { label: "A", exercises: [ej("x", "Press Banca", s("8-10", 1))] } } };
    const p = planesDesdeMetas({ metas: [{ week: 1, kg: 47.627, reps: 8 }], copias: copiasParaPlan(m2, "x").copias, logs: lb, fechasPorDia: {}, unidad: "lbs", salto: 5 });
    expect(p[0].entries[0].kg).toBeCloseTo(47.627, 2);
  });
  it("junta las series con las mismas metas", () => {
    const g = agruparPlanes(armar("bulgara", null));
    expect(g.map((x) => [x.dia, x.series])).toEqual([["a", [0, 1, 2]], ["b", [0, 1]]]);
  });
});

describe("lo que manda el modelo de respaldo", () => {
  const T = /^(config|[a-z]+_[a-z_]+|navegar|suplemento|paso)$/;
  it("otra forma y otros nombres", () => {
    expect(normalizarAccion({ name: "Mi rutina", days: [{ label: "Día 1", exercises: [] }] }, T)?.type).toBe(T.test("crear_rutina") ? "crear_rutina" : undefined);
    expect(normalizarAccion({ name: "Mi rutina" }, T)).toBeNull();
    expect(normalizarAccion({ config: { theme: "light" } }, T)).toEqual({ type: "config", theme: "light" });
    expect(normalizarAccion({ type: "mover_serie", ejercicio: "Remo", fecha: "ayer" }, T)).toEqual({ type: "mover_serie", exercise: "Remo", fecha: "ayer" });
    expect(normalizarAccion({ type: "registrar_marca", series: [{ ejercicio: "Remo", repeticiones: 8, peso: 60 }] }, T).series[0]).toEqual({ exercise: "Remo", reps: 8, kg: 60 });
    expect(normalizarAccion({ exercise: "Peso Muerto", kg: 100 }, T)).toBe(null);
    expect(normalizarAccion({ type: 3 }, T)).toBe(null);
    expect(normalizarAccion({ type: "agregar_medida", tipo: "waist", valor: 80 }, T).tipo).toBe("waist");
  });
  it("no inventa la serie ni \"todas\"", () => {
    const a = { type: "corregir_serie", exercise: "Press Banca", fecha: "sábado", setIndex: 0, kgAntes: 75, repsAntes: 4, kg: 70, reps: 4, todas: true };
    expect(sinInventar(a, "me confundi en la banca del sabado eran 70 no 75")).toEqual({ type: "corregir_serie", exercise: "Press Banca", fecha: "sábado", kgAntes: 75, kg: 70 });
    expect(sinInventar(a, "la primera serie de banca eran 70 no 75").setIndex).toBe(0);
    expect(sinInventar(a, "todas las de banca eran 70").todas).toBe(true);
    expect(sinInventar({ type: "corregir_serie", kgAntes: 82.5, kg: 80, reps: 8, repsAntes: 6 }, "hice 8 y no 6 con 80")).toMatchObject({ reps: 8, repsAntes: 6 });
    expect(sinInventar({ type: "registrar_marca", setIndex: 0 }, "hola").setIndex).toBe(0);
  });
});

it("el peso corporal en libras, venga como kg o como valor", () => {
  expect(accionEnKilos({ type: "corregir_medida", tipo: "weight", valor: 170 }, "lbs").valor).toBeCloseTo(77.111, 2);
  expect(accionEnKilos({ type: "corregir_medida", tipo: "waist", valor: 80 }, "lbs").valor).toBe(80);
});
