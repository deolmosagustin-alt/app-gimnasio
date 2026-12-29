// Lo que se perdía o quedaba mal (28 y 29/12/2026), en paralelo:
//   cambiar   cambiar un ejercicio en el armado le dejaba el plan del anterior
//   descartar lo escrito en una sesión descartada volvía la semana siguiente
//   atras     "atrás" en "¿Qué días entrenás?" perdía la rutina recién guardada
//   corregir  corregir una serie después de finalizar borraba el día
//   descarga  con un plan, la descarga pedía más de lo que levantaste
//   importar  "4x10 a 80kg" se leía como 10-80 repeticiones
// node scripts/probar-no-se-pierde.mjs [perfil.json] [casos]
// El perfil es un demo-storage.json. Levanta su propio Vite y corta la red.
import fs from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
const ARCHIVO = process.argv[2] || ".taste-skill/demo-storage.json";
const SOLO = process.argv[3]?.split(",");
const base = JSON.parse(fs.readFileSync(ARCHIVO, "utf8"));
const HOY = "2026-10-22T18:30:00-03:00", SEMANA = 7 * 864e5;
const SAL = ".taste-skill/pruebas"; fs.mkdirSync(SAL, { recursive: true });
const server = await createServer({ root: process.cwd(), logLevel: "error", server: { port: 5290, hmr: false, watch: null, fs: { strict: false } } });
await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, "");
const nav = await chromium.launch();
{ const p = await nav.newPage(); await p.goto(url, { waitUntil: "load", timeout: 90000 }); await p.close(); } // calienta Vite
let mal = 0;
const primero = (d) => { const t = JSON.parse(d.gym_profiles_v2); return [t, t[Object.keys(t)[0]]]; };
async function abrir(pestana, cambio, hoy = HOY) {
  const d = structuredClone(base); const [todos, perfil] = primero(d);
  perfil.lastSeenMonthRecap = "2026-10"; cambio?.(perfil); d.gym_profiles_v2 = JSON.stringify(todos);
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
  await ctx.route((u) => !["localhost", "127.0.0.1"].includes(u.hostname), (r) => r.abort());
  await ctx.route("**/api/**", (r) => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(15000);
  await p.clock.install({ time: new Date(hoy) });
  await p.addInitScript((o) => { if (!localStorage.getItem("__p")) { for (const k in o) localStorage.setItem(k, o[k]); localStorage.setItem("__p", "1"); } }, d);
  const ir = async (t) => {
    await p.goto(`${url}/?pestana=${t}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await p.locator(t === "rutina" ? ".ejercicio" : ".rack-escena").first().waitFor({ timeout: 60000 }); await p.waitForTimeout(3000);
  };
  await ir(pestana);
  const datos = () => p.evaluate(() => { const o = JSON.parse(localStorage.gym_profiles_v2); return o[Object.keys(o)[0]]; });
  return { p, ir, datos, ctx };
}
const abrirEjercicio = async (p, i) => {
  const e = p.locator(".ejercicio").nth(i), b = e.locator("button").first(); await b.scrollIntoViewIfNeeded();
  if (await b.getAttribute("aria-expanded") !== "true") { await b.click(); await p.waitForTimeout(700); }
  return e;
};
const leer = async (p) => { const e = await abrirEjercicio(p, 0); return `${await e.getByLabel("Repeticiones", { exact: true }).inputValue()} × ${await e.getByLabel(/^Peso en/).inputValue()}`; };
const casos = {
  async cambiar(ok) {
    const { p, datos } = await abrir("rutinas", (x) => {
      const r = structuredClone(x.routines[x.activeRoutineId]); r.source = "custom"; r.name = "Con plan"; x.routines = { mia: r }; x.activeRoutineId = "mia";
      Object.assign(r.days.push.exercises[0].sets[0], { plannedAt: 1, plannedCycle: 1, pr: { kg: 60, reps: 8 }, plannedProgression: [1, 2, 3, 4, 5, 6, 7].map((week) => ({ week, kg: 60, reps: 12 })) });
    });
    const antes = (await datos()).routines.mia.days.push.exercises[0];
    await p.locator(".rutina-creada").first().getByRole("button", { name: /Más opciones/ }).click();
    await p.getByRole("menuitem", { name: /Editar/ }).click(); await p.locator(".armado").waitFor(); await p.waitForTimeout(600);
    await p.locator(".armado-lista [aria-expanded]").first().click(); await p.waitForTimeout(500);
    await p.locator(".armado-lista button").filter({ hasText: /Cambiar$/ }).first().click(); await p.waitForTimeout(700);
    await p.screenshot({ path: `${SAL}/cambiar.png` });
    await p.locator(".armado-cambiar .buscador-fila:not([disabled])").first().click(); await p.waitForTimeout(600);
    await p.getByRole("button", { name: /^Guardar/ }).last().click(); await p.waitForTimeout(1200);
    const e = (await datos()).routines.mia.days.push.exercises[0];
    ok(e.libId !== antes.libId, `el ejercicio cambió (${antes.libId} → ${e.libId})`);
    ok(e.sets.length === antes.sets.length && e.sets.every((s, i) => s.repRange === antes.sets[i].repRange), "conserva las series y sus rangos");
    ok(!e.sets.some((s) => s.plannedProgression || s.plannedAt || s.pr), "no hereda el plan ni el récord del anterior");
  },
  async descartar(ok) {
    const { p, ir, datos } = await abrir("rutina");
    await p.getByRole("button", { name: /Iniciar sesión/ }).first().click(); await p.waitForTimeout(3500);
    const antes = await leer(p), e = p.locator(".ejercicio").first();
    await e.getByLabel(/^Peso en/).fill("40"); await e.getByLabel("Repeticiones", { exact: true }).fill("3"); await p.waitForTimeout(1500);
    await p.getByRole("button", { name: /^Finalizar/ }).first().click(); await p.waitForTimeout(400);
    await p.getByRole("button", { name: /O descartala/ }).click(); await p.waitForTimeout(1500);
    ok(!(await datos()).activeSession, "la sesión quedó descartada");
    await p.clock.fastForward(SEMANA); await ir("rutina");
    const despues = await leer(p);
    ok(despues !== "3 × 40", `una semana después no vuelve lo escrito (antes ${antes}, ahora ${despues})`);
  },
  async atras(ok) {
    const { p, datos } = await abrir("rutinas"); const activa = (await datos()).activeRoutineId;
    const crear = async (nombre) => {
      await p.getByRole("button", { name: /Crear mi rutina/ }).click(); await p.locator(".armado").waitFor();
      await p.getByLabel("Nombre de la rutina").fill(nombre); await p.getByLabel("Buscar ejercicio").fill("press banca"); await p.waitForTimeout(500);
      await p.locator(".buscador-lista button, .buscador button").filter({ hasText: /Press Banca/i }).first().click(); await p.waitForTimeout(500);
      const listo = p.getByRole("button", { name: "Listo", exact: true }); if (await listo.count()) await listo.click();
      await p.getByRole("button", { name: /Guardar/ }).click(); await p.getByText("¿Qué días entrenás?").waitFor(); await p.waitForTimeout(600);
    };
    const cuantas = async (n) => Object.values((await datos()).routines).filter((r) => r.name === n).length;
    await crear("Con atrás"); await p.evaluate(() => history.back()); await p.waitForTimeout(1200);
    ok(await cuantas("Con atrás") === 1, "con atrás, la rutina queda guardada");
    ok((await datos()).activeRoutineId === activa, "y la activa sigue siendo la de antes");
    await crear("Con listo"); await p.getByRole("button", { name: /Listo, a entrenar/ }).click(); await p.waitForTimeout(1200);
    const d = await datos();
    ok(await cuantas("Con listo") === 1 && d.routines[d.activeRoutineId].name === "Con listo", "con Listo se activa y queda una sola vez");
  },
  async corregir(ok) {
    const { p, datos } = await abrir("rutina");
    await p.getByRole("button", { name: /Iniciar sesión/ }).first().click(); await p.waitForTimeout(3500);
    const e = await abrirEjercicio(p, 0);
    await e.getByRole("button", { name: "Guardar serie" }).click(); await p.waitForTimeout(1200);
    await p.getByRole("button", { name: /^Finalizar/ }).first().click(); await p.waitForTimeout(400);
    await p.getByRole("button", { name: /Sí, finalizar/ }).click(); await p.waitForTimeout(6000);
    await p.getByRole("button", { name: /^(Cerrar|Listo)/ }).last().click(); await p.waitForTimeout(1200);
    const deHoy = async () => (await datos()).logs.press_banca_0.filter((x) => x.date === "2026-10-22");
    const [antes] = await deHoy(); ok(antes && !antes.noSession, "la serie cuenta");
    await abrirEjercicio(p, 0); await e.locator(".serie-hecha .serie-linea").first().click(); await p.waitForTimeout(500);
    await e.getByLabel("Repeticiones", { exact: true }).first().fill(String(antes.reps + 1));
    await e.getByRole("button", { name: "Guardar serie" }).first().click(); await p.waitForTimeout(1500);
    await p.screenshot({ path: `${SAL}/corregir.png` });
    const [despues, otra] = await deHoy();
    ok(despues.reps === antes.reps + 1 && !otra, `quedó corregida (${antes.reps} → ${despues.reps})`);
    ok(!despues.noSession, "y sigue contando para el Historial");
    ok(!await e.getByText(/para que este día cuente/).count(), "sin el cartel de iniciar sesión");
  },
  async descarga(ok) {
    const { p } = await abrir("rutina", (x) => {
      const r = x.routines[x.activeRoutineId]; r.source = "custom"; x.settings.trainingMode = "planned";
      Object.assign(r.days.push.exercises[0].sets[0], { repRange: "8-12", plannedAt: 1, plannedCycle: 1, plannedProgression: [0, 1, 2, 3, 4, 5, 6].map((i) => ({ week: i + 1, kg: 60 + 2.5 * i, reps: 10 })) });
      x.logs.press_banca_0 = ["2026-10-05", "2026-10-12", "2026-10-19", "2026-10-26"].map((date) => ({ date, kg: 60, reps: 9, meta: { kg: 62.5, reps: 10 }, paso: 2, planDe: 1 }));
    }, "2026-11-05T18:30:00-03:00");
    await p.locator('[aria-label="Cerrar"]:visible').last().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(700);
    await p.locator(".selector-dias button").filter({ hasText: "PUSH" }).first().click(); await p.waitForTimeout(2500);
    const e = await abrirEjercicio(p, 0); await p.waitForTimeout(800);
    const texto = (await e.innerText()).replace(/\s+/g, " "); await p.screenshot({ path: `${SAL}/descarga.png` });
    ok(/6 × 55 kg/.test(texto), `trabado en 9 × 60, pide 55 y no 67,5 (${texto.slice(0, 130)})`);
  },
  async importar(ok) {
    const { p, datos } = await abrir("rutinas"); const antes = Object.keys((await datos()).routines);
    await p.getByRole("button", { name: /Importar/ }).first().click(); await p.waitForTimeout(600);
    await p.getByRole("button", { name: /Pegar el texto/ }).click();
    await p.getByLabel("El texto de la rutina").fill("Pecho\nPress banca 4x10 a 80kg\nPress inclinado con mancuernas 3x12 - 60 seg\nEspalda\nRemo con barra 4x8-10\nPlancha 3x30-45 seg");
    await p.getByRole("button", { name: /Leer la rutina/ }).click(); await p.getByText("Así la leímos").waitFor(); await p.waitForTimeout(700);
    await p.screenshot({ path: `${SAL}/importar.png` });
    await p.getByRole("button", { name: /Crear la rutina/ }).click(); await p.waitForTimeout(1200);
    const { routines } = await datos(), nueva = Object.entries(routines).find(([k]) => !antes.includes(k))?.[1];
    const reps = Object.values(nueva.days).flatMap((d) => d.exercises.map((x) => `${x.sets.length}x${x.sets[0].repRange}`)).join(" ");
    ok(reps === "4x10 3x12 4x8-10 3x30-45", `se lee ${reps}`);
  },
};
await Promise.all(Object.entries(casos).filter(([n]) => !SOLO || SOLO.includes(n)).map(async ([nombre, f]) => {
  const lineas = [];
  try { await f((bien, texto) => { if (!bien) mal++; lineas.push(`  ${bien ? "bien" : "MAL "} ${texto}`); }); } catch (e) { mal++; lineas.push("  FALLÓ " + e.message.split("\n").slice(0, 4).join(" / ")); }
  console.log(`${nombre}\n${lineas.join("\n")}`);
}));
await nav.close(); await server.close();
console.log(mal ? `${mal} mal` : "Todo bien"); process.exit(mal ? 1 : 0);
