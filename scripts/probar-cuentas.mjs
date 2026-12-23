#!/usr/bin/env node
/**
 * De quién es cada cuenta, en la app de verdad y con una nube de mentira
 * (scripts/nube-falsa.js: ni Firestore ni Google de verdad): eliminar el perfil
 * confirmando con Google, vincular y entrar en un teléfono de varias personas,
 * volver a entrar, y contestar una rutina del entrenador.
 *
 *   node scripts/probar-cuentas.mjs [ancho] [claro] [letra] [recorridos]
 *
 * Necesita el perfil de muestra (npm run capturas -- --datos). Fotos en
 * .taste-skill/pruebas/cuentas-*.png.
 */
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEMO = join(RAIZ, ".taste-skill", "demo-storage.json");
if (!existsSync(DEMO)) { console.error("Falta el perfil de muestra: npm run capturas -- --datos"); process.exit(1); }
const args = process.argv.slice(2);
const ANCHO = Number(args.find((a) => /^\d{3,}$/.test(a))) || 390, CLARO = args.includes("claro"), LETRA = Number(args.find((a) => /^\d\.\d+$/.test(a))) || null;
const FOTOS = join(RAIZ, ".taste-skill", "pruebas"); mkdirSync(FOTOS, { recursive: true });
const falsa = join(RAIZ, "scripts", "nube-falsa.js");
const server = await createServer({
  root: RAIZ, logLevel: "error", cacheDir: join(RAIZ, "node_modules", ".vite-nube"), server: { port: 0, strictPort: false },
  plugins: [{ name: "nube-falsa", enforce: "pre", resolveId: (id, de) => (/^firebase\/(firestore|auth)$/.test(id) && de && !de.includes("node_modules") ? falsa : null) }],
});
await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();
let fallas = 0;
const ok = (n, c, d = "") => { if (!c) fallas++; console.log(`${c ? "  ✓" : "  ✗"} ${n}${!c && d ? ` (${d})` : ""}`); };
const errores = [];
const DATOS = JSON.parse(readFileSync(DEMO, "utf8"));
const MUESTRA = Object.values(JSON.parse(DATOS.gym_profiles_v2))[0];
const ajustes = { ...MUESTRA.settings, novedadesVistas: "x", ...(CLARO ? { theme: "light" } : {}), ...(LETRA ? { textScale: LETRA } : {}) };
const s = (date, kg = 80) => ({ date, kg, reps: 8 });
const perfil = (cambios = {}) => ({ ...MUESTRA, activeSession: null, googleUid: undefined, email: null, pin: null, trainingSessions: [], logs: {}, measurements: {}, settings: ajustes, ...cambios });
const deBeto = perfil({ deviceId: "otro", logs: { beto_0: [s("2026-12-02")] } });
const deAna = perfil({ googleUid: "ana", email: "ana@ejemplo.test", logs: { ana_0: [s("2026-12-05")] } });
const enNube = (p, name) => ({ ...JSON.parse(JSON.stringify(p)), name, _syncedAt: "2026-12-20T10:00:00.000Z" });

