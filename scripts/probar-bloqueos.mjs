#!/usr/bin/env node
/**
 * Reportar, bloquear y las normas de Social de punta a punta, con la nube falsa
 * (no toca Firestore): qué queda guardado, qué desaparece de cada lista, volver
 * atrás, sin señal y con las reglas viejas (que todavía no dejan bloquear).
 *
 *   node scripts/probar-bloqueos.mjs [ancho] [claro] [letra]
 *
 * Necesita el perfil de muestra (npm run capturas -- --datos).
 * Capturas en .taste-skill/pruebas/bloqueos-*. Las reglas: npm run reglas:probar.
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
const hoy = new Date(), dia = (d) => new Date(d.getTime() - 3 * 3600e3).toISOString().slice(0, 10);
const lunes = (() => { const x = new Date(hoy); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return dia(x); })();
const par = (a, b) => [a, b].sort().join("_");
let docs = new Map(), reglasViejas = false;
const sembrar = () => {
  docs = new Map();
  const persona = (uid, name) => { docs.set(`users/${uid}/public/basic`, { name, username: `${uid}_1234`, avatarData: null, topRank: { tier: "Oro", sub: "I", color: "#C99A2E", levelIdx: 6 }, updatedAt: hoy.toISOString() }); docs.set(`buscador/${uid}`, { name, busqueda: name.toLowerCase().split(" ").flatMap((w) => Array.from({ length: w.length - 1 }, (_, i) => w.slice(0, i + 2))) }); docs.set(`usernames/${uid}_1234`, { uid }); };
  persona("beto", "Beto Fernández"); persona("caro", "Carolina Montenegro"); persona("dora", "Dora Paz");
  docs.set("users/beto/public/full", { logs: { press_banca_0: [{ date: dia(hoy), reps: 8, kg: 90 }] }, trainingSessions: [{ date: dia(hoy), dayKey: "push", startedAt: hoy.toISOString(), endedAt: hoy.toISOString() }], measurements: {}, settings: { bodyWeightKg: 80 }, activeRoutineSnapshot: null });
  docs.set(`friendships/${par("u1", "beto")}`, { users: ["beto", "u1"], status: "accepted", requestedBy: "beto", createdAt: "2026-11-01" });
  docs.set(`friendships/${par("u1", "caro")}`, { users: ["caro", "u1"], status: "pending", requestedBy: "caro", createdAt: "2026-12-20" });
  docs.set("trainerLinks/beto_u1", { trainerUid: "beto", studentUid: "u1", status: "accepted", requestedBy: "beto" });
  docs.set("routineProposals/p1", { trainerUid: "beto", studentUid: "u1", proposedRoutine: { name: "Fuerza", dayOrder: ["a"], days: { a: { label: "Pecho", color: "#14B8A6", exercises: [{ libId: "press_banca", sets: [{ repRange: "6-8" }] }] } } }, progressionPlan: null, note: "Probala", status: "pending", createdAt: hoy.toISOString() });
  docs.set(`retos/u1_beto_press_banca_${lunes}`, { fromUid: "beto", toUid: "u1", exerciseId: "press_banca", exerciseName: "Press Banca", kg: 90, reps: 8, semana: lunes });
  docs.set(`kudos/u1_beto_${dia(hoy)}`, { toUid: "u1", fromUid: "beto", date: dia(hoy) });
};
const context = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
const page = await context.newPage();
page.setDefaultTimeout(15000);
page.on("pageerror", (e) => errores.push(e.message));
page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load|ERR_INTERNET/.test(m.text())) errores.push(m.text().slice(0, 300)); });
await page.exposeFunction("__nube", async (op, path, json) => {
  if (reglasViejas && /^(bloqueos|reportes_social)/.test(path)) throw new Error("permission-denied");
  if (op === "list") return JSON.stringify([...docs].filter(([p]) => p.startsWith(`${path}/`) && p.split("/").length === path.split("/").length + 1));
  if (op === "get") return docs.has(path) ? JSON.stringify(docs.get(path)) : null;
  if (op === "set") docs.set(path, JSON.parse(json));
  if (op === "update") docs.set(path, { ...docs.get(path), ...JSON.parse(json) });
  if (op === "delete") docs.delete(path);
  return null;
});
const perfil = (mas = {}, settings = {}) => ({ ...MUESTRA, lastSeenCycleNumber: null, activeSession: null, googleUid: "u1", name: "Nico Paz", username: "nico_4821", ...mas, settings: { ...MUESTRA.settings, novedadesVistas: "x", ...(claro ? { theme: "light" } : {}), ...(letra ? { textScale: Number(letra) } : {}), ...settings } });
const ACEPTADAS = { terminosSocial: { v: 1, en: "2026-12-23T12:00:00.000Z" } };
await page.goto(url, { timeout: 90000 }); // la primera compila todo
const abrir = async (p, hash = "") => {
  await page.goto("about:blank"); await page.goto(`${url}/legal.css`);
  await page.evaluate(({ datos, extra }) => { localStorage.clear(); Object.entries({ ...datos, ...extra }).forEach(([k, v]) => localStorage.setItem(k, v)); localStorage.removeItem("modusfit_demo_social"); }, { datos: DATOS, extra: { gym_profiles_v2: JSON.stringify({ [NOMBRE]: p }), modusfit_guardado_en: new Date().toISOString() } });
  await page.goto(`${url}/?pestana=social${hash}`);
};
const hasta = async (f, ms = 5000) => { const fin = Date.now() + ms; while (Date.now() < fin) { try { if (await f()) return true; } catch { /* todavía no */ } await new Promise((r) => setTimeout(r, 100)); } return false; };
const foto = async (n) => { await page.waitForTimeout(500); await page.screenshot({ path: join(SALIDA, `bloqueos-${n}-${sufijo}.png`) }); };
const cuerpo = async () => (await page.locator('.pestana-guardada[data-pestana="social"]').innerText()).replace(/\s+/g, " ");
const seccion = async (n) => { await page.locator('.pestana-guardada[data-pestana="social"] .pestanas-internas button', { hasText: n }).click(); await page.waitForTimeout(600); };
const revisar = async (n, sel) => {
  const r = await page.evaluate((s) => {
    const el = document.querySelector(s); if (!el) return ["no está"];
    const malos = !s.includes("casillero") && document.documentElement.scrollWidth > innerWidth + 1 ? ["la página se sale"] : [];
    el.querySelectorAll("*").forEach((e) => { const c = e.getBoundingClientRect(); if (c.width && (c.right > innerWidth + 1 || c.left < -1)) malos.push(`se sale ${e.className || e.tagName}`); if (e.matches("button:not(.boton-redondo, .buscador-amigos-borrar), label") && !e.closest("p") && c.height && c.height < 43.5 && getComputedStyle(e).display !== "inline") malos.push(`${Math.round(c.height)} px: ${e.innerText}`); });
    return malos;
  }, sel);
  ok(`${n}: entra y se toca bien`, !r.length, r.slice(0, 4).join(" | "));
};
const modal = page.locator(".persona-modal");
const menu = (n) => page.getByRole("button", { name: `Reportar o bloquear a ${n}` });

