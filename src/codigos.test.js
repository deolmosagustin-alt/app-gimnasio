import { beforeEach, describe, expect, it, vi } from "vitest";

// Una nube de mentira con un solo código, para probar el canje de punta a punta.
const nube = vi.hoisted(() => ({ codigo: null, sinRed: false }));
vi.mock("./firebase", () => ({ db: {}, auth: {} }));
vi.mock("firebase/firestore", async (original) => ({
  ...(await original()),
  doc: (_db, coleccion, id) => ({ coleccion, id }),
  runTransaction: async (_db, f) => {
    if (nube.sinRed) throw new Error("client is offline");
    return f({
      get: async () => ({ exists: () => !!nube.codigo, data: () => nube.codigo }),
      update: (_ref, cambios) => { nube.codigo = { ...nube.codigo, ...cambios }; },
    });
  },
}));
import { canjearCodigo } from "./social.js";

const CODIGO = "modus ab12 cd34";
beforeEach(() => { nube.codigo = { dias: 30 }; nube.sinRed = false; vi.spyOn(console, "warn").mockImplementation(() => {}); });

describe("canjear un código de regalo", () => {
  it("lo deja a tu nombre, y volver a escribirlo no lo alarga", async () => {
    const primero = await canjearCodigo("ana", CODIGO);
    expect(primero.regalo.codigo).toBe("MODUS-AB12-CD34");
    expect(nube.codigo.usadoPor).toBe("ana");
    expect(await canjearCodigo("ana", CODIGO)).toEqual(primero);
  });
  it("sin vencimiento es para siempre", async () => {
    nube.codigo = { dias: null };
    expect((await canjearCodigo("ana", CODIGO)).regalo.hasta).toBeNull();
  });
  it("dice por qué no se puede", async () => {
    expect(await canjearCodigo("ana", "hola")).toEqual({ error: "formato" });
    expect(await canjearCodigo(null, CODIGO)).toEqual({ error: "sesion" });
    nube.codigo = { dias: 30, usadoPor: "beto", usadoEn: new Date().toISOString() };
    expect(await canjearCodigo("ana", CODIGO)).toEqual({ error: "usado" });
    nube.codigo = { dias: 30, usadoPor: "ana", usadoEn: "2026-01-01T12:00:00.000Z" };
    expect(await canjearCodigo("ana", CODIGO)).toEqual({ error: "vencido" });
    nube.codigo = null;
    expect(await canjearCodigo("ana", CODIGO)).toEqual({ error: "no_existe" });
    nube.sinRed = true;
    expect(await canjearCodigo("ana", CODIGO)).toEqual({ error: "red" });
  });
});
