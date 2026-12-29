// Cambiar de día: del toque a que cambia el nombre (ms, en el documento), la tarea más larga y todas las tareas largas juntas. node dias.mjs <dir…> [--v=2]
import { chromium } from "playwright"; import { preview } from "vite"; import { perfilPesado } from "./perfil.mjs";
const A = process.argv.slice(2), V = +(A.find((a) => a.startsWith("--v="))?.slice(4) ?? 2), dirs = A.filter((a) => !a.startsWith("--")), z = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch(), P = [], R = {}, med = (a) => Math.round([...a].sort((x, y) => x - y)[a.length >> 1]);
for (const d of dirs) {
  const s = await preview({ logLevel: "error", build: { outDir: d }, preview: { port: 0 } }), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "es-AR" }), p = await c.newPage();
  await p.route(/googleapis\.com|gstatic/, (r) => r.abort()); await p.addInitScript((x) => { for (const k in x) localStorage.setItem(k, x[k]); }, perfilPesado({ sesion: false }));
  await p.goto(s.resolvedUrls.local[0]); await p.waitForFunction(() => document.querySelector(".barra-pestanas") && !document.getElementById("arranque"), null, { timeout: 90000 }); await z(1500);
  const q = await c.newCDPSession(p); P.push([d, p, q]);
}
for (let v = 0; v <= V; v++) for (const [d, p, q] of v % 2 ? [...P].reverse() : P) {
  await p.bringToFront(); await q.send("Emulation.setCPUThrottlingRate", { rate: 4 }); await z(300);
  for (const i of [2, 0, 1]) {
    const r = await p.evaluate(async (i) => {
      const largas = [], po = new PerformanceObserver((l) => l.getEntries().forEach((e) => largas.push(e.duration))); po.observe({ entryTypes: ["longtask"] });
      let nombre = 0; const t0 = performance.now(), antes = document.querySelector(".dia-titulo").textContent, mo = new MutationObserver(() => { if (!nombre && document.querySelector(".dia-titulo")?.textContent !== antes) nombre = performance.now() - t0; });
      mo.observe(document.querySelector("main") || document.body, { childList: true, subtree: true, characterData: true });
      document.querySelectorAll(".dia-solapa")[i].click(); await new Promise((r) => setTimeout(r, 900)); mo.disconnect(); po.disconnect();
      return [nombre, Math.max(0, ...largas), largas.reduce((a, x) => a + x, 0)];
    }, i);
    if (v) (R[d] ??= []).push(r);
  }
  await q.send("Emulation.setCPUThrottlingRate", { rate: 1 });
}
for (const d of dirs) console.log(d.padEnd(12), ["cambia", "tarea más larga", "tareas largas"].map((t, k) => `${t} ${med(R[d].map((x) => x[k]))}`).join(" · "), " | ", R[d].map((x) => Math.round(x[0])).join(" "));
await b.close(); process.exit(0);
