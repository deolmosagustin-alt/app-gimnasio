// Kettle, casos límite (22/12): dos días, libras, preestablecida, bloques rotos,
// sin historial, cupo. IA simulada, sin Firestore. node .taste-skill/kettle-limites.mjs [ancho]
import { fileURLToPath } from "node:url"; import { dirname, join } from "node:path";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright"; import { createServer } from "vite";
const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, "..");
const ancho = Number(process.argv[2]) || 390; const SAL = join(AQUI, `kettle-corregir-${ancho}`); mkdirSync(SAL, { recursive: true });
const server = await createServer({ root: RAIZ, logLevel: "error", cacheDir: join(AQUI, `.vite-kc-${ancho}`), server: { port: 0, fs: { strict: false } } }); await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, "");
const b = await chromium.launch(); let malas = 0;
const ok = (c, t, extra = "") => { if (!c) malas++; console.log(`${c ? "ok " : "MAL"} ${t}${c ? "" : ` → ${typeof extra === "string" ? extra : JSON.stringify(extra)}`}`); };
const s = (repRange, n = 3) => Array.from({ length: n }, () => ({ repRange, type: "trabajo" }));
const dia = (label, color, exercises) => ({ label, title: label, color, exercises });
const metas = (kg, desde = 3) => JSON.stringify([0, 1, 2].map((i) => ({ semana: desde + i, kg, reps: 9 + i })));
const A = (o) => `Dale.\n###ACCION###${typeof o === "string" ? o : JSON.stringify(o)}###FIN###`;
async function abrir(preparar) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000); page.setDefaultNavigationTimeout(60000);
  const errores = []; page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: new Date("2026-12-10T18:30:00-03:00") });
  const demo = JSON.parse(readFileSync(join(AQUI, "demo-storage.json"), "utf8")); const perfiles = JSON.parse(demo.gym_profiles_v2);
  for (const p of Object.values(perfiles)) { p.activeSession = null; preparar(p); }
  demo.gym_profiles_v2 = JSON.stringify(perfiles); demo.gym_cycle_start_v2 = demo.inicio || "2026-11-02T15:00:00.000Z";
  await page.route(/firestore\.googleapis\.com/, (r) => r.abort());
  const pedidos = []; const guion = { resp: () => "Ok." };
  await page.route("**/api/ia", (r) => { const body = JSON.parse(r.request().postData()); pedidos.push(body); const t = guion.resp(body, pedidos.length);
    if (t === "caida") return r.abort(); if (typeof t === "object") return r.fulfill(t);
    return body.enVivo ? r.fulfill({ status: 200, headers: { "content-type": "application/x-ndjson" }, body: `${JSON.stringify({ t: "texto", v: t })}\n${JSON.stringify({ t: "fin", text: t, sources: [], modelo: "sim" })}\n` }) : r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ text: t }) }); });
  await page.goto(url); await page.evaluate((d) => { localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, demo);
  await page.goto(`${url}/?pestana=entrenador_ia`); await page.waitForTimeout(3000);
  for (let k = 0; k < 3; k++) { await page.keyboard.press("Escape"); await page.waitForTimeout(100); }
  const perfil = () => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("gym_profiles_v2")))[0]);
  const decir = async (t, resp, espera = 1500) => { guion.resp = typeof resp === "function" ? resp : () => resp; await page.locator("textarea").first().fill(t); await page.keyboard.press("Enter"); await page.waitForTimeout(espera); return (await page.locator(".ia-charla > [data-mensaje]").last().innerText()).replace(/\s+/g, " "); };
  const tocar = async (n) => { const x = page.getByRole("button", { name: n, exact: true }).last(); if (!(await x.count())) return false; await x.click(); await page.waitForTimeout(1000); return true; };
  const datos = () => { const sp = pedidos.at(-1).systemPrompt; return JSON.parse(sp.slice(sp.indexOf("Datos: ") + 7)); };
  const cupo = () => page.evaluate(() => JSON.parse(localStorage.getItem("gym_cupo_ia_v1") || '{"usados":0}').usados);
  return { page, ctx, pedidos, perfil, decir, tocar, datos, cupo, errores, foto: (n) => page.screenshot({ path: join(SAL, `${n}.png`) }) };
}
// Kettle corrige, deshace y suma el resto. node .taste-skill/kettle-corregir.mjs [ancho]
const h = (p, k, d) => (p.logs[k] || []).filter((x) => x.date === d).map((x) => `${x.minutes ?? `${x.reps}x${x.kg}`}${x.lados ? `(${x.lados.i}/${x.lados.d})` : ""}`).join();
const limpio = (p) => { const { aiConversations: _a, aiChatMessages: _b, activeAiConversationId: _c, ...r } = p; for (const k of Object.keys(r)) if (/ai/i.test(k) && /onversa|hat/i.test(k)) delete r[k]; return JSON.stringify(r, (k, v) => (v === null ? undefined : v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v)); };
// Pide, mira la receta, aplica, comprueba, deshace y exige que todo vuelva igual.
async function ciclo(k, nombre, accion, boton, receta, comprobar, { deshacer = true } = {}) {
  const antes = await k.perfil(); const t = await k.decir(nombre, A(accion));
  ok(receta.test(t), `${nombre}: la receta`, t.slice(-300));
  if (!(await k.tocar(boton))) { ok(false, `${nombre}: el botón "${boton}"`, t.slice(-300)); return; }
  await k.page.waitForTimeout(300); const p = await k.perfil(); const r = comprobar(p); ok(r === true, `${nombre}: aplicado`, r);
  if (!deshacer) return;
  ok(await k.tocar("Deshacer"), `${nombre}: ofrece Deshacer`); await k.page.waitForTimeout(300); const d = await k.perfil();
  if (limpio(d) !== limpio(antes)) { const a = JSON.parse(limpio(antes)), c = JSON.parse(limpio(d)); ok(false, `${nombre}: deshecho igual`, Object.keys({ ...a, ...c }).filter((x) => JSON.stringify(a[x]) !== JSON.stringify(c[x])).map((x) => `${x}: ${JSON.stringify(a[x])?.slice(0, 200)} / ${JSON.stringify(c[x])?.slice(0, 200)}`)); } else ok(true, `${nombre}: deshecho igual`);
}
const es = (a, b) => a === b || `${a} ≠ ${b}`;
const base = (p) => { p.settings = { ...p.settings, weightUnit: "kg", trainingMode: "record" }; };
if (!process.argv[3] || process.argv[3].includes("1")) { console.log("— marcas, en kilos"); const k = await abrir((p) => { base(p); p.logs.press_banca_0.push({ date: "2026-12-07", reps: 8, kg: 90, exName: "Press Banca" }); });
  await ciclo(k, "la banca del lunes eran 80 no 90", { type: "corregir_serie", exercise: "press banca", fecha: "lunes", kgAntes: 90, kg: 80 }, "Corregir", /8 × 90 kg → 8 × 80 kg[\s\S]*récord pasa de 8 × 90 kg/, (p) => es(h(p, "press_banca_0", "2026-12-07"), "8x80")); await k.foto("1-corregir");
  await ciclo(k, "borra la banca del lune", { type: "borrar_serie", exercise: "banca", fecha: "lune" }, "Borrar", /8 × 90 kg → se borra/, (p) => es(h(p, "press_banca_0", "2026-12-07"), ""));
  await ciclo(k, "el peso muerto del lunes era dorsalera", { type: "mover_serie", exercise: "Peso Muerto", fecha: "lunes", nuevoEjercicio: "Remo unilateral" }, "Pasarlas", /Peso Muerto.* → /, (p) => es([h(p, "peso_muerto_0", "2026-12-07"), Object.keys(p.logs).filter((x) => /^remo_unilateral_\d+$/.test(x)).flatMap((x) => p.logs[x]).filter((x) => x.date === "2026-12-07").length].join(), ",6"));
  await ciclo(k, "lo de sentadilla fue el martes", { type: "mover_serie", exercise: "sentadilla", fecha: "ayer", fechaNueva: "martes" }, "Pasarlas", /miércoles 9\/12 → martes 8\/12/, (p) => es(h(p, "sentadilla_convencional_0", "2026-12-08") + h(p, "sentadilla_convencional_0", "2026-12-09"), "6x95"));
  await ciclo(k, "me confundi en el record de banca eran 82,5", { type: "corregir_record", exercise: "Press Banca", kg: "82,5" }, "Corregir", /8 × 90 kg → 8 × 82,5 kg/, (p) => es(h(p, "press_banca_0", "2026-12-07"), "8x82.5"));
  await ciclo(k, "mi record real de banca es 1x120", { type: "corregir_record", exercise: "Press Banca", kg: 120, reps: 1 }, "Guardar récord", /120/, (p) => es(JSON.stringify(p.logs.press_banca_0_pr_override?.kg), "120"));
  await ciclo(k, "a un lado", { type: "corregir_serie", exercise: "remo unilateral", fecha: "7/12", setIndex: 0, repsIzq: 9, repsDer: 7 }, "Corregir", /10 × 65 kg → 9\/7 × 65 kg/, (p) => es(h(p, "remo_unilateral_0", "2026-12-07"), "7x65(9/7)"));
  await ciclo(k, "me olvide de anotar el martes", { type: "registrar_marca", fecha: "martes", series: [{ exercise: "Press Banca", reps: 8, kg: 60, veces: 3 }, { exercise: "Dominadas", reps: 10 }, { exercise: "asdfgh", reps: 3, kg: 2 }] }, "Anotar 4 series", /Quedó afuera: asdfgh/, (p) => es([0, 1, 2].map((i) => h(p, `press_banca_${i}`, "2026-12-08")).join("|") + "|" + h(p, "dominadas_0", "2026-12-08"), "8x60|8x60|8x60|10x0")); await k.foto("2-anotar");
  let t = await k.decir("sentadilla de ayer eran 90", A({ type: "corregir_serie", exercise: "sentadilla", fecha: "ayer", kg: 90 })); ok(/¿Cuál de estas\?/.test(t), "si hay varias, pregunta", t.slice(-200)); await k.foto("3-cual");
  const c0 = await k.cupo(), n0 = k.pedidos.length; ok(await k.tocar("Serie 2: 4 × 95 kg"), "elige una"); ok(await k.tocar("Corregir"), "y la aplica"); let p = await k.perfil();
  ok(h(p, "sentadilla_convencional_1", "2026-12-09") === "4x90" && h(p, "sentadilla_convencional_0", "2026-12-09") === "6x95" && (await k.cupo()) === c0 && k.pedidos.length === n0, "sólo ésa, sin otra consulta", h(p, "sentadilla_convencional_1", "2026-12-09")); await k.tocar("Deshacer");
  for (const [n, a, re] of [["fecha futura", { type: "corregir_serie", exercise: "Press Banca", fecha: "25/12/2026", kg: 5 }, /No entendí|nada anotado/], ["día sin nada", { type: "corregir_serie", exercise: "Press Banca", fecha: "hoy", kg: 5 }, /nada anotado/], ["sin marcas", { type: "borrar_serie", exercise: "Dominadas" }, /no tiene marcas/], ["número loco", { type: "corregir_serie", exercise: "Press Banca", fecha: "lunes", kg: 9000 }, /no cierra/], ["sin dato", { type: "corregir_serie", exercise: "Press Banca", fecha: "lunes" }, /¿Cómo era\?/], ["no existe", { type: "borrar_serie", exercise: "zzzz" }, /No (pude|encontré|reconocí)/], ["negativo", { type: "registrar_marca", exercise: "Press Banca", reps: -3, kg: 10 }, /No pude|Me falta/], ["borrar perfil", { type: "borrar_perfil" }, /No pude/]]) { const a0 = limpio(await k.perfil()); t = await k.decir(n, A(a)); ok(re.test(t.slice(-420)) && limpio(await k.perfil()) === a0, `${n}: explica y no toca nada`, t.slice(-250)); }
  // Cambió entre la propuesta y el botón
  await k.decir("corregi", A({ type: "corregir_serie", exercise: "banca", fecha: "lunes", kg: 70 })); await k.decir("otra", A({ type: "corregir_serie", exercise: "banca", fecha: "lunes", kg: 71 })); const bs = k.page.getByRole("button", { name: "Corregir", exact: true }); const cuantos = await bs.count(); await bs.last().click(); await k.page.waitForTimeout(800); if (cuantos > 1) { await bs.first().click().catch(() => {}); await k.page.waitForTimeout(600); } p = await k.perfil(); ok(h(p, "press_banca_0", "2026-12-07") === "8x71", "una propuesta vieja no pisa lo nuevo", h(p, "press_banca_0", "2026-12-07"));
  ok(!k.errores.length, "sin errores", k.errores); await k.ctx.close(); }