console.log("Las normas, antes de publicar");
sembrar();
await abrir(perfil({ username: null }));
await page.locator(".normas").waitFor({ timeout: 40000 });
await page.waitForTimeout(6000);
ok("sin aceptar no se crea el usuario ni se publica nada", ![...docs.keys()].some((k) => k === "buscador/u1" || k.startsWith("users/u1/public") || (k.startsWith("usernames/") && docs.get(k).uid === "u1")));
ok("ni se ven los amigos", !/Beto/.test(await cuerpo()));
await foto("normas"); await revisar("las normas", ".normas");
await page.getByRole("button", { name: "Aceptar y entrar" }).click();
ok("al aceptar se abre Social", await hasta(async () => /Beto/.test(await cuerpo()) && !(await page.locator(".normas").count())));
ok("y recién ahí se publica", await hasta(() => docs.has("buscador/u1") && docs.has("users/u1/public/basic"), 15000));
ok("queda guardado en el perfil", await hasta(() => docs.get("users/u1")?.settings?.terminosSocial?.v === 1, 12000));
await page.reload(); await page.locator(".casillero-chico").first().waitFor(); await page.waitForTimeout(1500);
ok("no se vuelve a pedir", !(await page.locator(".normas").count()));

console.log("Reportar");
sembrar(); await abrir(perfil({}, ACEPTADAS));
await page.locator(".pestanas-internas").first().waitFor({ timeout: 40000 });
await hasta(async () => /Beto/.test(await cuerpo()));
ok("antes: Beto está en la semana, los aplausos y los retos", /Beto Fernández festejó/.test(await cuerpo()) && /Beto Fernández te retó/.test(await cuerpo()));
await seccion("Entrenador");
await page.getByText("te propuso una rutina").click(); await page.waitForTimeout(400);
await page.getByRole("button", { name: "Reportar o bloquear", exact: true }).scrollIntoViewIfNeeded(); await foto("propuesta");
await page.getByRole("button", { name: "Reportar o bloquear", exact: true }).click(); await foto("menu"); await revisar("el menú", ".persona-modal");
await modal.getByRole("button", { name: "Reportar" }).click();
ok("sin motivo no se manda", await modal.getByRole("button", { name: "Reportar" }).isDisabled());
await modal.getByRole("radio", { name: "Rutina o mensaje inapropiado" }).check();
await modal.getByLabel("Contanos más").fill("Vende suplementos");
await foto("motivos"); await revisar("los motivos", ".persona-modal");
await modal.getByRole("button", { name: "Reportar" }).click();
await modal.getByText("Reporte mandado").waitFor(); await foto("mandado");
const reporte = [...docs].find(([k]) => k.startsWith("reportes_social/"));
ok("el reporte lleva lo justo", reporte?.[0] === `reportes_social/u1_beto_rutina_${dia(hoy)}` && reporte[1].origen === "propuesta" && reporte[1].propuesta === "p1" && reporte[1].detalle === "Vende suplementos" && Object.keys(reporte[1]).sort().join() === "creadoEn,de,detalle,dia,motivo,nombre,origen,propuesta,sobre");
await modal.getByRole("button", { name: "Listo" }).click();

