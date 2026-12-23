import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import vm from "node:vm";

afterEach(() => vi.unstubAllGlobals());

describe("Kettle: una respuesta cortada (2.7)", () => {
  const evento = (text, finishReason) => `data: ${JSON.stringify({ candidates: [{ content: { parts: text ? [{ text }] : [] }, finishReason }] })}`;
  async function pedir(porPedido) {
    vi.resetModules();
    process.env.GEMINI_API_KEY = "falsa";
    delete process.env.GROQ_API_KEY;
    vi.spyOn(console, "error").mockImplementation(() => {});
    let n = 0;
    vi.stubGlobal("fetch", async (url) => {
      if (!String(url).includes("streamGenerateContent")) return new Response(JSON.stringify({ models: [] }));
      return new Response(porPedido[Math.min(n++, porPedido.length - 1)]);
    });
    const { default: handler } = await import("../api/ia.js");
    const lineas = [];
    const res = { headers: {}, setHeader() {}, flushHeaders() {}, write(t) { lineas.push(...t.trim().split("\n").map((x) => JSON.parse(x))); }, end() {}, status() { return this; }, json(o) { lineas.push(o); } };
    await handler({ method: "POST", headers: { "x-forwarded-for": `9.9.9.${Math.random()}`, "x-vercel-ip-country": "AR" }, socket: {}, body: { adulto: true, action: "chat", systemPrompt: "x", history: [{ role: "user", parts: [{ text: "hola" }] }], enVivo: true } }, res);
    return { lineas, pedidos: n };
  }
  it("sin cierre, borra lo que mostró y prueba con el siguiente", async () => {
    const { lineas, pedidos } = await pedir([`${evento("Te armo la")}\n\n`, `${evento("Entera.")}\n\n${evento("", "STOP")}\n\n`]);
    expect(pedidos).toBe(2);
    expect(lineas.map((l) => l.t)).toContain("borrar");
    expect(lineas.at(-1).t).toBe("fin");
    expect(JSON.stringify(lineas.at(-1))).not.toContain("Te armo la");
  });
  it("el cierre sin salto de línea al final cuenta", async () => {
    const { lineas, pedidos } = await pedir([`${evento("Entera.", "STOP")}`]);
    expect(pedidos).toBe(1);
    expect(lineas.at(-1).t).toBe("fin");
  });
});

describe("El service worker: un archivo de la versión anterior (2.16)", () => {
  async function pedirArchivo({ servidor, enOtroCache }) {
    const caches = {
      match: async () => enOtroCache, keys: async () => ["viejo"], delete: async () => true,
      open: async (n) => ({ match: async () => (n === "viejo" ? enOtroCache : undefined), put: async () => {}, keys: async () => [] }),
    };
    const ctx = vm.createContext({ self: { addEventListener() {}, location: { origin: "https://x" }, caches }, caches, fetch: async () => servidor, URL, Response, Request, console, setTimeout, clearTimeout, Promise });
    vm.runInContext(`${readFileSync("src/sw-plantilla.js", "utf8")}\n;self.__archivo = archivo;`, ctx);
    return ctx.self.__archivo({ request: new Request("https://x/assets/qr-1.js"), waitUntil() {} });
  }
  it("si el servidor da 404, usa la copia guardada", async () => {
    const vieja = new Response("vieja");
    expect(await pedirArchivo({ servidor: new Response("", { status: 404 }), enOtroCache: vieja })).toBe(vieja);
  });
  it("sin copia, devuelve el 404 (y la app recarga)", async () => {
    expect((await pedirArchivo({ servidor: new Response("", { status: 404 }) })).status).toBe(404);
  });
});
