import { describe, expect, it } from "vitest";
import { balanceEnTexto, marcaRara, planeadoContraHecho, sugerenciaDeKettle } from "./kettle-balance.js";

const HOY = "2026-12-22"; // martes
const mas = (d, n) => { const f = new Date(`${d}T12:00:00`); f.setDate(f.getDate() + n); return f.toISOString().slice(0, 10); };
const ej = (id, name, n = 3, repRange = "8-10") => ({ id, name, sets: Array.from({ length: n }, () => ({ repRange })), cardio: false });
const modelo = {
  dayOrder: ["a", "b"],
  days: {
    a: { label: "Empuje", exercises: [ej("banca", "Press Banca"), ej("militar", "Press Militar"), ej("triceps", "Tríceps en Polea")] },
    b: { label: "Piernas", exercises: [ej("sentadilla", "Sentadilla")] },
  },
};
const cronograma = { mon: "a", tue: null, wed: null, thu: "b", fri: null, sat: null, sun: null };
// Una sesión por semana de cada día, los lunes (a) y los jueves (b).
const lunes = (k) => mas("2026-12-21", -7 * k), jueves = (k) => mas("2026-12-17", -7 * k);
function armar({ banca = (k) => 100 - k * 2.5, militar = () => 50, triceps = true, piernas = 8, semanas = 8 } = {}) {
  const logs = {}, sesiones = [];
  const poner = (id, date, reps, kg) => [0, 1, 2].forEach((i) => (logs[`${id}_${i}`] ||= []).push({ date, reps, kg }));
  for (let k = semanas - 1; k >= 0; k--) {
    poner("banca", lunes(k), 8, banca(k));
    poner("militar", lunes(k), 8, militar(k));
    if (triceps === true || k > triceps) poner("triceps", lunes(k), 10, 20 + (7 - k));
    sesiones.push({ date: lunes(k), dayKey: "a", routineId: "r", dayExerciseIds: ["banca", "militar", "triceps"] });
    if (k >= 8 - piernas) { poner("sentadilla", jueves(k), 8, 100 + (7 - k) * 2.5); sesiones.push({ date: jueves(k), dayKey: "b", routineId: "r", dayExerciseIds: ["sentadilla"] }); }
  }
  return { logs, sesiones, modelo, cronograma, rutinaId: "r", hoy: HOY, grupoDe: (id) => ({ banca: "pecho", militar: "hombro", triceps: "triceps", sentadilla: "cuadriceps" }[id]) };
}

describe("planeadoContraHecho", () => {
  it("separa lo que sube, lo quieto y lo que baja, con el número", () => {
    const b = planeadoContraHecho(armar({ militar: () => 50 }));
    expect(b.sube.map((x) => x.n)).toContain("Press Banca");
    expect(b.quietos.map((x) => x.n)).toEqual(["Press Militar"]);
    expect(b.quietos[0].semanas).toBe(7);
    expect(b.bajan).toEqual([]);
    expect(b.dias).toEqual([]);
    expect(b.saltados).toEqual([]);
  });
  it("lo quieto con pocas series: sumar una, y el paso se puede aplicar", () => {
    const b = planeadoContraHecho(armar());
    const p = b.pasos.find((x) => x.id === b.quietos[0].paso);
    expect(p.accion).toEqual({ type: "editar_rutina_activa", op: "ajustar", day: "Empuje", exercise: "Press Militar", setsCount: 4 });
    expect(p.texto).toContain("3 → 4");
  });
  it("con metas cargadas no le toca la rutina", () => {
    const b = planeadoContraHecho({ ...armar(), conPlan: new Set(["militar"]) });
    expect(b.quietos).toHaveLength(1);
    expect(b.quietos[0].paso).toBeUndefined();
  });
  it("lo que baja: un 10 % menos, redondeado a su salto", () => {
    const b = planeadoContraHecho(armar({ banca: (k) => (k < 3 ? 85 : 100) }));
    expect(b.bajan.map((x) => x.n)).toEqual(["Press Banca"]);
    expect(b.pasos.find((x) => x.id === b.bajan[0].paso).accion).toEqual({ type: "planificar_semana", sets: [{ exercise: "Press Banca", kg: 75, reps: 8 }] });
  });
  it("si bajan tres a la vez, descarga y no uno por uno", () => {
    const x = armar({ banca: (k) => (k < 3 ? 85 : 100), militar: (k) => (k < 3 ? 40 : 50) });
    [0, 1, 2].forEach((i) => { x.logs[`sentadilla_${i}`] = x.logs[`sentadilla_${i}`].map((h, j) => ({ ...h, kg: j > 4 ? 80 : 100 })); });
    const b = planeadoContraHecho(x);
    expect(b.pasos[0].accion).toEqual({ type: "descarga_esta_semana", activar: true });
    expect(b.bajan.every((y) => !y.paso)).toBe(true);
  });
  it("el día que faltó, y hace cuánto", () => {
    const b = planeadoContraHecho(armar({ piernas: 5 }));
    expect(b.dias).toHaveLength(1);
    expect(b.dias[0]).toMatchObject({ dia: "Piernas", faltan: 2, tocaba: 2 });
    expect(b.pasos.find((x) => x.id === b.dias[0].paso).accion).toEqual({ type: "iniciar_sesion", day: "Piernas" });
  });
  it("haberlo hecho otro día no es una falta; ni las semanas de antes de empezar", () => {
    const x = armar();
    x.sesiones = x.sesiones.map((s) => (s.dayKey === "b" ? { ...s, date: mas(s.date, 1) } : s));
    expect(planeadoContraHecho(x).dias).toEqual([]);
    expect(planeadoContraHecho(armar({ semanas: 1, piernas: 8 })).dias).toEqual([]);
  });
  it("el ejercicio que siempre queda para el final", () => {
    const b = planeadoContraHecho(armar({ triceps: 2 }));
    expect(b.saltados[0]).toMatchObject({ n: "Tríceps en Polea", sin: 3, de: 4, lugar: 3 });
    expect(b.pasos.find((x) => x.id === b.saltados[0].paso).accion).toMatchObject({ op: "mover", posicion: 2 });
  });
  it("la descarga no cuenta como bajar, y en la descarga no hay avisos", () => {
    const x = armar();
    x.logs.banca_0.push({ date: mas(HOY, -1), reps: 5, kg: 50, deload: true });
    expect(planeadoContraHecho(x).bajan).toEqual([]);
    expect(planeadoContraHecho({ ...armar({ piernas: 4 }), enDescarga: true })).toMatchObject({ dias: [], quietos: [], pasos: [] });
  });
  it("sin rutina o sin datos, vacío", () => {
    expect(planeadoContraHecho({ logs: {}, hoy: HOY }).pasos).toEqual([]);
    expect(balanceEnTexto(planeadoContraHecho({ logs: {}, modelo, hoy: HOY }))).toBeNull();
  });
  it("en libras, los números en libras", () => {
    const b = planeadoContraHecho({ ...armar(), unidad: "lbs", peso: (k) => k * 2.20462 });
    expect(balanceEnTexto(b).quieto[0]).toMatch(/ lb \[p\d\]/);
    expect(JSON.stringify(balanceEnTexto(b)).length).toBeLessThan(900);
  });
});

