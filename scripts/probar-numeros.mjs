// Lo que escribís en la serie, ¿se queda? Pone kilos y, al rato, reps, y mira que
// el peso no vuelva atrás. node scripts/probar-numeros.mjs [cpu, por ejemplo 3]
import { createServer } from "vite"; import { chromium } from "playwright"; import { readFileSync } from "node:fs";
const [cpu = 6, pausa = 0, vacio = "", N = 12] = process.argv.slice(2);
const s = await createServer({ logLevel: "error", server: { port: 0 } }); await s.listen();
const url = s.resolvedUrls.local[0].replace(/\/$/, "");
const D = JSON.parse(readFileSync(".taste-skill/demo-storage.json", "utf8")); const P = JSON.parse(D.gym_profiles_v2); const n = Object.keys(P)[0];
Object.assign(P[n], { activeSession: null, drafts: {} }); P[n].settings = { ...P[n].settings, novedadesVistas: "x", autoShowPrShare: false };
if (vacio) Object.assign(P[n], { logs: {}, trainingSessions: [] });
D.gym_profiles_v2 = JSON.stringify(P); D.modusfit_guardado_en = new Date().toISOString();
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await c.newPage();
p.on("console", (m) => { if (m.text().startsWith("DBG")) console.log("   ", m.text()); });
// El reloj, al día siguiente del último del perfil de muestra: con la fecha de hoy salen el
// cartel del ciclo y los resúmenes, y la prueba se quedaba cerrándolos.
const ULT = [...D.gym_profiles_v2.matchAll(/"date":"(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]).sort().at(-1);
await p.addInitScript((f) => { const O = Date, off = new O(`${f}T19:00:00`).getTime() + 86400000 - O.now(); window.Date = class extends O { constructor(...a) { if (a.length) super(...a); else super(O.now() + off); } static now() { return O.now() + off; } }; }, ULT);
await p.addInitScript((d) => { if (!localStorage.gym_profiles_v2) Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v)); }, D);
await p.goto(`${url}/?pestana=rutina`); await p.locator(".dia-hero").first().waitFor({ timeout: 60000 });
await p.addLocatorHandler(p.locator(".modal-overlay").first(), async () => { await p.locator(".modal-overlay button").first().click(); });
await p.getByRole("button", { name: /Iniciar sesión/ }).first().click(); await p.waitForTimeout(3500);
const cdp = await c.newCDPSession(p); let mal = 0, hechas = 0;
const hoy = await p.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
const cuantas = () => p.evaluate(([n, h]) => Object.entries(JSON.parse(localStorage.gym_profiles_v2)[n].logs).flatMap(([k, v]) => Array.isArray(v) ? v.filter((e) => e.date === h).map((e) => `${k}:${e.reps}x${e.kg}`) : []), [n, hoy]);
let ej = 0; const campos = p.locator(".foco-visor input:visible");
while (!(await campos.count()) && ej < 12) { await p.locator(".ejercicio").nth(ej++).locator("button").first().click().catch(() => {}); await p.waitForTimeout(500); }
await cdp.send("Emulation.setCPUThrottlingRate", { rate: +cpu }); const fin = Date.now() + 35000;
const res = await p.evaluate(async () => {
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const poner = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
  const cs = () => [...document.querySelectorAll(".foco-visor input")].filter((e) => e.checkVisibility()); const out = []; const fin = performance.now() + 40000;
  for (let i = 0; performance.now() < fin; i++) {
    const kg = String(41 + (i % 50)), r = String(3 + (i % 9)), d = 10 + (i * 37) % 600;
    poner(cs()[1], kg); await esperar(d); poner(cs()[0], r); await Promise.resolve(); await esperar(0);
    const v = cs().slice(0, 2).map((e) => e.value).join("/"); out.push([d, `${r}/${kg}`, v]); await esperar(500);
  }
  return out;
});
hechas = res.length; for (const [d, q, v] of res) if (q !== v) { mal++; if (mal < 5) console.log(`  ✗ a los ${d} ms: escribí ${q}, se ve ${v}`); }
console.log(`cpu ${cpu} pausa ${pausa} ${vacio}: ${mal} mal de ${hechas}`); await b.close(); await s.close(); process.exit(0);
