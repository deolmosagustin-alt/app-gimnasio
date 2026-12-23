// La serie de punta a punta en las combinaciones que se cruzan (22/12): dos
// días, a un lado, peso corporal, libras, superserie, descarga, adaptación,
// parón y cardio. node .taste-skill/marcas-combos.mjs [ancho] [claro]
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const ancho = Number(process.argv[2]) || 390, claro = process.argv[3] === "claro";
const C = join(RAIZ, ".taste-skill", "paron-lados"); mkdirSync(C, { recursive: true });
const server = await createServer({ root: RAIZ, logLevel: "error", server: { port: 0 } });
await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();
const errores = []; let fallas = 0;
// Los casos corren de a tres; cada uno junta sus renglones y los dice al final.
const casos = [];
const caso = (nombre, datos, probar) => casos.push(async () => {
  const lineas = [];
  const ok = (c, t) => { lineas.push(`${c ? "  ok:" : "  FALLA:"} ${t}`); if (!c) fallas++; };
  await correr(nombre, datos, probar, ok);
  console.log([nombre, ...lineas].join("\n"));
});
const s = (repRange, mas = {}) => ({ repRange, ...mas });
const h = (date, reps, kg, mas = {}) => ({ date, reps, kg, ...mas });
const plan = (metas) => ({ plannedProgression: metas.map(([week, reps, kg]) => ({ week, reps, kg })), plannedAt: 7 });

async function correr(nombre, { ejA, ejB = [{ libId: "press_banca", id: "press_banca", sets: [s("8-10")] }], logs, settings = {}, inicio = "2026-10-05T15:00:00.000Z", sesiones = [] }, probar, ok) {
  const page = await (await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" })).newPage();
  page.setDefaultTimeout(5000); page.setDefaultNavigationTimeout(60000);
  page.on("pageerror", (e) => { errores.push(`${nombre}: ${e.message}`); });
  await page.clock.install({ time: new Date("2026-10-22T18:30:00-03:00") });
  await page.goto(`${url}/?demo=rutina`); await page.waitForFunction(() => !!localStorage.getItem("gym_profiles_v2")); await page.waitForTimeout(1000);
  await page.evaluate(({ ejA, ejB, logs, settings, inicio, sesiones, claro }) => {
    localStorage.setItem("gym_cycle_start_v2", inicio);
    localStorage.setItem("modusfit_compartir_auto", "2026-10-22");
    const t = JSON.parse(localStorage.getItem("gym_profiles_v2"));
    Object.values(t).forEach((p) => {
      const dia = (label, exercises) => ({ label, color: "#14B8A6", exercises });
      p.routines = { r: { name: "Prueba", source: "custom", dayOrder: ["a", "b"], days: { a: dia("Uno", ejA), b: dia("Dos", ejB) }, weekSchedule: { 0: null, 1: "b", 2: null, 3: null, 4: "a", 5: null, 6: null } } };
      p.activeRoutineId = "r"; p.logs = logs; p.trainingSessions = sesiones; p.cycleStart = inicio; p.deloadProgress = {}; p.activeSession = null; p.drafts = {};
      p.settings = { ...(p.settings || {}), trainingMode: "planned", weightUnit: "kg", autoStartRestTimer: true, saltosDePeso: {}, entreLados: {}, extrasDeHoy: null, descargaManual: null, ...(claro ? { theme: "light" } : {}), ...settings };
    });
    localStorage.setItem("gym_profiles_v2", JSON.stringify(t));
    Object.keys(localStorage).filter((k) => /active_session|drafts|rest_timer/i.test(k)).forEach((k) => localStorage.removeItem(k));
  }, { ejA, ejB, logs, settings, inicio, sesiones, claro });
  await page.goto(`${url}/?pestana=rutina`); await page.waitForTimeout(2300);
  for (let k = 0; k < 3; k++) { await page.keyboard.press("Escape"); await page.waitForTimeout(120); }
  const iniciar = page.getByRole("button", { name: /Iniciar sesión/ }).first();
  if (await iniciar.count()) { await iniciar.click(); await page.waitForTimeout(3500); }
  const ej = (i) => page.locator(".ejercicio").nth(i);
  const abrir = async (i) => { const c = ej(i).locator(".ejercicio-cabecera"); if ((await c.getAttribute("aria-expanded")) !== "true") { await c.click(); await page.waitForTimeout(900); } };
  const T = {
    page, ej, abrir,
    refs: async (i) => (await ej(i).locator(".foco-cabecera .foco-ref").allInnerTexts()).map((x) => x.replace(/\s+/g, " ").trim()),
    visor: async (i) => ej(i).locator(".giro-frente .foco-visor input").evaluateAll((v) => v.map((x) => x.value).join(" × ")),
    guardar: async (i) => { await ej(i).locator(".giro-frente .foco-guardar").click(); await page.waitForTimeout(700); },
    hecha: async (i) => (await ej(i).locator(".serie-hecha").first().innerText()).replace(/\s+/g, " "),
    copa: async (i) => ej(i).locator(".serie-hecha .serie-sello.record").count(),
    reloj: () => page.evaluate(() => { for (const k of Object.keys(localStorage)) { try { const v = JSON.parse(localStorage.getItem(k)); const r = v && typeof v === "object" && Object.entries(v).find(([id, x]) => /:(ex|grp)_/.test(id) && x?.total); if (r) return { id: r[0], ...r[1] }; } catch { /* no es JSON */ } } return null; }),
  };
  try { await probar(T, ok); } catch (e) { ok(false, e.message.split("\n")[0]); }
  await page.screenshot({ path: join(C, `${ancho}${claro ? "-claro" : ""}-${nombre.replace(/[^a-z0-9]+/gi, "-")}.png`) });
  await page.context().close();
}
const banca = (sets, mas = {}) => ({ libId: "press_banca", id: "press_banca", sets, ...mas });
const LADOS = { entreLados: { press_banca: 0 } };
const sello = async (t) => (await t.ej(0).locator(".foco-cabecera .foco-hoy").allInnerTexts()).map((x) => x.split("\n")[0].split(":")[0].trim()).join("|");
const der = (t) => t.ej(0).locator(".giro-dorso input").first().inputValue();
const guardado = (t) => t.page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("gym_profiles_v2")))[0].logs.press_banca_0.find((x) => x.date === "2026-10-22"));
const es = (ok, a, b, q) => ok(a === b, `${q}: ${a}${a === b ? "" : ` (esperaba ${b})`}`);

