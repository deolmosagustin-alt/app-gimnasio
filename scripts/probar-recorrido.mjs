#!/usr/bin/env node
// Prueba a Kettle explicando la app (kettle-ayuda.jsx): el "?", el recorrido de
// una pestaña y la siguiente, el encuadre de cada paso, el teclado, el foco y
// el lector de pantalla, la lista con buscador, y las novedades (cuándo cuentan
// como vistas y qué pasa con quien recién empieza). Necesita el perfil de
// muestra (npm run capturas -- --datos).
//
//   npm run recorrido
import { existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const SALIDA = join(RAIZ, ".taste-skill", "pruebas");
mkdirSync(SALIDA, { recursive: true });
if (!existsSync(join(RAIZ, ".taste-skill", "demo-storage.json"))) { console.log("Falta el perfil de muestra: npm run capturas -- --datos"); process.exit(1); }
const server = await createServer({ root: RAIZ, logLevel: "error", server: { port: 0 } });
await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();
// Con "reducir movimiento" el texto sale entero: la prueba no espera a que hable.
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: "es-AR", reducedMotion: "reduce" });
const page = await ctx.newPage(); page.setDefaultTimeout(8000);
const errores = []; page.on("pageerror", (e) => errores.push(e.message));
let mal = 0;
const ok = (n, c, d = "") => { if (!c) mal++; console.log(`${c ? "✓" : "✗"} ${n}${c || !d ? "" : `: ${d}`}`); };
const ULTIMA = await import("../src/novedades.js").then((m) => m.ULTIMA_NOVEDAD);
const bot = (t) => page.getByRole("button", { name: t, exact: typeof t === "string" }).first().click();
const llega = async () => { await page.locator(".kh.listo").waitFor(); await page.waitForTimeout(420); };
const dice = () => page.locator(".kh section > p[aria-live]").textContent();
const encuadre = () => page.evaluate(() => {
  const c = (s) => document.querySelector(s)?.getBoundingClientRect(), h = c(".kh-hueco"), g = c(".kh-voz .globo-voz"), k = c(".kh-kettle svg"), pie = c(".kh-pie > div"), f = [];
  const pisa = (a, z) => a && z && Math.min(a.right, z.right) - Math.max(a.left, z.left) > 1 && Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top) > 1;
  if (pisa(h, g)) f.push("el globo tapa la pieza"); if (pisa(h, k)) f.push("Kettle tapa la pieza"); if (pisa(g, pie) || pisa(h, pie)) f.push("algo pisa los controles");
  if (h && h.width > innerWidth * 0.7 && (Math.abs(k.left - h.left) > 2 || Math.abs(g.right - h.right) > 2)) f.push("los bordes no coinciden");
  if (g.left < 0 || g.right > innerWidth || g.top < 0) f.push("el globo se sale"); return f; });