const nuevaNube = (inicial = {}) => {
  const docs = new Map(Object.entries(inicial)), pedidos = [];
  const nube = {
    docs, pedidos, negar: null,
    cambios: () => pedidos.filter(([op]) => /set|update|delete|borrada/.test(op)).map((p) => p.join(" ")),
    atender: (op, path, json) => {
      pedidos.push([op, path]);
      if (nube.negar?.(op, path)) return "NEGADO";
      if (op === "get") return docs.has(path) ? JSON.stringify(docs.get(path)) : null;
      if (op === "list") return JSON.stringify([...docs].filter(([k]) => k.startsWith(`${path}/`) && !k.slice(path.length + 1).includes("/")));
      if (op === "set") docs.set(path, JSON.parse(json));
      if (op === "update") docs.set(path, { ...docs.get(path), ...JSON.parse(json) });
      if (op === "delete") docs.delete(path);
      return null;
    },
  };
  return nube;
};
async function telefono(nube, perfiles, { activo = null, pestana = "rutina", ls = {}, persona = false } = {}) {
  const context = await browser.newContext({ viewport: { width: ANCHO, height: 844 }, isMobile: true, hasTouch: true, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
  const page = await context.newPage();
  page.on("pageerror", (e) => errores.push(e.message));
  await page.exposeFunction("__nubeCruda", nube.atender);
  await page.addInitScript(([d, activo, persona]) => {
    window.__nube = async (...a) => { const r = await window.__nubeCruda(...a); if (r === "NEGADO") throw Object.assign(new Error("Missing or insufficient permissions."), { code: "permission-denied" }); return r; };
    if (persona) Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
    if (localStorage.getItem("gym_profiles_v2")) return;
    Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v));
    Object.keys(localStorage).filter((k) => localStorage.getItem(k) === d.__activoViejo).forEach((k) => (activo ? localStorage.setItem(k, activo) : localStorage.removeItem(k)));
    localStorage.removeItem("modusfit_demo_social");
  }, [{ ...DATOS, __activoViejo: Object.keys(JSON.parse(DATOS.gym_profiles_v2))[0], gym_profiles_v2: JSON.stringify(perfiles), modusfit_guardado_en: new Date().toISOString(), ...ls }, activo, persona]);
  await page.goto(`${url}/?pestana=${pestana}`);
  const t = {
    page, context,
    locales: () => page.evaluate(() => JSON.parse(localStorage.getItem("gym_profiles_v2"))),
    elige: (v) => page.evaluate((x) => localStorage.setItem("prueba_elige", x), v),
    foto: async (n) => { await page.waitForTimeout(500); await page.screenshot({ path: join(FOTOS, `cuentas-${n}-${ANCHO}${CLARO ? "-claro" : ""}.png`) }); },
    boton: (n) => page.getByRole("button", { name: n }),
    // Nada se sale por el costado.
    entra: async (sel) => { const r = await page.locator(sel).first().boundingBox(); return !!r && r.x >= 0 && r.x + r.width <= ANCHO + 1 && r.y >= 0 && r.y + r.height <= 845; },
  };
  return t;
}
const hasta = async (f, ms = 15000) => { const fin = Date.now() + ms; while (Date.now() < fin) { try { if (await f()) return true; } catch { /* todavía no */ } await new Promise((r) => setTimeout(r, 150)); } return false; };
const claves = (p) => Object.keys(p?.logs || {}).sort().join();

async function eliminar() {
  const nube = nuevaNube({ "users/ana": enNube(deAna, "Ana") });
  const t = await telefono(nube, { Ana: deAna }, { activo: "Ana", pestana: "perfil", ls: { prueba_uid: "ana" } });
  await t.boton(/^Eliminar el perfil de/).click();
  const tocar = () => t.boton(/^Eliminar perfil$/).click();
  ok("eliminar: avisa que Google va a pedir confirmar", await t.page.getByText(/Google te pide confirmar/).count() === 1);
  await t.elige("cancela"); await tocar();
  ok("eliminar: si cancelás, no borra nada y lo dice", await hasta(() => t.page.getByText(/Sin confirmar con Google no se borra nada/).count()) && nube.docs.has("users/ana") && !!(await t.locales()).Ana);
  await t.page.getByText(/Sin confirmar con Google/).scrollIntoViewIfNeeded(); await t.foto("eliminar");
  await t.elige("otra"); await tocar();
  ok("eliminar: con otra cuenta tampoco", await hasta(() => t.page.getByText(/Esa es otra cuenta/).count()) && nube.docs.has("users/ana") && !!(await t.locales()).Ana);
  ok("eliminar: ni un borrado salió todavía", !nube.cambios().some((c) => /delete|borrada/.test(c)), nube.cambios().join());
  await t.elige("ana"); await t.page.evaluate(() => localStorage.setItem("prueba_falla_borrar", "1")); await tocar();
  ok("eliminar: si la cuenta no se pudo cerrar, no dice que terminó", await hasta(() => t.page.getByText(/falta cerrar tu cuenta/).count()) && !!(await t.locales()).Ana);
  await t.page.waitForTimeout(5000);
  ok("eliminar: y lo borrado de la nube no vuelve a subir", !nube.docs.has("users/ana"));
  await t.page.evaluate(() => localStorage.removeItem("prueba_falla_borrar")); await tocar();
  ok("eliminar: tocar de nuevo termina", await hasta(async () => !(await t.locales()).Ana && nube.cambios().includes("cuenta-borrada auth/ana")));
  await t.context.close();
}

