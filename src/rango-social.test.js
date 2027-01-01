import { it, expect } from "vitest";
import { aQuienAlcanzas } from "./rango-avisos.js";
const p = (name, levelIdx, isMe = false) => ({ name, isMe, topRank: { levelIdx } });
it("dice a cuántos niveles está el de arriba", () => {
  expect(aQuienAlcanzas([p("Ana Paz", 12), p("Leo", 9), p("Yo", 8, true)])).toBe("Estás a 1 nivel de Leo.");
  expect(aQuienAlcanzas([p("Ana Paz", 12), p("Yo", 9, true), p("Leo", 9)])).toBe("Estás a 3 niveles de Ana.");
  expect(aQuienAlcanzas([p("Yo", 9, true), p("Leo", 9)])).toBe("Nadie del grupo te gana en rango.");
  expect(aQuienAlcanzas([p("Yo", 9, true)])).toBeNull();
  expect(aQuienAlcanzas([p("Leo", 9), p("Ana", 3)])).toBeNull();
});
