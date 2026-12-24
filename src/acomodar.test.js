import { describe, expect, it } from "vitest";
import { corrimientos } from "./acomodar.js";

describe("corrimientos", () => {
  it("dice de dónde viene cada serie que ya estaba", () => {
    expect(corrimientos(new Map([["a", 0], ["b", 200]]), new Map([["a", 0], ["b", 48]]))).toEqual([["b", 152]]);
  });
  it("una pieza nueva aparece en su lugar, y menos de medio píxel no se mueve", () => {
    expect(corrimientos(new Map([["a", 10]]), new Map([["a", 10.3], ["nueva", 90]]))).toEqual([]);
  });
});
