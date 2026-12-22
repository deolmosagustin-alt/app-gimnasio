// Mide Rutina durante una sesión: cuánto hay a la vista y cuánto cuesta anotar.
// node .taste-skill/rutina-medir.mjs [--raiz <carpeta>] [--prop a|b|c] [--ancho 390] [--letra 1.3] [--salida <carpeta>] [--ejercicios 3]
// La raíz tiene que tener .taste-skill/demo-storage.json (npm run capturas -- --datos).
import { join } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const RAIZ = arg("raiz", process.cwd());
const prop = arg("prop", "");
const ancho = Number(arg("ancho", 390));
const letra = Number(arg("letra", 1));
const nEj = Number(arg("ejercicios", 3));
const etiqueta = `${prop || "hoy"}-${ancho}${letra !== 1 ? `-letra${letra}` : ""}`;
const SAL = arg("salida", join(process.cwd(), ".taste-skill", "rutina-medir")); mkdirSync(SAL, { recursive: true });
const server = await createServer({ root: RAIZ, logLevel: "error", server: { port: 0, fs: { strict: false } } });
await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();
const alto = 844;
const page = await (await browser.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" })).newPage();
const errores = []; page.on("pageerror", (e) => errores.push(e.message));
await page.clock.install({ time: new Date("2026-10-22T18:30:00-03:00") });
await page.goto(`${url}/?demo=rutina`); await page.waitForTimeout(1800);
await page.evaluate(({ prop, letra }) => {
  if (prop) localStorage.setItem("modusfit_propuesta_rutina", prop); else localStorage.removeItem("modusfit_propuesta_rutina");
  const t = JSON.parse(localStorage.getItem("gym_profiles_v2") || "{}");
  Object.values(t).forEach((p) => { p.settings = { ...(p.settings || {}), textScale: letra, autoStartRestTimer: true }; });
  localStorage.setItem("gym_profiles_v2", JSON.stringify(t));
  Object.keys(localStorage).filter((k) => k.startsWith("modusfit_recorrido_") || k.startsWith("modusfit_novedades")).forEach(() => {});
}, { prop, letra });
await page.goto(`${url}/?pestana=rutina`); await page.waitForTimeout(2600);
const cerrar = async () => { let n = 0; for (let k = 0; k < 4; k++) { const hay = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"], #capa-ventanas > *')].some((e) => e.checkVisibility() && e.getBoundingClientRect().height > 40 && e.innerText.trim().length > 0)); if (!hay) break; console.error("abierta:", JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[role="dialog"], #capa-ventanas > *')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().height > 40).map((e) => e.innerText.slice(0, 60)).join(" | ")))); await page.keyboard.press("Escape"); n++; await page.waitForTimeout(300);
    const sigue = await page.evaluate(() => { const c = [...document.querySelectorAll('[role="dialog"], #capa-ventanas > *')].find((e) => e.checkVisibility() && e.getBoundingClientRect().height > 40); return c ? c.innerText.slice(0, 120) : null; });
    if (sigue) { if (k === 0) console.error("ventana:", JSON.stringify(sigue)); const b = page.locator('#capa-ventanas button, [role="dialog"] button').filter({ hasText: /^(Cerrar|Ahora no|Seguir|Listo|Entendido|Saltar|Omitir)$/ }).first(); const x = page.locator('#capa-ventanas [aria-label="Cerrar"], [role="dialog"] [aria-label="Cerrar"]').first(); if (await b.count()) await b.click(); else if (await x.count()) await x.click(); await page.waitForTimeout(300); } } return n; };
await cerrar();
const visibles = (sel) => page.evaluate((sel) => {
  const raiz = document.querySelector(sel);
  if (!raiz) return null;
  const vis = (e) => e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) && e.getClientRects().length;
  const botones = [...raiz.querySelectorAll("button, a[href], input")].filter(vis).filter((b) => !b.closest("[inert]"));
  const texto = [...raiz.querySelectorAll("*")].filter((e) => vis(e) && !e.closest("[inert]") && !e.closest("svg")).flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim())).filter(Boolean).join(" ");
  const palabras = texto.split(/\s+/).filter((w) => /[a-záéíóúñ]{2,}/i.test(w)).length;
  return { botones: botones.length, palabras, alto: Math.round(raiz.getBoundingClientRect().height) };
}, sel);
const pestana = '[data-pestana="rutina"]';
const res = { etiqueta, prop: prop || "hoy", ancho, letra };
await page.screenshot({ path: join(SAL, `${etiqueta}-0-antes.png`) });
await page.getByRole("button", { name: /Iniciar sesión/ }).first().click(); await page.waitForTimeout(3300);
await cerrar();
await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(400);
res.sesionCerrada = await visibles(pestana);
await page.screenshot({ path: join(SAL, `${etiqueta}-1-sesion.png`) });
// La primera tarjeta abierta.
const ej0 = page.locator(".ejercicio").filter({ visible: true }).first();
await ej0.locator(".ejercicio-cabecera").click(); await page.waitForTimeout(900);
await page.evaluate(() => { const e = [...document.querySelectorAll(".ejercicio.abierto")].find((x) => x.checkVisibility()); window.scrollBy(0, e.getBoundingClientRect().top - 120); }); await page.waitForTimeout(500);
res.tarjeta = await page.evaluate(() => {
  const e = [...document.querySelectorAll(".ejercicio.abierto")].find((x) => x.checkVisibility());
  const vis = (x) => x.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) && x.getClientRects().length && !x.closest("[inert]");
  const botones = [...e.querySelectorAll("button, a[href], input")].filter(vis).length;
  const texto = [...e.querySelectorAll("*")].filter((x) => vis(x) && !x.closest("svg")).flatMap((x) => [...x.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim())).filter(Boolean).join(" ");
  return { botones, palabras: texto.split(/\s+/).filter((w) => /[a-záéíóúñ]{2,}/i.test(w)).length, alto: Math.round(e.getBoundingClientRect().height) };
});
await page.screenshot({ path: join(SAL, `${etiqueta}-2-tarjeta.png`) });
// Vuelve la tarjeta a como estaba: cerrada, arriba de todo.
await ej0.locator(".ejercicio-cabecera").click(); await page.waitForTimeout(700);
await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
// ANOTAR: todas las series de los primeros ejercicios, contando toques y
// las veces que hubo que scrollear para llegar al botón.
let toques = 0, scrolls = 0, cierres = 0, series = 0;
const dockAlto = async () => page.evaluate(() => { const d = document.querySelector(".dock-inferior, [data-dock]"); return d ? d.getBoundingClientRect().top : innerHeight - 90; });
const aLaVista = async (loc) => {
  const b = await loc.boundingBox(); const tope = await dockAlto();
  if (b && b.y > 70 && b.y + b.height < tope) return;
  scrolls++; await loc.scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, 120)); await page.waitForTimeout(350);
};
const deCadaEj = [];
for (let k = 0; k < nEj; k++) {
  const ej = page.locator(".ejercicio").filter({ visible: true }).nth(k);
  const total = await ej.locator(".series-discos i").count() || await ej.evaluate((e) => e.querySelectorAll(".serie").length);
  let hechas = 0, guard = 0;
  while (guard++ < 12) {
    const quedan = await ej.evaluate((e) => !e.classList.contains("completo"));
    if (!quedan) break;
    if (prop === "c") {
      let check = page.locator(".rp-proxima-check:not(.abrir)").first();
      // Mientras corre el descanso el dock es el descanso: se espera a que termine.
      if (!(await check.count())) { await page.clock.fastForward(240000); await page.waitForTimeout(700); check = page.locator(".rp-proxima-check:not(.abrir)").first(); }
      if (!(await check.count())) break;
      await check.click(); toques++;
    } else {
      if (!(await ej.evaluate((e) => e.classList.contains("abierto")))) { const cab = ej.locator(".ejercicio-cabecera"); await aLaVista(cab); await cab.click(); toques++; await page.waitForTimeout(700); }
      const g = prop === "b" ? ej.locator(".rp-planilla-check, .foco-guardar").filter({ visible: true }).first() : ej.getByRole("button", { name: "Guardar serie" }).filter({ visible: true }).first();
      if (!(await g.count())) break;
      await aLaVista(g); await g.click(); toques++;
    }
    series++; hechas++;
    await page.waitForTimeout(1600);
    cierres += await cerrar();
  }
  deCadaEj.push({ total, hechas });
}
res.anotar = { series, toques, scrolls, cierres, porSerie: +(toques / Math.max(series, 1)).toFixed(2), deCadaEj };
res.dock = await page.evaluate(() => { const d = [...document.querySelectorAll(".dock-tarjeta")].find((x) => x.checkVisibility()); return d ? Math.round(d.getBoundingClientRect().height) : null; });
await page.screenshot({ path: join(SAL, `${etiqueta}-3-anotado.png`) });
res.errores = errores;
writeFileSync(join(SAL, `${etiqueta}.json`), JSON.stringify(res, null, 2));
console.log(JSON.stringify(res));
await browser.close(); await server.close();
