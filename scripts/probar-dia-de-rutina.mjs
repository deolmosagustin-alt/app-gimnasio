#!/usr/bin/env node
/**
 * Qué día abre Rutina (la pestaña queda guardada: no se vuelve a montar) y que
 * resetear un día no borre lo del otro cuando comparten un ejercicio.
 *
 *   node scripts/probar-dia-de-rutina.mjs [dir] [caso]      (dist si falta; antes, npm run build)
 *
 * Necesita el perfil de muestra (npm run capturas -- --datos). No toca Firebase.
 */
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { chromium } from "playwright";
import { preview } from "vite";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const SALIDA = join(RAIZ, ".taste-skill", "pruebas");
mkdirSync(SALIDA, { recursive: true });
const MUESTRA = readFileSync(join(RAIZ, ".taste-skill", "demo-storage.json"), "utf8");
const servidor = await preview({ root: RAIZ, logLevel: "error", build: { outDir: resolve(process.argv[2] || join(RAIZ, "dist")) }, preview: { port: 0 } });
const url = servidor.resolvedUrls.local[0];
const navegador = await chromium.launch();
let fallas = 0;
const ok = (nombre, bien, detalle = "") => { if (!bien) fallas++; console.log(`${bien ? "  ✓" : "  ✗"} ${nombre}${detalle ? ` (${detalle})` : ""}`); };

// Jueves 22/10/2026, con Push, Pull y Pierna dos veces por semana.
async function abrir(cambiar = () => {}) {
  const errores = [];
  const c = await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires", serviceWorkers: "block" });
  const p = await c.newPage();
  p.setDefaultTimeout(25000);
  p.on("pageerror", (e) => errores.push(e.message.split("\n")[0]));
  await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
  await p.clock.install({ time: new Date("2026-10-22T18:30:00-03:00") });
  const datos = JSON.parse(MUESTRA), perfiles = JSON.parse(datos.gym_profiles_v2), nombre = Object.keys(perfiles)[0], perfil = perfiles[nombre];
  perfil.routines.ppl.weekSchedule = { mon: "push", tue: "pull", wed: "legs", thu: "push", fri: "pull", sat: "legs", sun: null };
  cambiar(perfil);
  datos.gym_profiles_v2 = JSON.stringify(perfiles);
  await p.addInitScript((o) => { for (const k in o) if (!localStorage.getItem(k)) localStorage.setItem(k, o[k]); }, datos);
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector(".barra-pestanas") && !document.getElementById("arranque"), null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  for (let i = 0; i < 3; i++) { await p.keyboard.press("Escape"); await p.waitForTimeout(200); }
  return {
    p, errores,
    ir: async (i) => { await p.locator(".barra-pestanas button").nth(i).click(); await p.waitForTimeout(1100); },
    placa: () => p.locator(".dia-titulo").first().innerText({ timeout: 3000 }).then((t) => t.trim()).catch(() => "se rompió"),
    logs: () => p.evaluate((n) => JSON.parse(localStorage.getItem("gym_profiles_v2"))[n].logs, nombre),
    cerrar: () => c.close(),
  };
}

