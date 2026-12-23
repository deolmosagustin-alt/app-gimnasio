/* global process */
import { describe, it, expect, vi, afterEach } from "vitest";
import { iaDelPais, paisDe } from "../api/_region.js";
import { aligerar, tokensDe } from "../api/_liviano.js";
import { AI_SYSTEM_PROMPT_STATIC } from "./kettle-prompt.js";

afterEach(() => vi.unstubAllGlobals());

const EUROPA = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH GB".split(" ");

describe("Qué IA le toca a cada país", () => {
  it("Europa, Suiza y el Reino Unido, y sus territorios, nunca a Gemini", () => {
    for (const p of [...EUROPA, "GF", "GP", "MQ", "RE", "YT", "MF", "AX", "GI", "JE", "GG", "IM", "MC", "SM", "VA", "AD"]) expect([p, iaDelPais(p)]).toEqual([p, "groq"]);
  });
  it("Latinoamérica y Estados Unidos, a Gemini", () => {
    for (const p of "AR UY CL PY BO PE BR EC CO VE MX CR PA GT HN SV NI DO US".split(" ")) expect([p, iaDelPais(p)]).toEqual([p, "gemini"]);
  });
  it("sin país, con uno raro o que Gemini no lista, el camino seguro", () => {
    for (const p of [null, undefined, "", "XX", "T1", "RU", "CN", "constructor"]) expect(iaDelPais(p)).toBe("groq");
    expect(iaDelPais("CU")).toBe("ninguna");
    expect(paisDe({ headers: { "x-vercel-ip-country": "es" } })).toBe("ES");
    for (const v of [undefined, "", "España", ["AR", "ES"]]) expect(paisDe({ headers: { "x-vercel-ip-country": v } })).toBe(null);
    expect(paisDe({})).toBe(null);
  });
});

// El servidor de verdad, con Google y Groq de mentira.
async function pedir({ pais, body, groq = () => new Response(JSON.stringify({ choices: [{ message: { content: "Hola de Groq" }, finish_reason: "stop" }] })), gemini = null, conGroq = true }) {
  vi.resetModules();
  process.env.GEMINI_API_KEY = "falsa";
  if (conGroq) process.env.GROQ_API_KEY = "falsa"; else delete process.env.GROQ_API_KEY;
  vi.spyOn(console, "error").mockImplementation(() => {});
  const llamadas = [];
  vi.stubGlobal("fetch", async (url, o) => {
    const cuerpo = o?.body ? JSON.parse(o.body) : null;
    llamadas.push({ a: String(url).includes("groq") ? "groq" : "google", cuerpo });
    if (String(url).includes("groq")) return groq(cuerpo);
    if (gemini) return gemini();
    return new Response(`data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "Hola de Gemini" }] }, finishReason: "STOP" }] })}\n\n`);
  });
  const { default: handler } = await import("../api/ia.js");
  const r = { status: 200, lineas: [] };
  const res = { setHeader() {}, flushHeaders() {}, write(t) { r.lineas.push(...t.trim().split("\n").map((x) => JSON.parse(x))); }, end() {}, status(n) { r.status = n; return this; }, json(o) { r.json = o; } };
  await handler({ method: "POST", headers: { "x-forwarded-for": `8.8.8.${Math.random()}`, ...(pais ? { "x-vercel-ip-country": pais } : {}) }, socket: {}, body }, res);
  return { ...r, aQuien: llamadas.map((l) => l.a), llamadas, fin: r.lineas.at(-1) || r.json };
}
const chat = { adulto: true, action: "chat", systemPrompt: "x", history: [{ role: "user", parts: [{ text: "hola" }] }], enVivo: true };
const foto = { mimeType: "image/jpeg", data: "AAAA" };

