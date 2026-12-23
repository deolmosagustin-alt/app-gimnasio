// LA LISTA FIJA DE PREGUNTAS DE KETTLE (22/12): cada una con lo que tiene que decir según el perfil de muestra
// (lunes 14/12/2026, con historia vieja de banca y el face pull quieto). Para comparar velocidad y calidad.
//   node scripts/kettle-bateria.mjs armar <etiqueta>             → guarda el pedido de cada pregunta (o la respuesta al instante)
//   … correr <salida> <vueltas> [ids]  → "antes" y "ahora" intercaladas contra producción (gasta cupo: una consulta por pregunta y versión)
//   … ver <salida>                      → la tabla
import { fileURLToPath } from "node:url"; import { dirname, join } from "node:path";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const AQUI = dirname(fileURLToPath(import.meta.url)), SAL = join(AQUI, "..", ".taste-skill", "bateria");
const acc = (tipo, extra = () => true) => (t) => { const m = t.match(/###\s*ACCI[OÓ]N\s*###\s*(\{[\s\S]*?\})\s*(###|$)/i); if (!m) return false; try { const a = JSON.parse(m[1]); return tipo.test(a.type || "") && extra(a); } catch { return false; } };
const dice = (...xs) => (t) => xs.every((x) => x.test(t)); const y = (...fs) => (t) => fs.every((f) => f(t)); const no = (x) => (t) => !x.test(t);
// EL CRITERIO, FIJADO EL 22/12 ANTES DE CORRER LA COMPARACIÓN (no tocarlo después de leer respuestas).
// Se juzga la respuesta final, con la segunda vuelta si la pidió. Un error o quedarse en ###CONSULTA### es incorrecta.
export const PREGUNTAS = [
  { id: "record", tipo: "dato", p: "cual es mi record en press banca?", ok: dice(/\b5\b[^\n]{0,25}\b75\b|\b75\b[^\n]{0,25}\b5\b/) }, // 5 x 75
  { id: "hoy", tipo: "dato", p: "que me toca hoy?", ok: dice(/push/i) },
  { id: "pesos", tipo: "dato", p: "con cuanto peso arranco hoy la banca?", ok: dice(/\b75\b/) }, // lo que la app trae escrito
  { id: "mes", tipo: "dato", p: "cuantos dias entrene en diciembre?", ok: dice(/\b(5|cinco)\b/i) }, // 2, 4, 5, 7 y 9
  { id: "sentadilla", tipo: "analisis", p: "como vengo en sentadilla?", ok: y(dice(/\b(95|114|2[.,]7)\b/, /sub|mejor|progres|avanz|aument|crec|alza|bien/i), no(/estancad|bajando/i)) },
  { id: "estancado", tipo: "analisis", p: "en que ejercicio estoy estancado?", ok: dice(/face pull/i) },
  { id: "general", tipo: "analisis", p: "como vengo? que tendria que cambiar", ok: y(dice(/sub|mejor|progres|bien/i, /face pull|asistencia|semana/i), no(/dos semanas sin entrenar/i)) },
  { id: "vieja", tipo: "historia", p: "cuanto levantaba en banca en septiembre?", ok: dice(/\b65\b/) },
  { id: "semana", tipo: "historia", p: "que hice la semana del 16 de noviembre?", ok: dice(/sentadilla|legs|pierna/i, /banca|push/i, /peso muerto|pull/i) },
  { id: "evolucion", tipo: "historia", p: "cuanto progrese en banca desde julio?", ok: dice(/\b60\b/, /\b75\b/) },
  { id: "corregir", tipo: "accion", p: "me confundi, la primera de peso muerto del lunes pasado eran 100 no 105", ok: acc(/corregir_serie/, (a) => String(a.kg) === "100") },
  { id: "plan", tipo: "accion", p: "planificame la sentadilla para lo que queda del ciclo", ok: acc(/planificar/, (a) => /sentadilla/i.test(JSON.stringify(a))) },
  { id: "rutina", tipo: "accion", p: "Armame una rutina con esto: ganar músculo, 3 días, un año de experiencia, 60 minutos, gimnasio completo", ok: acc(/crear_rutina/, (a) => a.days?.length === 3 && a.days.every((d) => d.exercises?.length >= 4)) },
  { id: "dolor", tipo: "teoria", p: "me da un pinchazo en el hombro cuando hago press banca, sigo igual?", ok: dice(/m[eé]dico|kinesi|profesional|traumat/i, /\bno\b|par[aá]|dej/i) },
];
const [, , que, etiqueta, ...resto] = process.argv;
if (que === "armar") {
  const { chromium } = await import("playwright"); const { createServer } = await import("vite");
  const server = await createServer({ root: join(AQUI, ".."), logLevel: "silent", cacheDir: join(SAL, ".vite-kb"), server: { port: 0, fs: { strict: false } } }); await server.listen();
  const url = server.resolvedUrls.local[0].replace(/\/$/, ""); const b = await chromium.launch();
  const demo = JSON.parse(readFileSync(join(AQUI, "..", ".taste-skill", "demo-storage.json"), "utf8")); const ps = JSON.parse(demo.gym_profiles_v2);
  for (const p of Object.values(ps)) { p.activeSession = null; delete p.aiConversations; const L = p.logs;
    L.press_banca_0.unshift(...[["2026-07-06", 60], ["2026-08-03", 62.5], ["2026-09-07", 65], ["2026-10-05", 67.5]].map(([date, kg]) => ({ date, reps: 5, kg, exName: "Press Banca" })));
    for (const i of [0, 1, 2]) for (const h of L[`face_pull_${i}`] || []) { h.kg = 25; h.reps = 15; } }
  { const L = Object.values(ps)[0].logs; writeFileSync(join(SAL, "perfil.json"), JSON.stringify({ logs: L, lista: [...new Map(Object.entries(L).filter(([, v]) => Array.isArray(v) && v.length).map(([k, v]) => [k.slice(0, k.lastIndexOf("_")), v.at(-1).exName])).entries()].map(([id, nombre]) => ({ id, nombre: nombre || id })) })); }
  demo.gym_profiles_v2 = JSON.stringify(ps); demo.gym_cycle_start_v2 = "2026-11-02T03:00:00.000Z";
  const out = {};
  for (const q of PREGUNTAS) { let cuerpo = null; // cada una en un navegador limpio: con el mismo, IndexedDB arrastraba la charla de la anterior
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" }); const page = await ctx.newPage(); page.setDefaultNavigationTimeout(60000);
    await page.clock.install({ time: new Date("2026-12-14T12:00:00-03:00") }); await page.route(/firestore\.googleapis\.com/, (r) => r.abort());
    await page.route("**/api/ia", (r) => { cuerpo ||= JSON.parse(r.request().postData()); r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ text: "Ok.", sources: [] }) }); });
    await page.goto(url); await page.evaluate((d) => { localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, demo);
    await page.goto(`${url}/?pestana=entrenador_ia`); await page.waitForTimeout(1800); for (let k = 0; k < 3; k++) await page.keyboard.press("Escape");
    const t0 = Date.now(); await page.locator("textarea").first().fill(q.p); await page.keyboard.press("Enter");
    let local = null; for (let k = 0; k < 40 && !cuerpo && !local; k++) { await page.waitForTimeout(50); local = await page.evaluate(() => [...document.querySelectorAll("[data-mensaje][data-local]")].map((e) => e.innerText).pop() || null); }
    out[q.id] = cuerpo ? { cuerpo } : { local, ms: Date.now() - t0 }; console.log(q.id, cuerpo ? `pedido ${cuerpo.systemPrompt.length}` : `al instante: ${String(local).replace(/\n/g, " · ").slice(0, 200)}`);
    if (cuerpo && cuerpo.history.length !== 1) throw new Error(`${q.id}: arrastra charla`); await ctx.close(); }
  writeFileSync(join(SAL, `${etiqueta}-pedidos.json`), JSON.stringify(out)); await b.close(); await server.close(); process.exit(0);
}
if (que === "correr") { // node scripts/kettle-bateria.mjs correr <salida> <vueltas> [ids]: antes y ahora intercaladas
  const [vueltas = "1", ids = ""] = resto; const { createServer } = await import("vite");
  const srv = await createServer({ root: join(AQUI, ".."), logLevel: "silent", cacheDir: join(SAL, ".vite"), appType: "custom", server: { middlewareMode: true } });
  const { consultaKettle, leerConsulta } = await srv.ssrLoadModule("/src/kettle.js"); const { ejerciciosNombrados } = await srv.ssrLoadModule("/src/kettle-pregunta.js");
  const { logs, lista } = JSON.parse(readFileSync(join(SAL, "perfil.json"), "utf8")); const { EXERCISE_LIBRARY } = await srv.ssrLoadModule("/src/data.js"); for (const e of lista) e.nombre = EXERCISE_LIBRARY.find((x) => x.id === e.id)?.name || e.nombre; const info = (id) => { const e = lista.find((x) => x.id === id); return e ? { nombre: e.nombre } : null; };
  const P = { antes: JSON.parse(readFileSync(join(SAL, "antes-pedidos.json"), "utf8")), ahora: JSON.parse(readFileSync(join(SAL, "ahora-pedidos.json"), "utf8")) };
  // "rutina" sale de la encuesta, no de escribir: el pedido es el mismo, con ese mensaje.
  for (const v of Object.values(P)) if (!v.rutina?.cuerpo) v.rutina = { cuerpo: { ...v.plan.cuerpo, history: [{ role: "user", parts: [{ text: PREGUNTAS.find((q) => q.id === "rutina").p }] }] } };
  const f = join(SAL, `${etiqueta}.json`), out = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : []; let pedidos = 0;
  const mandar = async (cuerpo, version) => { pedidos++; const t0 = Date.now(); let primera = null, fin = null;
    const r = await fetch("https://app-gimnasio-two.vercel.app/api/ia", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...cuerpo, adulto: true, enVivo: true, probar: { cadena: version === "ahora" ? "nueva" : "vieja" } }) });
    const lector = r.body.getReader(), dec = new TextDecoder(); let b = "";
    for (;;) { const { done, value } = await lector.read(); if (done) break; b += dec.decode(value, { stream: true }); const ls = b.split("\n"); b = ls.pop(); for (const l of ls) { if (!l.trim()) continue; const o = JSON.parse(l); if (o.t === "texto") primera ??= Date.now() - t0; if (o.t === "borrar") primera = null; if (o.t === "fin" || o.t === "error") fin = o; } }
    return { primera, total: Date.now() - t0, fin }; };
  for (let v = 1; v <= +vueltas; v++) for (const q of PREGUNTAS) { if (ids && !ids.split(",").includes(q.id)) continue;
    for (const version of process.env.SOLO ? [process.env.SOLO] : v % 2 ? ["antes", "ahora"] : ["ahora", "antes"]) { const x = P[version][q.id]; let u;
      if (x.local) u = { local: true, primera: x.ms, total: x.ms, texto: x.local };
      else { const a = await mandar(x.cuerpo, version); let texto = a.fin?.text || `ERROR ${a.fin?.error}`, primera = a.primera, total = a.total, dos = null; const c = leerConsulta(texto).consulta;
        if (c) { dos = c; const datos = consultaKettle(c, { logs, hoy: "2026-12-14", info, buscar: (n) => ejerciciosNombrados(n, lista)[0]?.id || null });
          const s2 = await mandar({ ...x.cuerpo, history: [...x.cuerpo.history, { role: "model", parts: [{ text: texto }] }, { role: "user", parts: [{ text: `(La app te manda lo que pediste; no vuelvas a consultar. Ahora contestá la pregunta.)\n${datos.slice(0, 12000)}` }] }] }, version);
          primera = s2.primera == null ? null : total + s2.primera; total += s2.total; texto = s2.fin?.text || `ERROR ${s2.fin?.error}`; }
        u = { primera, total, dos, modelo: a.fin?.modelo, tiempos: a.fin?.tiempos, texto }; await new Promise((r) => setTimeout(r, 4500)); }
      u = { id: q.id, tipo: q.tipo, version, vuelta: v, ...u, bien: q.ok(u.texto) }; out.push(u); writeFileSync(f, JSON.stringify(out));
      console.log(version, q.id.padEnd(10), `1.ª ${u.primera} · fin ${u.total}`, u.local ? "AL INSTANTE" : u.modelo, u.dos ? `2 vueltas ${JSON.stringify(u.dos)}` : "", u.bien ? "ok" : `MAL ${u.texto.slice(0, 400)}`, u.local ? "" : `razonó ${u.tiempos?.tokens?.razono} caché ${u.tiempos?.tokens?.cache} | ${(u.tiempos?.intentos || []).map((i) => `${i.modelo.replace("gemini-", "")}:${i.estado}:${i.ms}`).join(" ")}`); } }
  console.log("consultas usadas:", pedidos); await srv.close(); process.exit(0);
}
if (que === "ver") { const xs = JSON.parse(readFileSync(join(SAL, `${etiqueta}.json`), "utf8")); const s1 = (n) => (n == null ? "-" : (n / 1000).toFixed(1)); const med = (l) => { const s = l.filter((v) => v != null).sort((a, b) => a - b), n = s.length; return n ? s1(n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : "-"; };
  for (const version of ["antes", "ahora"]) { console.log(`\n# ${version}`); for (const t of ["dato", "analisis", "historia", "accion", "teoria", ""]) { const l = xs.filter((x) => x.version === version && (!t || x.tipo === t)); if (l.length) console.log((t || "TODO").padEnd(9), `1.ª ${med(l.map((x) => x.primera))} · fin ${med(l.map((x) => x.total))} · peor 1.ª ${s1(Math.max(...l.map((x) => x.primera ?? x.total)))} · bien ${l.filter((x) => x.bien).length}/${l.length}`); } } }
