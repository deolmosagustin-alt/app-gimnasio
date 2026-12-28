// Los días, el candado, el escaneo y el ticket. node scripts/probar-tanda-28-12.mjs [dir] [ancho] [claro]
import { chromium } from "playwright"; import { preview } from "vite"; import { mkdirSync } from "fs"; import { perfilPesado } from "./fluidez/perfil.mjs";
const [dir = "dist", ancho = "390", claro] = process.argv.slice(2), z = (ms) => new Promise((r) => setTimeout(r, ms));
const F = `.taste-skill/tanda-28-12/${ancho}${claro ? "-claro" : ""}`; mkdirSync(F, { recursive: true });
const s = await preview({ logLevel: "error", build: { outDir: dir }, preview: { port: 0 } }), b = await chromium.launch();
const c = await b.newContext({ viewport: { width: +ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR", colorScheme: claro ? "light" : "dark" }), p = await c.newPage();
let mal = 0; const ok = (v, t) => { if (!v) mal++; console.log(`${v ? "✓" : "✗"} ${t}`); };
const errores = []; p.on("pageerror", (e) => errores.push(e.message));
await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
const d = perfilPesado({ claro: !!claro }); for (const k in d) if (k.startsWith("modusfit_visto_")) delete d[k];
await p.addInitScript((d) => { if (localStorage.getItem("ya")) return; localStorage.setItem("ya", "1"); for (const k in d) localStorage.setItem(k, d[k]); }, d);
await p.goto(s.resolvedUrls.local[0], { waitUntil: "commit" });
await p.waitForFunction(() => document.querySelector(".selector-dias") && !document.getElementById("arranque"), null, { timeout: 60000 }); await z(1500);
const px = () => p.evaluate(() => { const r = document.querySelector(".dia-pildora").getBoundingClientRect(), t = document.querySelector('.dia-solapa[aria-selected="true"]').getBoundingClientRect(); return { x: r.x, w: r.width, tx: t.x, tw: t.width, n: document.querySelectorAll(".dia-solapa").length }; });
let m = await px(); ok(Math.abs(m.x - m.tx) < 1 && Math.abs(m.w - m.tw) < 1, "la píldora calza en el día elegido");
await p.screenshot({ path: `${F}/dias-0.png`, clip: { x: 0, y: 0, width: +ancho, height: 420 } });
const otro = await p.evaluate(() => [...document.querySelectorAll(".dia-solapa")].findIndex((x) => x.getAttribute("aria-selected") === "false" && x === [...document.querySelectorAll(".dia-solapa")].at(-1)) );
const rec = await p.evaluate(async (i) => { const o = [], t0 = performance.now(); document.querySelectorAll(".dia-solapa")[i < 0 ? 0 : i].click(); while (performance.now() - t0 < 700) { await new Promise((r) => requestAnimationFrame(r)); o.push(Math.round(document.querySelector(".dia-pildora").getBoundingClientRect().x)); } return o; }, otro);
ok(new Set(rec).size > 6, `la píldora viaja (${new Set(rec).size} posiciones)`);
await z(400); m = await px(); ok(Math.abs(m.x - m.tx) < 1, "y termina en su lugar"); await p.screenshot({ path: `${F}/dias-1.png`, clip: { x: 0, y: 0, width: +ancho, height: 420 } });
// El candado: con un ejercicio abierto y sin sesión.
const series = () => p.evaluate(() => { const P = JSON.parse(localStorage.gym_profiles_v2), q = Object.values(P)[0], h = new Date(), f = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`; return Object.values(q.logs).flat().filter((x) => x?.date === f).length; });
const antes = await series();
if (!(await p.locator(".foco-guardar:visible").count())) await p.locator(".dia-ejercicios .ejercicio button:visible").first().click();
await p.waitForSelector(".foco-guardar:visible"); const ver = p.locator(".foco-guardar:visible").first(); await ver.scrollIntoViewIfNeeded(); await z(400);
await ver.click(); await z(330); ok(await p.locator(".foco-guardar.trabada").count(), "el ✓ se cierra con candado"); await p.screenshot({ path: `${F}/candado.png` });
await z(1500); const bt = await p.evaluate(() => { const r = document.querySelector('[data-recorrido="iniciar"]').getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight - 90; });
ok(bt, "la pantalla llega a Iniciar sesión"); await p.screenshot({ path: `${F}/candado-boton.png` }); await z(900); ok((await series()) === antes, "no guardó nada");
await p.locator('[data-recorrido="iniciar"]').click(); await z(4500); await p.waitForSelector(".foco-guardar:visible", { timeout: 8000 }).catch(() => {});
await p.locator(".foco-guardar:visible").first().click(); await z(1500); ok(!(await p.locator(".foco-guardar.trabada").count()) && (await series()) > antes, "con la sesión iniciada, guarda");
await p.keyboard.press("Escape"); for (const t of ["Cerrar", "Ahora no"]) { const x = p.getByRole("button", { name: t, exact: true }); if (await x.count()) await x.first().click().catch(() => {}); }
// El escaneo.
await p.evaluate(() => [...document.querySelectorAll(".barra-pestanas button")].find((x) => x.textContent.trim() === "Progreso").click()); await z(700);
await p.evaluate(() => document.querySelector(".rango-escena")?.scrollIntoView({ block: "center" })); await z(350);
await p.screenshot({ path: `${F}/escaneo.png` });
// El ticket.
await p.evaluate(() => [...document.querySelectorAll(".barra-pestanas button")].find((x) => x.textContent.trim() === "Rutina").click()); await z(600);
await p.locator(".boton-finalizar:visible").first().click(); await z(500); for (const t of [/finalizar/i, /terminar/i, /sí/i]) { if (await p.locator(".ticket-papel").count()) break; const x = p.getByRole("button", { name: t }); if (await x.count()) await x.last().click({ timeout: 800 }).catch(() => {}); await z(300); }
await p.waitForSelector(".ticket-papel", { timeout: 12000 }).catch(() => {});
const tk = await p.evaluate(async () => { const e = document.querySelector(".ticket-papel"); if (!e) return null; const o = []; const t0 = performance.now(); let a = t0, peor = 0; while (performance.now() - t0 < 1700) { await new Promise((r) => requestAnimationFrame(r)); const n = performance.now(); peor = Math.max(peor, n - a); a = n; o.push(Math.round(new DOMMatrix(getComputedStyle(e).transform).m42)); } return { n: new Set(o).size, salto: Math.max(...o.slice(1).map((v, i) => Math.abs(v - o[i]))), alto: e.offsetHeight, peor: Math.round(peor) }; });
ok(tk && tk.n > 25, `el ticket sale de corrido (${JSON.stringify(tk)})`); await z(300); await p.screenshot({ path: `${F}/ticket.png` });
ok(!errores.length, `sin errores ${errores.join(" | ")}`); console.log(mal ? `${mal} mal` : "todo bien"); await b.close(); process.exit(mal ? 1 : 0);
