#!/usr/bin/env node
/**
 * La privacidad de Social de punta a punta, con la nube falsa y el Social de
 * muestra (no toca Firestore): qué queda publicado al tocar cada interruptor,
 * el perfil privado y volver, sin señal, y cómo se ve quien no comparte algo.
 *
 *   node scripts/probar-privacidad.mjs [ancho] [claro] [letra]
 *
 * Necesita el perfil de muestra. Capturas en .taste-skill/pruebas/privacidad-*.
 */
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const ancho = Number(process.argv[2]) || 390, claro = process.argv.includes("claro"), letra = process.argv.find((x) => /^1\.\d+$/.test(x)) || null;
const sufijo = `${ancho}${claro ? "-claro" : ""}${letra ? "-letra" : ""}`;
const SALIDA = join(RAIZ, ".taste-skill", "pruebas");
mkdirSync(SALIDA, { recursive: true });
const falsa = join(RAIZ, "scripts", "nube-falsa.js");
const server = await createServer({
  root: RAIZ, logLevel: "error", cacheDir: join(RAIZ, "node_modules", ".vite-nube"), server: { port: 0 },
  plugins: [{ name: "nube-falsa", enforce: "pre", resolveId: (id, de) => (/^firebase\/(firestore|auth)$/.test(id) && de && !de.includes("node_modules") ? falsa : null) }],
});
await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();
let fallas = 0;
const ok = (n, c, d = "") => { if (!c) fallas++; console.log(`${c ? "  ✓" : "  ✗"} ${n}${d ? ` (${d})` : ""}`); };
const errores = [];
const DATOS = JSON.parse(readFileSync(join(RAIZ, ".taste-skill", "demo-storage.json"), "utf8"));
const [NOMBRE, MUESTRA] = Object.entries(JSON.parse(DATOS.gym_profiles_v2))[0];
// La muestra es de octubre: sin esto sale el cartel de fin de ciclo o el resumen del mes y tapa todo.
Object.assign(MUESTRA, { lastSeenCycleNumber: 999, lastSeenMonthRecap: "2099-01", lastSeenYearRecap: "2099" }); MUESTRA.settings = { ...MUESTRA.settings, tuAnioVisto: 2099, novedadVista: 9999 };
const docs = new Map();
let demora = 0; // lo que tarda en subir el perfil entero
const context = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
const page = await context.newPage();
page.on("pageerror", (e) => errores.push(e.message));
page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load|ERR_INTERNET/.test(m.text())) errores.push(m.text().slice(0, 300)); });
await page.exposeFunction("__nube", async (op, path, json) => {
  if (op === "set" && path === "users/u1" && demora) await new Promise((r) => setTimeout(r, demora));
  if (op === "get") return docs.has(path) ? JSON.stringify(docs.get(path)) : null;
  if (op === "set") docs.set(path, JSON.parse(json)); if (op === "delete") docs.delete(path);
  return null;
});
const viejo = { ...MUESTRA, activeSession: null, googleUid: "u1", name: "Nico Paz", username: "nico_4821", measurements: { ...MUESTRA.measurements, waist: [{ date: "2026-12-01", value: 81 }] }, settings: { ...MUESTRA.settings, bodyWeightKg: 78, novedadesVistas: "x", ...(claro ? { theme: "light" } : {}), ...(letra ? { textScale: Number(letra) } : {}) } };
await page.addInitScript((d) => { if (!localStorage.getItem("gym_profiles_v2")) Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v)); }, {
  ...DATOS, modusfit_demo_social: "1", gym_profiles_v2: JSON.stringify({ [NOMBRE]: viejo }), modusfit_guardado_en: new Date().toISOString(),
  modusfit_demo_privacidad: JSON.stringify({ "demo-valen": { compartirEntrenos: false }, "demo-joaquin": { compartirMarcas: false, compartirRutina: false }, "demo-tomas": { perfilPrivado: true } }),
});
const hasta = async (f, ms = 3000) => { const fin = Date.now() + ms; while (Date.now() < fin) { try { if (await f()) return true; } catch { /* todavía no */ } await new Promise((r) => setTimeout(r, 100)); } return false; };
const foto = (n) => page.screenshot({ path: join(SALIDA, `privacidad-${n}-${sufijo}.png`) });
const full = () => docs.get("users/u1/public/full"), basic = () => docs.get("users/u1/public/basic");
const desborde = async (n) => ok(`${n}: nada se sale de ancho`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && [...document.querySelectorAll(".privacidad *, .no-comparte *, .privacidad-fila *, .quienes-no")].every((e) => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display === "inline")));