if (!process.argv[3] || process.argv[3].includes("2")) { console.log("— medidas, sesiones y días"); const k = await abrir(base);
  await ciclo(k, "el peso del martes era 76", { type: "corregir_medida", tipo: "weight", kg: 76 }, "Corregir", /77,1 kg → 76 kg/, (p) => es(`${p.measurements.weight.at(-1).value}/${p.settings.bodyWeightKg}`, "76/76"));
  await ciclo(k, "borra la ultima cintura", { type: "corregir_medida", tipo: "waist", borrar: true }, "Borrar", /84,9 cm → se borra/, (p) => es(p.measurements.waist.length, 2));
  await ciclo(k, "cintura del domingo", { type: "agregar_medida", tipo: "waist", valor: 84, fecha: "domingo" }, "Guardar", /domingo 6\/12: 84 cm/, (p) => es(p.measurements.waist.at(-1).date, "2026-12-06"));
  await ciclo(k, "la sesion de ayer duro 45", { type: "corregir_sesion", fecha: "ayer", minutos: 45 }, "Corregir", /58 min → 45 min/, (p) => es((new Date(p.trainingSessions.at(-1).endedAt) - new Date(p.trainingSessions.at(-1).startedAt)) / 60000, 45));
  await ciclo(k, "borra todo ayer", { type: "borrar_dia", fecha: "ayer" }, "Borrar el día", /La sesión de ese día también/, (p) => es(h(p, "sentadilla_convencional_0", "2026-12-09") + p.trainingSessions.filter((s) => s.date === "2026-12-09").length, "0"));
  ok(!k.errores.length, "sin errores", k.errores); await k.ctx.close(); }
