// Los rangos en cada lugar: node scripts/fotos-rangos.mjs <dir> [ancho] [claro] [letra]. Quedan en .taste-skill/rangos/.
import { chromium } from "playwright"; import { preview } from "vite"; import { mkdirSync } from "fs"; import { perfilPesado } from "./fluidez/perfil.mjs";
const [dir = "dist", ancho = 390, ...r] = process.argv.slice(2), claro = r.includes("claro"), letra = +r.find((x) => +x) || 0, D = ".taste-skill/rangos/", S = `${ancho}${claro ? "-claro" : ""}`; mkdirSync(D, { recursive: true });
const s = await preview({ logLevel: "error", build: { outDir: dir }, preview: { port: 0 } }), b = await chromium.launch(), z = (ms) => new Promise((f) => setTimeout(f, ms)); let mal = 0;
const ok = (c, t) => { if (!c) mal++; console.log(c ? "✓" : "✗", t); };
const p = await (await b.newContext({ viewport: { width: +ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR" })).newPage(); p.on("pageerror", (e) => ok(false, e.message)); await p.route(/googleapis\.com|gstatic/, (x) => x.abort());
const d = perfilPesado({ claro, sesion: false }); if (letra) { const k = Object.keys(d).find((q) => d[q].includes('"logs"')), o = JSON.parse(d[k]); for (const n in o) if (o[n]?.settings) o[n].settings.textScale = letra; d[k] = JSON.stringify(o); }
await p.addInitScript((x) => { for (const k in x) localStorage.setItem(k, x[k]); }, d); await p.goto(s.resolvedUrls.local[0]);
await p.waitForFunction(() => document.querySelector(".barra-pestanas") && !document.getElementById("arranque"), null, { timeout: 60000 }); await z(1500);
const foto = (n) => p.screenshot({ path: `${D}${n}-${S}.png` }), ir = async (t) => { await p.locator(".barra-pestanas button", { hasText: new RegExp(`^${t}$`) }).tap(); await z(900); };
const entra = async (sel) => { const m = await p.evaluate((q) => [...document.querySelectorAll(q)].filter((e) => e.checkVisibility() && (e.scrollWidth > e.clientWidth + 4 || e.getBoundingClientRect().right > innerWidth)).map((e) => `${e.className || e.textContent} ${e.scrollWidth}/${e.clientWidth}`), sel); ok(!m.length, `${sel} entra a ${ancho} ${m.join(" · ")}`); };
ok(await p.locator(".ejercicio-rango:visible").count() > 0, "la insignia en cada ejercicio de Rutina"); await p.locator(".ejercicio:visible").first().scrollIntoViewIfNeeded(); await z(400); await foto("rutina");
await ir("Progreso"); await foto("progreso"); await p.locator(".rg-cerca").scrollIntoViewIfNeeded(); await z(900); await entra(".rg-cerca, .rg-cerca button"); await foto("cerca");
await p.locator(".rg-cerca button").first().tap(); await z(1500); ok(await p.locator(".rg-cabeza").isVisible(), "tocar uno abre su rango"); await entra(".rg, .rg-opciones p, .rg-escalera"); await foto("musculo");
await p.getByRole("button", { name: "Escala de rangos" }).click(); await z(600); ok(await p.getByText("del I al III").isVisible(), "abre la escala de rangos"); await p.locator("[role=dialog] [aria-label=Cerrar]").first().click(); await z(500);
await p.locator(".riel [data-seccion=chart]").tap(); await z(1200); await foto("evolucion");
await p.evaluate(() => scrollTo(0, 0)); await p.locator(".app-bar button").first().tap(); await z(1500); ok(await p.locator(".rg-mejores").isVisible(), "tus tres mejores en Perfil"); await entra(".rg-mejores, .rg-mejores span"); await p.locator(".rg-mejores").scrollIntoViewIfNeeded(); await z(300); await foto("perfil");
await p.locator(".rg-mejores").tap(); await z(1200); ok(await p.locator('[data-pestana=progreso]:not([hidden]) .rango-escena').isVisible(), "y te llevan a Progreso");
console.log(mal ? `${mal} mal` : "todo bien"); await b.close(); process.exit(mal ? 1 : 0);
