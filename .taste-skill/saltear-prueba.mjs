// El sello de la placa del día y el paso de ciclo (22/12): la confirmación,
// Deshacer, los cajones, el resumen, lo guardado con la versión anterior y las
// fotos. node .taste-skill/saltear-prueba.mjs   (necesita .taste-skill/demo-storage.json)
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const SAL = join(RAIZ, ".taste-skill", "pruebas"); mkdirSync(SAL, { recursive: true });
const server = await createServer({ root: RAIZ, logLevel: "error", server: { port: 0, hmr: false } });
await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, "");
const b = await chromium.launch();
let mal = 0; const errores = [];
// El ciclo: 6 semanas y 1 de descarga desde el lunes 5/10; el 18/11 es la descarga.
const DESCARGA = "2026-11-18T18:30:00-03:00", TERCERA = "2026-10-22T18:30:00-03:00", ULTIMA = "2026-11-11T18:30:00-03:00";
async function caso(nombre, { fecha = DESCARGA, ancho = 390, claro = false, letra = 0.9, ajustes = {}, cardio = null, sesion = null }, probar) {
  const lineas = []; const ok = (c, t) => { lineas.push(`${c ? "  ok:" : "  FALLA:"} ${t}`); if (!c) mal++; };
  const ctx = await b.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
  const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.setDefaultNavigationTimeout(60000);
  p.on("pageerror", (e) => errores.push(`${nombre}: ${e.message}`));
  await p.clock.install({ time: new Date(fecha) });
  const abrir = async (pestana = "rutina") => { await p.goto(`${url}/?pestana=${pestana}`); await p.waitForSelector({ rutina: ".dia-hero", progreso: ".escalera-ciclo", entrenador_ia: "textarea" }[pestana]); await p.waitForTimeout(1500); for (let i = 0; i < 3; i++) { if (await p.locator('[role="dialog"]').count()) { await p.keyboard.press("Escape"); await p.waitForTimeout(300); } } };
  await p.goto(`${url}/?demo=rutina`); await p.waitForFunction(() => !!localStorage.getItem("gym_profiles_v2")); await p.waitForTimeout(800);
  await p.evaluate(({ ajustes, claro, letra, sesion }) => {
    localStorage.setItem("gym_cycle_start_v2", "2026-10-05T12:00:00.000Z");
    const t = JSON.parse(localStorage.getItem("gym_profiles_v2"));
    Object.values(t).forEach((q) => {
      q.settings = { ...(q.settings || {}), trainWeeks: 6, deloadWeeks: 1, deloadEnabled: true, weeklyRecapEnabled: false, descargaManual: null, descargaSalteada: null, descargasSalteadas: null, textScale: letra, theme: claro ? "light" : "dark", ...ajustes };
      q.lastSeenCycleNumber = 1; q.activeSession = null;
      q.trainingSessions = [{ date: "2026-10-06", dayKey: "push" }, { date: "2026-10-08", dayKey: "pull" }, { date: "2026-11-16", dayKey: "push", deload: true }];
      q.logs = { press_banca_0: [{ date: "2026-10-06", reps: 8, kg: 80 }, { date: "2026-10-08", reps: 8, kg: 80 }, { date: "2026-11-16", reps: 5, kg: 72.5, deload: true }] };
      if (sesion) q.activeSession = { dayKey: q.routines[q.activeRoutineId]?.dayOrder?.[0] || "push", startedAt: new Date().toISOString(), deload: true };
    });
    localStorage.setItem("gym_profiles_v2", JSON.stringify(t));
  }, { ajustes, claro, letra, sesion });
  const estado = () => p.evaluate(() => { const q = Object.values(JSON.parse(localStorage.getItem("gym_profiles_v2")))[0]; return { inicio: localStorage.getItem("gym_cycle_start_v2").slice(0, 10), manual: q.settings.descargaManual ?? null, vieja: q.settings.descargaSalteada ?? null, salteadas: q.settings.descargasSalteadas ?? null, sesion: q.activeSession?.deload ?? null }; });
  const t = { p, abrir, estado, sello: async () => (await p.locator(".sello-semana").innerText()).trim().toLowerCase(), tocar: async () => { await p.locator(".sello-semana").click(); await p.waitForTimeout(500); }, dialogo: () => p.locator('[role="alertdialog"]'), aviso: () => p.locator(".aviso-arriba"), foto: (n) => p.screenshot({ path: join(SAL, `sello-${n}.png`) }) };
  try { await abrir(); await probar(t, ok); } catch (e) { ok(false, e.message.split("\n")[0]); }
  console.log([nombre, ...lineas].join("\n")); await ctx.close();
}
const casos = [
  ["en la descarga: saltear es pasar de ciclo", {}, async (t, ok) => {
    ok(await t.sello() === "descarga" && !(await t.p.locator(".sello-saltear").count()), "el sello dice Descarga, sin línea debajo");
    await t.tocar(); const x = (await t.dialogo().innerText()).replace(/\s+/g, " ");
    ok(x === "¿Saltear la descarga? Empezás el próximo ciclo: esta semana pasa a ser la 1. Empezar el ciclo Hacer la descarga", `pregunta (${x})`);
    ok(await t.sello() === "descarga" && (await t.estado()).inicio === "2026-10-05", "y todavía no cambió nada"); await t.foto("confirmar");
    await t.p.locator('[role="alertdialog"], .aviso-arriba').getByRole("button", { name: "Hacer la descarga" }).click(); await t.p.waitForTimeout(300); ok(!(await t.dialogo().count()) && await t.sello() === "descarga", "Hacer la descarga la deja");
    await t.tocar(); await t.p.keyboard.press("Escape"); await t.p.waitForTimeout(300); ok(!(await t.dialogo().count()) && await t.sello() === "descarga", "Escape también");
    await t.tocar(); await t.p.locator('[role="alertdialog"], .aviso-arriba').getByRole("button", { name: "Empezar el ciclo" }).click(); await t.p.waitForTimeout(700);
    const e = await t.estado(); ok(await t.sello() === "entrenamiento" && e.inicio === "2026-09-28" && e.salteadas?.[0]?.ciclo === 1, `empieza el ciclo 2 (${JSON.stringify(e)})`);
    ok(/Empezaste el ciclo 2/.test(await t.aviso().innerText()), "con su aviso"); await t.foto("aviso");
    ok(!(await t.p.getByText("Volvés de la descarga").count()), "sin semana de adaptación");
    await t.p.locator('[role="alertdialog"], .aviso-arriba').getByRole("button", { name: "Deshacer" }).click(); await t.p.waitForTimeout(600); const d = await t.estado();
    ok(await t.sello() === "descarga" && d.inicio === "2026-10-05" && !d.salteadas, "Deshacer lo deja como estaba");
  }],
  ["después de pasar: Progreso y volver a abrir", {}, async (t, ok) => {
    await t.tocar(); await t.p.locator('[role="alertdialog"], .aviso-arriba').getByRole("button", { name: "Empezar el ciclo" }).click(); await t.p.waitForTimeout(500);
    await t.p.evaluate(() => { const q = JSON.parse(localStorage.getItem("gym_profiles_v2")); Object.values(q).forEach((x) => { x.lastSeenCycleNumber = 2; }); localStorage.setItem("gym_profiles_v2", JSON.stringify(q)); });
    await t.abrir("progreso"); const c = await t.p.locator(".escalera-ciclo").getAttribute("aria-label");
    ok(/Ciclo 2, semana 1 de 7/.test(c) && /1 sesión esta semana/.test(c), `los cajones, con lo de esta semana (${c})`); await t.foto("cajones");
    await t.p.evaluate(() => window.dispatchEvent(new CustomEvent("modusfit:ciclo", { detail: { numero: 1 } }))); await t.p.waitForTimeout(500);
    const r = t.p.locator('[aria-label="Resumen del ciclo 1"]'); ok(await r.count() && /5\/10 al 15\/11/.test(await r.innerText()), "el resumen del ciclo 1, con sus fechas de verdad");
    await t.abrir(); ok(await t.sello() === "entrenamiento", "sigue así al volver a abrir");
  }],
  ["en una semana de entrenamiento", { fecha: TERCERA }, async (t, ok) => {
    await t.tocar(); const x = (await t.dialogo().innerText()).replace(/\s+/g, " "); ok(/^¿Hacer la descarga esta semana\?/.test(x) && /90 % del peso/.test(x), `pregunta (${x})`); await t.foto("hacer");
    await t.p.locator('[role="alertdialog"], .aviso-arriba').getByRole("button", { name: "Hacer la descarga" }).click(); await t.p.waitForTimeout(700); const e = await t.estado();
    ok(await t.sello() === "descarga" && e.manual === 3 && e.inicio === "2026-10-05", "la hace sin correr el ciclo");
    await t.tocar(); ok(/¿Volver a entrenar esta semana\?/.test(await t.dialogo().innerText()), "volver también pregunta");
    await t.p.locator('[role="alertdialog"], .aviso-arriba').getByRole("button", { name: "Volver a entrenar" }).click(); await t.p.waitForTimeout(600); ok(await t.sello() === "entrenamiento", "y vuelve");
    await t.p.locator('[role="alertdialog"], .aviso-arriba').getByRole("button", { name: "Deshacer" }).click(); await t.p.waitForTimeout(600); ok(await t.sello() === "descarga", "Deshacer vuelve un paso");
  }],
  ["salteada con la versión anterior, en esa semana", { ajustes: { descargaSalteada: 1 } }, async (t, ok) => {
    const e = await t.estado(); ok(await t.sello() === "entrenamiento" && e.inicio === "2026-09-28" && e.vieja === null, `sigue en entrenamiento y pasa de ciclo (${JSON.stringify(e)})`);
    ok(/Empezaste el ciclo 2/.test(await t.aviso().innerText()), "lo dice, con Deshacer");
  }],
  ["marcada de antes con la versión anterior", { fecha: ULTIMA, ajustes: { descargaSalteada: 1 } }, async (t, ok) => {
    const e = await t.estado(); ok(e.vieja === 1 && e.inicio === "2026-10-05" && !(await t.aviso().count()), "espera a que llegue la semana, sin mover nada");
  }],
  ["con una sesión de descarga empezada", { sesion: true }, async (t, ok) => {
    await t.tocar(); await t.p.locator('[role="alertdialog"], .aviso-arriba').getByRole("button", { name: "Empezar el ciclo" }).click(); await t.p.waitForTimeout(600); ok((await t.estado()).sesion === false, "la sesión pasa a ser de entrenamiento");
    await t.p.locator('[role="alertdialog"], .aviso-arriba').getByRole("button", { name: "Deshacer" }).click(); await t.p.waitForTimeout(600); ok((await t.estado()).sesion === true, "y Deshacer la devuelve");
  }],
  ["Kettle, por el mismo camino", {}, async (t, ok) => {
    await t.p.route(/firestore\.googleapis\.com/, (r) => r.abort());
    await t.p.route("**/api/ia", (r) => { const pide = /volver a entrenar/.test(JSON.parse(r.request().postData() || "{}").history?.at(-1)?.parts?.[0]?.text || ""); const text = `Listo.\n###ACCION###{"type":"descarga_esta_semana","activar":${!pide}}###FIN###`; r.fulfill({ status: 200, headers: { "content-type": "application/x-ndjson" }, body: `${JSON.stringify({ t: "texto", v: text })}\n${JSON.stringify({ t: "fin", text, sources: [], modelo: "simulado" })}\n` }); });
    await t.abrir("entrenador_ia"); await t.p.locator("textarea").first().fill("quiero volver a entrenar normal"); await t.p.keyboard.press("Enter");
    const boton = t.p.getByRole("button", { name: "Empezar el ciclo", exact: true }).last(); await boton.waitFor(); ok(await t.p.getByText("Empezás el próximo ciclo: esta semana pasa a ser la 1.").count() > 0, "propone saltearla y dice qué pasa");
    await boton.click(); await t.p.waitForTimeout(700); const e = await t.estado(); ok(e.inicio === "2026-09-28" && e.salteadas?.[0]?.ciclo === 1, "empieza el ciclo 2");
    await t.p.locator(".aviso-arriba").getByRole("button", { name: "Deshacer" }).click(); await t.p.waitForTimeout(500); ok((await t.estado()).inicio === "2026-10-05", "y Deshacer también anda");
  }],
  ["320 px, claro y letra Muy grande", { ancho: 320, claro: true, letra: 1.3 }, async (t, ok) => {
    await t.tocar(); const c = await t.p.evaluate(() => { const d = document.querySelector('[role="alertdialog"]'), r = d.getBoundingClientRect(); return { entra: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, corta: [...d.querySelectorAll("h3,p,button")].some((x) => x.scrollWidth > x.clientWidth + 1), claro: getComputedStyle(d).backgroundColor }; });
    ok(c.entra && !c.corta, `entra sin cortarse (${JSON.stringify(c)})`); await t.foto("320-claro");
    await t.p.locator('[role="alertdialog"], .aviso-arriba').getByRole("button", { name: "Empezar el ciclo" }).click(); await t.p.waitForTimeout(600); await t.foto("320-aviso");
    ok(await t.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "sin salirse de costado");
  }],
];
await Promise.all([0, 1].map(async () => { while (casos.length) await caso(...casos.shift()); }));
console.log("errores:", errores.length ? errores : "ninguno", "· fallas:", mal);
await b.close(); await server.close(); process.exit(mal || errores.length ? 1 : 0);