console.log("Bloquear");
await seccion("Amigos"); await foto("solicitud"); await revisar("Amigos", '.pestana-guardada[data-pestana="social"] .solicitud');
await page.locator(".amigo-cuerpo", { hasText: "Beto" }).click(); await page.locator(".casillero.abierto").waitFor(); await page.waitForTimeout(1600); await page.evaluate(() => scrollTo(0, 0)); await foto("perfil"); await revisar("el casillero", ".casillero.abierto .casillero-arriba");
await menu("Beto Fernández").click(); await modal.getByRole("button", { name: "Bloquear" }).click(); await foto("bloquear"); await revisar("bloquear", ".persona-modal");
await context.setOffline(true); await modal.getByRole("button", { name: "Bloquear" }).click();
ok("sin señal lo dice y no toca nada", await hasta(() => modal.getByText("No se pudo bloquear").count()) && docs.has(`friendships/${par("u1", "beto")}`));
await context.setOffline(false); await modal.getByRole("button", { name: "Bloquear" }).click();
ok("queda el bloqueo, con su nombre", await hasta(() => docs.get("bloqueos/u1_beto")?.nombre === "Beto Fernández"));
ok("se cortan la amistad, el entrenador y el reto; la propuesta se rechaza", await hasta(() => !docs.has(`friendships/${par("u1", "beto")}`) && !docs.has("trainerLinks/beto_u1") && ![...docs.keys()].some((k) => k.startsWith("retos/")) && docs.get("routineProposals/p1").status === "rejected"));
ok("vuelve a Social y lo confirma", await hasta(async () => /Bloqueaste a Beto\./.test(await cuerpo())));
await foto("hecho");
let visto = "";
for (const s of ["Actividad", "Amigos", "Ranking", "Entrenador"]) { await seccion(s); visto += await cuerpo(); }
ok("no queda en ninguna lista", !/Beto Fern/.test(visto));
await seccion("Ranking"); await page.getByRole("tab", { name: "Récords" }).click().catch(() => {}); await page.waitForTimeout(400);
ok("ni en la pizarra", !/Beto Fern/.test(await cuerpo()));
await seccion("Amigos");
const buscador = page.locator(".buscador-amigos input");
await buscador.fill("beto"); await page.waitForTimeout(1200);
ok("ni en el buscador", /No encontramos a nadie/.test(await cuerpo()));
await buscador.fill("dora"); await menu("Dora Paz").waitFor(); await foto("buscador"); await revisar("el buscador", ".sumar-amigos");
await menu("Dora Paz").click(); await modal.getByRole("button", { name: "Bloquear" }).click(); await modal.getByRole("button", { name: "Bloquear" }).click();
ok("bloqueada desde el buscador, se va", await hasta(async () => docs.has("bloqueos/u1_dora") && !(await menu("Dora Paz").count())));
await menu("Carolina Montenegro").click(); await modal.getByRole("button", { name: "Bloquear" }).click(); await modal.getByRole("button", { name: "Bloquear" }).click();
ok("y desde una solicitud", await hasta(async () => docs.has("bloqueos/u1_caro") && !docs.has(`friendships/${par("u1", "caro")}`) && !/Te quieren agregar/.test(await cuerpo())));
// Un vínculo que quedó por un corte: no se ve y se termina de borrar.
docs.set(`friendships/${par("u1", "beto")}`, { users: ["beto", "u1"], status: "accepted", requestedBy: "beto", createdAt: "2026-11-01" });
await page.reload(); await page.locator(".pestanas-internas").first().waitFor();
ok("una amistad que sobrevivió no aparece y se borra", await hasta(() => !docs.has(`friendships/${par("u1", "beto")}`), 8000) && !/Beto Fern/.test(await cuerpo()));

