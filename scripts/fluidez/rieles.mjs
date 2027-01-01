// Cambios de adentro (días, secciones de Progreso y Social): del toque a que se mueve la píldora, a que está el contenido, y el peor cuadro (ms). node rieles.mjs <dirA> [dirB] [--v=3] [--cpu=4]
import { chromium } from "playwright"; import { preview } from "vite"; import { perfilPesado } from "./perfil.mjs";
const A = process.argv.slice(2), op = (k, d) => +(A.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d), dirs = A.filter((a) => !a.startsWith("--")), z = (ms) => new Promise((r) => setTimeout(r, ms));
const SOLO = A.find((a) => a.startsWith("--solo="))?.slice(7);
const b = await chromium.launch(), R = {}, med = (a) => Math.round([...a].sort((x, y) => x - y)[a.length >> 1]), P = [];
for (const d of dirs) {
  const s = await preview({ logLevel: "error", build: { outDir: d }, preview: { port: 0 } });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true, locale: "es-AR", colorScheme: "dark" }), p = await c.newPage();
  p.on("pageerror", (e) => console.log("ERROR", e.message)); await p.route(/googleapis\.com|gstatic/, (r) => r.abort());
  await p.addInitScript((x) => { for (const k in x) localStorage.setItem(k, x[k]); }, perfilPesado({ sesion: false }));
  await p.goto(s.resolvedUrls.local[0]); await p.waitForFunction(() => document.querySelector(".barra-pestanas") && !document.getElementById("arranque"), null, { timeout: 90000 }); await z(2000);
  P.push([d, p, await c.newCDPSession(p)]);
}
const ir = (p, t) => p.locator(".barra-pestanas button", { hasText: new RegExp(`^${t}$`) }).tap();
const grupos = { Rutina: [".selector-dias", [2, 0, 1], ".dia-titulo"], Progreso: [".pestanas-internas", [1, 2, 3, 0], ".pestanas-internas ~ .space-y-3"], Social: [".pestanas-internas", [1, 2, 3, 0], ".seccion-social"] };
for (let v = 0; v <= op("v", 3); v++) for (const t in grupos) if (!SOLO || t === SOLO) for (const [d, p, q] of v % 2 ? [...P].reverse() : P) {
  await p.bringToFront(); await q.send("Emulation.setCPUThrottlingRate", { rate: 1 }); await ir(p, t); await z(700); await q.send("Emulation.setCPUThrottlingRate", { rate: op("cpu", 4) });
  const [riel, orden, cont] = grupos[t];
  for (const i of orden) {
    const r = await p.evaluate(async ([riel, i, cont]) => {
      const ver = (s) => [...document.querySelectorAll(s)].find((e) => e.checkVisibility()), caja = ver(riel), btn = caja.querySelectorAll('[role="tab"]')[i], pil = caja.querySelector(".dia-pildora, .riel-pildora"), antes = ver(cont), x0 = pil?.getBoundingClientRect().x;
      btn.click(); const t0 = performance.now(); let ant = t0, peor = 0, mueve = 0, esta = 0;
      while (performance.now() - t0 < 700) { await new Promise((r) => requestAnimationFrame(r)); const h = performance.now(); peor = Math.max(peor, h - ant); ant = h;
        if (!mueve && (pil ? pil.getBoundingClientRect().x !== x0 : btn.getAttribute("aria-selected") === "true")) mueve = h - t0;
        if (!esta && ver(cont) !== antes) esta = h - t0; }
      return [mueve, esta, peor];
    }, [riel, i, cont]);
    if (v) (((R[t] ??= {})[d] ??= [])).push(r); await z(150);
  }
}
for (const t in R) for (const d of dirs) { const x = R[t][d]; console.log(t.padEnd(9), d.padEnd(12), `responde ${med(x.map((y) => y[0]))} · contenido ${med(x.map((y) => y[1]))} · peor cuadro ${med(x.map((y) => y[2]))}`); }
await b.close(); process.exit(0);