const ajustes = async () => { await page.waitForTimeout(900); return page.evaluate(() => Object.values(JSON.parse(localStorage.gym_profiles_v2))[0].settings); };
const cambiar = (vacio) => page.evaluate((v) => {  localStorage.gym_cycle_start_v2 = new Date(Date.now() - 21 * 864e5).toISOString(); /* semana normal, no de descarga */ const ps = JSON.parse(localStorage.gym_profiles_v2); for (const x of Object.values(ps)) { x.settings = { ...x.settings, weeklyRecapEnabled: false }; delete x.settings.novedadVista; delete x.settings.novedadInicio; delete x.settings.novedadesVistas; if (v) { x.trainingSessions = []; x.logs = {}; } } localStorage.gym_profiles_v2 = JSON.stringify(ps); for (const k of Object.keys(localStorage)) if (/novedad/.test(k)) localStorage.removeItem(k); }, vacio);
const ir = async (t) => { await page.goto(`${url}/?pestana=${t}`); await page.locator('[aria-label^="Ayuda: Kettle"]').waitFor({ timeout: 30000 }); await page.waitForTimeout(1300); };
const novedades = () => page.evaluate(() => window.dispatchEvent(new CustomEvent("modusfit-ver-novedades", { detail: 0 })));
try {
  await page.goto(`${url}/?demo=rutina`, { timeout: 60000 }); await page.waitForFunction(() => localStorage.gym_profiles_v2 && document.querySelector(".barra-pestanas"), null, { timeout: 40000 }); await page.waitForTimeout(500);
  await cambiar(false); await ir("rutina");
  ok("con entrenamientos no se anota ningún arranque", !(await ajustes()).novedadInicio);

  await bot(/^Ayuda: Kettle/); await llega();
  ok("el ? ofrece los tres caminos", (await page.locator(".kh-opciones button").allTextContents()).join() === "Esta pantalla,Toda la app,Lo nuevo");
  await bot("Esta pantalla");
  const torcidos = []; let pasos = 0;
  for (const t of ["rutina", "progreso"]) {
    for (let k = 0; k < 9; k++) {
      await llega(); pasos++; const f = await encuadre(); if (f.length) torcidos.push(`${await dice()} (${f.join(", ")})`);
      if (k === 0) { await page.screenshot({ path: `${SALIDA}/kettle-${t}.png` }); ok(`${t}: el lector tiene la frase entera`, (await dice()).length > 15); }
      if (await page.getByRole("button", { name: "Listo", exact: true }).count()) break;
      await page.keyboard.press("ArrowRight"); await page.waitForTimeout(60);
    }
    if (t === "rutina") await bot("Seguir con Progreso");
  }
  ok(`el encuadre de los ${pasos} pasos`, pasos >= 9 && !torcidos.length, torcidos.join(" | "));
  let afuera = false; for (let k = 0; k < 8; k++) { await page.keyboard.press("Tab"); afuera ||= await page.evaluate(() => !document.activeElement.closest(".kh")); }
  ok("el Tab no se escapa a la app de atrás", !afuera);
  await bot("Atrás"); await llega(); await bot("Salir"); await page.locator(".kh").waitFor({ state: "detached" });
  ok("la cruz lo cierra y el foco vuelve al ?", await page.evaluate(() => /^Ayuda: Kettle/.test(document.activeElement?.getAttribute("aria-label") || "")));

  await bot(/^Ayuda: Kettle/); await llega(); await bot("Toda la app"); await page.locator(".ap-buscar input").fill("libras"); await page.waitForTimeout(300);
  ok("el buscador encuentra", (await page.locator(".ap-filas li").count()) >= 1);
  await page.locator(".ap-filas li button").first().click(); await llega(); ok("y te lleva hasta la pieza", (await page.locator(".kh-hueco").count()) === 1);
  await page.keyboard.press("Escape"); await page.locator(".kh").waitFor({ state: "detached" });

  await ir("rutina"); await novedades(); await bot("Mostrame"); await llega();
  await page.keyboard.press("Escape"); await page.locator(".kh").waitFor({ state: "detached" });
  ok("cerrar a mitad de camino no las da por vistas", (await ajustes()).novedadVista == null);
  await novedades(); await bot("Mostrame");
  for (let k = 0; k < 9; k++) { await llega(); if (await page.getByRole("button", { name: "Listo", exact: true }).count()) break; await page.keyboard.press("ArrowRight"); await page.waitForTimeout(60); }
  ok("llegar al final, sí", (await ajustes()).novedadVista === ULTIMA);
  await page.keyboard.press("Escape"); await page.locator(".kh").waitFor({ state: "detached" });
  await bot(/^Ayuda: Kettle/); await llega(); await bot("Lo nuevo"); await page.locator(".kh-lista").waitFor();
  ok("desde el ? se vuelven a ver, por fecha y sin nada pendiente", (await page.locator(".ap-filas h3").count()) >= 4 && !(await page.locator(".ap-filas em").count()));
  await page.keyboard.press("Escape");

  await cambiar(true); await ir("rutina"); const n = await ajustes();
  ok("quien recién empieza arranca al día", n.novedadInicio?.n === ULTIMA && n.novedadVista == null, JSON.stringify(n.novedadInicio));
  ok("sin errores de la página", !errores.length, errores.join(" | "));
} catch (e) { mal++; console.log("✗ se cortó:", e.message.split("\n")[0]); await page.screenshot({ path: `${SALIDA}/kettle-falla.png` }); } finally { await browser.close(); await server.close(); }
process.exit(mal ? 1 : 0);