console.log("Desbloquear");
await page.locator(".casillero-chico").first().click(); // Privacidad vive adentro de tu casillero
await page.locator(".privacidad-fila").first().click();
await page.locator(".persona-bloqueados li").first().waitFor();
ok("en Privacidad están los tres", (await page.locator(".persona-bloqueados li").count()) === 3);
await page.locator(".persona-bloqueados").scrollIntoViewIfNeeded(); await foto("privacidad"); await revisar("Bloqueados", ".persona-bloqueados");
await page.getByRole("button", { name: "Desbloquear a Beto Fernández" }).click();
ok("se saca el bloqueo", await hasta(() => !docs.has("bloqueos/u1_beto")) && await hasta(async () => (await page.locator(".persona-bloqueados li").count()) === 2));
await page.getByRole("button", { name: "Listo" }).click(); await page.locator(".volver").click(); await seccion("Amigos");
await buscador.fill("beto");
ok("y vuelve a aparecer en el buscador, sin ser amigos", await hasta(() => page.getByRole("button", { name: "Agregar a Beto Fernández" }).count()));
await page.evaluate(async () => { const m = performance.getEntriesByType("resource").map((e) => e.name).find((n) => /\/src\/social\.js/.test(n)); await (await import(/* @vite-ignore */ m)).cleanupSocialData("u1", "nico_4821"); });
ok("al eliminar el perfil no quedan bloqueos míos", ![...docs.keys()].some((k) => k.startsWith("bloqueos/")));

console.log("El link de alguien");
sembrar(); await abrir(perfil({}), "#amigo=dora_1234");
await page.locator(".modal-rutina .normas").waitFor({ timeout: 30000 }); await foto("link-normas"); await revisar("el link", ".modal-rutina");
await page.getByRole("button", { name: "Aceptar y seguir" }).click();
await page.getByRole("button", { name: "Agregar a Dora" }).click();
ok("con las normas aceptadas, se agrega", await hasta(() => docs.has(`friendships/${par("u1", "dora")}`)));
sembrar(); docs.delete("users/dora/public/basic"); await abrir(perfil({}, ACEPTADAS), "#amigo=dora_1234");
ok("a quien no te muestra su ficha, no lo encuentra", await hasta(() => page.getByText("No encontramos a @dora_1234").count(), 30000));

console.log("Con las reglas viejas (todavía sin publicar)");
sembrar(); reglasViejas = true; await abrir(perfil({}, ACEPTADAS));
ok("Social anda igual", await hasta(async () => /Beto Fernández te retó/.test(await cuerpo()), 40000));
await seccion("Amigos"); await page.locator(".amigo-cuerpo", { hasText: "Beto" }).click(); await page.locator(".casillero.abierto").waitFor(); await page.waitForTimeout(1500);
await menu("Beto Fernández").click(); await modal.getByRole("button", { name: "Bloquear" }).click(); await modal.getByRole("button", { name: "Bloquear" }).click();
ok("bloquear dice que no se pudo y no corta la amistad", await hasta(() => modal.getByText("No se pudo bloquear").count()) && docs.has(`friendships/${par("u1", "beto")}`) && docs.has("trainerLinks/beto_u1"));
await modal.getByRole("button", { name: "Cancelar" }).click();
await menu("Beto Fernández").click(); await modal.getByRole("button", { name: "Reportar" }).click(); await modal.getByRole("radio", { name: "Spam o engaño" }).check(); await modal.getByRole("button", { name: "Reportar" }).click();
ok("reportar ofrece el mail", await hasta(() => modal.getByRole("button", { name: "Mandarlo por mail" }).count()));
await foto("sin-reglas");

ok("sin errores en la consola", !errores.length, errores.slice(0, 3).join(" | "));
console.log(fallas ? `\n${fallas} fallas` : "\nTodo bien");
await browser.close(); await server.close();
process.exit(fallas ? 1 : 0);