if (!process.argv[3] || process.argv[3].includes("3")) { console.log("— rutina, plan, ajustes"); const k = await abrir(base); const act = (p) => p.routines[p.activeRoutineId]; const nom = (p, d) => act(p).days[d].exercises.map((e) => e.libId || e.id).join();
  await ciclo(k, "triceps primero", { type: "editar_rutina_activa", op: "mover", day: "Push", exercise: "tríceps polea alta", posicion: 1 }, "Aplicar", /5\.º → 1\.º/, (p) => es(nom(p, "push").split(",")[0], "triceps_polea_alta"));
  await ciclo(k, "pasa face pull a push", { type: "editar_rutina_activa", op: "mover", day: "Pull", exercise: "Face Pull", nuevoDia: "Push" }, "Aplicar", /Push/i, (p) => /face_pull/.test(nom(p, "push")) && !/face_pull/.test(nom(p, "pull")) || nom(p, "push"));
  await ciclo(k, "superserie", { type: "editar_rutina_activa", op: "superserie", day: "Push", exercise: "Press Banca", con: "vuelos laterales" }, "Aplicar", /superserie/i, (p) => es(nom(p, "push").split(",").slice(0, 2).join() + act(p).days.push.exercises[0].supersetNext, "press_banca,vuelos_laterales_mancuernatrue")); await k.foto("4-superserie");
  await ciclo(k, "la ultima en dropset", { type: "editar_rutina_activa", op: "ajustar", day: "Push", exercise: "Press Banca", setIndex: 2, tipo: "dropset" }, "Ajustar", /drop-set/, (p) => es(act(p).days.push.exercises[0].sets.map((s) => s.type === "dropset").join(), "false,false,true"));
  await ciclo(k, "agrega el pata de rana", { type: "editar_rutina_activa", op: "agregar", day: "Legs", exercise: "Patada de rana loca", propio: true, musculo: "Glúteo" }, "Agregar", /se crea como tuyo/, (p) => es(act(p).days.legs.exercises.at(-1).name, "Patada de rana loca"));
  await ciclo(k, "renombra push", { type: "editar_dia", op: "renombrar", day: "Push", nuevoNombre: "Empuje" }, "Renombrar", /→ Empuje/, (p) => es(act(p).days.push.label, "Empuje"));
  await ciclo(k, "saca legs", { type: "editar_dia", op: "quitar", day: "Legs" }, "Sacar el día", /Salen:/, (p) => es(act(p).dayOrder.includes("legs"), false));
  await ciclo(k, "suma un dia", { type: "editar_dia", op: "agregar", nuevoNombre: "Brazos", exercises: [{ name: "Curl martillo" }] }, "Sumar el día", /Brazos/, (p) => es(act(p).dayOrder.length, 4));
  await ciclo(k, "banca de a 5 libras y nota", { type: "ajustar_ejercicio", exercise: "Press Banca", salto: 5, unidad: "lbs", nota: "codos adentro" }, "Aplicar", /5 lb/, (p) => es(JSON.stringify(p.settings.saltosDePeso.press_banca) + p.settings.exerciseNotes.press_banca_0, '{"v":5,"u":"lbs"}codos adentro'));
  await ciclo(k, "cada lado", { type: "ajustar_ejercicio", exercise: "remo unilateral", cadaLado: true, descansoEntreLados: 30 }, "Aplicar", /cada lado, con 30 s/, (p) => es(p.settings.entreLados.remo_unilateral, 30));
  await ciclo(k, "tema claro, letra grande", { type: "config", theme: "light", textScale: "Grande", modoGimnasio: true }, "Aplicar", /Oscuro → Claro/, (p) => es(`${p.settings.theme}${p.settings.textScale}${p.settings.modoGimnasio}`, "light1.15true")); await k.foto("5-ajustes");
  await ciclo(k, "formato completo", { type: "config", formato: "completo" }, "Aplicar", /No → Sí/, (p) => es(p.settings.showRpe, true));
  await ciclo(k, "mido 180", { type: "editar_perfil", heightCm: 180 }, "Guardar cambios", /180 cm/, (p) => es(p.heightCm, 180));
  await ciclo(k, "creatina", { type: "suplemento", op: "agregar", nombre: "Creatina" }, "Sumar", /Creatina/, (p) => es(p.suplementos.length, 1));
  { const t = await k.decir("elimina la rutina", A({ type: "gestionar_rutina", op: "eliminar", routineName: act(await k.perfil()).name || "Push Pull Legs" })); ok(/no se puede deshacer/.test(t), "eliminar la activa avisa antes", t.slice(-200)); await k.tocar("Descartar"); }
  console.log("   ", (await k.decir("planifica", A({ type: "planificar_progresion", exercise: "Press Banca", metas: [1, 2].map((i) => ({ semana: i + 5, kg: 75, reps: 5 + i })) }))).slice(-300)); await k.tocar("Guardar metas"); let p = await k.perfil(); console.log("   modo", p.settings.trainingMode);
  await ciclo(k, "pausa el plan", { type: "gestionar_plan", op: "pausar" }, "Pausar", /en pausa/, (q) => es(q.settings.trainingMode, "record"));
  await ciclo(k, "quita el plan", { type: "gestionar_plan", op: "quitar", exercise: "Press Banca" }, "Quitar el plan", /Se borran las metas/, (q) => es(act(q).days.push.exercises[0].sets.some((s) => s.plannedProgression?.length), false));
  { const t = await k.decir("pasada a semanas", A({ config: { trainWeeks: 5 } })); ok(/7 → 5[\s\S]*no se deshace|se reacomoda/.test(t), "cambiar el largo del ciclo avisa", t.slice(-300)); await k.tocar("Descartar"); }
  await ciclo(k, "voy por la semana 2", { type: "config", semanaDelCiclo: 2 }, "Aplicar", /no se deshace con un botón/, () => true, { deshacer: false }); ok(k.page && (await k.page.evaluate(() => localStorage.getItem("gym_cycle_start_v2"))).startsWith("2026-11-30"), "el ciclo cambió", await k.page.evaluate(() => localStorage.getItem("gym_cycle_start_v2")));
  const d = k.datos(); console.log("   planVsHecho:", JSON.stringify(d.planVsHecho)); console.log("   largo del pedido:", k.pedidos.at(-1).systemPrompt.length);
  ok(!k.errores.length, "sin errores", k.errores); await k.ctx.close(); }