async function vincular() {
  const nube = nuevaNube({ "users/ana": enNube(deAna, "Ana"), "users/caro": enNube(perfil({ logs: { caro_0: [s("2026-12-07"), s("2026-12-09")] } }), "Carolina") });
  const antes = JSON.stringify([...nube.docs]);
  const t = await telefono(nube, { Ana: { ...deAna, archived: true }, Beto: deBeto }, { activo: "Beto", pestana: "perfil", ls: { prueba_sin_sesion: "1" } });
  const tocar = () => t.boton(/^Vincular con Google/).click();
  await t.elige("ana"); await tocar();
  ok("vincular: rechaza la cuenta de otro perfil del teléfono", await hasta(() => t.page.getByText(/ya es del perfil Ana/).count()) && !(await t.locales()).Beto.googleUid);
  await t.page.getByText(/ya es del perfil Ana/).scrollIntoViewIfNeeded(); await t.foto("vincular-rechazo");
  await t.elige("caro"); await tocar();
  ok("vincular: con historial en la nube, pregunta de quién es", await hasta(() => t.page.getByRole("alertdialog").getByText(/Carolina/).count()) && await t.page.getByText(/2 días entrenados, el último el .*9 de diciembre/).count() === 1);
  await t.foto("vincular-pregunta");
  ok("vincular: la pregunta entra en la pantalla", await t.entra(".confirmar-sello"));
  await t.boton(/^No, usar otra cuenta/).click();
  await t.page.waitForTimeout(4600);
  ok("vincular: con No, nadie cambió ni se subió nada", JSON.stringify([...nube.docs]) === antes && !(await t.locales()).Beto.googleUid && claves((await t.locales()).Beto) === "beto_0");
  await tocar(); await t.boton(/^Sí, juntarlos/).click();
  ok("vincular: con Sí, se juntan", await hasta(async () => claves(nube.docs.get("users/caro")) === "beto_0,caro_0" && claves((await t.locales()).Beto) === "beto_0,caro_0"));
  ok("vincular: la nube de Ana sigue igual", claves(nube.docs.get("users/ana")) === "ana_0");
  await t.context.close();
  // Una cuenta nueva se vincula sin preguntas.
  const vacia = nuevaNube();
  const n = await telefono(vacia, { Beto: deBeto }, { activo: "Beto", pestana: "perfil", ls: { prueba_sin_sesion: "1", prueba_elige: "beto" } });
  await n.boton(/^Vincular con Google/).click();
  ok("vincular: una cuenta sin nada en la nube, sin pasos de más", await hasta(async () => claves(vacia.docs.get("users/beto")) === "beto_0") && await n.page.getByRole("alertdialog").count() === 0);
  await n.context.close();
}

async function entrar() {
  const conPin = { ...deBeto, pin: "1234" };
  const abrir = (nube, perfiles, elige) => telefono(nube, perfiles, { ls: { prueba_sin_sesion: "1", prueba_elige: elige } });
  const google = (t) => t.boton("Continuar con Google").click();
  // No es suyo: uno nuevo, y el de Beto intacto.
  let nube = nuevaNube(), t = await abrir(nube, { Beto: conPin }, "caro");
  await google(t);
  ok("entrar: pregunta si el perfil sin Google es tuyo", await hasta(() => t.page.getByText("¿El perfil Beto es tuyo?").count()) && nube.cambios().length === 0);
  await t.foto("entrar-pregunta");
  ok("entrar: la pregunta entra en la pantalla", await t.entra(".confirmar-sello"));
  await t.boton("No, crear otro").click();
  ok("entrar: con No, crea otro y no sube el historial ajeno", await hasta(async () => (await t.locales())["Cuenta caro"]?.googleUid === "caro" && nube.docs.has("users/caro")) && !(await t.locales()).Beto.googleUid && claves(nube.docs.get("users/caro")) === "");
  await t.context.close();
  // Es suyo: pide el PIN.
  nube = nuevaNube(); t = await abrir(nube, { Beto: conPin }, "caro");
  await google(t); await t.boton("Sí, es mío").click();
  const pin = async (n) => { for (const d of n) await t.page.getByRole("alertdialog").getByRole("button", { name: d, exact: true }).click(); };
  await pin("9999");
  ok("entrar: con otro PIN no pasa", await hasta(() => t.page.getByText("PIN incorrecto.").count()) && nube.cambios().length === 0);
  await t.foto("entrar-pin");
  ok("entrar: el PIN entra en la pantalla", await t.entra(".confirmar-sello"));
  await t.page.waitForTimeout(1700); await pin("1234");
  ok("entrar: con el PIN, el perfil queda con su cuenta", await hasta(async () => (await t.locales()).Beto.googleUid === "caro" && claves(nube.docs.get("users/caro")) === "beto_0") && Object.keys(await t.locales()).length === 1);
  await t.context.close();
  // Cerrar la pregunta no toca nada y suelta la cuenta.
  nube = nuevaNube(); t = await abrir(nube, { Beto: deBeto }, "caro");
  await google(t); await t.page.getByRole("alertdialog").waitFor(); await t.page.keyboard.press("Escape");
  ok("entrar: cerrar la pregunta no toca nada", await hasta(async () => await t.page.getByRole("alertdialog").count() === 0 && await t.page.evaluate(() => localStorage.getItem("prueba_sin_sesion"))) && nube.cambios().length === 0 && !(await t.locales()).Beto.googleUid);
  await t.context.close();
  // La cuenta de siempre: directo.
  nube = nuevaNube({ "users/ana": enNube(deAna, "Ana") }); t = await abrir(nube, { Ana: { ...deAna, deviceId: "x" }, Beto: deBeto }, "ana");
  await google(t);
  ok("entrar: con tu cuenta de siempre, directo", await hasta(() => t.page.locator(".dia-hero").count()) && await t.page.getByRole("alertdialog").count() === 0 && Object.keys(await t.locales()).length === 2);
  await t.context.close();
}

