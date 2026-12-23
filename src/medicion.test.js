import { describe, it, expect } from "vitest";
import { limpiarEvento, puedeMedir, CONFIG_DE_FABRICA, enEuropa, valorRemoto } from "./medicion.js";

describe("limpiarEvento", () => {
  it("descarta eventos desconocidos", () => {
    expect(limpiarEvento("peso_corporal", { kg: 80 })).toBe(null);
  });
  it("saca parámetros que no están permitidos (kilos, nombre)", () => {
    expect(limpiarEvento("entrenamiento_finalizado", { minutos: 52, series: 18, es_descarga: false, kilos: 4200, nombre: "Ana" }))
      .toEqual({ minutos: 45, series: 18, es_descarga: 0 });
  });
  it("lleva los textos a una lista cerrada", () => {
    expect(limpiarEvento("rutina_creada", { origen: "algo raro" })).toEqual({ origen: "otro" });
  });
  it("lo que no se sabe no va como cero", () => {
    expect(limpiarEvento("entrenamiento_finalizado", { minutos: null, series: 3, es_descarga: true })).toEqual({ series: 3, es_descarga: 1 });
  });
});

describe("puedeMedir", () => {
  it("está apagada sin la bandera", () => expect(puedeMedir()).toBe(false));
  it("los cupos de fábrica son los de hoy", () => {
    expect(CONFIG_DE_FABRICA.cupo_ia_gratis).toBe(15);
    expect(CONFIG_DE_FABRICA.anuncios_activos).toBe(false);
  });
});

describe("enEuropa", () => {
  it("España y Canarias no se miden; Latinoamérica y EE. UU., sí", () => {
    expect(enEuropa("Europe/Madrid")).toBe(true);
    expect(enEuropa("Atlantic/Canary")).toBe(true);
    expect(enEuropa("America/Argentina/Buenos_Aires")).toBe(false);
    expect(enEuropa("America/New_York")).toBe(false);
    expect(enEuropa("")).toBe(false);
  });
  it("tampoco lo europeo que está fuera del continente", () => {
    for (const z of ["Africa/Ceuta", "Asia/Nicosia", "Atlantic/Faeroe", "Arctic/Longyearbyen", "America/Martinique", "America/Cayenne", "Indian/Reunion", "Portugal", "CET"]) expect(enEuropa(z), z).toBe(true);
    for (const z of ["America/Sao_Paulo", "America/Puerto_Rico", "Africa/Casablanca", "Atlantic/Bermuda"]) expect(enEuropa(z), z).toBe(false);
  });
});

describe("valorRemoto", () => {
  it("un número mal escrito deja el de fábrica", () => {
    expect(valorRemoto("18", 15)).toBe(18);
    expect(valorRemoto("0", 15)).toBe(0);
    expect(valorRemoto("abc", 15)).toBe(15);
    expect(valorRemoto("", 15)).toBe(15);
  });
  it("sí o no, y textos", () => {
    expect(valorRemoto("true", false)).toBe(true);
    expect(valorRemoto("", true)).toBe(false);
    expect(valorRemoto("[1]", "")).toBe("[1]");
  });
});
