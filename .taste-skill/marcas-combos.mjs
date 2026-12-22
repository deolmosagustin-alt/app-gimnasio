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
const C = join(RAIZ, ".taste-skill", "marcas-combos"); mkdirSync(C, { recursive: true });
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

caso("dos dias, la primera vez en este", { ejA: [banca([s("8-10"), s("8-10")])], ejB: [banca([s("8-10"), s("8-10")])], logs: { press_banca_0: [h("2026-10-12", 9, 80, { dia: "b" }), h("2026-10-19", 8, 80, { dia: "b" })] } }, async (t, ok) => {
  await t.abrir(0);
  const r = await t.refs(0); ok(r.length === 2 && r[0] === "8 × 80" && r[1] === "9 × 80", `las dos fichas (${r})`);
  ok(await t.visor(0) === "9 × 80", `escrita (${await t.visor(0)})`);
  await t.guardar(0); ok(await t.copa(0) === 0, "9 × 80 iguala el récord del ejercicio: sin copa");
  const r2 = await t.refs(0); ok(r2.length === 2 && await t.visor(0) === "8 × 80", `la segunda serie, sin historia, con las dos fichas y escrita (${r2} · ${await t.visor(0)})`);
});
caso("dos dias, la copa es de la serie y no del ejercicio", { ejA: [banca([s("5-8")])], ejB: [banca([s("3-5")])], logs: { press_banca_0: [h("2026-10-12", 5, 100, { dia: "b" }), h("2026-10-15", 6, 70, { dia: "a" })] } }, async (t, ok) => {
  await t.abrir(0); await t.guardar(0); await t.page.waitForTimeout(600);
  ok(await t.copa(0) === 1, "7 × 70 supera la marca de este día: copa suave");
  ok(await t.ej(0).locator(".serie-copa").count() === 0, "no dice récord del ejercicio (es 5 × 100)");
});
caso("a un lado, en la adaptacion", { ejA: [{ libId: "curl_concentrado", id: "curl_concentrado", name: "Curl concentrado", sets: [s("8-10"), s("8-10")] }], settings: { entreLados: { curl_concentrado: 30 }, deloadEnabled: true }, inicio: "2026-10-19T15:00:00.000Z", logs: { curl_concentrado_0: [h("2026-10-05", 5, 20, { lados: { i: 7, d: 5 } }), h("2026-10-13", 4, 17.5, { deload: true })] } }, async (t, ok) => {
  await t.abrir(0);
  const r = await t.refs(0); ok(r.some((x) => x.includes("7/5 × 20")), `la marca con los dos lados (${r})`);
  ok(await t.visor(0) === "7 × 20", `lo mismo, el izquierdo con lo suyo (${await t.visor(0)})`);
  await t.guardar(0); ok(await t.ej(0).locator(".giro-dorso input").inputValue() === "5", "y el derecho con lo suyo");
});
caso("peso corporal", { ejA: [{ libId: "dominadas", id: "dominadas", name: "Dominadas", sets: [s("6-10"), s("6-10")] }], logs: { dominadas_0: [h("2026-10-15", 8, 0)] } }, async (t, ok) => {
  await t.abrir(0);
  const r = await t.refs(0); ok(r.length === 1 && r[0] === "8 reps", `la ficha en reps (${r})`);
  ok(await t.visor(0) === "9 × 0", `escrita (${await t.visor(0)})`);
  await t.guardar(0); const x = await t.hecha(0); ok(/9 ?reps/.test(x) && !/×/.test(x), `la hecha dice reps, sin × 0 kg (${x})`); ok(await t.copa(0) === 1, "con su copa");
});
caso("libras con historia y meta en kilos", { ejA: [banca([s("8-10", plan([[1, 8, 57.5], [2, 8, 57.5], [3, 8, 57.5]])), s("8-10")])], settings: { weightUnit: "lbs" }, logs: { press_banca_0: [h("2026-10-15", 8, 57.5)] } }, async (t, ok) => {
  await t.abrir(0); ok(await t.visor(0) === "8 × 126,75", `la meta en libras (${await t.visor(0)})`);
  await t.guardar(0); ok(await t.copa(0) === 0, "repetir la marca no es récord");
  const g = await t.page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("gym_profiles_v2")))[0].logs.press_banca_0.at(-1));
  ok(g.kg === 57.5 && g.meta?.kg === 57.5, `y la meta queda cumplida (guardó ${g.kg} contra ${g.meta?.kg})`);
});
caso("anotado en libras y visto en kilos", { ejA: [banca([s("8-10")])], logs: { press_banca_0: [h("2026-10-15", 8, 45.359)] } }, async (t, ok) => {
  await t.abrir(0); ok(await t.visor(0) === "9 × 45,36", `sin tres decimales (${await t.visor(0)})`);
});
caso("superserie", { ejA: [banca([s("8-10"), s("8-10")], { supersetNext: true }), { libId: "dominadas", id: "dominadas", name: "Dominadas", sets: [s("6-10"), s("6-10")] }], settings: { entreLados: { press_banca: 30 } }, logs: { press_banca_0: [h("2026-10-15", 8, 80)], press_banca_1: [h("2026-10-15", 8, 75)], dominadas_0: [h("2026-10-15", 8, 0)] } }, async (t, ok) => {
  await t.abrir(0); await t.guardar(0);
  const lado = await t.page.evaluate(() => Object.keys(localStorage).some((k) => (localStorage.getItem(k) || "").includes('"lado:a:ex_press_banca"')));
  ok(lado, "el descanso entre lados arranca también en el primero del grupo");
  await t.ej(0).locator(".giro-dorso .foco-guardar").click(); await t.page.waitForTimeout(700);
  await t.abrir(1); await t.guardar(1);
  const r = await t.reloj(); ok(r?.siguiente && /banca/i.test(r.siguiente) && /75/.test(r.objetivo || ""), `terminada la vuelta sigue el primero (${r?.siguiente} · ${r?.objetivo})`);
});
caso("descarga en un dia nuevo", { ejA: [banca([s("8-10"), s("8-10")])], ejB: [banca([s("8-10")])], settings: { descargaManual: 3, deloadEnabled: true }, logs: { press_banca_0: [h("2026-10-19", 8, 80, { dia: "b" })] } }, async (t, ok) => {
  await t.abrir(0); const x = (await t.ej(0).innerText()).replace(/\s+/g, " ");
  ok(await t.ej(0).locator(".descarga-visor").count() > 0 && /8 × 80/.test(x), `con el peso del ejercicio (${x.slice(0, 120)})`);
});
caso("volver de un paron con plan", { ejA: [banca([s("8-10", plan([[1, 8, 80], [2, 9, 80], [3, 10, 80]]))])], logs: { press_banca_0: [h("2026-09-24", 8, 80, { meta: { kg: 80, reps: 8 }, paso: 1, planDe: 7 })] } }, async (t, ok) => {
  await t.abrir(0); const x = await t.ej(0).locator(".foco-cabecera").innerText();
  ok(/volvés/.test(x) && await t.visor(0) === "8 × 80", `repite la última meta (${x.replace(/\s+/g, " ")} · ${await t.visor(0)})`);
  ok((await t.refs(0)).length >= 1, "con sus marcas");
});
caso("cardio", { ejA: [{ libId: "cinta", id: "cinta", name: "Cinta", cardio: true, sets: [s("20 min")] }], logs: { cinta_0: [{ date: "2026-10-12", minutes: 30 }, { date: "2026-10-15", minutes: 25 }], cinta_0_pr_override: { minutes: 300 } } }, async (t, ok) => {
  await t.abrir(0); const x = (await t.ej(0).locator(".serie-cardio").innerText()).replace(/\s+/g, " ");
  ok(/25 min/.test(x) && /30 min/.test(x) && !/300/.test(x), `la vez pasada y el récord de verdad (${x.slice(0, 60)})`);
  ok((await t.ej(0).locator(".serie-cardio input[type=number]").first().inputValue()) === "25", "los minutos vienen escritos");
});
await Promise.all([0, 1, 2].map(async () => { while (casos.length) await casos.shift()(); }));
console.log("errores:", errores.length ? errores : "ninguno", "· fallas:", fallas);
await browser.close(); await server.close();
process.exit(fallas || errores.length ? 1 : 0);