await page.goto(`${url}/?pestana=social`);
const fila = page.locator(".privacidad-fila");
await page.locator(".casillero-chico").first().waitFor({ timeout: 40000 });
ok("Privacidad no está suelta en Social", !(await fila.count()));
await page.locator(".casillero-chico").first().click(); await fila.waitFor();
ok("adentro de tu casillero, Privacidad está a la vista y dice que se ve todo", /Tus amigos ven todo/.test(await fila.innerText()));
ok("de fábrica se publica todo", await hasta(() => full()?.trainingSessions.length > 0 && Object.keys(full().logs).length > 3 && full().measurements.waist && full().activeRoutineSnapshot && docs.has("buscador/u1"), 15000));
await page.waitForTimeout(1500);
await foto("social"); await desborde("Social");
await fila.click();
const fila2 = (n) => page.locator(".privacidad .interruptor-fila", { hasText: n });
await page.locator(".privacidad").waitFor(); await page.waitForTimeout(400);
await foto("pantalla"); await desborde("la pantalla");
ok("la ventana sigue el tema", await page.locator(".privacidad").evaluate((e) => { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = getComputedStyle(e).backgroundColor; c.fillRect(0, 0, 1, 1); return c.getImageData(0, 0, 1, 1).data[0]; }).then((r) => (claro ? r > 200 : r < 80)));
ok("cada interruptor mide 44 px o más", await page.locator(".privacidad .interruptor-fila").evaluateAll((l) => l.length === 5 && l.every((e) => e.getBoundingClientRect().height >= 44)));
const casos = [
  ["Cuándo entrenás", () => !full().trainingSessions.length && !full().enCurso && !full().updatedAt && !basic().updatedAt && !/2026-/.test(JSON.stringify(full().logs)) && Object.keys(full().logs).length > 3],
  ["Tus marcas", () => !Object.keys(full().logs).length && !full().sex && !/plannedProgression|"kg"/.test(JSON.stringify(full())) && full().trainingSessions.length > 0],
  ["Tus medidas", () => !Object.keys(full().measurements).length && full().settings.bodyWeightKg === 0 && Object.keys(full().logs).length > 3],
  ["Tu rutina", () => !full().activeRoutineSnapshot && !/dayExerciseIds|"dayKey"|"dia"/.test(JSON.stringify(full())) && full().trainingSessions.length > 0],
];
for (const [n, listo] of casos) {
  await fila2(n).click();
  ok(`"${n}" apagado sale de lo público en el momento`, await hasta(listo));
  await fila2(n).click();
  ok(`"${n}" prendido vuelve`, await hasta(() => !listo()));
}
// Una subida que ya había salido (la del perfil, lenta) no vuelve a publicar lo que ocultás.
demora = 2500;
await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); });
await fila2("Tus medidas").click(); await fila2("Tus medidas").click(); await page.waitForTimeout(4300); // sale la subida
await fila2("Perfil privado").click();
await page.waitForTimeout(3500); demora = 0;
ok("una subida en curso no deshace el perfil privado", !full().trainingSessions.length && !Object.keys(full().logs).length && !docs.has("buscador/u1"));
await page.waitForTimeout(4500);
ok("y sigue así después de la siguiente", !full().trainingSessions.length && docs.get("users/u1").settings.perfilPrivado === true);
await page.evaluate(() => { delete document.visibilityState; });
await fila2("Perfil privado").click(); await hasta(() => full().trainingSessions.length > 0);
await fila2("Tus medidas").click(); await hasta(casos[2][1]);
await fila2("Perfil privado").click();
ok("perfil privado: no queda nada publicado", await hasta(() => !full().trainingSessions.length && !Object.keys(full().logs).length && !full().activeRoutineSnapshot && !full().sex && !full().updatedAt));
ok("ni aparece en el buscador, y siguen nombre, foto y rango", await hasta(() => !docs.has("buscador/u1") && basic().name && basic().topRank));
await page.waitForTimeout(400); await foto("privado"); await desborde("privado");
await fila2("Perfil privado").click();
ok("al volver, queda lo que tenías elegido (medidas ocultas)", await hasta(() => docs.has("buscador/u1") && full().trainingSessions.length > 0 && !Object.keys(full().measurements).length));
await context.setOffline(true);
await fila2("Tus marcas").click();
ok("sin señal lo dice", await hasta(() => page.getByText("se aplica cuando vuelva la señal").count()));
await context.setOffline(false);
ok("y se aplica solo al volver", await hasta(() => !Object.keys(full().logs).length && page.getByText("se aplica cuando vuelva la señal").count().then((c) => !c)));
await fila2("Tus marcas").click(); await hasta(() => Object.keys(full().logs).length > 3);
await page.getByRole("button", { name: "Listo" }).click();
ok("la fila dice qué está oculto", /Tus medidas: oculto/.test(await fila.innerText()));
await page.locator(".volver").click(); await page.locator(".pestanas-internas").first().waitFor(); await page.waitForTimeout(600);

