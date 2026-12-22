// Las fichas del ejercicio, a un lado y los arreglos de la serie (22/12).
// node .taste-skill/rutina-fichas.mjs   (necesita .taste-skill/demo-storage.json)
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
const SAL = join(process.cwd(), ".taste-skill", "rutina-fichas"); mkdirSync(SAL, { recursive: true });
const server = await createServer({ logLevel: "error", server: { port: 0, fs: { strict: false }, hmr: false } });
await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();
let mal = 0;
const ok = (caso, n, c, d = "") => { if (!c) mal++; console.log(`${c ? "✓" : "✗"} [${caso}] ${n}${d !== "" ? ` (${d})` : ""}`); };
const abrir = async (caso, { ancho = 390, letra = 0.9, claro = false, fecha = "2026-10-22", ajustes = {}, sesion = true, mover = null } = {}) => {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
  const page = await ctx.newPage(); page.setDefaultTimeout(5000); page.setDefaultNavigationTimeout(40000);
  page.on("pageerror", (e) => ok(caso, "sin errores de la página", false, e.message));
  await page.clock.install({ time: new Date(`${fecha}T18:30:00-03:00`) });
  await page.goto(`${url}/?demo=rutina`); await page.waitForTimeout(1500);
  await page.evaluate(({ letra, claro, ajustes, mover }) => {
    const t = JSON.parse(localStorage.getItem("gym_profiles_v2"));
    Object.values(t).forEach((p) => { p.cycleStart = "2026-09-14T15:00:00.000Z"; p.settings = { ...(p.settings || {}), textScale: letra, autoStartRestTimer: true, showRpe: true, showPersonalNote: true, show1RMPercent: true, showWarmup: true, theme: claro ? "light" : "dark", ...ajustes }; if (mover) new Function("p", `(${mover})(p)`)(p); });
    localStorage.setItem("gym_profiles_v2", JSON.stringify(t));
  }, { letra, claro, ajustes, mover: mover && String(mover) });
  await page.goto(`${url}/?pestana=rutina`); await page.waitForTimeout(2500);
  const cerrar = async () => { for (let i = 0; i < 3; i++) { if (!(await page.evaluate(() => [...document.querySelectorAll('[role="dialog"], #capa-ventanas > *')].some((e) => e.checkVisibility() && e.getBoundingClientRect().height > 40)))) return; await page.keyboard.press("Escape"); await page.waitForTimeout(300); } };
  await cerrar();
  if (sesion) { await page.getByRole("button", { name: /Iniciar sesión/ }).first().click(); await page.waitForTimeout(3300); await cerrar(); }
  await page.waitForSelector(".ejercicio");
  const foto = (n) => page.screenshot({ path: join(SAL, `${caso}-${n}.png`) });
  const ej = (i) => page.locator(".ejercicio").filter({ visible: true }).nth(i);
  const abrirEj = async (i) => { await ej(i).locator(".ejercicio-cabecera").click(); await page.waitForTimeout(600); await ej(i).evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 110)); await page.waitForTimeout(300); return ej(i); };
  const perfil = () => page.evaluate(() => new Promise((r) => setTimeout(() => r(Object.values(JSON.parse(localStorage.getItem("gym_profiles_v2")))[0]), 50)));
  return { page, foto, ej, abrirEj, perfil, cerrar, ctx };
};
const visibles = (loc) => loc.evaluateAll((els) => els.filter((e) => e.checkVisibility()).map((e) => ({ t: e.innerText.trim(), h: Math.round(e.getBoundingClientRect().height), r: Math.round(e.getBoundingClientRect().right) })));
// Parejas: cada fila de fichas llena el ancho, con todas iguales, y ningún texto se corta.
const parejas = (e) => e.locator(".fichas-ej").evaluate((g) => { const G = g.getBoundingClientRect(), filas = {}; [...g.children].forEach((x) => { const b = x.getBoundingClientRect(); (filas[Math.round(b.top)] ||= []).push(b); }); const F = Object.values(filas); return { n: g.children.length, filas: F.map((f) => f.length).join("+"), bien: F.every((f) => Math.abs(f[0].left - G.left) < 1 && Math.abs(f.at(-1).right - G.right) < 1 && f.every((b) => Math.abs(b.width - f[0].width) < 1 && Math.abs(b.height - f[0].height) < 1)) && [...g.children].every((x) => { const s = x.querySelector("span") || x, b = x.getBoundingClientRect(), t = s.getBoundingClientRect(); return t.left >= b.left && t.right <= b.right && s.scrollWidth <= s.clientWidth + 1 || t.left >= b.left && t.right <= b.right; }) }; });
const campanas = (page) => page.evaluate(() => { window.__c = 0; window.__m = 0; new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList?.contains("campana-record")) { window.__c++; if (n.querySelector(".magnesio")) window.__m++; } }))).observe(document.body, { childList: true, subtree: true }); });
const cerrarVentanas = async (page) => { for (const n of ["Seguir entrenando", "Cerrar"]) { const b = page.locator('#capa-ventanas, body').last().getByRole("button", { name: n }).filter({ visible: true }); if (await b.count()) await b.first().click().catch(() => {}); await page.waitForTimeout(400); } };
const reps = (e, n) => e.locator('.serie-foco').first().locator('.giro-frente input[aria-label="Repeticiones"]').fill(String(n));
const kilos = (e, n) => e.locator('.serie-foco').first().locator('.giro-frente input[aria-label^="Peso en"]').fill(String(n));

