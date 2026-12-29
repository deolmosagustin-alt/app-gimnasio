import { describe, expect, it } from "vitest";
import { leerSeriesYReps } from "./leer-series.js";

const lee = (l) => { const r = leerSeriesYReps(l); return r && `${r.series}x${r.repRange}`; };

describe("las series y las reps de un renglón importado", () => {
  it("el peso no es el tope del rango", () => {
    expect(lee("Press banca 4x10 a 80kg")).toBe("4x10");
    expect(lee("Remo 4 series de 10 a 80 kg")).toBe("4x10");
    expect(lee("Curl 3x10 - 20 kg")).toBe("3x10");
    expect(lee("Curl 3x10 a 12,5")).toBe("3x10");
    expect(lee("Press 4x10 a 80")).toBe("4x10");
    expect(lee("Sentadilla 5x5 - 75%")).toBe("5x5");
    expect(lee("Press 3x10 a 25 lb")).toBe("3x10");
  });
  it("el descanso tampoco", () => {
    expect(lee("Press inclinado 3x12 - 60 seg")).toBe("3x12");
    expect(lee("Fondos 3x12 - 2 min")).toBe("3x12");
    expect(lee("Fondos 3x12 - 90''")).toBe("3x12");
    expect(lee("Fondos 3x12 - 1'30")).toBe("3x12");
  });
  it("los rangos siguen igual", () => {
    expect(lee("Press banca 3x8-10")).toBe("3x8-10");
    expect(lee("Press banca 3 x 8 – 10 a 80 kg")).toBe("3x8-10");
    expect(lee("Gemelos 4x15 a 20 reps")).toBe("4x15-20");
    expect(lee("Curl 3 series de 12 a 15")).toBe("3x12-15");
    expect(lee("Curl 3 sets 12-15 sentado")).toBe("3x12-15");
    expect(lee("Abdominales 3x20-30")).toBe("3x20-30");
    expect(lee("Plancha 3x30-45 seg")).toBe("3x30-45");
    expect(lee("Plancha 3x30 seg")).toBe("3x30");
    expect(lee("Peso muerto 5x5")).toBe("5x5");
    expect(lee("Curl 3x12 alternado")).toBe("3x12");
  });
  it("dice dónde empieza, y null si no hay", () => {
    expect(leerSeriesYReps("Press banca 4x10").index).toBe(12);
    expect(leerSeriesYReps("Cinta 20 min")).toBe(null);
  });
});
