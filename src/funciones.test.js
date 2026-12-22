import { describe, it, expect } from "vitest";
import { FUNCIONES, GRUPOS, buscarFunciones } from "./funciones.js";
describe("la guía completa", () => {
  it("cada función tiene lo que hace falta y su id no se repite", () => {
    expect(new Set(FUNCIONES.map((f) => f.id)).size).toBe(FUNCIONES.length);
    for (const f of FUNCIONES) {
      expect(GRUPOS.some((g) => g.k === f.tab), f.id).toBe(true);
      expect(f.n && f.c && f.d, f.id).toBeTruthy();
      expect(f.d.length, f.id).toBeLessThan(290);
      if (!f.sel) expect(f.cuando, f.id).toBeTruthy();
    }
  });
  const primero = (t) => buscarFunciones(t)[0]?.id;
  it("encuentra con las palabras de la gente", () => {
    expect(primero("cronometro")).toBe("descanso");
    expect(primero("libras")).toBe("unidad");
    expect(primero("excel")).toBe("importar");
    expect(primero("bulgara")).toBe("lado");
    expect(primero("creatina")).toBe("suplementos");
    expect(primero("cómo hago para borrar mi cuenta")).toBe("eliminar");
    expect(primero("DELOAD")).toBe("sello");
    expect(primero("modo oscuro")).toBe("apariencia");
    expect(primero("celular nuevo")).toBe("google");
  });
  it("vacío muestra todo; lo que no existe, nada", () => {
    expect(buscarFunciones("").length).toBe(FUNCIONES.length);
    expect(buscarFunciones("zumba")).toEqual([]);
    expect(buscarFunciones("como hago")).toEqual([]);
  });
});
