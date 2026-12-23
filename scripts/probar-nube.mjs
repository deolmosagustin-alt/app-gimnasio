#!/usr/bin/env node
/**
 * Los datos a salvo, en la app de verdad y con una nube de mentira
 * (scripts/nube-falsa.js: no toca Firestore): dos teléfonos con la misma
 * cuenta, sin señal, volver después de un rato, iniciar otro día con una
 * sesión en curso, eliminar el perfil y que lo borrado en uno no vuelva desde
 * el otro.
 *
 *   node scripts/probar-nube.mjs
 *
 * Necesita el perfil de muestra (npm run capturas -- --datos).
 */
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEMO = join(RAIZ, ".taste-skill", "demo-storage.json");
if (!existsSync(DEMO)) { console.error("Falta el perfil de muestra: npm run capturas -- --datos"); process.exit(1); }
mkdirSync(join(RAIZ, ".taste-skill", "pruebas"), { recursive: true });
const falsa = join(RAIZ, "scripts", "nube-falsa.js");
const server = await createServer({
  root: RAIZ, logLevel: "error", cacheDir: join(RAIZ, "node_modules", ".vite-nube"), server: { port: 0, strictPort: false },
  plugins: [{ name: "nube-falsa", enforce: "pre", resolveId: (id, de) => (/^firebase\/(firestore|auth)$/.test(id) && de && !de.includes("node_modules") ? falsa : null) }],
});
await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();
let fallas = 0;
const ok = (n, c, d = "") => { if (!c) fallas++; console.log(`${c ? "  ✓" : "  ✗"} ${n}${d ? ` (${d})` : ""}`); };
const errores = [];
const DATOS = JSON.parse(readFileSync(DEMO, "utf8"));
const [NOMBRE, MUESTRA] = Object.entries(JSON.parse(DATOS.gym_profiles_v2))[0];
const perfil = (cambios = {}) => ({ ...MUESTRA, activeSession: null, googleUid: "u1", settings: { ...MUESTRA.settings, novedadesVistas: "x" }, ...cambios });

const nuevaNube = () => {
  const docs = new Map(), pedidos = [];
  return {
    docs, pedidos,
    usuario: () => docs.get("users/u1"),
    escrituras: () => pedidos.filter((p) => p[1] === "users/u1" && p[0] !== "get").map((p) => p[0]),
    atender: (op, path, json) => {
      pedidos.push([op, path]);
      if (op === "get") return docs.has(path) ? JSON.stringify(docs.get(path)) : null;
      if (op === "set") docs.set(path, JSON.parse(json));
      if (op === "delete") docs.delete(path);
      return null;
    },
  };
};
async function telefono(nube, { p = perfil(), extra = {}, hora = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
  const page = await context.newPage();
  if (hora) await page.clock.install({ time: hora });
  page.on("pageerror", (e) => errores.push(e.message));
  await page.exposeFunction("__nube", nube.atender);
  await page.addInitScript((d) => { if (!localStorage.getItem("gym_profiles_v2")) Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v)); },
    { ...DATOS, gym_profiles_v2: JSON.stringify({ [NOMBRE]: p }), modusfit_guardado_en: new Date().toISOString(), ...extra });
  await page.goto(`${url}/?pestana=rutina`);
  await page.locator(".dia-hero").first().waitFor({ timeout: 40000 });
  // Según la fecha del perfil de muestra puede salir "Cerraste el ciclo": se cierra sola.
  await page.addLocatorHandler(page.locator(".modal-overlay").getByText(/^Cerraste el ciclo/), async () => { await page.locator(".modal-overlay").getByRole("button", { name: /cerrar/i }).first().click(); });
  return { page, context, local: () => page.evaluate((n) => JSON.parse(localStorage.getItem("gym_profiles_v2"))[n], NOMBRE) };
}
const hasta = async (f, ms = 15000) => { const fin = Date.now() + ms; while (Date.now() < fin) { try { if (await f()) return true; } catch { /* todavía no */ } await new Promise((r) => setTimeout(r, 200)); } return false; };
const fechas = (p, k) => (p?.logs?.[k] || []).map((e) => e.date);
const CLAVE = "prueba_banca_0";
const s = (date, kg = 80) => ({ date, kg, reps: 8 });