describe("marcaRara", () => {
  it("180 por 80 salta; un récord normal, no; una confirmada después, tampoco", () => {
    const x = armar({ banca: (k) => (k === 1 ? 180 : 80) });
    expect(marcaRara(x.logs, HOY)).toMatchObject({ id: "banca", fecha: lunes(1), h: { kg: 180 } });
    expect(marcaRara(armar().logs, HOY)).toBeNull();
    expect(marcaRara(armar({ banca: (k) => (k <= 1 ? 120 : 80) }).logs, HOY)).toBeNull();
  });
});

describe("sugerenciaDeKettle", () => {
  const de = (x, pantalla, extra = {}) => sugerenciaDeKettle({ pantalla, ...x, balance: planeadoContraHecho(x), nombreDe: (id) => modelo.days.a.exercises.find((e) => e.id === id)?.name || id, ...extra });
  it("cada pantalla con lo suyo", () => {
    expect(de(armar({ piernas: 5 }), "rutina")).toMatchObject({ etiqueta: "Hacer Piernas hoy", accion: { type: "iniciar_sesion", day: "Piernas" }, prioridad: 70 });
    expect(de(armar(), "progreso")).toMatchObject({ etiqueta: "Sumarle una serie", prioridad: 65 });
    expect(de(armar({ triceps: 2, militar: (k) => 50 - k }), "rutinas").texto).toContain("Tríceps en Polea quedó sin hacer 3 de las últimas 4 veces de Empuje");
    expect(de(armar({ piernas: 5 }), "perfil", { recordatorio: false }).accion).toEqual({ type: "config_notificaciones", reminderEnabled: true });
  });
  it("lo demás que tiene para decir va en otras, en orden", () => {
    const s = de(armar({ piernas: 5 }), "entrenador_ia");
    expect(s.otras.length).toBeGreaterThan(0);
    expect([s, ...s.otras].map((x) => x.prioridad)).toEqual([s, ...s.otras].map((x) => x.prioridad).sort((a, b) => b - a));
  });
  it("la marca mal tipeada va primero, con la pregunta armada", () => {
    const s = de(armar({ banca: (k) => (k === 1 ? 180 : 80) }), "progreso");
    expect(s.prioridad).toBe(90);
    expect(s.accion).toBeNull();
    expect(s.pregunta).toContain("Anoté mal Press Banca el 14/12");
  });
  it("nada: en plena sesión, en Social, recién empezando o si no hay qué decir", () => {
    expect(de(armar({ piernas: 5 }), "rutina", { sesionActiva: true })).toBeNull();
    expect(de(armar(), "social")).toBeNull();
    expect(de(armar({ semanas: 1 }), "rutina")).toBeNull();
    expect(de(armar({ militar: (k) => 50 - k }), "rutina")).toBeNull();
    expect(de(armar({ piernas: 5 }), "perfil")).toBeNull();
  });
  it("sin rutina, ofrece armarla; tras un parón, volver tranquilo", () => {
    expect(sugerenciaDeKettle({ pantalla: "rutinas", hoy: HOY, logs: {} })).toMatchObject({ id: "sin-rutina", pregunta: "Armame una rutina" });
    expect(de({ ...armar(), hoy: mas(HOY, 20) }, "rutina").texto).toContain("Van 21 días sin entrenar");
  });
  it("en la descarga no manda a sumar ni a recuperar", () => {
    const x = { ...armar({ piernas: 5 }), enDescarga: true };
    expect(sugerenciaDeKettle({ ...x, pantalla: "rutina", balance: planeadoContraHecho(x) })).toBeNull();
  });
});