describe("El servidor según el país", () => {
  it("Argentina: Gemini, como siempre", async () => {
    const r = await pedir({ pais: "AR", body: chat });
    expect(r.aQuien).toEqual(["google"]);
    expect(r.fin.text).toBe("Hola de Gemini");
  });
  it("España y sin país: ni una llamada a Google, tampoco con los parámetros de prueba", async () => {
    for (const pais of ["ES", "GB", "CH", null]) for (const extra of [{}, { enVivo: false }, { probar: { modelo: "flash" } }, { probarRespaldo: true }]) {
      const r = await pedir({ pais, body: { ...chat, ...extra } });
      expect(r.aQuien).toEqual(["groq"]);
      expect(r.fin.text).toBe("Hola de Groq");
    }
  });
  it("si Groq falla en España, no cae en Google", async () => {
    for (const groq of [() => new Response("x", { status: 500 }), () => new Response("x", { status: 429, headers: { "retry-after": "20" } }), () => { throw new Error("red"); }]) {
      const r = await pedir({ pais: "ES", body: chat, groq });
      expect(new Set(r.aQuien)).toEqual(new Set(["groq"]));
      expect(r.fin.t).toBe("error");
      expect(r.fin.error).not.toMatch(/Gemini|Groq|GROQ/);
    }
  });
  it("sin cupo: en un rato o a su hora, según lo que diga Groq", async () => {
    const corto = await pedir({ pais: "ES", body: chat, groq: () => new Response("x", { status: 429, headers: { "retry-after": "20" } }) });
    expect(corto.fin).toMatchObject({ sinCupoGlobal: true, enUnRato: true });
    const largo = await pedir({ pais: "ES", body: { ...chat, enVivo: false }, groq: () => new Response("x", { status: 429, headers: { "retry-after": "7200" } }) });
    expect(largo.status).toBe(503);
    expect(largo.json.enUnRato).toBeUndefined();
    expect(new Date(largo.json.vuelve) - Date.now()).toBeGreaterThan(7000 * 1000);
  });
  it("sin clave de Groq, en España lo dice y no llama a nadie", async () => {
    const r = await pedir({ pais: "ES", body: chat, conGroq: false });
    expect(r.aQuien).toEqual([]);
    expect(r.fin.error).toMatch(/no está disponible en tu país/);
  });
  it("Cuba: apagada, sin llamar a nadie", async () => {
    const r = await pedir({ pais: "CU", body: chat });
    expect([r.status, r.aQuien.length, r.json.sinIA]).toEqual([403, 0, true]);
  });
  it("las fotos en España van a Groq, con el modelo que las lee; con más de dos lo dice", async () => {
    const r = await pedir({ pais: "ES", body: { adulto: true, action: "detect", text: "", images: [foto, foto] }, groq: () => new Response(JSON.stringify({ choices: [{ message: { content: "<think>a ver</think>[]" }, finish_reason: "stop" }] })) });
    expect(r.aQuien).toEqual(["groq"]);
    expect(r.llamadas[0].cuerpo.model).toMatch(/qwen/);
    expect(r.llamadas[0].cuerpo.messages[0].content.filter((c) => c.type === "image_url")).toHaveLength(2);
    expect(r.json.text).toBe("[]");
    const tres = await pedir({ pais: "ES", body: { adulto: true, action: "detect", text: "", images: [foto, foto, foto] } });
    expect([tres.status, tres.aQuien.length]).toEqual([400, 0]);
    expect(tres.json.error).toMatch(/2 fotos/);
  });
  it("Argentina sin cupo en Gemini: Groq, y las fotos no", async () => {
    const gemini = () => new Response("{}", { status: 429 });
    const r = await pedir({ pais: "AR", body: chat, gemini });
    expect(r.fin.text).toBe("Hola de Groq");
    const f = await pedir({ pais: "AR", body: { adulto: true, action: "detect", text: "", images: [foto] }, gemini });
    expect(f.aQuien).not.toContain("groq");
  });
});

describe("El servidor según la edad", () => {
  it("sin el sí de mayor de edad no llama a ninguna IA, en ningún país", async () => {
    for (const pais of ["AR", "ES", null]) for (const adulto of [undefined, false, "true", 1, 17]) {
      const r = await pedir({ pais, body: { ...chat, adulto } });
      expect([r.status, r.aQuien.length, r.json.faltaEdad]).toEqual([403, 0, true]);
    }
  });
});