if (!process.argv[3] || process.argv[3].includes("4")) { console.log("— un paso del balance y la función por pantalla"); const k = await abrir((p) => { base(p); const f = "2026-12-07"; p.trainingSessions = p.trainingSessions.filter((x) => x.date < f); for (const v of Object.values(p.logs)) if (Array.isArray(v)) v.splice(0, v.length, ...v.filter((x) => x.date < f)); for (const i of [0, 1, 2]) for (const x of p.logs[`dorsalera_${i}`]) x.kg = 27, x.reps = 9; }); await k.decir("como vengo", "Bien."); const d = k.datos(); console.log("   ", JSON.stringify(d.planVsHecho));
  if (d.planVsHecho?.pasos?.length) { const t = await k.decir("dale", A({ type: "paso", id: "p1" })); ok(!/No pude/.test(t.slice(-300)), "aplica un paso", t.slice(-300)); console.log("   ", t.slice(-200).replace(/\n/g, " · ")); }
  const s = await k.page.evaluate(async () => { const m = await import("/src/App.jsx"); const p = Object.values(JSON.parse(localStorage.getItem("gym_profiles_v2")))[0]; return ["rutina", "progreso", "rutinas", "perfil", "social", "entrenador_ia"].map((x) => [x, m.loQueDiriaKettle(p, x, { cycleStart: new Date("2026-11-02T15:00:00Z") })]); }); s.forEach((x) => console.log("   ", JSON.stringify(x)));
  ok(!k.errores.length, "sin errores", k.errores); await k.ctx.close(); }
