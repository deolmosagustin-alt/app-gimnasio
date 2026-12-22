// La viñeta de una lista pegada al importar (VINETA_DE_LISTA, en App.jsx),
// sacada como texto. Antes se comía las series: "2. 3x12 aperturas" quedaba
// "x12 aperturas" y se tomaba como un día (consultor, 22/12).
import fs from "node:fs";
import { describe, expect, it } from "vitest";

const src = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
const linea = src.split("\n").find((l) => l.startsWith("const VINETA_DE_LISTA ="));
const VINETA_DE_LISTA = new Function(`${linea}; return VINETA_DE_LISTA;`)();
const limpiar = (l) => l.replace(VINETA_DE_LISTA, "").trim();

describe("la viñeta de una lista pegada", () => {
  it("saca el número o la viñeta", () => {
    expect(limpiar("1. Press banca 4x10")).toBe("Press banca 4x10");
    expect(limpiar("3) Fondos 3 x 10-12")).toBe("Fondos 3 x 10-12");
    expect(limpiar("- Remo con barra 4x8")).toBe("Remo con barra 4x8");
    expect(limpiar("• Dominadas 4 series de 8")).toBe("Dominadas 4 series de 8");
    expect(limpiar("2 - Sentadilla 4x8")).toBe("Sentadilla 4x8");
    expect(limpiar("4 Press militar 3x10")).toBe("Press militar 3x10");
  });
  it("deja las series de adelante", () => {
    expect(limpiar("2. 3x12 aperturas con mancuernas")).toBe("3x12 aperturas con mancuernas");
    expect(limpiar("- 21s curl 3 series")).toBe("21s curl 3 series");
    expect(limpiar("3x12 aperturas")).toBe("3x12 aperturas");
    expect(limpiar("4 series de 10 sentadillas")).toBe("4 series de 10 sentadillas");
    expect(limpiar("3 x 10 fondos")).toBe("3 x 10 fondos");
    expect(limpiar("12-10-8 press inclinado")).toBe("12-10-8 press inclinado");
  });
  it("no toca un día", () => {
    expect(limpiar("Día 1 - Pecho")).toBe("Día 1 - Pecho");
  });
});
