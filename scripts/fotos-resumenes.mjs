// Fotos de los resúmenes (ticket, semana, mes, año y ciclo). node scripts/fotos-resumenes.mjs <prefijo> [ancho] [cuales,…]
import { chromium } from "playwright"; import { createServer } from "vite"; import { mkdirSync, readFileSync, writeFileSync } from "fs";
const [pre = "antes", ancho = "390", cuales = "ticket,semana,mes,anio,ciclo"] = process.argv.slice(2), F = `.taste-skill/resumenes-28-12/${pre}-${ancho}`; mkdirSync(F, { recursive: true });
const z = (ms) => new Promise((r) => setTimeout(r, ms)), s = await createServer({ logLevel: "error", server: { port: 0 } }); await s.listen();
const b = await chromium.launch(), demo = JSON.parse(readFileSync(".taste-skill/demo-storage.json", "utf8"));
const datos = Object.fromEntries(Object.entries(demo.localStorage || demo).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
const fechas = [...JSON.stringify(datos).matchAll(/"date\\*":\\*"(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]).sort(), ult = fechas.at(-1); console.log("última fecha", ult);
const cola = cuales.split(",");
const una = async (q) => {
  const c = await b.newContext({ viewport: { width: +ancho, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: "es-AR", colorScheme: "dark" }), p = await c.newPage();
  await p.clock.setFixedTime(new Date(`${ult}T19:30:00`)); await p.route(/googleapis\.com|gstatic/, (r) => r.abort()); p.on("pageerror", (e) => console.log(q, "ERROR", e.message));
  await p.addInitScript((d) => { for (const k in d) localStorage.setItem(k, d[k]); }, datos);
  await p.goto(`http://localhost:${s.httpServer.address().port}/`, { waitUntil: "commit" });
  await p.waitForFunction(() => document.querySelector(".selector-dias") && !document.getElementById("arranque"), null, { timeout: 90000 }); await z(1500);
  const foto = (n) => p.screenshot({ path: `${F}/${q}-${n}.png` }), ver = (d) => p.evaluate((d) => window.dispatchEvent(new CustomEvent("modusfit-ver-resumen", { detail: d })), d);
  try {
    if (q === "ticket") { await ver({ periodo: "ticket" }); await z(2500); await foto(0); const alto = await p.evaluate(() => { const e = document.querySelector(".ticket-salida"); e.scrollTop = 9999; return e.scrollHeight; }); console.log("ticket", alto); await z(300); await foto(1); const m = p.locator(".ticket-mas"); if (await m.count()) { await m.click(); await z(700); await foto(2); } }
    if (q === "imagen") { const url = await p.evaluate(async () => { await document.fonts.ready; const P = Object.values(JSON.parse(localStorage.gym_profiles_v2))[0], D = window.__dibujos, r = D.armarTicket({ logs: P.logs, profile: P, cycleStart: P.cycleStart, fecha: "2026-10-16", dayKey: "legs" }); const c = document.createElement("canvas"); c.width = 540; c.height = 960; await D.dibujarTicket(c.getContext("2d"), 540, 960, r, "kg"); return c.toDataURL(); }); writeFileSync(`${F}/imagen.png`, Buffer.from(url.split(",")[1], "base64")); }
    if (q === "mes") { await ver({ periodo: "mes", prefijo: ult.slice(0, 7) }); await z(2500); const n = await p.locator(".me-franja").count(); console.log("franjas", n); for (let i = 0; i < n; i++) { await p.evaluate((i) => document.querySelectorAll(".me-franja")[i].scrollIntoView({ block: "center" }), i); await z(1100); await foto(i); } const mas = p.getByRole("button", { name: /^Ver más de/ }); if (await mas.count()) { await mas.click(); await z(1800); await foto("mas"); console.log("con más", await p.locator(".me-franja").count()); } }
    if (q === "semana" || q === "anio") { await ver(q === "semana" ? { periodo: "semana" } : { periodo: "tu-anio", prefijo: ult.slice(0, 4) }); await z(2600); let a = ""; for (let i = 0; i < 9; i++) { const t = await p.evaluate(() => document.querySelector('[role="dialog"]')?.innerText || ""); if (!t) break; if (t !== a) await foto(i); a = t; await p.touchscreen.tap(+ancho - 40, q === "semana" ? 400 : 160); await p.evaluate((q) => { if (q !== "semana") return; const d = document.querySelector('[role="dialog"]'); [...d?.querySelectorAll("button") || []].filter((x) => !/cerrar/i.test(x.ariaLabel || "") && x.offsetParent !== null).at(-1); }, q); await z(2300); } }
    if (q === "ciclo") { await p.evaluate(() => window.dispatchEvent(new CustomEvent("modusfit:ciclo", { detail: {} }))); await z(2500); await foto(0); const t = p.locator(".abanico-todos"); if (await t.count()) { await t.click(); await z(300); await foto(1); } }
  } catch (e) { console.log(q, e.message.split("\n")[0]); }
  await c.close();
};
// De a dos: el servidor es uno solo.
await Promise.all([0, 1].map(async () => { while (cola.length) await una(cola.shift()); }));
process.exit(0);