async function dosTelefonos() {
  const nube = nuevaNube();
  // Lo de B, subido con otra marca y una hora MENOR que la última de A.
  nube.docs.set("users/u1", { ...perfil({ logs: { ...MUESTRA.logs, [CLAVE]: [s("2026-12-05")] }, measurements: { ...MUESTRA.measurements, weight: [...(MUESTRA.measurements.weight || []), { date: "2026-12-19", value: 77 }] } }), _syncedAt: "2026-12-19T10:00:00.000Z" });
  const a = await telefono(nube, { p: perfil({ logs: { ...MUESTRA.logs, [CLAVE]: [s("2026-12-06")] } }), extra: { modusfit_subido_u1: JSON.stringify(["2027-01-01T00:00:00.000Z"]) } });
  ok("A sube la unión aunque su reloj esté adelantado", await hasta(() => fechas(nube.usuario(), CLAVE).join() === "2026-12-05,2026-12-06"), fechas(nube.usuario(), CLAVE).join());
  ok("la medida de B sigue en la nube", nube.usuario().measurements.weight.some((x) => x.value === 77));
  ok("y lo de B queda en el teléfono A", await hasta(async () => fechas(await a.local(), CLAVE).length === 2));
  // B sube otra vez con A en segundo plano; A vuelve a los 20 minutos.
  const u = nube.usuario();
  nube.docs.set("users/u1", { ...u, logs: { ...u.logs, [CLAVE]: [...u.logs[CLAVE], s("2026-12-20")] }, _syncedAt: "2026-12-20T10:00:00.000Z" });
  await a.page.evaluate(() => {
    const ver = (v) => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v }); document.dispatchEvent(new Event("visibilitychange")); };
    ver("hidden");
    const real = Date.now; Date.now = () => real.call(Date) + 20 * 60000;
    ver("visible");
  });
  await a.page.getByRole("button", { name: /Iniciar sesión/ }).first().click();
  await a.page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); document.dispatchEvent(new Event("visibilitychange")); });
  ok("al volver, A no pisa lo que B subió mientras tanto", await hasta(async () => fechas(await a.local(), CLAVE).length === 3 && fechas(nube.usuario(), CLAVE).length === 3), `${fechas(nube.usuario(), CLAVE).length} en la nube`);
  await a.context.close();
}

async function sinSenal() {
  const nube = nuevaNube();
  const a = await telefono(nube);
  await hasta(() => nube.escrituras().length > 0);
  const antes = nube.escrituras().length;
  await a.context.setOffline(true);
  await a.page.getByRole("button", { name: /Iniciar sesión/ }).first().click();
  await a.page.waitForTimeout(3200);
  await a.page.locator(".ejercicio").first().click();
  await a.page.getByRole("button", { name: /^Guardar serie|^Marcar|Guardar/ }).first().click();
  await a.page.waitForTimeout(5000);
  ok("sin señal no encola una subida a ciegas", nube.escrituras().length === antes);
  const hoy = await a.page.evaluate(() => new Date().toLocaleDateString("en-CA"));
  const conHoy = (p) => Object.values(p.logs).some((v) => Array.isArray(v) && v.some((e) => e.date === hoy));
  ok("la serie queda en el teléfono", conHoy(await a.local()));
  await a.context.setOffline(false);
  ok("al volver la señal, sube sola", await hasta(() => conHoy(nube.usuario())));
  // Iniciar otro día con esta sesión en curso.
  const antesSes = (await a.local()).trainingSessions.length, dia = (await a.local()).activeSession.dayKey;
  const solapas = a.page.locator(".selector-dias button");
  for (let i = 0; i < await solapas.count(); i++) {
    await solapas.nth(i).click(); await a.page.waitForTimeout(500);
    const b = a.page.getByRole("button", { name: /Iniciar sesión/ });
    if (await b.count()) { await b.first().click(); break; }
  }
  ok("iniciar otro día guarda la sesión anterior", await hasta(async () => { const p = await a.local(); return p.activeSession.dayKey !== dia && p.trainingSessions.length === antesSes + 1 && p.trainingSessions.some((x) => x.dayKey === dia && x.date === hoy); }));
  await a.context.close();
}

