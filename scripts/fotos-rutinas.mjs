// Fotos de Rutinas con Balance y Cronograma abiertos. node scripts/fotos-rutinas.mjs <prefijo> [ancho] [claro] [letra]
import { chromium } from "playwright"; import { preview } from "vite"; import { mkdirSync } from "fs"; import { perfilPesado } from "./fluidez/perfil.mjs";
const [pre, ancho = "390", claro, letra] = process.argv.slice(2), F = `.taste-skill/rutinas-28-12`; mkdirSync(F, { recursive: true });
const s = await preview({ logLevel: "error", preview: { port: 0 } }), b = await chromium.launch(), c = await b.newContext({ viewport: { width: +ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR" }), p = await c.newPage();
p.on("pageerror", (e) => console.log("ERROR", e.message)); await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
const d = perfilPesado({ claro: claro === "claro" }); if (letra) { const P = JSON.parse(d.gym_profiles_v2), q = Object.values(P)[0]; q.settings = { ...q.settings, textScale: +letra }; d.gym_profiles_v2 = JSON.stringify(P); }
await p.addInitScript((d) => { for (const k in d) localStorage.setItem(k, d[k]); }, d); await p.goto(s.resolvedUrls.local[0]);
await p.waitForFunction(() => document.querySelector(".selector-dias") && !document.getElementById("arranque"), null, { timeout: 60000 }); await p.waitForTimeout(1000);
await p.locator(".barra-pestanas button").filter({ hasText: "Rutinas" }).click(); await p.waitForTimeout(1200); await p.screenshot({ path: `${F}/${pre}-0.png` });
await p.getByRole("button", { name: "Balance", exact: true }).click(); await p.waitForTimeout(900);
await p.evaluate(() => document.querySelector(".balance-escena, .balance-simple")?.scrollIntoView({ block: "start" })); await p.evaluate(() => scrollBy(0, -70)); await p.waitForTimeout(400); await p.screenshot({ path: `${F}/${pre}-1.png` });
const mas = p.locator(".balance-mas"); if (await mas.count()) { await mas.click(); await p.waitForTimeout(500); await p.screenshot({ path: `${F}/${pre}-2.png` }); }
console.log("se sale", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); process.exit(0);
