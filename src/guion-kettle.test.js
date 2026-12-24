import { describe, it, expect } from "vitest";
import { BORDE, CIERRE, GUION, SEPARA, TEMAS, compas, componer, gestoDe, enFrases, alHablar } from "./guion-kettle.js";
import { FUNCIONES, GRUPOS } from "./funciones.js";
describe("lo que dice Kettle", () => {
  it("cada pestaña tiene su recorrido y su presentación", () => { for (const g of GRUPOS) { expect(GUION[g.k].length).toBeGreaterThan(1); expect(TEMAS[g.k]).toBeTruthy(); } });
  it("frases cortas, sin emojis ni signos de exclamación", () => {
    const t = [...Object.values(GUION).flat().map((x) => x.di), ...Object.values(TEMAS), ...FUNCIONES.map((f) => f.d)];
    for (const x of t) { expect(x).not.toMatch(/[!¡]/); for (const f of enFrases(x)) expect(f.length, f).toBeLessThanOrEqual(170); }
  });
  it("no pierde ni una palabra al partir", () => { for (const f of FUNCIONES) expect(enFrases(f.d).join(" ")).toBe(f.d); });
  it("habla de corrido y dura lo que tarda en leerse", () => { const a = alHablar("Hola, soy Kettle."); expect(a.palabras.map((x) => x.p)).toEqual(["Hola,", "soy", "Kettle."]); expect(a.palabras[1].t).toBeGreaterThan(a.palabras[0].t); expect(a.dura).toBeLessThan(1500); });
});
describe("cómo suena", () => {
  const recorrido = Object.entries(GUION).map(([t, p]) => [...p.map((x) => x.di), CIERRE[t]]);
  it("no arranca dos pasos seguidos igual ni abre con «Acá»", () => { for (const p of recorrido) p.forEach((x, i) => { const w = (y) => y.split(/[ ,.]/)[0]; expect(x).toBeTruthy(); expect(w(x)).not.toBe("Acá"); if (i) expect(w(x), x).not.toBe(w(p[i - 1])); }); });
  it("cada frase entra en un globo", () => { for (const x of recorrido.flat()) expect(enFrases(x).length, x).toBe(1); });
  it("la boca se abre con cada palabra y se cierra al final", () => { for (const x of recorrido.flat()) {
    const { boca, cuerpo, dura } = compas(x); for (let i = 1; i < boca.length; i++) expect(boca[i][0]).toBeGreaterThan(boca[i - 1][0]);
    expect(boca.length).toBeGreaterThan(x.split(" ").length); expect(boca.at(-1)[2]).toBeLessThan(0.2); expect(boca.at(-1)[0]).toBeLessThanOrEqual(dura); expect(cuerpo.length).toBeGreaterThan(0);
  } });
  it("la a abre, la o redondea y una pregunta se nota", () => { const f = (x) => compas(x).boca[1]; expect(f("a")[2]).toBe(1); expect(f("o")[1]).toBeLessThan(0.8); expect(gestoDe("¿Vamos?")).toBe("pregunta"); expect(gestoDe("Vamos.")).toBe("mira"); });
});
describe("el encuadre", () => {
  const casos = [];
  for (const [W, H] of [[320, 568], [320, 640], [390, 844], [1440, 900]]) for (const h of [60, 120, 210, 260]) for (const [left, w] of [[16, W - 32], [0, W], [30, 90], [W - 130, 100], [W / 2 - 20, 40]]) for (let top = -60; top < H; top += 37) for (const ph of [20, 60, 250, 700]) casos.push({ W, H, h, r: { left, right: left + w, top, bottom: top + ph } });
  const arma = (x) => { const an = Math.min(x.W, 460), tam = x.W < 360 ? 60 : 76; return { tam, techo: 68, piso: x.H - 76, ...componer({ ...x, an, izq: (x.W - an) / 2, tam, techo: 68, piso: x.H - 76 }) }; };
  it("Kettle y el globo nunca pisan la pieza, y todos quedan a la misma distancia", () => { for (const x of casos) {
    const c = arma(x), a = c.hueco.y, b = a + c.hueco.h, alto = Math.max(x.h, c.tam);
    if (c.debajo) { expect(Math.abs(c.k.y - b - SEPARA)).toBeLessThanOrEqual(1); expect(Math.abs(c.v.y - c.k.y)).toBeLessThanOrEqual(1); }
    else { expect(Math.abs(a - (c.k.y + c.tam) - SEPARA)).toBeLessThanOrEqual(1); expect(Math.abs(c.v.y + x.h - (c.k.y + c.tam))).toBeLessThanOrEqual(1); }
    expect(c.hueco.h).toBeGreaterThanOrEqual(35); expect(alto).toBeGreaterThan(0);
  } });
  it("nada se sale de los costados ni pisa los controles", () => { for (const x of casos) {
    const c = arma(x); for (const [i, f] of [[c.hueco.x, c.hueco.x + c.hueco.w], [c.k.x, c.k.x + c.tam], [c.v.x, c.v.x + c.v.w]]) { expect(i).toBeGreaterThanOrEqual(0); expect(f).toBeLessThanOrEqual(x.W); }
    if (c.debajo && x.r.top < c.piso - x.h - 60) expect(c.v.y + x.h).toBeLessThanOrEqual(c.piso + 1);
  } });
  it("con una pieza ancha, Kettle y el globo comparten sus bordes", () => { const c = arma({ W: 390, H: 844, h: 90, r: { left: 24, right: 366, top: 200, bottom: 300 } }); expect(c.k.x).toBe(c.hueco.x); expect(c.v.x + c.v.w).toBe(c.hueco.x + c.hueco.w); });
  it("con una pieza chica a la derecha, Kettle va de ese lado", () => { const c = arma({ W: 390, H: 844, h: 90, r: { left: 300, right: 360, top: 200, bottom: 240 } }); expect(c.k.x).toBeGreaterThan(c.v.x); expect(c.hueco.x).toBeGreaterThanOrEqual(BORDE); });
  it("las esquinas nunca pasan de media pieza", () => { for (const x of casos) { const c = arma(x); expect(c.hueco.r).toBeLessThanOrEqual(c.hueco.h / 2 + 1); } });
});
