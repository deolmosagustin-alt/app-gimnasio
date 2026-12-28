// Cambiar de pestaña, también a los apurones: siempre una sola a la vista, con su título y la barra de acuerdo. node scripts/probar-pestanas.mjs [dir]
import { chromium } from "playwright"; import { preview } from "vite"; import { mkdirSync } from "fs"; import { perfilPesado } from "./fluidez/perfil.mjs";
const s = await preview({ logLevel: "error", build: { outDir: process.argv[2] || "dist" }, preview: { port: 0 } }), b = await chromium.launch(), z = (ms) => new Promise((r) => setTimeout(r, ms)); let mal = 0;
const ok = (c, t, x = "") => { if (!c) mal++; console.log(c ? "✓" : "✗", t, c ? "" : x); };
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-AR" }), p = await c.newPage(); p.on("pageerror", (e) => ok(false, "error de consola", e.message)); await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
await p.addInitScript((d) => { for (const k in d) localStorage.setItem(k, d[k]); }, perfilPesado({})); await p.goto(s.resolvedUrls.local[0]);
await p.waitForFunction(() => document.querySelector(".barra-pestanas") && !document.getElementById("arranque"), null, { timeout: 60000 }); await z(1500);
const ver = () => p.evaluate(() => ({ p: [...document.querySelectorAll(".pestana-guardada:not([hidden])")].filter((e) => !e.classList.contains("precalentando")).map((e) => e.dataset.pestana), t: [...document.querySelectorAll(".titulo-pagina h1")].filter((e) => e.checkVisibility()).map((e) => e.firstChild.textContent), b: document.querySelector('.barra-pestanas [aria-current="page"]')?.textContent.trim(), y: scrollY }));
const N = { Rutina: "rutina", Progreso: "progreso", Social: "social", Rutinas: "rutinas", Kettle: "entrenador_ia" };
const bien = (r, n) => r.p.length === 1 && r.p[0] === N[n] && r.t.length === 1 && r.t[0] === n && r.b === n;
const boton = (n) => p.locator(".barra-pestanas button").filter({ hasText: new RegExp(`^${n}$`) });
for (const n of ["Progreso", "Social", "Rutinas", "Kettle", "Rutina"]) {
  const ya = await p.evaluate((n) => { const x = [...document.querySelectorAll(".barra-pestanas button")].find((e) => e.textContent.trim() === n); x.click(); return [...document.querySelectorAll(".pestana-guardada:not([hidden])")].map((e) => e.dataset.pestana); }, n);
  await z(700); const r = await ver(); ok(ya.join() === N[n] && bien(r, n), `${n}: a la vista en el mismo toque`, JSON.stringify([ya, r]));
}
for (const cpu of [1, 6]) {
  const q = await c.newCDPSession(p); await q.send("Emulation.setCPUThrottlingRate", { rate: cpu }); let bienes = 0; const fallas = [];
  for (let k = 0; k < 14; k++) {
    const seq = Array.from({ length: 2 + (k % 4) }, (_, i) => Object.keys(N)[(k * 3 + i * (1 + (k % 3))) % 5]);
    await p.evaluate(async ([seq, ms]) => { for (const n of seq) { [...document.querySelectorAll(".barra-pestanas button")].find((e) => e.textContent.trim() === n).click(); await new Promise((r) => setTimeout(r, ms)); } }, [seq, [0, 15, 45, 110][k % 4]]);
    await z(cpu > 1 ? 1300 : 600); const r = await ver(); if (bien(r, seq.at(-1))) bienes++; else fallas.push([seq.join(">"), JSON.stringify(r)].join(" "));
  }
  ok(!fallas.length, `14 corridas de toques rápidos, procesador ${cpu}×`, fallas.join("\n   ")); await q.send("Emulation.setCPUThrottlingRate", { rate: 1 });
}
await boton("Rutinas").tap(); await z(600); await boton("Rutinas").tap(); await z(100);
await p.locator(".rack-kb-pesa:visible").first().tap(); await z(1800); ok(bien(await ver(), "Rutina"), "tocar la pestaña actual y después una pesa te lleva a Rutina", JSON.stringify(await ver()));
await boton("Progreso").tap(); await z(700); await p.evaluate(() => scrollTo(0, 900)); await z(200); await boton("Social").tap(); await z(500); ok((await ver()).y === 0, "la nueva empieza arriba", (await ver()).y);
await boton("Progreso").tap(); await p.evaluate(() => scrollTo(0, 300)); await z(900); ok((await ver()).y === 300, "bajar enseguida no te devuelve arriba", (await ver()).y);
await p.locator(".app-bar button").first().tap(); await z(1200); ok((await ver()).p.join() === "perfil", "Perfil", JSON.stringify(await ver())); await boton("Rutina").tap(); await z(700); ok(bien(await ver(), "Rutina"), "y de vuelta", JSON.stringify(await ver()));
console.log(mal ? `${mal} mal` : "todo bien"); process.exit(mal ? 1 : 0);
