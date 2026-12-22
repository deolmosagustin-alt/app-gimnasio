import { describe, it, expect } from "vitest";
import { horaAR, fechaLargaAR, diaMesAR, mesAnioAR, diaMesNumAR, diaMesCortoAR, numeroEsAR } from "./formato.js";

const L = "es-AR";
// Un día por semana durante dos años, a varias horas (cambios de horario incluidos).
const fechas = [];
for (let i = 0; i < 2 * 366; i += 3) for (const h of [0, 1, 9, 12, 23]) fechas.push(new Date(2025, 0, 1 + i, h, (i * 7) % 60));

describe("fechas armadas a mano, iguales a Intl es-AR", () => {
  it("hora", () => { for (const d of fechas) expect(horaAR(d)).toBe(d.toLocaleTimeString(L, { hour: "2-digit", minute: "2-digit", hour12: false })); });
  it("hora desde un texto ISO", () => { const iso = "2026-10-22T21:47:00.000Z"; expect(horaAR(iso)).toBe(new Date(iso).toLocaleTimeString(L, { hour: "2-digit", minute: "2-digit", hour12: false })); });
  it("día de la semana, día y mes", () => { for (const d of fechas) expect(fechaLargaAR(d)).toBe(d.toLocaleDateString(L, { weekday: "long", day: "numeric", month: "long" })); });
  it("día y mes", () => { for (const d of fechas) expect(diaMesAR(d)).toBe(d.toLocaleDateString(L, { day: "numeric", month: "long" })); });
  it("mes y año", () => { for (const d of fechas) expect(mesAnioAR(d)).toBe(d.toLocaleDateString(L, { month: "long", year: "numeric" })); });
  it("día/mes", () => { for (const d of fechas) expect(diaMesNumAR(d)).toBe(d.toLocaleDateString(L, { day: "numeric", month: "numeric" })); });
  it("día y mes corto", () => { for (const d of fechas) expect(diaMesCortoAR(d)).toBe(d.toLocaleDateString(L, { day: "numeric", month: "short" })); });
});

describe("números armados a mano, iguales a Intl es-AR", () => {
  const valores = [0, -0, 0.04, -0.04, 0.05, -0.05, 0.5, 1, 2.25, 2.35, 2.45, 1.005, 999.95, 999.96, 1000, 1234, 12345, 123456.789, 1234567.5, -1234.5, 62.5, 77.75, 82.125, 100.0001, 9999999.99, 999999999999.995, 1e12, 5e-7, 0.0000015, 1e15 + 0.3, NaN, Infinity, -Infinity];
  let s = 7;
  for (let i = 0; i < 3000; i++) { s = (s * 16807) % 2147483647; valores.push(((s / 2147483647) - 0.3) * 10 ** (i % 8)); }
  for (let i = 0; i < 400; i++) valores.push(Math.round(i * 2.5 * 100) / 100, i / 8, -i / 3);
  it("sin decimales (miles)", () => { for (const v of valores) expect(numeroEsAR(Math.round(v), 3)).toBe(Math.round(v).toLocaleString(L)); });
  it("con hasta 1 y 2 decimales", () => {
    for (const v of valores) for (const d of [0, 1, 2]) expect(numeroEsAR(v, d)).toBe(Number(v).toLocaleString(L, { maximumFractionDigits: d }));
  });
  it("con mínimo y máximo de decimales", () => {
    for (const v of valores) expect(numeroEsAR(v, 1, 0)).toBe(Number(v).toLocaleString(L, { minimumFractionDigits: 0, maximumFractionDigits: 1 }));
    for (const v of valores) expect(numeroEsAR(v, 2, 1)).toBe(Number(v).toLocaleString(L, { minimumFractionDigits: 1, maximumFractionDigits: 2 }));
  });
});

describe("nadie vuelve a llamar a Intl desde la app", () => {
  const permitidos = { "formato.js": 1, "suscripcion.js": 1, "medicion.js": 1 };
  const fuentes = import.meta.glob("./*.{js,jsx}", { query: "?raw", import: "default", eager: true });
  it("toLocale* e Intl.*Format sólo donde quedaron a propósito", () => {
    const sobran = Object.entries(fuentes).filter(([f]) => !f.includes(".test.")).filter(([f, t]) =>
      (t.match(/\.toLocale(Date|Time)?String\(|\bIntl\.\w+Format\(/g) || []).length > (permitidos[f.slice(2)] || 0)).map(([f]) => f);
    expect(sobran).toEqual([]);
  });
});
