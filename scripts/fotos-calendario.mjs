// Fotos del calendario del Historial. node scripts/fotos-calendario.mjs <prefijo> [ancho] [claro]
import { chromium } from "playwright"; import { preview } from "vite"; import { mkdirSync } from "fs"; import { perfilPesado } from "./fluidez/perfil.mjs";
const [pre, ancho = "390", claro] = process.argv.slice(2), F = ".taste-skill/calendario-28-12"; mkdirSync(F, { recursive: true });
const s = await preview({ logLevel: "error", preview: { port: 0 } }), b = await chromium.launch(), c = await b.newContext({ viewport: { width: +ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR" }), p = await c.newPage();
p.on("pageerror", (e) => console.log("ERROR", e.message)); await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
await p.addInitScript((d) => { for (const k in d) localStorage.setItem(k, d[k]); }, perfilPesado({ claro: claro === "claro" })); await p.goto(s.resolvedUrls.local[0]);
await p.waitForFunction(() => document.querySelector(".selector-dias") && !document.getElementById("arranque"), null, { timeout: 60000 }); await p.waitForTimeout(800);
await p.locator(".barra-pestanas button").filter({ hasText: "Progreso" }).click(); await p.waitForTimeout(900);
await p.locator(".pestanas-internas button:visible, .segmentado button:visible").filter({ hasText: "Historial" }).first().click(); await p.waitForTimeout(1200);
await p.evaluate(() => { document.querySelector(".mes").scrollIntoView({ block: "start" }); scrollBy(0, -90); }); await p.waitForTimeout(500); await p.screenshot({ path: `${F}/${pre}.png` });
console.log(pre, "contraste/alto", await p.evaluate(() => [...document.querySelectorAll(".mes-dia.fue")].slice(0, 3).map((e) => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor, e.offsetWidth, e.offsetHeight].join(" ")))); process.exit(0);