async function eliminar() {
  const nube = nuevaNube();
  const a = await telefono(nube);
  await hasta(() => nube.escrituras().length > 0);
  await a.page.evaluate(() => localStorage.setItem("prueba_sin_sesion", "1"));
  await a.page.goto(`${url}/?pestana=perfil`);
  const borrar = async () => {
    const abrir = a.page.getByRole("button", { name: /^Eliminar el perfil de/ });
    if (await abrir.count()) await abrir.click();
    await a.page.getByRole("button", { name: "Eliminar perfil", exact: true }).click();
  };
  await a.page.getByRole("button", { name: /^Eliminar el perfil de/ }).waitFor();
  await borrar();
  ok("sin sesión no borra nada y lo dice", await hasta(() => a.page.getByText(/primero volvé a entrar con Google/).count()) && !!nube.usuario() && !!(await a.local()));
  await a.page.evaluate(() => localStorage.removeItem("prueba_sin_sesion"));
  await borrar();
  ok("con sesión, borra la nube y el teléfono", await hasta(async () => !nube.usuario() && !(await a.local())));
  await a.page.waitForTimeout(5000);
  ok("y ninguna subida pendiente lo revive", !nube.usuario() && ![...nube.docs.keys()].some((k) => k.startsWith("users/u1/")), [...nube.docs.keys()].join());
  await a.page.goto(`${url}/?pestana=rutina`); await a.page.waitForTimeout(2500);
  ok("al abrir de nuevo no reaparece del respaldo", !(await a.local()));
  await a.context.close();
}

async function lleno() {
  const nube = nuevaNube();
  const charlas = Array.from({ length: 45 }, (_, i) => ({ id: `c${i}`, title: `c${i}`, updatedAt: new Date(1.79e12 + i * 1e6).toISOString(), messages: [{ role: "assistant", text: "x".repeat(20000) }] }));
  const a = await telefono(nube, { p: perfil({ aiConversations: charlas, activeAiConversationId: "c44" }) });
  await a.page.evaluate(() => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === "gym_profiles_v2" && v.length > 750000) { const e = new Error("lleno"); e.name = "QuotaExceededError"; throw e; } return orig.call(this, k, v); };
  });
  await a.page.getByRole("button", { name: /Iniciar sesión/ }).first().click();
  ok("sin lugar, guarda igual sacando las charlas viejas de Kettle", await hasta(async () => { const p = await a.local(); return !!p.activeSession && p.aiConversations.length === 30; }));
  ok("y no avisa de más", (await a.page.getByText("El teléfono no tiene más lugar").count()) === 0);
  await a.context.close();
}

