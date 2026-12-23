import { describe, it, expect } from "vitest";
import { partesDelReloj } from "./partes-del-reloj.js";
const texto = (s) => partesDelReloj(s).map((x) => x.c).join("");
describe("partesDelReloj", () => {
  it("escribe minutos y segundos, y las horas sólo si hay", () => {
    expect([0, 9, 60, 599, 600, 3600, 3661].map(texto)).toEqual(["0:00", "0:09", "1:00", "9:59", "10:00", "1:00:00", "1:01:01"]);
  });
  it("aguanta un valor vacío, negativo o con decimales", () => {
    expect([undefined, NaN, -3, 59.9].map(texto)).toEqual(["0:00", "0:00", "0:00", "0:59"]);
  });
  it("las unidades conservan su clave al perder un dígito", () => {
    const clave = (s, i) => partesDelReloj(s).at(i).clave;
    expect(clave(600, -1)).toBe(clave(599, -1));
    expect(clave(600, -4)).toBe(clave(599, -4));
  });
});
