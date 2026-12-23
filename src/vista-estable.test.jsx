import { describe, it, expect } from "vitest";
import { mismoDato, mismasProps } from "./vista-estable.jsx";

describe("mismoDato", () => {
  it("dos objetos armados de nuevo con lo mismo son el mismo dato", () => {
    const marcas = [];
    expect(mismoDato({ a: 1, marcas }, { a: 1, marcas })).toBe(true);
    expect(mismoDato([], [])).toBe(true);
  });
  it("ve un valor, una clave o un largo distintos", () => {
    expect(mismoDato({ a: 1 }, { a: 2 })).toBe(false);
    expect(mismoDato({ a: undefined }, { b: undefined })).toBe(false);
    expect(mismoDato([1], [1, 2])).toBe(false);
    expect(mismoDato([], {})).toBe(false);
    expect(mismoDato(null, {})).toBe(false);
  });
  it("lo de adentro nuevo cuenta como cambio", () => {
    expect(mismoDato({ logs: {} }, { logs: {} })).toBe(false);
  });
  it("no compara por adentro lo que no es un objeto suelto", () => {
    expect(mismoDato(new Set([1]), new Set([2]))).toBe(false);
    expect(mismoDato(new Date(1), new Date(2))).toBe(false);
  });
});
describe("mismasProps", () => {
  it("ve una prop que aparece o desaparece", () => {
    expect(mismasProps({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(mismasProps({ a: 1, b: undefined }, { a: 1, c: undefined })).toBe(false);
    expect(mismasProps({ a: 1, s: {} }, { a: 1, s: {} })).toBe(true);
  });
});