const casos = {
  async "Pasar a una rutina con otros días"() {
    const { p, ir, placa, errores, cerrar } = await abrir();
    await ir(3);
    await p.locator(".hoja-clavada").nth(2).evaluate((e) => e.click());
    await p.waitForTimeout(900);
    await p.getByRole("button", { name: /Activar|Usar/ }).last().evaluate((e) => e.click());
    await p.waitForTimeout(1200);
    const listo = p.getByRole("button", { name: /Listo, a entrenar/ });
    if (await listo.count()) await listo.evaluate((e) => e.click());
    await p.waitForTimeout(1200);
    await ir(0).catch(() => {});
    const dia = await placa();
    await p.screenshot({ path: join(SALIDA, `dia-rutina-nueva${process.argv[2] ? "-otra" : ""}.png`) });
    ok("pasar a Upper/Lower abre un día de esa rutina", /TORSO|PIERNA/i.test(dia) && !errores.length, [dia, ...errores.slice(0, 1)].join(", "));
    await cerrar();
  },
  async "Tocar una pesa en Rutinas"() {
    const { p, ir, placa, cerrar } = await abrir();
    await ir(3);
    await p.locator(".rack-escena button:visible").nth(2).click();
    await p.waitForTimeout(1600);
    const dia = await placa();
    ok("la pesa del martes abre PULL", dia === "PULL", dia);
    await cerrar();
  },
  async "Volver con una sesión en curso"() {
    const { p, ir, placa, cerrar } = await abrir();
    await p.getByRole("button", { name: /Iniciar sesión/ }).first().click();
    await p.waitForTimeout(3200);
    await p.evaluate(() => scrollTo(0, 0));
    await p.locator(".selector-dias button").nth(1).click();
    await p.waitForTimeout(900);
    const mirando = await placa();
    await ir(1);
    await p.locator("button.chip-sesion").first().click();
    await p.waitForTimeout(1200);
    const dia = await placa();
    ok("el reloj de la sesión vuelve a PUSH", mirando === "PULL" && dia === "PUSH", `miraba ${mirando}, abre ${dia}`);
    await cerrar();
  },
  async "Volver a la app al otro día"() {
    const { p, placa, cerrar } = await abrir();
    await p.clock.fastForward(16 * 3600e3);
    await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await p.waitForTimeout(1500);
    const dia = await placa(), fecha = (await p.locator("main").innerText()).match(/(Jueves|Viernes), \d+ de octubre/)?.[0];
    ok("el viernes abre PULL y dice viernes", dia === "PULL" && /^Viernes/.test(fecha || ""), `${dia}, ${fecha}`);
    await cerrar();
  },
  async "Elegir un día a mano se respeta"() {
    const { p, ir, placa, cerrar } = await abrir();
    await p.locator(".selector-dias button").nth(2).click();
    await p.waitForTimeout(900);
    await ir(1); await ir(0);
    const dia = await placa();
    ok("sin sesión, vuelve al día que habías elegido", /LEGS|PIERNA/i.test(dia), dia);
    await cerrar();
  },
  // Un ejercicio en Push y en Pull, con una serie hecha hoy en Push.
  async "Resetear un día"() {
    let clave;
    const { p, logs, cerrar } = await abrir((perfil) => {
      const r = perfil.routines.ppl, ej = r.days.push.exercises[0];
      clave = `${ej.libId}_0`;
      perfil.routines.mia = { ...r, id: "mia", name: "Mía", source: "custom", days: { ...r.days, pull: { ...r.days.pull, exercises: [ej, ...r.days.pull.exercises] } } };
      perfil.activeRoutineId = "mia";
      (perfil.logs[clave] ||= []).push({ date: "2026-10-22", reps: 5, kg: 70, dia: "push" }, { date: "2026-10-22", reps: 6, kg: 60, dia: "pull" });
    });
    const deHoy = async () => ((await logs())[clave] || []).filter((h) => h.date === "2026-10-22").map((h) => h.dia).sort().join("+");
    const antes = await deHoy();
    await p.locator(".selector-dias button").nth(1).click();
    await p.waitForTimeout(1000);
    await p.getByRole("button", { name: "Resetear sesión de hoy" }).first().click();
    await p.waitForTimeout(300);
    await p.locator(".dia-hero").getByRole("button", { name: "Sí", exact: true }).click();
    // Se guarda en diferido: se espera a que el guardado cambie.
    for (let i = 0; i < 20 && (await deHoy()) === antes; i++) await p.waitForTimeout(400);
    const despues = await deHoy();
    ok("resetear PULL deja la serie de PUSH", antes === "pull+push" && despues === "push", `${antes} → ${despues || "nada"}`);
    await cerrar();
  },
};
// De a tres, para no tardar: cada caso tiene su propio navegador limpio.
const cola = Object.entries(casos).filter(([n]) => !process.argv[3] || n.startsWith(process.argv[3]));
await Promise.all([0, 1, 2].map(async () => { for (let c; (c = cola.shift());) await c[1]().catch((e) => ok(c[0], false, e.message.split("\n")[0].slice(0, 140))); }));
console.log(fallas ? `${fallas} falla(s)` : "Todo bien");
await navegador.close();
process.exit(fallas ? 1 : 0);
