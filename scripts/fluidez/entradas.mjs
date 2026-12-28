// Las animaciones de entrada, ¿se ven? Compara, en la primera visita a cada
// pestaña, qué se anima con las pestañas armadas detrás de la mancuerna y sin
// armar. Lo que sale en la segunda y no en la primera se gastó sin que nadie lo
// viera. node scripts/fluidez/entradas.mjs [dir]
import { chromium } from "playwright"; import { preview } from "vite"; import { perfilPesado } from "./perfil.mjs";
const dir = process.argv[2] || "dist", z = (ms) => new Promise((r) => setTimeout(r, ms));
const s = await preview({ logLevel: "error", build: { outDir: dir }, preview: { port: 0 } }), b = await chromium.launch();
async function ver(armadas) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "es-AR", colorScheme: "dark" }), p = await c.newPage();
  await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
  const d = perfilPesado({ sesion: false }); d.modusfit_precalentar = armadas ? "1" : "0"; for (const k in d) if (k.startsWith("modusfit_visto_")) delete d[k];
  await p.addInitScript((d) => { for (const k in d) localStorage.setItem(k, d[k]); }, d);
  await p.goto(s.resolvedUrls.local[0], { waitUntil: "commit" });
  await p.waitForFunction(() => document.querySelector(".barra-pestanas") && !document.getElementById("arranque"), null, { timeout: 60000 });
  await z(3500);
  const o = {};
  for (const t of ["Progreso", "Social", "Rutinas", "Kettle"]) {
    o[t] = await p.evaluate(async (t) => {
      const b = [...document.querySelectorAll(".barra-pestanas button")].find((x) => x.textContent.trim() === t);
      const m = new Map(), fin = performance.now() + 1500; b.click();
      while (performance.now() < fin) {
        await new Promise((r) => requestAnimationFrame(r));
        for (const a of document.getAnimations()) {
          const e = a.effect?.target; if (!e || a.playState !== "running" || !a.animationName) continue;
          if (e.closest(".pestana-guardada:not([hidden])")?.dataset.pestana !== { Progreso: "progreso", Social: "social", Rutinas: "rutinas", Kettle: "entrenador_ia" }[t]) continue;
          const v = m.get(a.animationName) || { n: new Set(), t0: 1e9 }; v.n.add(e); v.t0 = Math.min(v.t0, Math.round(a.currentTime)); m.set(a.animationName, v);
        }
      }
      return Object.fromEntries([...m].map(([k, v]) => [k, `${v.n.size}@${v.t0}`]));
    }, t);
    await z(300);
  }
  await c.close(); return o;
}
const [a, n] = await Promise.all([ver(true), ver(false)]);
let mal = 0;
for (const t in n) { console.log(`\n${t}`); for (const k of new Set([...Object.keys(n[t]), ...Object.keys(a[t])])) { const falta = !a[t][k]; if (falta) mal++; console.log(`  ${falta ? "✗" : "✓"} ${k.padEnd(24)} sin armar ${n[t][k] || "-"} · armada ${a[t][k] || "NO SE VE"}`); } }
console.log(`\n${mal} animaciones que no se ven`);
await b.close(); process.exit(0);
