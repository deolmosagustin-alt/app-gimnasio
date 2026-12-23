import { describe, expect, it } from "vitest";
import { leerConfig } from "./kettle-config.js";
import { AI_SYSTEM_PROMPT_STATIC } from "./kettle-prompt.js";
import { AJUSTES_DE_KETTLE } from "./kettle-config.js";

const s = { theme: "dark", restLong: 180, trainWeeks: 7, reminderEnabled: false, reminderTime: "18:00", textScale: 0.9, weightUnit: "kg", showRpe: false, deloadPct: 0.9 };
describe("leerConfig", () => {
  it("antes y después, sólo de lo que cambia", () => {
    const r = leerConfig({ type: "config", theme: "light", restLong: 180, showRpe: true }, s);
    expect(r.patch).toEqual({ theme: "light", showRpe: true });
    expect(r.cambios.map((c) => `${c.antes} → ${c.ahora}`)).toEqual(["Oscuro → Claro", "No → Sí"]);
    expect(r.iguales).toBe(1);
  });
  it("lee lo que llega medio mal", () => {
    expect(leerConfig({ restLong: "120", deloadPct: 80, textScale: "Muy grande", weightUnit: "lb", showRpe: "si", reminderTime: "7", reminderEnabled: true }, s).patch).toEqual({ restLong: 120, deloadPct: 0.8, descargaElegida: true, textScale: 1.3, weightUnit: "lbs", showRpe: true, reminderTime: "07:00", reminderEnabled: true });
  });
  it("descarta lo que no existe o no puede ser, y topa lo demás", () => {
    expect(leerConfig({ theme: "rosa", premiumRegalo: true, trainWeeks: 40, restShort: -5, alertType: "grito", reminderTime: "25:00" }, s).patch).toEqual({ trainWeeks: 12 });
  });
  it("una hora nueva prende el aviso", () => {
    expect(leerConfig({ reminderTime: "20:30" }, s).patch).toEqual({ reminderTime: "20:30", reminderEnabled: true });
  });
  it("lo que no se guardó nunca vale lo de fábrica", () => {
    expect(leerConfig({ showMuscle: true, modoGimnasio: false }, s)).toEqual({ patch: {}, cambios: [], iguales: 2 });
  });
  it("Kettle conoce todos los ajustes de la tabla (menos el que ya no se ofrece)", () => {
    const faltan = Object.keys(AJUSTES_DE_KETTLE).filter((k) => k !== "compactSetRow" && !AI_SYSTEM_PROMPT_STATIC.includes(k));
    expect(faltan).toEqual([]);
  });
});
