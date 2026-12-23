import { describe, it, expect } from "vitest";
import { HISTORIAL, ULTIMA_NOVEDAD, vigentes, hastaDonde, novedadesDesde, valeLaPena, puedeAsomarse, anotarAsomo, porFecha } from "./novedades.js";
import { FUNCIONES } from "./funciones.js";
import { unirPerfiles } from "./nube.js";

const H = [
  { n: 1, fecha: "2026-11-20", clave: "a", peso: 2, tab: "rutina" },
  { n: 2, fecha: "2026-12-10", clave: "b", peso: 1, tab: "social", para: (c) => c.google },
  { n: 3, fecha: "2026-12-21", clave: "c", peso: 2, tab: "rutinas" },
  { n: 4, fecha: "2026-12-22", clave: "a", peso: 3, tab: "rutina" },
  { n: 5, fecha: "2026-12-22", clave: "d", peso: 1, tab: "progreso" },
  { n: 6, fecha: "2026-12-23", clave: "e", peso: 3, tab: "entrenador_ia" },
  { n: 7, fecha: "2026-12-23", clave: "f", peso: 2, tab: "progreso" },
];
const ns = (l) => l.map((x) => x.n);

describe("el historial publicado", () => {
  it("numera sin saltos, con fechas que no retroceden y piezas que existen", () => {
    HISTORIAL.forEach((x, i) => {
      expect(x.n).toBe(i + 1);
      if (i) expect(x.fecha >= HISTORIAL[i - 1].fecha).toBe(true);
      expect(x.t && x.di && x.clave && [1, 2, 3].includes(x.peso)).toBeTruthy();
      expect(x.sacada || x.sel || x.tab || FUNCIONES.some((f) => f.id === x.f)).toBeTruthy();
    });
    expect(ULTIMA_NOVEDAD).toBe(HISTORIAL.length);
  });
  it("Kettle habla corto, sin emojis ni signos de exclamación", () => {
    for (const x of HISTORIAL) { expect(x.di.length, x.di).toBeLessThanOrEqual(100); expect(x.di).not.toMatch(/[!¡]|\p{Extended_Pictographic}/u); }
  });
});

describe("desde la última que vio", () => {
  it("un día afuera: sólo lo de ese día", () => { expect(ns(novedadesDesde(5, { google: true }, { historial: H }).todas)).toEqual([7, 6]); });
  it("un mes afuera: todo, sin la versión vieja de lo que después cambió", () => {
    const r = novedadesDesde(0, { google: true }, { historial: H });
    expect(ns(r.todas)).toEqual([7, 6, 5, 4, 3, 2]);
    // Los cuatro que más pesan, en el orden de las pestañas.
    expect(ns(r.pasos)).toEqual([4, 7, 3, 6]);
  });
  it("al día: nada", () => { expect(novedadesDesde(7, {}, { historial: H }).todas).toEqual([]); });
  it("lo que no le aplica no se cuenta", () => { expect(ns(novedadesDesde(0, { google: false }, { historial: H }).todas)).not.toContain(2); });
  it("una función que se sacó no se anuncia, ni su versión de antes", () => {
    expect(ns(vigentes([...H, { n: 8, fecha: "2026-12-24", clave: "a", peso: 1, sacada: true }]))).toEqual([2, 3, 5, 6, 7]);
  });
  it("si vuelve, sí", () => {
    expect(ns(vigentes([{ n: 1, clave: "a", sacada: true }, { n: 2, clave: "a" }]))).toEqual([2]);
  });
});