const CASOS = {
  // Fichas, tamaños y las fotos, en cada tamaño.
  ...Object.fromEntries([["390", {}], ["320", { ancho: 320 }], ["letra", { letra: 1.3 }], ["320letra", { ancho: 320, letra: 1.3 }], ["claro", { claro: true }]].map(([k, o]) => [k, async () => {
    const c = await abrir(k, o); await c.foto("0-dia");
    const e = await c.abrirEj(0); const ancho = o.ancho || 390;
    const f = await visibles(e.locator(".ficha-ej"));
    ok(k, "todas las fichas", f.length >= 5 && f.some((x) => x.t === "A un lado"), f.map((x) => x.t).join(" · "));
    { const p = await parejas(e); ok(k, "cinco fichas parejas, sin huecos ni cortes", p.n === 5 && p.bien, p.filas); }
    ok(k, "el sello dorado no tapa los números", await e.evaluate((x) => { const s = x.querySelector(".foco-record-sello")?.getBoundingClientRect(); if (!s) return true; return [...x.querySelectorAll(".giro-frente .foco-input")].every((n) => { const b = n.getBoundingClientRect(), f = parseFloat(getComputedStyle(n).fontSize); return s.bottom <= b.top + b.height / 2 - f * 0.36 || s.right <= b.left || s.left >= b.right; }); }));
    { const v = await e.innerText(); ok(k, "el rango va sin reps", !/\d–\d+\s*reps/.test(v)); ok(k, "calentamiento sin la cuenta", !/de movilidad/.test(await c.page.locator("body").innerText())); }
    ok(k, "las aproximaciones, arriba de las series", await e.evaluate((x) => x.querySelector(".aproximaciones-abrir").getBoundingClientRect().bottom <= x.querySelector(".serie-foco").getBoundingClientRect().top + 1));
    ok(k, "44 px y adentro de la pantalla", f.every((x) => x.h >= 44 && x.r <= ancho - 8));
    ok(k, "nada se sale por la derecha", await c.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await c.foto("1-tarjeta");
    await e.getByRole("button", { name: "Esfuerzo", exact: true }).click(); await c.page.waitForTimeout(300);
    ok(k, "se abre el esfuerzo", await e.locator(".extra-abierto").count() === 1); await c.foto("2-esfuerzo");
    await e.getByRole("button", { name: "Aproximaciones" }).click(); await c.page.waitForTimeout(300);
    ok(k, "las aproximaciones no cierran la ficha", await e.locator(".extra-abierto").count() === 1 && await e.locator(".aproximaciones-placa").count() === 1); await c.foto("3-aprox");
    await e.getByRole("button", { name: /anotar cada lado por separado/ }).click(); await c.page.waitForTimeout(400); await c.foto("4-lado");
    ok(k, "a un lado con un toque", await e.locator(".giro-frente .lado-pestanas").count() === 1);
  }])),
  equilibrado: async () => { const k = "equilibrado", c = await abrir(k, { ajustes: { showRpe: false, showPersonalNote: false, show1RMPercent: false } }); const e = await c.abrirEj(0); const p = await parejas(e); ok(k, "de fábrica, mitad y mitad", p.n === 2 && p.filas === "2" && p.bien, p.filas); await c.foto("1"); },
  // Todas las cantidades, a 320 px con la letra más grande.
  cantidades: async () => { const k = "cantidades"; for (const [n, a, sinVideo] of [[1, {}, true], [2, {}], [3, { showRpe: true }], [4, { showRpe: true, showPersonalNote: true }], [5, { showRpe: true, showPersonalNote: true, show1RMPercent: true }]]) for (const [ancho, letra] of [[390, 0.9], [320, 1.3]]) {
    const c = await abrir(k, { ancho, letra, sesion: false, ajustes: { showRpe: false, showPersonalNote: false, show1RMPercent: false, ...a } }); const e = await c.abrirEj(0);
    if (sinVideo) await e.locator('a.ficha-ej').evaluate((x) => { const g = x.parentElement; x.remove(); g.dataset.n = "1"; });
    const p = await parejas(e); ok(k, `${n} a ${ancho} px`, p.n === n && p.bien, p.filas); await e.locator(".fichas-ej").screenshot({ path: join(SAL, `cantidad-${n}-${ancho}.png`) }); await c.ctx.close(); } },
  // La campana por serie, la copa y la tarjeta amarilla.
  campana: async () => {
    const k = "campana", c = await abrir(k, { ajustes: { alertType: "vibration" }, mover: (p) => { Object.keys(p.logs).filter((x) => /^press_banca_/.test(x)).forEach((x) => delete p.logs[x]); p.logs.press_banca_0 = [{ date: "2026-10-15", kg: 100, reps: 4 }]; p.logs.press_banca_1 = [{ date: "2026-10-15", kg: 100, reps: 2 }]; } });
    await campanas(c.page); const e = await c.abrirEj(0); const cu = () => c.page.evaluate(() => [window.__c, window.__m].join()); const guardar = async (r, kg) => { await reps(e, r); await kilos(e, kg); await c.page.waitForTimeout(500); const vivo = await e.locator(".foco-record-sello").count(); await e.getByRole("button", { name: "Guardar serie" }).first().click(); await c.page.waitForTimeout(700); return vivo; };
    await guardar(5, 100); ok(k, "la 1.ª, récord del ejercicio: campana con magnesio", await cu() === "1,1", await cu());
    await c.page.waitForTimeout(1500); ok(k, "la tarjeta amarilla sale en plena sesión", await c.page.getByText("Compartí tu marca").count() >= 1); await c.foto("1-tarjeta-amarilla"); await cerrarVentanas(c.page); await cerrarVentanas(c.page);
    ok(k, "un solo renglón con su copa", await e.locator(".serie-hecha").first().evaluate((x) => x.getBoundingClientRect().height <= 60 && x.querySelectorAll(".serie-sello").length === 1), (await e.locator(".serie-hecha").first().innerText()).replace(/\s+/g, " ")); await c.foto("2-copa");
    const vivo = await guardar(3, 100); ok(k, "100 × 3 donde tenías 100 × 2: el sello en vivo", vivo === 1); ok(k, "y suena, sin magnesio", await cu() === "2,1", await cu());
    await c.page.waitForTimeout(1500); ok(k, "la tarjeta no sale dos veces", await c.page.getByText("Compartí tu marca").count() === 0); await cerrarVentanas(c.page);
    await e.locator(".serie-hecha .serie-linea").nth(1).click(); await c.page.waitForTimeout(500); await guardar(4, 100); ok(k, "corregirla no suena de nuevo", await cu() === "2,1", await cu());
    await guardar(8, 100); ok(k, "sin marca previa en la 3.ª no suena", await cu() === "2,1", await cu()); await c.page.waitForTimeout(1200); await cerrarVentanas(c.page); await c.foto("3-todas");
    if (!(await e.evaluate((x) => x.classList.contains("abierto")))) { await e.locator(".ejercicio-cabecera").click(); await c.page.waitForTimeout(600); }
    await e.locator(".serie-copa").first().click(); await c.page.waitForTimeout(700); ok(k, "tocar la copa vuelve a compartir", await c.page.getByText("Compartí tu marca").count() >= 1);
  },
  superserie: async () => { for (const [n, o] of [["superserie", {}], ["superserie320", { ancho: 320, letra: 1.3 }]]) {
    const c = await abrir(n, { ...o, mover: (p) => { p.routines[p.activeRoutineId].source = "custom"; p.routines[p.activeRoutineId].days.push.exercises[0].supersetNext = true; } }); const g = c.page.locator(".superserie").filter({ visible: true }); ok(n, "los dos van juntos", await g.locator(".ejercicio").count() === 2);
    const corre = () => c.page.locator(".dock-una-fila [class*=descanso]").count(); const a = await c.abrirEj(0); const p = await parejas(a); ok(n, "fichas parejas", p.bien && p.n === 5, p.filas); await c.foto("1");
    await a.getByRole("button", { name: "Guardar serie" }).first().click(); await c.page.waitForTimeout(900); ok(n, "entre los dos no arranca el descanso", await corre() === 0);
    await cerrarVentanas(c.page); const b = await c.abrirEj(1); await b.getByRole("button", { name: "Guardar serie" }).first().click(); await c.page.waitForTimeout(900); ok(n, "al cerrar la vuelta, sí", await corre() > 0); await cerrarVentanas(c.page); await c.foto("2");
    ok(n, "nada se sale", await c.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); } },
  dropset: async () => { for (const [n, o] of [["dropset", {}], ["dropset320", { ancho: 320, letra: 1.3 }]]) {
    const c = await abrir(n, { ...o, mover: (p) => { p.routines[p.activeRoutineId].source = "custom"; p.routines[p.activeRoutineId].days.push.exercises[0].sets[0].type = "dropset"; } }); const e = await c.abrirEj(0); await reps(e, 3); await kilos(e, 60);
    await e.getByRole("button", { name: "Agregar bajada" }).click(); await e.getByLabel("Reps de la bajada 1").fill("6"); await e.getByLabel("Peso de la bajada 1").fill("45"); await c.page.waitForTimeout(300); await c.foto("1");
    await e.getByRole("button", { name: "Guardar serie" }).first().click(); await c.page.waitForTimeout(900); const leer = async () => (await e.locator(".serie-hecha").first().innerText()).replace(/\s+/g, " "); ok(n, "guarda la bajada", /6×45/.test(await leer()), await leer()); await c.foto("2");
    await e.locator(".serie-hecha .serie-linea").first().click(); await c.page.waitForTimeout(500); ok(n, "al corregir vuelve la bajada", await e.getByLabel("Peso de la bajada 1").inputValue() === "45"); await reps(e, 4); await e.getByRole("button", { name: "Guardar serie" }).first().click(); await c.page.waitForTimeout(900); ok(n, "y sigue al guardar", /4\s*×\s*60/.test(await leer()) && /6×45/.test(await leer()), await leer());
    ok(n, "nada se sale", await c.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); } },
  // Anotar: el esfuerzo sigue abierto y se guarda, corregir no lo pierde ni toca el descanso.
  anotar: async () => {
    const k = "anotar", c = await abrir(k, { ajustes: { alertType: "vibration" } }); const e = await c.abrirEj(0);
    await e.getByRole("button", { name: "Esfuerzo", exact: true }).click(); await e.locator(".extra-abierto button", { hasText: /^8$/ }).click(); await c.page.waitForTimeout(400);
    { const f = (await visibles(e.locator(".ficha-ej"))).map((x) => x.t); ok(k, "la ficha dice el esfuerzo", f.includes("RPE 8"), f.join(" · ")); }
    await kilos(e, 625); await e.getByRole("button", { name: "Guardar serie" }).click(); await c.page.waitForTimeout(2600);
await cerrarVentanas(c.page); await c.foto("1-record");
    { const b = c.page.getByRole("button", { name: "Seguir entrenando" }); if (await b.count()) await b.click(); await c.page.waitForTimeout(500); } await c.page.clock.fastForward(20000); await c.page.waitForTimeout(400);
    const reloj = () => c.page.evaluate(() => Object.values(JSON.parse(localStorage.getItem(Object.keys(localStorage).find((x) => /rest.*timer|descanso/i.test(x))) || "{}")).map((x) => x.endTime).join());
    const antes = await reloj();
    await e.locator(".serie-hecha .serie-linea").first().click(); await c.page.waitForTimeout(500);
    const rec = await e.locator(".foco-ref.record, .foco-ref").filter({ visible: true }).allInnerTexts();
    await kilos(e, 62.5); await e.getByRole("button", { name: "Guardar serie" }).first().click(); await c.page.waitForTimeout(700);
    const sellos = (await e.locator(".serie-hecha").first().innerText()).replace(/\s+/g, " ");
    ok(k, "corregida contra tu marca de antes, no contra el error", !/−[5-9]\d %/.test(sellos), sellos);
    ok(k, "conserva el esfuerzo al corregir", /RPE 8/.test(sellos));
    ok(k, "corregir no reinicia el descanso", antes && antes === await reloj(), antes);
    await c.foto("2-corregida");
    // La nota a medio escribir se guarda con la serie.
    await e.getByRole("button", { name: "Nota", exact: true }).click(); await e.locator("textarea").fill("codos adentro"); await e.getByRole("button", { name: "Guardar serie" }).first().click(); await c.page.waitForTimeout(1500);
    ok(k, "la nota no se pierde", Object.values((await c.perfil()).settings.exerciseNotes || {}).includes("codos adentro"));
    ok(k, "y no queda abierta en la que sigue", await e.locator("textarea").count() === 0);
  },
  // Compartir lo que se guardó.
  compartir: async () => {
    const k = "compartir", c = await abrir(k, { sesion: false }); await c.page.evaluate(() => { window.__t = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { window.__t.push(String(t)); return f.call(this, t, ...a); }; });
    const e = await c.abrirEj(0); await reps(e, 11); await kilos(e, 123); await e.getByRole("button", { name: "Guardar serie" }).click(); await c.page.waitForTimeout(3500);
    ok(k, "sin sesión la ventana sigue saliendo", await c.page.getByText("Compartí tu marca").count() >= 1);
    ok(k, "la imagen lleva lo guardado", (await c.page.evaluate(() => window.__t.join("|"))).includes("123")); await c.foto("1");
  },
  // A un lado, de punta a punta.
  lados: async () => {
    const k = "lados", c = await abrir(k, { ancho: 320 }); const e = await c.abrirEj(1);
    await e.getByRole("button", { name: /anotar cada lado por separado/ }).click(); await c.page.waitForTimeout(400);
    await reps(e, 8); await kilos(e, 20); await e.getByRole("button", { name: /Listo el lado izquierdo/ }).click(); await c.page.waitForTimeout(700);
    const der = e.locator('input[aria-label="Repeticiones del lado derecho"]');
    await der.fill(""); await e.getByRole("button", { name: /los dos lados/ }).click(); await c.page.waitForTimeout(500);
    ok(k, "sin las reps del derecho no guarda", await e.getByText("Completá las reps del lado derecho.").count() === 1 && await e.locator(".serie-hecha").count() === 0); await c.foto("1-falta");
    await der.fill("7"); await e.getByRole("button", { name: /los dos lados/ }).click(); await c.page.waitForTimeout(900);
    ok(k, "guarda 8/7", /8\/7/.test(await e.locator(".serie-hecha").first().innerText()));
    // Con el descanso entre series corriendo y sin descanso entre lados: el ✓ del izquierdo lo termina.
    ok(k, "el descanso corre", await c.page.locator(".dock-una-fila .descanso-dial, .dock-una-fila [class*=descanso]").count() > 0);
    await e.getByRole("button", { name: /Listo el lado izquierdo/ }).click(); await c.page.waitForTimeout(700);
    ok(k, "el ✓ del izquierdo termina el descanso entre series", await c.page.locator(".dock-una-fila [class*=descanso]").count() === 0); await c.foto("2-derecho");
    await e.getByRole("button", { name: /anotar cada lado por separado/ }).click(); await c.page.waitForTimeout(500);
    ok(k, "apagarlo vuelve al visor de siempre", await e.locator(".giro-lado.girado").count() === 0 && await e.locator(".lado-pestanas").count() === 0);
  },
  // Lo del pesimista: la nota con otra ficha en el medio, el 1RM en un ejercicio nuevo, el descanso entre lados que vuelve.
  pesimista: async () => {
    const k = "pesimista", c = await abrir(k); const e = await c.abrirEj(0);
    await e.getByRole("button", { name: "Nota", exact: true }).click(); await e.locator("textarea").fill("pausa abajo"); await e.getByRole("button", { name: "Esfuerzo", exact: true }).click(); await e.getByRole("button", { name: "Guardar serie" }).click(); await c.page.waitForTimeout(900);
    ok(k, "la nota se guarda aunque abras otra ficha", Object.values((await c.perfil()).settings.exerciseNotes || {}).includes("pausa abajo"));
    await e.getByRole("button", { name: /1RM/ }).click(); await c.page.waitForTimeout(300); ok(k, "el 1RM abre sus botones", await e.locator(".foco-1rm-botones button").count() === 6); await c.foto("1rm");
    const lado = e.getByRole("button", { name: /anotar cada lado por separado/ }); await lado.click(); await e.getByRole("button", { name: /Entre lados/ }).click(); await e.getByRole("button", { name: "0:45" }).click(); await c.page.waitForTimeout(300);
    await lado.click(); await c.page.waitForTimeout(300); await lado.click(); await c.page.waitForTimeout(300);
    ok(k, "vuelve con su descanso", /0:45/.test(await e.locator(".entre-lados").innerText()));
  },
  // Un ejercicio en dos días, la primera vez en éste: al corregir, el récord del ejercicio sigue a la vista.
  dosdias: async () => {
    const k = "dosdias", c = await abrir(k, { mover: (p) => { p.routines[p.activeRoutineId].source = "custom"; const r = p.routines[p.activeRoutineId]; const otro = r.dayOrder.find((d) => d !== "push"); r.days[otro].exercises.push(JSON.parse(JSON.stringify(r.days.push.exercises[0]))); Object.entries(p.logs).forEach(([x, v]) => { if (/^press_banca_\d+$/.test(x)) v.forEach((h) => { h.dia = otro; }); }); } });
    const e = await c.abrirEj(0); const marca = () => e.locator(".serie-foco").first().locator(".foco-refs").innerText().catch(() => "nada"); const antes = await marca();
    await e.getByRole("button", { name: "Guardar serie" }).first().click(); await c.page.waitForTimeout(2300); await cerrarVentanas(c.page); await cerrarVentanas(c.page); await e.locator(".serie-hecha .serie-linea").first().click(); await c.page.waitForTimeout(500);
    await kilos(e, 60); await e.getByRole("button", { name: "Guardar serie" }).first().click(); await c.page.waitForTimeout(700); const fin = (await e.locator(".serie-hecha").first().innerText()).replace(/\s+/g, " ");
    ok(k, "corregir se compara contra el récord del ejercicio", /×/.test(antes) && /−\d+ %/.test(fin) && !/Primera marca/.test(fin), `${antes} / ${fin.slice(0, 60)}`);
  },
  // Un ejercicio sin historia: sin 1RM no hay ficha muerta.
  nuevo: async () => {
    const k = "nuevo", c = await abrir(k, { mover: (p) => { p.logs = {}; } }); const e = await c.abrirEj(0);
    await reps(e, 8); await kilos(e, 40); await e.getByRole("button", { name: "Guardar serie" }).click(); await c.page.waitForTimeout(900);
    ok(k, "sin 1RM no hay ficha de 1RM", !(await visibles(e.locator(".ficha-ej"))).some((x) => x.t === "1RM"));
    { const b = c.page.getByRole("button", { name: "Seguir entrenando" }); if (await b.count()) await b.click(); await c.page.waitForTimeout(500); }
    await e.locator(".serie-hecha .serie-linea").first().click(); await c.page.waitForTimeout(500); await kilos(e, 30); await e.getByRole("button", { name: "Guardar serie" }).first().click(); await c.page.waitForTimeout(700);
    ok(k, "corregir la primera sigue siendo la primera marca", /Primera marca/.test(await e.locator(".serie-hecha").first().innerText()));
  },
  // La serie de ejemplo de "Qué ves al registrar" (la misma pieza de la bienvenida).
  ejemplo: async () => { for (const [n, o] of [["ejemplo", {}], ["ejemplo320", { ancho: 320, letra: 1.3 }]]) {
    const c = await abrir(n, { ...o, sesion: false }); await c.page.goto(`${url}/?pestana=perfil`); await c.page.waitForTimeout(2000); await c.page.getByRole("button", { name: /Qué ves al registrar/ }).filter({ visible: true }).first().click(); await c.page.waitForTimeout(900);
    const b = c.page.getByRole("button", { name: /Elegir|Cambiar|Ver|Abrir/ }).filter({ visible: true }); if (!(await c.page.locator(".ficha-ejemplo").count()) && await b.count()) { await b.last().click(); await c.page.waitForTimeout(800); }
    const e = c.page.locator(".ficha-ejemplo").first(); await e.scrollIntoViewIfNeeded(); const p = await parejas(e); ok(n, "fichas parejas", p.bien, p.filas); ok(n, "sin reps en el rango", !/\d–\d+\s*reps/.test(await e.innerText())); await e.screenshot({ path: join(SAL, `${n}.png`) }); } },
  // La semana de descarga y con todo hecho.
  descarga: async () => { for (const [n, o] of [["descarga", { fecha: "2026-11-05" }], ["descarga320", { fecha: "2026-11-05", ancho: 320, letra: 1.3 }]]) {
    const c = await abrir(n, o); const e = await c.abrirEj(0); const f = await visibles(e.locator(".ficha-ej"));
    ok(n, "en la descarga, sólo lo que sirve", f.every((x) => /Técnica|Quitarlo/.test(x.t)), f.map((x) => x.t).join(" · ") || "ninguna");
    ok(n, "la semana es la de descarga", await e.locator('[class*="descarga"]').count() > 0); await c.foto("1");
  } },
  hecho: async () => {
    const k = "hecho", c = await abrir(k); const e = await c.abrirEj(0);
    for (let i = 0; i < 6; i++) { const b = e.getByRole("button", { name: "Guardar serie" }); if (!(await b.count())) break; await b.first().click(); await c.page.waitForTimeout(700); }
    await c.page.waitForTimeout(600); if (!(await e.evaluate((x) => x.classList.contains("abierto")))) { await e.locator(".ejercicio-cabecera").click(); await c.page.waitForTimeout(600); }
    ok(k, "con todo hecho quedan la técnica", (await visibles(e.locator(".ficha-ej"))).every((x) => /Técnica|Quitarlo/.test(x.t))); await c.foto("1");
    await e.locator(".serie-hecha .serie-linea").first().click(); await c.page.waitForTimeout(500);
    ok(k, "al corregir vuelven las fichas", (await visibles(e.locator(".ficha-ej"))).length === 5);
    await e.getByRole("button", { name: "Esfuerzo", exact: true }).click(); await c.page.waitForTimeout(300);
    ok(k, "y abren en la que corregís", await e.locator(".serie-foco .extra-abierto").count() === 1); await c.foto("2-corregir");
  },
};
const solo = process.argv[2]?.split(",");
const cola = Object.entries(CASOS).filter(([k]) => !solo || solo.includes(k));
await (async () => { const p = await browser.newPage(); await p.goto(url); await p.waitForTimeout(3000); await p.close(); })(); // Vite en caliente
const uno = async () => { while (cola.length) { const [k, f] = cola.shift(); try { await f(); } catch (e) { ok(k, "terminó", false, e.message.slice(0, 300)); } } };
await Promise.all([uno(), uno(), uno(), uno()]);
console.log(mal ? `${mal} fallas` : "Todo bien"); await browser.close(); await server.close(); process.exit(mal ? 1 : 0);
