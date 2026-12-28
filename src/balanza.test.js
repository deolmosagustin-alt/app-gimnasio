import { describe, it, expect } from "vitest";
import { DE_FABRICA, MUSCULOS, ZONAS, discosDe, inclinacion, leerBalanza, ponerEnLado } from "./balanza.js";

describe("la balanza a elección", () => {
  it("una zona trae a su opuesta, de cualquier lado", () => {
    expect(ponerEnLado(DE_FABRICA, "izq", "superior")).toMatchObject({ izq: "superior", der: "inferior" });
    expect(ponerEnLado(DE_FABRICA, "der", "superior")).toMatchObject({ izq: "inferior", der: "superior" });
  });
  it("un músculo trae a su par y respeta el que elegiste enfrente", () => {
    const pecho = ponerEnLado(DE_FABRICA, "izq", "Pecho");
    expect(pecho).toMatchObject({ izq: "Pecho", der: "Espalda" });
    const conHombros = ponerEnLado(pecho, "der", "Hombros");
    expect(conHombros).toMatchObject({ izq: "Pecho", der: "Hombros" });
    expect(ponerEnLado(conHombros, "izq", "Bíceps")).toMatchObject({ izq: "Bíceps", der: "Hombros" });
  });
  it("elegir lo de enfrente los da vuelta", () => expect(ponerEnLado(DE_FABRICA, "izq", "traccion")).toMatchObject({ izq: "traccion", der: "empuje" }));
  it("nunca quedan iguales ni una zona contra un músculo", () => {
    const todo = [...Object.keys(ZONAS), ...Object.keys(MUSCULOS)];
    let casos = [DE_FABRICA];
    for (let i = 0; i < 2; i++) casos = casos.flatMap((b) => ["izq", "der"].flatMap((l) => todo.map((k) => ponerEnLado(b, l, k))));
    for (const b of casos) expect(leerBalanza(b)).toEqual(b);
  });
  it("lo guardado roto vuelve a lo de fábrica", () => {
    for (const x of [null, {}, { izq: "Pecho", der: "Pecho" }, { izq: "empuje", der: "Pecho" }, { izq: "empuje", der: "inferior" }, { izq: "constructor", der: "toString" }]) expect(leerBalanza(x)).toBe(DE_FABRICA);
  });
  it("los discos van en la misma escala y con tope", () => {
    expect(discosDe(15, 14)).toEqual([4, 4]); expect(discosDe(60, 10)).toEqual([6, 1]); expect(discosDe(0, 3, true)).toEqual([0, 1]);
  });
  it("dice para dónde se inclina", () => expect([inclinacion(0, 0), inclinacion(15, 14), inclinacion(10, 4), inclinacion(4, 10)]).toEqual(["", "parejo", "izq", "der"]));
});
