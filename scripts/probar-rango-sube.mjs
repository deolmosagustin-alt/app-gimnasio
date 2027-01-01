// Guardar una serie que sube de rango lo festeja; una normal no. node scripts/probar-rango-sube.mjs [dir]
import { chromium } from "playwright"; import { preview } from "vite"; import { perfilPesado } from "./fluidez/perfil.mjs";
const s = await preview({ logLevel: "error", build: { outDir: process.argv[2] || "dist" }, preview: { port: 0 } }), b = await chromium.launch(), z = (ms) => new Promise((r) => setTimeout(r, ms)); let mal = 0;
const ok = (c, t) => { if (!c) mal++; console.log(c ? "✓" : "✗", t); };
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "es-AR" })).newPage(); p.on("pageerror", (e) => ok(false, e.message)); await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
await p.addInitScript((d) => { for (const k in d) localStorage.setItem(k, d[k]); }, perfilPesado({ sesion: true })); await p.goto(s.resolvedUrls.local[0]);
await p.waitForFunction(() => document.querySelector(".barra-pestanas") && !document.getElementById("arranque"), null, { timeout: 60000 }); await z(1500);
ok(!(await p.locator(".ejercicio-rango").count()), "sin la insignia en Rutina");
if (!(await p.locator(".foco-guardar:visible").count())) await p.locator(".ejercicio:visible button").first().tap(); await p.locator(".foco-guardar:visible").first().waitFor();
await p.locator(".foco-guardar:visible").first().tap(); await z(3500); ok(!(await p.locator(".subida, .nivel-nuevo").count()), "la serie de siempre no festeja");
const kg = p.locator(".foco-input:visible").nth(1), antes = await kg.inputValue(); await kg.fill("190"); await p.locator(".foco-guardar:visible").first().tap();
await p.locator(".subida, .nivel-nuevo").first().waitFor({ timeout: 6000 }).catch(() => {}); ok(await p.locator(".subida, .nivel-nuevo").count() === 1, `de ${antes} a 190 kg, salta: ${(await p.locator(".subida-texto, .nivel-nuevo").first().innerText().catch(() => "nada")).replace(/\n+/g, " ")}`);
console.log(mal ? `${mal} mal` : "todo bien"); await b.close(); process.exit(mal ? 1 : 0);