async function volver() {
  const nube = nuevaNube({ "users/ana": enNube(deAna, "Ana") });
  const t = await telefono(nube, { Ana: deAna, Beto: deBeto }, { activo: "Ana", persona: true, ls: { prueba_uid: "ana", prueba_sin_sesion: "1", prueba_elige: "ana", ...Object.fromEntries(["rutina", "progreso", "social", "rutinas"].map((x) => [`modusfit_recorrido_${x}`, "1"])) } });
  await t.boton("Volver a entrar").waitFor({ timeout: 25000 });
  await t.boton("Volver a entrar").evaluate((b) => b.click());
  ok("volver a entrar: un toque, sin preguntas", await hasta(async () => await t.boton("Volver a entrar").count() === 0 && nube.cambios().includes("set users/ana")) && await t.page.getByText(/es tuyo\?/).count() === 0);
  await t.context.close();
}

async function propuesta() {
  const rutina = Object.values(MUESTRA.routines || {}).find((r) => r?.days);
  const nube = nuevaNube({
    "users/ana": enNube(deAna, "Ana"),
    "trainerLinks/profe_ana": { trainerUid: "profe", studentUid: "ana", status: "accepted", requestedBy: "profe" },
    "users/profe/public/basic": { name: "Profe Luis" },
    "routineProposals/p1": { trainerUid: "profe", studentUid: "ana", proposedRoutine: { ...rutina, name: "La del profe" }, progressionPlan: null, note: "", status: "pending", createdAt: "2026-12-20" },
  });
  const t = await telefono(nube, { Ana: { ...deAna, settings: { ...deAna.settings, terminosSocial: { v: 1, en: "2026-12-20T10:00:00.000Z" } } } }, { activo: "Ana", pestana: "social", ls: { prueba_uid: "ana" } });
  await t.page.locator(".pestanas-internas").getByText("Entrenador").first().click({ timeout: 25000 }).catch(async (e) => { await t.foto("propuesta-falla"); throw e; });
  await t.page.getByText(/te propuso una rutina/).click();
  nube.negar = (op, path) => op === "update" && path.startsWith("routineProposals/");
  await t.boton("Rechazar").click();
  ok("propuesta: si no se puede responder, lo dice", await hasta(() => t.page.getByText(/te la mande de nuevo/).count()));
  ok("propuesta: y los botones siguen andando", await t.boton("Aceptar y activar").isEnabled() && await t.boton("Rechazar").isEnabled());
  await t.page.getByText(/te la mande de nuevo/).scrollIntoViewIfNeeded(); await t.foto("propuesta");
  await t.boton("Aceptar y activar").click(); await t.page.waitForTimeout(800);
  ok("propuesta: sin respuesta guardada no se activa nada", (await t.locales()).Ana.activeRoutineId === deAna.activeRoutineId);
  await t.context.setOffline(true); await t.boton("Rechazar").click();
  ok("propuesta: sin señal, dice eso y no queda colgada", await hasta(() => t.page.getByText(/Probá con señal/).count(), 4000) && await t.boton("Rechazar").isEnabled());
  await t.context.setOffline(false); nube.negar = null;
  await t.boton("Aceptar y activar").click();
  ok("propuesta: aceptar la activa", await hasta(async () => { const p = (await t.locales()).Ana; return nube.docs.get("routineProposals/p1").status === "accepted" && p.routines[p.activeRoutineId]?.name === "La del profe"; }));
  await t.context.close();
}

// Todos a la vez en un solo navegador; o los que se nombren: probar-cuentas.mjs entrar propuesta
const TODOS = { eliminar, vincular, entrar, volver, propuesta }, elegidos = Object.keys(TODOS).filter((n) => args.includes(n));
await Promise.all((elegidos.length ? elegidos : Object.keys(TODOS)).map((n) => TODOS[n]().catch((e) => ok(`el recorrido "${n}" termina`, false, String(e?.message || e).slice(0, 500)))));
ok("sin errores de la página", errores.length === 0, errores.slice(0, 3).join(" | "));
await browser.close(); await server.close();
console.log(fallas ? `\n${fallas} fallas` : "\nTodo bien");
process.exit(fallas ? 1 : 0);