describe("hasta dónde le contamos", () => {
  const de = (x) => hastaDonde(x, H);
  it("con marca manda la marca, aunque haya abierto la app mil veces sin verlas", () => { expect(de({ marca: 3, sesiones: 90, ultimaSesion: "2026-12-23" })).toBe(3); });
  it("la marca 0 es una marca", () => { expect(de({ marca: 0, sesiones: 90 })).toBe(0); });
  it("nunca: quien recién empieza arranca al día", () => { expect(de({ sesiones: 0 })).toBe(7); expect(de({ sesiones: 2 })).toBe(7); });
  it("quien empezó con la app nueva: desde donde arrancó, aunque pasen los meses", () => { expect(de({ sesiones: 30, inicio: { n: 5, dia: "2026-12-22" }, antesDelInicio: 1, ultimaSesion: "2026-12-23" })).toBe(5); });
  it("reinstaló y vinculó su cuenta de siempre: el arranque del teléfono nuevo no le tapa nada", () => {
    const u = unirPerfiles({ settings: { novedadInicio: { n: 7, dia: "2026-12-23" } } }, { settings: { novedadVista: 3 } }).settings;
    expect(de({ marca: u.novedadVista, inicio: u.novedadInicio, sesiones: 80, antesDelInicio: 80 })).toBe(3);
    expect(de({ inicio: { n: 7, dia: "2026-12-23" }, sesiones: 80, antesDelInicio: 80, tanda: "2026-12-21" })).toBe(3);
  });
  it("sin el dato nuevo, desde la última tanda que vio", () => {
    expect(de({ sesiones: 40, tanda: "2026-12-21" })).toBe(3);
    expect(de({ sesiones: 40, tanda: "2026-12-21", tandaLocal: "2026-12-22" })).toBe(5);
  });
  it("sin ninguna tanda: desde la última vez que entrenó, y a lo sumo desde antes de la primera", () => {
    expect(de({ sesiones: 40, ultimaSesion: "2026-11-25" })).toBe(1);
    expect(de({ sesiones: 40, ultimaSesion: "2026-12-23" })).toBe(2);
  });
  it("el reloj mal puesto no esconde ni repite nada", () => {
    expect(de({ sesiones: 40, ultimaSesion: "2031-01-01" })).toBe(2);
    expect(de({ sesiones: 40, ultimaSesion: "cualquiera" })).toBe(2);
    expect(de({ marca: 5, sesiones: 40, ultimaSesion: "1970-01-01" })).toBe(5);
  });
  it("una marca rota no cuenta y una de una versión más nueva no baja", () => {
    expect(de({ marca: "x", sesiones: 40, tanda: "2026-12-21" })).toBe(3);
    expect(novedadesDesde(de({ marca: 99 }), {}, { historial: H }).todas).toEqual([]);
  });
});

describe("dos teléfonos", () => {
  it("al unir queda la marca más adelantada, sea cual sea el lado más nuevo", () => {
    const u = (a, b) => unirPerfiles({ settings: a }, { settings: b }).settings.novedadVista;
    expect(u({ novedadVista: 9 }, { novedadVista: 14 })).toBe(14);
    expect(u({ novedadVista: 14 }, { novedadVista: 9 })).toBe(14);
    expect(u({}, { novedadVista: 9 })).toBe(9);
    expect(unirPerfiles({ settings: { x: 1 } }, { settings: { x: 2 } }).settings).toEqual({ x: 1 });
  });
  it("la marca del teléfono cubre lo que todavía no subió", () => { expect(hastaDonde({ marca: 3, local: 6, sesiones: 40 }, H)).toBe(6); });
});

describe("cuándo se asoma", () => {
  it("un detalle solo espera; con algo importante o cuatro juntos, no", () => {
    expect(valeLaPena([H[4]])).toBe(false); expect(valeLaPena([H[4], H[3]])).toBe(true); expect(valeLaPena([H[4], H[4], H[4], H[4]])).toBe(true); expect(valeLaPena([])).toBe(false);
  });
  it("una vez por día, tres días; si sale algo nuevo, vuelve", () => {
    let a = null;
    for (const d of ["1", "2", "3"]) { expect(puedeAsomarse(a, 7, d)).toBe(true); a = anotarAsomo(a, 7, d); expect(puedeAsomarse(a, 7, d)).toBe(false); }
    expect(puedeAsomarse(a, 7, "4")).toBe(false); expect(puedeAsomarse(a, 8, "4")).toBe(true);
  });
  it("la lista entera va por fecha", () => { expect(porFecha(novedadesDesde(3, {}, { historial: H }).todas).map((g) => [g.fecha, ns(g.items)])).toEqual([["2026-12-23", [7, 6]], ["2026-12-22", [5, 4]]]); });
});