caso("sin plan, paron", { ejA: [banca([s("8-10"), s("8-10")])], logs: { press_banca_0: [h("2026-10-01", 8, 60)], press_banca_1: [h("2026-10-01", 9, 100)] } }, async (t, ok) => {
  await t.abrir(0); es(ok, await t.visor(0), "52,5 × 9".split(" × ").reverse().join(" × "), "visor"); es(ok, await sello(t), "volvés", "sello");
  await t.guardar(0); es(ok, await t.visor(0), "9 × 90", "la segunda tambien vuelve"); es(ok, await sello(t), "volvés", "sello 2");
});
caso("ya volvio", { ejA: [banca([s("8-10")])], logs: { press_banca_0: [h("2026-09-01", 8, 60), h("2026-10-15", 9, 52.5)] } }, async (t, ok) => {
  await t.abrir(0); es(ok, await t.visor(0), "10 × 52,5", "visor"); es(ok, await sello(t), "+1 rep", "sello");
});
caso("descarga en el medio", { ejA: [banca([s("8-10")])], logs: { press_banca_0: [h("2026-09-28", 8, 60), h("2026-10-08", 5, 55, { deload: true })] } }, async (t, ok) => {
  await t.abrir(0); es(ok, await t.visor(0), "9 × 60", "visor");
});
caso("con plan, paron", { ejA: [banca([s("8-10", plan([[1, 8, 60], [2, 9, 60], [3, 10, 60]]))])], logs: { press_banca_0: [h("2026-10-01", 8, 60, { meta: { kg: 60, reps: 8 }, paso: 1, planDe: 7 })] } }, async (t, ok) => {
  await t.abrir(0); es(ok, await t.visor(0), "9 × 52,5", "visor"); es(ok, await sello(t), "volvés", "sello");
  await t.guardar(0); const g = await guardado(t); ok(g?.vuelta === true && g.meta.kg === 52.5, `se guarda como vuelta (${JSON.stringify(g)})`);
});
caso("corporal, paron", { ejA: [banca([s("8-12")])], logs: { press_banca_0: [h("2026-09-20", 12, 0)] } }, async (t, ok) => {
  await t.abrir(0); es(ok, await t.visor(0), "10 × 0", "visor"); es(ok, await sello(t), "volvés", "sello");
});
caso("lados 7 y 5", { ejA: [banca([s("8-10")])], settings: LADOS, logs: { press_banca_0: [h("2026-10-15", 5, 20, { lados: { i: 7, d: 5 } })] } }, async (t, ok) => {
  await t.abrir(0); es(ok, await t.visor(0), "7 × 20", "izquierdo"); es(ok, await der(t), "6", "derecho"); es(ok, await sello(t), "+1 der.", "sello");
  await t.ej(0).locator(".giro-frente button[aria-label='Sumar una repetición']").click(); await t.page.waitForTimeout(300); es(ok, await der(t), "6", "tocar el izquierdo no cambia el derecho");
  await t.guardar(0); await t.ej(0).locator(".giro-dorso .foco-guardar").click(); await t.page.waitForTimeout(800);
  const g = await guardado(t); ok(g?.lados?.i === 8 && g.lados.d === 6 && g.reps === 6, `guardado 8 y 6 (${JSON.stringify(g)})`);
});
caso("lados al tope", { ejA: [banca([s("8-10")])], settings: LADOS, logs: { press_banca_0: [h("2026-10-15", 10, 40, { lados: { i: 12, d: 10 } })] } }, async (t, ok) => {
  await t.abrir(0); es(ok, await t.visor(0), "8 × 42,5", "izquierdo"); es(ok, await der(t), "8", "derecho"); es(ok, await sello(t), "sube el peso", "sello");
});
caso("lados al fallo", { ejA: [banca([s("8-10")])], settings: LADOS, logs: { press_banca_0: [h("2026-10-15", 5, 20, { rpe: 10, lados: { i: 7, d: 5 } })] } }, async (t, ok) => {
  await t.abrir(0); es(ok, await t.visor(0), "7 × 20", "izquierdo"); es(ok, await der(t), "5", "derecho"); es(ok, await sello(t), "lo mismo", "sello");
});
caso("lados con plan", { ejA: [banca([s("8-10", plan([[1, 8, 20], [2, 8, 20], [3, 9, 20]]))])], settings: LADOS, logs: { press_banca_0: [h("2026-10-15", 5, 20, { lados: { i: 7, d: 5 }, meta: { kg: 20, reps: 8 }, paso: 2, planDe: 7 })] } }, async (t, ok) => {
  await t.abrir(0); es(ok, await t.visor(0), "7 × 20", "izquierdo"); es(ok, await der(t), "6", "derecho"); es(ok, await sello(t), "+1 der.", "sello");
  await t.guardar(0); await t.ej(0).locator(".giro-dorso .foco-guardar").click(); await t.page.waitForTimeout(800);
  const g = await guardado(t); ok(g?.meta?.reps === 8 && g.lados.d === 6, `sigue la meta de 8 (${JSON.stringify(g)})`);
  ok(!/Te faltó/.test(await t.ej(0).innerText()), "hacer lo pedido no dice que te faltó");
});
caso("lados, paron", { ejA: [banca([s("8-10")])], settings: LADOS, logs: { press_banca_0: [h("2026-09-15", 5, 100, { lados: { i: 7, d: 5 } })] } }, async (t, ok) => {
  await t.abrir(0); es(ok, await t.visor(0), "7 × 90", "izquierdo"); es(ok, await der(t), "5", "derecho"); es(ok, await sello(t), "volvés", "sello");
});
caso("cardio, paron", { ejA: [{ libId: "cinta", id: "cinta", name: "Cinta", cardio: true, sets: [s("")] }], logs: { cinta_0: [{ date: "2026-09-15", minutes: 30 }] } }, async (t, ok) => {
  await t.abrir(0); ok(/volvés/.test(await t.ej(0).innerText()), "dice volvés"); es(ok, await t.ej(0).locator("input[type='number']").evaluateAll((v) => v.map((x) => x.value).filter(Boolean).join()), "27", "minutos");
});
await Promise.all([0, 1, 2].map(async () => { while (casos.length) await casos.shift()(); }));
console.log("errores:", errores.length ? errores : "ninguno", "· fallas:", fallas);
await browser.close(); await server.close();
process.exit(fallas || errores.length ? 1 : 0);
