// Cuánto tarda Kettle en avisar que hay novedades, sin tocar nada (24/12: "hasta
// que no cambió de pestaña no le apareció"). node scripts/probar-novedades-al-abrir.mjs <dir>
import { chromium } from "playwright"; import { preview } from "vite"; import { perfilPesado } from "./fluidez/perfil.mjs";
const s = await preview({ logLevel: "error", build: { outDir: process.argv[2] || "dist" }, preview: { port: 0 } }), b = await chromium.launch();
let mal = 0;
for (const [caso, cpu, tocar] of [["sin tocar", 1, false], ["sin tocar, lento", 3, false], ["cambiando de pestaña", 1, true]]) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await c.newPage(), er = [];
  p.on("pageerror", (e) => er.push(e.message)); await p.route(/googleapis|gstatic/, (r) => r.abort());
  const D = perfilPesado({ sesion: false }), P = JSON.parse(D.gym_profiles_v2), hoy = new Date().toLocaleDateString("sv");
  for (const n in P) { P[n].settings.novedadVista = 1; P[n].trainingSessions = P[n].trainingSessions.filter((x) => x.date !== hoy); }
  D.gym_profiles_v2 = JSON.stringify(P);
  await p.addInitScript((d) => { Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }); if (!localStorage.length) for (const k in d) localStorage.setItem(k, d[k]); }, D);
  await (await c.newCDPSession(p)).send("Emulation.setCPUThrottlingRate", { rate: cpu });
  await p.goto(s.resolvedUrls.local[0]); await p.waitForFunction(() => !document.getElementById("arranque"), null, { timeout: 40000, polling: "raf" });
  const t = Date.now(); if (tocar) { await p.waitForTimeout(300); await p.locator(".barra-pestanas button").nth(1).tap(); }
  const salio = await p.waitForSelector(".ap-asoma section", { timeout: 9000 }).then(() => Date.now() - t).catch(() => null);
  const bien = salio !== null && salio < (cpu > 1 ? 4000 : 3000) && !er.length; if (!bien) mal++;
  const dice = await p.evaluate(() => [...document.querySelectorAll(".modal-overlay, [role='dialog'], .aviso-arriba")].map((e) => (e.getAttribute("aria-label") || e.className + " " + e.innerText.slice(0, 60))));
  console.log(bien ? "✓" : "✗", caso, "| salió a los", salio, "ms de irse la pantalla de carga", salio === null ? dice : "", er.join(" ")); await c.close();
}
await b.close(); process.exit(mal ? 1 : 0);
