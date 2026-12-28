// Entrenar pasada la medianoche: lo hecho sigue hecho y todo queda en el día que empezaste. node scripts/probar-medianoche.mjs [dir]
import { chromium } from "playwright"; import { preview } from "vite"; import { perfilPesado } from "./fluidez/perfil.mjs";
const s = await preview({ logLevel: "error", build: { outDir: process.argv[2] || "dist" }, preview: { port: 0 } }), b = await chromium.launch(); let mal = 0;
// El perfil de prueba llega hasta hoy: la sesión empieza pasado mañana.
const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }, UNO = iso(2), DOS = iso(3);
const ok = (c, t, x = "") => { if (!c) mal++; console.log(c ? "✓" : "✗", t, x); };
const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "es-AR" }), p = await c.newPage(); await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
p.on("pageerror", (e) => ok(false, "error de consola", e.message));
const d = perfilPesado({});
await p.addInitScript((d) => { if (!sessionStorage.listo) { for (const k in d) localStorage.setItem(k, d[k]); sessionStorage.listo = 1; } }, d);
await p.clock.install({ time: new Date(`${UNO}T23:50:00`) });
await p.goto(s.resolvedUrls.local[0]);
const lista = () => p.waitForFunction(() => document.querySelector(".selector-dias") && !document.getElementById("arranque"), null, { timeout: 60000 });
await lista(); await p.waitForTimeout(1500); await p.locator('[data-recorrido="iniciar"]').click(); await p.waitForTimeout(4500);
const cuenta = () => p.locator(".chip-reloj-series").innerText();
const guardar = async () => {
  if (!(await p.locator(".foco-visor:visible").count())) { await p.locator(".ejercicio-cabecera:visible").first().click(); await p.waitForTimeout(600); }
  await p.locator('.foco-visor input[aria-label="Repeticiones"]:visible').first().fill("8"); await p.locator('.foco-visor input[aria-label^="Peso en"]:visible').first().fill("40"); await p.waitForTimeout(400);
  await p.locator('.foco-visor button[aria-label^="Guardar"]:visible, .foco-visor .foco-ok:visible, .foco-visor .foco-listo:visible').first().click(); await p.waitForTimeout(1500);
};
const guardado = () => p.evaluate((UNO) => { const q = Object.values(JSON.parse(localStorage.gym_profiles_v2))[0], f = {}; for (const [k, v] of Object.entries(q.logs)) if (Array.isArray(v)) v.forEach((h) => { if (h.date >= UNO) (f[h.date] ??= []).push(k); }); return { f, ses: (q.trainingSessions || []).filter((x) => x.date >= UNO).map((x) => x.date) }; }, UNO);
await guardar(); await guardar(); const antes = await cuenta(); ok(antes.startsWith("2/"), "dos series antes de las 12", antes);
await p.clock.fastForward("20:00"); await p.waitForTimeout(1500); ok((await cuenta()) === antes, "a las 00:10 siguen las dos", await cuenta());
await p.reload(); await lista(); await p.waitForTimeout(1500); ok((await cuenta()) === antes, "también al volver a abrir", await cuenta());
await guardar(); ok((await cuenta()).startsWith("3/"), "la tercera suma", await cuenta());
await p.waitForTimeout(1500); let g = await guardado(); ok(g.f[UNO]?.length === 3 && !g.f[DOS], "las tres quedan en el día que empezaste", JSON.stringify(g.f));
await p.locator("button:visible").filter({ hasText: /^Finalizar$/ }).or(p.locator('button[aria-label^="Finalizar"]:visible')).first().click(); await p.waitForTimeout(800);
const si = p.getByRole("button", { name: /^(Sí, finalizar|Finalizar igual|Finalizar)/ }); if (await si.count()) await si.last().click().catch(() => {}); await p.waitForTimeout(6000);
g = await guardado(); ok(g.ses.length === 1 && g.ses[0] === UNO, "la sesión también", JSON.stringify(g.ses));
await p.screenshot({ path: ".taste-skill/medianoche.png" }); console.log(mal ? `${mal} mal` : "todo bien"); process.exit(mal ? 1 : 0);
