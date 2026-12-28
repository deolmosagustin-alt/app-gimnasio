#!/usr/bin/env node
/**
 * La vez pasada ⇄ el récord, serie por serie (24/12: salía en una sola). Abre
 * cada ejercicio de cada día y cada serie, y revisa que toda serie con historia
 * tenga el interruptor. Después, tocar alterna y mantener apretado corrige.
 *   node scripts/probar-marcas-serie.mjs [ancho] [claro]
 */
import { readFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
const ancho = Number(process.argv[2]) || 390, claro = process.argv.includes("claro");
const D = JSON.parse(readFileSync(".taste-skill/demo-storage.json", "utf8"));
const P = JSON.parse(D.gym_profiles_v2), nombre = Object.keys(P)[0];
if (claro) P[nombre].settings = { ...P[nombre].settings, theme: "light" };
D.gym_profiles_v2 = JSON.stringify(P);
const s = await createServer({ logLevel: "error", server: { port: 0 } }); await s.listen();
const url = s.resolvedUrls.local[0];
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: ancho, height: 844 }, isMobile: true, hasTouch: true, locale: "es-AR" }), p = await c.newPage();
let mal = 0; const ok = (t, x) => { if (!x) mal++; console.log(x ? "✓" : "✗", t); };
p.on("pageerror", (e) => ok(`error de la página: ${e.message}`, false));
await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
await p.addInitScript((d) => { if (!localStorage.gym_profiles_v2) Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v)); }, D);
// La fecha del perfil de muestra: con la de hoy, sale el cartel del ciclo terminado y tapa todo.
const ult = [...D.gym_profiles_v2.matchAll(/"date":"(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]).sort().at(-1);
await p.clock.setFixedTime(new Date(`${ult}T19:00:00`));
await p.goto(`${url}?pestana=rutina`); await p.locator(".dia-hero").first().waitFor({ timeout: 60000 }); await p.waitForTimeout(2500);
const R = p.locator('[data-pestana="rutina"]'), dias = await R.locator(".selector-dias button").count();
const cuenta = { con: 0, sin: 0, primera: 0 };
const mirar = async (tarjeta) => {
  const r = await tarjeta.evaluate((e) => { const f = e.querySelector(".foco-cabecera"); return !f ? "nada" : f.querySelector(".ref-interruptor") ? "con" : /primera vez/.test(f.textContent) ? "primera" : `sin: ${f.textContent}`; });
  if (r === "nada") return; if (r.startsWith("sin")) { cuenta.sin++; console.log("   ", (await tarjeta.innerText()).split("\n")[0], r); } else cuenta[r]++;
};
for (let d = 0; d < dias; d++) {
  await R.locator(".selector-dias button").nth(d).tap(); await p.waitForTimeout(500);
  for (let i = 0, n = await R.locator(".ejercicio").count(); i < n; i++) {
    const t = R.locator(".ejercicio").nth(i);
    if (!(await t.evaluate((e) => e.classList.contains("abierto")))) { await t.locator("button").first().tap(); await p.waitForTimeout(350); }
    await mirar(t);
    for (let k = 0, m = await t.locator("button.serie-linea, .serie-linea button").count(); k < m; k++) { const x = t.locator("button.serie-linea, .serie-linea button").nth(k); if (await x.isVisible().catch(() => false)) { await x.tap(); await p.waitForTimeout(180); await mirar(t); } }
  }
}
console.log(`   ${cuenta.con} series con el interruptor, ${cuenta.primera} sin historia`);
ok("toda serie con historia lo tiene", cuenta.con >= 10 && !cuenta.sin);
await R.locator(".selector-dias button").first().tap(); await p.waitForTimeout(500);
const t = R.locator(".ejercicio").first(); if (!(await t.evaluate((e) => e.classList.contains("abierto")))) { await t.locator("button").first().tap(); await p.waitForTimeout(500); }
const ref = t.locator("button.foco-ref"); await ref.scrollIntoViewIfNeeded();
const clase = () => ref.getAttribute("class"), a = await clase(); await ref.tap(); await p.waitForTimeout(300); const z = await clase();
ok("tocar cambia al otro", /antes/.test(a) !== /antes/.test(z));
if (!/record/.test(z)) { await ref.tap(); await p.waitForTimeout(300); }
await p.screenshot({ path: `.taste-skill/pruebas/marcas-${ancho}${claro ? "-claro" : ""}.png` });
const apretar = async (ms) => { const q = await ref.boundingBox(), o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", isPrimary: true, clientX: q.x + q.width / 2, clientY: q.y + q.height / 2 }; await ref.dispatchEvent("pointerdown", o); await p.waitForTimeout(ms); await ref.dispatchEvent("pointerup", o); await ref.dispatchEvent("click", o); await p.waitForTimeout(350); };
const campos = () => t.locator("input").count(), antes = await campos(); await apretar(650);
ok("mantenerlo apretado abre la corrección", (await campos()) > antes); ok("y queda a la vista", await t.getByText("Corregir récord").evaluate(async (e) => { await new Promise((f) => setTimeout(f, 700)); const q = e.getBoundingClientRect(); return q.top > 60 && q.bottom < innerHeight - 160; }));
ok("y al soltar sigue mostrando el récord", /record/.test(await clase()));
ok("no hay lápiz", !(await t.locator(".foco-corregir").count()));
ok("nada se sale de ancho", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll(".foco-cabecera")].every((e) => { const q = e.getBoundingClientRect(); return [...e.querySelectorAll("*")].every((x) => { const w = x.getBoundingClientRect(); return !w.width || (w.left >= q.left - 1 && w.right <= q.right + 1); }); })));
await p.screenshot({ path: `.taste-skill/pruebas/marcas-corregir-${ancho}${claro ? "-claro" : ""}.png` });
await b.close(); await s.close(); process.exit(mal ? 1 : 0);