// Los que no comparten algo: Valen, cuándo entrena; Joaquín, marcas y rutina; Tomás, privado.
const cuerpo = async () => (await page.locator('.pestana-guardada[data-pestana="social"]').innerText()).replace(/\s+/g, " ");
ok("la semana dice quién no lo comparte", /Valen y Tomás no comparten cuándo entrenan/.test(await cuerpo()));
ok("la planilla no inventa series de quien no las comparte", !/Joaquín Ríos (null|0 series|, )/.test(await cuerpo()) && !/null|undefined|NaN/.test(await cuerpo()));
await page.locator(".pestanas-internas button", { hasText: "Ranking" }).click(); await page.waitForTimeout(500);
await page.getByRole("tab", { name: "Racha" }).click(); await page.waitForTimeout(500);
ok("la racha: sin ceros de quien no la comparte", /no comparten cuándo entrenan/.test(await cuerpo()) && !/Tomás Ferreyra/.test(await cuerpo()));
await page.locator(".quienes-no").last().scrollIntoViewIfNeeded(); await foto("racha");
await page.getByRole("tab", { name: "Récords" }).click(); await page.waitForTimeout(500);
ok("los récords: dice quién no comparte sus marcas", /Joaquín y Tomás no comparten sus marcas/.test(await cuerpo()));
const abrir = async (n) => {
  await page.goto(`${url}/?pestana=social`); await page.locator(".casillero-chico").first().waitFor();
  await page.locator(".pestanas-internas button", { hasText: "Amigos" }).click(); await page.waitForTimeout(700);
  await page.locator(".amigo-cuerpo", { hasText: n }).first().click(); await page.locator(".casillero").waitFor(); await page.waitForTimeout(1600);
};
await abrir("Valen");
let t = await cuerpo();
ok("Valen: sus marcas sí, sus sesiones no", /Cuándo entrena No lo comparte/.test(t) && /Rango por músculo/.test(t) && !/sesiones en total|días seguidos|Historial|hace \d+ (días|años)|2000/.test(t));
await page.locator(".no-comparte").scrollIntoViewIfNeeded(); await foto("amigo-sin-entrenos"); await desborde("Valen");
await page.getByRole("tab", { name: "Mano a mano" }).click(); await page.waitForTimeout(900);
t = await cuerpo(); ok("mano a mano con Valen: músculos sí, la semana no", /Músculo por músculo/.test(t) && !/La de Valen/.test(t) && /Cuándo entrena No lo comparte/.test(t));
await abrir("Joaquín");
t = await cuerpo(); ok("Joaquín: sus sesiones sí, marcas y rutina no", /sesiones en total|días seguidos/.test(t) && /Sus marcas No lo comparte/.test(t) && /Su rutina No lo comparte/.test(t) && !/Rango por músculo|0 series/.test(t));
await page.getByRole("tab", { name: "Mano a mano" }).click(); await page.waitForTimeout(900);
t = await cuerpo(); ok("mano a mano con Joaquín: lo dice y muestra su rango", /Joaquín no comparte sus marcas/.test(t) && /Oro III/.test(t) && !/Sin marca/.test(t));
await foto("mano-sin-marcas"); await desborde("mano a mano");
await abrir("Tomás");
t = await cuerpo(); ok("Tomás: perfil privado, con su rango", /Tomás tiene el perfil privado/.test(t) && /Plata/.test(t) && !/Mano a mano/.test(t));
await foto("amigo-privado");
await page.goto(`${url}/?pestana=perfil`);
const enPerfil = page.locator(".ajuste-renglon", { hasText: "Privacidad" });
await enPerfil.waitFor({ timeout: 20000 }); await enPerfil.scrollIntoViewIfNeeded(); await foto("perfil");
await enPerfil.click();
ok("desde Perfil abre la misma pantalla", await hasta(() => page.locator(".privacidad").count()));

// Quien ya había apagado sus marcas.
await page.evaluate(({ n, p }) => { localStorage.setItem("gym_profiles_v2", JSON.stringify({ [n]: p })); }, { n: NOMBRE, p: { ...viejo, settings: { ...viejo.settings, shareStatsWithFriends: false } } });
await page.evaluate(() => { Storage.prototype.setItem = () => {}; });
await page.goto(`${url}/?pestana=social`); await page.locator(".casillero-chico").first().waitFor(); await page.locator(".casillero-chico").first().click(); await fila.click();
const prendidos = await page.locator(".privacidad .interruptor-fila").evaluateAll((l) => l.map((e) => e.getAttribute("aria-checked")).join());
ok("quien había apagado sus marcas conserva exactamente eso", prendidos === "false,false,false,false,true", prendidos);
ok("sin errores de la página", errores.length === 0, errores.slice(0, 3).join(" | "));
await browser.close(); await server.close();
process.exit(fallas ? 1 : 0);