// 23/12: lo que se borra en un teléfono no vuelve desde el otro.
async function loBorrado() {
  const nube = nuevaNube();
  const hoyA = new Date(Date.now() - 86400000 * 3).toISOString().slice(0, 10);
  const p = perfil({
    logs: { ...MUESTRA.logs, [CLAVE]: [s(hoyA, 91)] },
    routines: { ...MUESTRA.routines, vieja_1: { ...Object.values(MUESTRA.routines)[0], name: "La vieja", source: "custom" } },
  });
  const a = await telefono(nube, { p });
  await hasta(() => !!nube.usuario());
  const b = await telefono(nube, { p });
  await b.page.waitForTimeout(1500);
  const ir = async (t, pestana) => { await t.page.goto(`${url}/?pestana=${pestana}`); await t.page.waitForTimeout(2500); };
  // B abre de nuevo: lee la nube y une.
  const reabrir = (t) => ir(t, "rutina");

  // A borra un día entero y una rutina, a mano.
  await ir(a, "progreso");
  await a.page.getByRole("button", { name: "Borrar un día" }).click();
  await a.page.getByRole("tab", { name: "Lista" }).click();
  await a.page.locator(".indice-fila").first().click();
  await a.page.getByRole("button", { name: "Borrar este día" }).click();
  const antes = await a.local();
  await a.page.getByRole("button", { name: "Sí, borrar" }).click();
  await a.page.waitForTimeout(600);
  const queda = await a.local();
  const cuantas = (x) => Object.values(x.logs).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0);
  const borrado = Object.values(antes.logs).flat().map((e) => e?.date).filter((d) => d && !Object.values(queda.logs).flat().some((e) => e?.date === d))[0];
  ok("A borra un día", !!borrado && cuantas(queda) < cuantas(antes), `${borrado}: ${cuantas(antes) - cuantas(queda)} series`);
  await ir(a, "rutinas");
  await a.page.getByRole("button", { name: "Más opciones de La vieja" }).click();
  await a.page.getByRole("menuitem", { name: "Eliminar", exact: true }).click();
  await a.page.getByRole("menuitem", { name: "Tocá de nuevo para eliminar" }).click();
  ok("lo sube", await hasta(() => !nube.usuario().routines.vieja_1 && cuantas(nube.usuario()) === cuantas(queda)));
  const pesa = JSON.stringify(nube.usuario().bajas || {}).length;
  ok("con el registro de lo borrado, que ocupa poco", pesa > 10 && pesa < 3000, `${pesa} bytes`);

  await reabrir(b);
  const sinEso = (x) => !x.routines.vieja_1 && cuantas(x) === cuantas(queda) && !(x.trainingSessions || []).some((y) => y.date === borrado);
  ok("en B también se va", await hasta(async () => sinEso(await b.local())));
  await b.page.waitForTimeout(5000);
  ok("y B no lo vuelve a subir", sinEso(nube.usuario()));

  // A resetea todo.
  await ir(a, "progreso");
  await a.page.getByRole("button", { name: "Resetear todo" }).click();
  await a.page.getByRole("button", { name: "Sí, borrar" }).click();
  ok("A resetea todo y lo sube", await hasta(() => cuantas(nube.usuario()) === 0 && nube.usuario().trainingSessions.length === 0));
  await reabrir(b);
  ok("B lo respeta", await hasta(async () => { const x = await b.local(); return cuantas(x) === 0 && x.trainingSessions.length === 0; }));
  await b.page.waitForTimeout(5000);
  ok("y no lo revive en la nube", cuantas(nube.usuario()) === 0);
  await b.page.getByRole("button", { name: /Iniciar sesión/ }).first().click();
  await b.page.waitForTimeout(3200);
  await b.page.locator(".ejercicio").first().click();
  const campos = b.page.locator(".foco-visor input:visible");
  if (!(await campos.count())) await b.page.locator(".ejercicio").first().click();
  await campos.first().waitFor();
  await campos.nth(1).fill("40"); await campos.first().fill("8");
  // Una persona no toca Guardar a milisegundos de escribir: sin esto, a veces sale "Completá reps y kg".
  await b.page.waitForTimeout(400);
  await b.page.getByRole("button", { name: /^Guardar serie|^Marcar|Guardar/ }).locator("visible=true").first().click();
  ok("lo que B anota después llega a la nube", await hasta(() => cuantas(nube.usuario()) === 1));
  await reabrir(a);
  ok("y a A", await hasta(async () => cuantas(await a.local()) === 1));
  await a.context.close(); await b.context.close();
}

for (const r of await Promise.allSettled([loBorrado(), dosTelefonos(), sinSenal(), eliminar(), lleno()])) if (r.status === "rejected") ok("el recorrido termina", false, String(r.reason?.message || r.reason).slice(0, 500));
ok("sin errores de la página", errores.length === 0, errores.slice(0, 3).join(" | "));
await browser.close(); await server.close();
process.exit(fallas ? 1 : 0);
