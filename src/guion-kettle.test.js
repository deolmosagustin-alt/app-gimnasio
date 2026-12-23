import { describe, it, expect } from "vitest";
import { GUION, TEMAS, enFrases, alHablar, ubicar } from "./guion-kettle.js";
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
describe("nunca tapa la pieza", () => {
  it("en cualquier lugar y con cualquier letra, lo iluminado y Kettle no se pisan", () => {
    for (const alto of [568, 640, 844]) for (const h of [150, 230, 300, 360]) for (let top = -40; top < alto; top += 23) for (const ph of [40, 90, 260, 700]) {
      const u = ubicar({ top, bottom: top + ph }, alto, h);
      expect(u.alto).toBeGreaterThanOrEqual(36);
      if (u.debajo) expect(u.top + u.alto).toBeLessThanOrEqual(alto - h + 0.5); else expect(u.top).toBeGreaterThanOrEqual(Math.min(h, u.top));
    }
  });
});
