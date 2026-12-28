// El número de la serie, entero en todos los anchos. node scripts/probar-peso-entero.mjs [dir]
import { chromium } from "playwright"; import { preview } from "vite"; import { mkdirSync } from "fs"; import { perfilPesado } from "./fluidez/perfil.mjs";
const s = await preview({ logLevel: "error", build: { outDir: process.argv[2] || "dist" }, preview: { port: 0 } }), b = await chromium.launch(); let mal = 0, n = 0;
mkdirSync(".taste-skill/peso", { recursive: true });
const una = async ([ancho, escala, gim, lado]) => {
  const c = await b.newContext({ viewport: { width: ancho, height: 844 }, isMobile: true, hasTouch: true, locale: "es-AR" }), p = await c.newPage(); await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
  const d = perfilPesado({}), P = JSON.parse(d.gym_profiles_v2), q = Object.values(P)[0]; q.settings = { ...q.settings, textScale: escala, gymMode: gim, modoGimnasio: gim };
  if (lado) { const ids = Object.keys(q.logs).map((k) => k.replace(/_\d+$/, "")); q.settings.entreLados = Object.fromEntries([...new Set(ids)].map((i) => [i, 0])); }
  d.gym_profiles_v2 = JSON.stringify(P); await p.addInitScript((d) => { for (const k in d) localStorage.setItem(k, d[k]); }, d);
  await p.goto(s.resolvedUrls.local[0]); await p.waitForFunction(() => document.querySelector(".selector-dias") && !document.getElementById("arranque"), null, { timeout: 60000 }); await p.waitForTimeout(1000);
  await p.locator('[data-recorrido="iniciar"]').click(); await p.waitForTimeout(4200);
  if (!(await p.locator(".foco-visor input:visible").count())) await p.locator(".ejercicio-cabecera:visible").first().click(); await p.waitForTimeout(500);
  const caso = `${ancho} letra ${escala}${gim ? " gimnasio" : ""}${lado ? " a un lado" : ""}`;
  if (gim && !(await p.locator(".modo-gimnasio").count())) { console.log("✗", caso, "no entró en modo gimnasio"); mal++; }
  for (const kg of ["77,5", "102,5", "122,75", "225,25"]) {
    await p.locator('.foco-visor input[aria-label^="Peso en"]:visible').first().fill(kg); await p.locator('.foco-visor input[aria-label="Repeticiones"]:visible').first().fill("12"); await p.waitForTimeout(250);
    const r = await p.evaluate(() => { const v = [...document.querySelectorAll(".foco-visor")].filter((x) => x.checkVisibility()); return v.flatMap((x) => [...x.querySelectorAll(".foco-input")]).map((e) => [e.value ?? e.textContent, e.scrollWidth, e.clientWidth, parseFloat(getComputedStyle(e).fontSize)]); });
    n++; const f = r.filter((x) => x[1] > x[2] || x[3] < 20); if (f.length || r.length < 2) { mal++; console.log("✗", caso, kg, JSON.stringify(f)); }
    if (kg === "102,5") { await p.locator(".foco-visor:visible").first().screenshot({ path: `.taste-skill/peso/${caso.replace(/ /g, "-")}.png` }); console.log(" ", caso, JSON.stringify(r)); }
  }
  await c.close();
};
const cola = [[320, 0.9, false], [320, 1.3, false], [360, 1.3, false], [390, 0.9, false], [390, 0.9, true], [320, 0.9, true], [320, 1.3, false, true]];
await Promise.all([0, 1].map(async () => { while (cola.length) { const c = cola.shift(); await una(c).catch((e) => { mal++; console.log("✗", c.join(" "), e.message.split("\n")[0]); }); } }));
console.log(mal ? `${mal} mal` : `todo bien, ${n} pesos`); process.exit(mal ? 1 : 0);
