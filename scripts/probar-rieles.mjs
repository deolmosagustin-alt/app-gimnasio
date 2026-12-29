// Los selectores (riel.jsx): la píldora termina debajo de lo elegido, tres toques seguidos dejan el último y nada se rompe. node probar-rieles.mjs [dir] [ancho] [claro]
import { chromium } from "playwright"; import { preview } from "vite"; import { perfilPesado } from "./fluidez/perfil.mjs";
const [dir = "dist", ancho = "390", claro] = process.argv.slice(2), z = (ms) => new Promise((r) => setTimeout(r, ms)); let mal = 0;
const ok = (t, si, d = "") => { if (!si) mal++; console.log(si ? "ok " : "MAL", t, d); };
const s = await preview({ logLevel: "error", build: { outDir: dir }, preview: { port: 0 } }), b = await chromium.launch();
const c = await b.newContext({ viewport: { width: +ancho, height: 844 }, isMobile: true, hasTouch: true, locale: "es-AR" }), p = await c.newPage(); p.setDefaultTimeout(8000);
p.on("pageerror", (e) => ok("sin errores", false, e.message)); await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
await p.addInitScript((x) => { for (const k in x) if (localStorage.getItem(k) === null) localStorage.setItem(k, x[k]); }, perfilPesado({ sesion: false, claro: !!claro }));
await p.goto(s.resolvedUrls.local[0], { timeout: 60000 }); await p.waitForFunction(() => document.querySelector(".barra-pestanas") && !document.getElementById("arranque"), null, { timeout: 60000 }); await z(1500);
const mirar = (el) => el.evaluate((r) => { const e = r.querySelectorAll('[aria-selected="true"], [aria-pressed="true"]'), q = r.querySelector(".riel-pildora, .dia-pildora")?.getBoundingClientRect(), t = e[0]?.getBoundingClientRect(); return { n: e.length, dice: e[0]?.textContent, dx: q && t ? Math.abs(q.x - t.x) + Math.abs(q.width - t.width) : 99 }; });
async function riel(nombre, sel) {
  const el = p.locator(sel).filter({ visible: true }).first(); if (!(await el.count())) return ok(nombre, false, "no está");
  await el.scrollIntoViewIfNeeded(); const bs = el.locator('[role="tab"], [aria-pressed]'), n = await bs.count(), textos = await bs.allTextContents(), inicio = textos.indexOf((await mirar(el)).dice);
  for (const i of [n - 1, 0, Math.min(1, n - 1)]) await bs.nth(i).evaluate((e) => e.click());
  await z(900); const r = await mirar(el); ok(nombre, r.n === 1 && r.dice === textos[Math.min(1, n - 1)] && r.dx < 2.5, JSON.stringify(r));
  await bs.nth(Math.max(0, inicio)).evaluate((e) => e.click()); await z(500);
}
const ir = async (t) => { await p.locator(".barra-pestanas button", { hasText: new RegExp(`^${t}$`) }).tap(); await z(700); };
await riel("días", ".selector-dias");
const nombre = await p.locator(".dia-titulo").first().textContent(); await p.locator(".dia-solapa").last().tap(); await z(1500);
ok("el día cambia entero", (await p.locator(".dia-titulo").first().textContent()) !== nombre && (await p.locator(".dia-titulo").count()) === 1);
await ir("Progreso"); await riel("rango", '[aria-label="Cómo se calcula tu rango"]'); await riel("secciones de Progreso", '[aria-label="Secciones de Progreso"]');
await p.locator('[data-seccion="historial"]').tap(); await z(700); await riel("calendario o lista", '[aria-label="Cómo ver el historial"]');
await p.locator('[data-seccion="chart"]').tap(); await z(900); await riel("período", '[aria-label="Período"]');
const linea = () => p.locator(".ev-linea").getAttribute("d"), a = await linea(); await p.locator(".ev-metrica").tap(); await z(600); ok("otra métrica, otra línea", (await linea()) !== a && (await p.locator(".ev-escena").count()) === 1);
await ir("Social"); await riel("secciones de Social", '[aria-label="Secciones de Social"]'); await p.locator('[aria-label="Secciones de Social"] button', { hasText: "Ranking" }).tap(); await z(600); await riel("ranking", '[aria-label="Cómo ordenar el ranking"]');
await ir("Rutina"); await p.locator('button[aria-label*="erfil"]').first().tap(); await z(900);
for (const t of [/Apariencia/, /Descansos/]) { const g = p.locator(".grupo-ajustes button", { hasText: t }).first(); if (await g.count()) { await g.tap(); await z(500); } }
const segs = p.locator(".grupo-ajustes .segmentado").filter({ visible: true }), n = await segs.count(); ok("ajustes de Perfil abiertos", n > 1, `${n}`);
for (let i = 0; i < n; i++) { const r = await mirar(segs.nth(i)); ok(`ajuste ${i + 1}`, r.n === 1 && r.dx < 2.5, JSON.stringify(r)); }
const tema = p.locator(".grupo-ajustes .segmentado", { hasText: "Oscuro" }).first(); await tema.locator("button", { hasText: claro ? "Oscuro" : "Claro" }).tap(); await z(700); ok("cambiar el tema anda", (await mirar(tema)).dice.includes(claro ? "Oscuro" : "Claro") && !!(await p.locator(".light-mode").count()) === !claro);
await p.screenshot({ path: `.taste-skill/anim/perfil-${ancho}.png` });
console.log(mal ? `${mal} mal` : "todo bien"); await b.close(); process.exit(mal ? 1 : 0);