if (!process.argv[3] || process.argv[3].includes("5")) { console.log("— en libras"); const k = await abrir((p) => { base(p); p.settings.weightUnit = "lbs"; p.logs.press_banca_0.push({ date: "2026-12-07", reps: 8, kg: 90.718, exName: "Press Banca" }); });
  await ciclo(k, "banca eran 180 no 200", { type: "corregir_serie", exercise: "banca", fecha: "lunes", kgAntes: 200, kg: 180 }, "Corregir", /8 × 200 lb → 8 × 180 lb/, (p) => es(Math.round(p.logs.press_banca_0.at(-1).kg * 2.20462), 180));
  await ciclo(k, "olvide el martes", { type: "registrar_marca", fecha: "martes", series: [{ exercise: "Press Banca", reps: 5, kg: 185 }] }, "Anotar", /5 × 185 lb/, (p) => es(Math.round(p.logs.press_banca_0.find((x) => x.date === "2026-12-08").kg * 2.20462), 185));
  await ciclo(k, "peso 170", { type: "corregir_medida", tipo: "weight", kg: 170 }, "Corregir", /170 lb → 170 lb|lb → 170 lb/, (p) => es(Math.round(p.settings.bodyWeightKg * 2.20462), 170));
  ok(!k.errores.length, "sin errores", k.errores); await k.ctx.close(); }
console.log(malas ? `${malas} MAL` : "todo bien"); await b.close(); await server.close(); process.exit(malas ? 1 : 0);