describe("El pedido liviano para Groq", () => {
  const ejercicios = Array.from({ length: 18 }, (_, i) => ({ n: i ? `Ejercicio ${i}` : "Press Banca", m: "Pecho", ult: ["09/12: 5x75, 5x75, 8x62.5 @8", "04/12: 5x75, 5x75, 8x62.5", "27/11: 4x72.5"], mejor: "5x75 el 30/11", e1rmPorSemana8: [1, 2, 3, 4, 5, 6, 7, 8], tendencia: "subiendo +3.4%" }));
  const datos = { perfil: { sexo: "M", edad: 28 }, hoy: { unidad: "kg", leToca: "PUSH", series: { "Press Banca": "1 serie de 5 reps con 75 kg" } }, rutina: { nombre: "PPL", dias: Array.from({ length: 6 }, (_, i) => ({ dia: `Día ${i}`, ejercicios: ejercicios.slice(0, 7).map((e) => ({ nombre: e.n, series: "3x8-10" })) })) }, ajustes: { a: "x".repeat(400) }, analisis: { ejercicios, musculos: { Pecho: "3, 6, 0, 0" } }, resumenExtra: { rangoPorMusculo: { Pecho: "Oro I" } } };
  const hacer = (texto, d = datos) => aligerar({ systemInstruction: { parts: [{ text: AI_SYSTEM_PROMPT_STATIC + JSON.stringify(d) }] }, contents: [{ role: "user", parts: [{ text: texto }] }] });
  const partes = (b) => { const s = b.systemInstruction.parts[0].text, i = s.lastIndexOf("\nDatos: "); return { reglas: s.slice(0, i), datos: JSON.parse(s.slice(i + 8)) }; };
  it("reconoce el final de las instrucciones de Kettle", () => {
    expect(AI_SYSTEM_PROMPT_STATIC.endsWith("\n\nDatos: ")).toBe(true);
  });
  it("entra, y conserva la seguridad, lo de hoy y el ejercicio que se nombra entero", () => {
    const b = hacer("me confundí en press banca, eran 80");
    const { reglas, datos: d } = partes(b);
    expect(reglas).toMatch(/SEGURIDAD/);
    expect(reglas).toMatch(/- corregir_serie:/);
    expect(reglas).not.toMatch(/- generar_calentamiento:/);
    expect(d.hoy).toEqual(datos.hoy);
    expect(d.analisis.ejercicios).toEqual([ejercicios[0]]);
    expect(tokensDe(reglas) + JSON.stringify(d).length / 2.2).toBeLessThan(5700);
  });
  it("cada acción del catálogo aparece con algún pedido", () => {
    const pedidos = ["armame una rutina", "agregá remo a la rutina", "borrá la serie, eran 80", "anotame lo de ayer", "planificame el ciclo", "haceme un calentamiento", "empezá la sesión", "reiniciá el día", "estoy cansado, pasá a descarga", "marcá la semana, tengo un examen", "el salto de la máquina es de 7", "ya tomé la creatina", "mi peso ahora es 80", "la cintura 84 cm", "poné modo claro", "mostrame el progreso"];
    const vistas = new Set(pedidos.flatMap((p) => [...partes(hacer(p)).reglas.matchAll(/^- ([a-z_]+): /gm)].map((m) => m[1])));
    const todas = [...AI_SYSTEM_PROMPT_STATIC.matchAll(/^- ([a-z_]+): /gm)].map((m) => m[1]);
    expect(todas.filter((a) => !vistas.has(a))).toEqual([]);
  });
  it("con un perfil enorme igual entra, y no toca lo que no es de Kettle", () => {
    const enorme = structuredClone(datos); enorme.rutina.dias = Array.from({ length: 7 }, () => ({ dia: "D", ejercicios: Array.from({ length: 14 }, () => ({ nombre: "Un ejercicio de nombre largo", series: "3x8-10", metasPlanificadas: "s1: 8x80, s2: 9x80, s3: 10x80, s4: 8x82.5" })) }));
    const { reglas, datos: d } = partes(hacer("¿cómo vengo con el volumen, el peso, el rango y los ajustes de la rutina?", enorme));
    expect(tokensDe(reglas) + JSON.stringify(d).length / 2.2).toBeLessThan(5700);
    const otro = { systemInstruction: { parts: [{ text: "Sos un entrenador" }] }, contents: [{ role: "user", parts: [{ text: "a".repeat(9000) }] }] };
    expect(aligerar(otro)).toBe(otro);
  });
});
