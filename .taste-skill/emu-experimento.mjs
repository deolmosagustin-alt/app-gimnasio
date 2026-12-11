// En el emulador: arranca la app de cero, apaga un efecto con una hoja de
// estilos y mide la primera visita a cada pestaña: el cuadro más largo y cuánto
// trabajó la GPU. node .taste-skill/emu-experimento.mjs [variante...]
import { execFileSync } from "node:child_process";

const ADB = `${process.env.LOCALAPPDATA}/Android/Sdk/platform-tools/adb.exe`;
const adb = (...a) => execFileSync(ADB, a, { encoding: "utf8" });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const PESTANAS = ["rutina", "progreso", "social", "rutinas", "entrenador_ia"];

export const VARIANTES = {
  base: "",
  sinVidrio: "*, *::before, *::after { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }",
  sinFiltros: "*, *::before, *::after { filter: none !important; }",
  sinSombras: "*, *::before, *::after { box-shadow: none !important; text-shadow: none !important; }",
  sinAnimaciones: "*, *::before, *::after { animation: none !important; transition: none !important; }",
  sinMascaras: "*, *::before, *::after { mask: none !important; -webkit-mask: none !important; clip-path: none !important; }",
  sinMezclas: "*, *::before, *::after { mix-blend-mode: normal !important; }",
  sinCapas: "*, *::before, *::after { will-change: auto !important; }",
  sinKeyframes: "*, *::before, *::after { animation: none !important; }",
  sinTransiciones: "*, *::before, *::after { transition: none !important; }",
  sinTabSlide: ".tab-slide-right, .tab-slide-left { animation: none !important; }",
  sinVidrioNiSlide: ".tab-slide-right, .tab-slide-left { animation: none !important; } *, *::before, *::after { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }",
  sinFondos: ".app-fondo, .app-fondo::before, .app-fondo::after { display: none !important; }",
};

function abrir(u) {
  const ws = new WebSocket(u);
  let n = 0; const esperando = new Map(); const oyentes = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && esperando.has(m.id)) { esperando.get(m.id)(m); esperando.delete(m.id); } else oyentes.forEach((f) => f(m)); };
  const enviar = (method, params = {}) => new Promise((ok) => { const id = ++n; esperando.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
  return new Promise((ok, mal) => { ws.onopen = () => ok({ ws, enviar, oir: (f) => oyentes.push(f), cerrar: () => ws.close() }); ws.onerror = mal; });
}

async function conectarTodo() {
  const sockets = adb("shell", "cat", "/proc/net/unix").split("\n").map((l) => (l.match(/webview_devtools_remote_\d+/) || [])[0]).filter(Boolean);
  const pid = adb("shell", "pidof", "com.modusfit.fitness").trim().split(/\s+/)[0];
  adb("forward", "tcp:9333", `localabstract:${sockets.find((x) => x.endsWith(`_${pid}`)) || sockets.at(-1)}`);
  const version = await (await fetch("http://127.0.0.1:9333/json/version")).json();
  const paginas = await (await fetch("http://127.0.0.1:9333/json")).json();
  const pagUrl = paginas.find((p) => p.type === "page").webSocketDebuggerUrl;
  const tr = await abrir(version.webSocketDebuggerUrl || pagUrl);
  const pag = (version.webSocketDebuggerUrl && version.webSocketDebuggerUrl !== pagUrl) ? await abrir(pagUrl) : tr;
  const evaluar = async (expression) => { const m = await pag.enviar("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); return m.result?.result?.value; };
  return { tr, pag, evaluar, cerrar: () => { tr.cerrar(); if (pag !== tr) pag.cerrar(); } };
}

const SIN_TRAZA = process.argv.includes("--sin-traza");
async function medir({ tr, evaluar }, destino) {
  if (SIN_TRAZA) return medirCuadros(evaluar, destino);
  const eventos = []; let fin; const listo = new Promise((r) => (fin = r));
  const oir = (m) => { if (m.method === "Tracing.dataCollected") eventos.push(...m.params.value); if (m.method === "Tracing.tracingComplete") fin(); };
  tr.oir(oir);
  await tr.enviar("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["gpu", "toplevel", "devtools.timeline"], recordMode: "recordAsMuchAsPossible" } });
  await esperar(200);
  const gap = await evaluar(`(async () => {
    const c = []; let vivo = true; const f = (t) => { c.push(t); if (vivo) requestAnimationFrame(f); }; requestAnimationFrame(f);
    await new Promise(r => setTimeout(r, 100));
    document.querySelectorAll('.barra-pestanas button')[${PESTANAS.indexOf(destino)}].click();
    await new Promise(r => setTimeout(r, 2500)); vivo = false;
    let peor = 0, malos = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i-1]; peor = Math.max(peor, d); if (d > 50) malos += d; }
    return { peor: Math.round(peor), malos: Math.round(malos) };
  })()`);
  await tr.enviar("Tracing.end");
  await listo;
  const hilos = {};
  for (const e of eventos) if (e.ph === "M" && e.name === "thread_name") hilos[`${e.pid}:${e.tid}`] = e.args.name;
  let gpu = 0, main = 0;
  for (const e of eventos) {
    if (e.ph !== "X" || !e.dur) continue;
    const h = hilos[`${e.pid}:${e.tid}`];
    if (h === "Chrome_InProcGpuThread" && e.name === "Scheduler::RunNextTask") gpu += e.dur / 1000;
    if (h === "CrRendererMain" && e.name === "ThreadControllerImpl::RunTask") main += e.dur / 1000;
  }
  return { ...gap, gpu: Math.round(gpu), main: Math.round(main) };
}

async function medirCuadros(evaluar, destino) {
  return evaluar(`(async () => {
    const c = []; let vivo = true; const f = (t) => { c.push(t); if (vivo) requestAnimationFrame(f); }; requestAnimationFrame(f);
    await new Promise(r => setTimeout(r, 100));
    const t0 = performance.now();
    document.querySelectorAll('.barra-pestanas button')[${PESTANAS.indexOf(destino)}].click();
    await new Promise(r => setTimeout(r, 4000)); vivo = false;
    let peor = 0, malos = 0, primero = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i-1]; peor = Math.max(peor, d); if (d > 50) malos += d; }
    primero = Math.round((c.find(t => t > t0 + 1) || t0) - t0);
    return { peor: Math.round(peor), malos: Math.round(malos), primero };
  })()`);
}

const variantes = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const orden = (process.argv.find((a) => a.startsWith("--orden="))?.slice(8) || "social,rutinas,entrenador_ia").split(",");
const VECES = Number(process.argv.find((a) => a.startsWith("--veces="))?.slice(8) || 1);
const mediana = (xs) => { const o = [...xs].sort((a, b) => a - b); return o[Math.floor(o.length / 2)]; };
for (const v of variantes.length ? variantes : Object.keys(VARIANTES)) {
  const res = {};
  for (let k = 0; k < VECES; k++) {
    adb("shell", "am", "force-stop", "com.modusfit.fitness");
    await esperar(800);
    adb("shell", "input", "keyevent", "KEYCODE_WAKEUP");
    adb("shell", "am", "start", "-n", "com.modusfit.fitness/com.agustin.fitness.MainActivity");
    await esperar(12000);
    const c = await conectarTodo();
    await c.evaluar(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(VARIANTES[v])}; document.head.appendChild(s); })()`);
    await esperar(1500);
    for (const p of orden) { (res[p] ??= []).push(await medir(c, p)); await esperar(700); }
    c.cerrar();
  }
  const filas = orden.map((p) => `${p} peor ${mediana(res[p].map((r) => r.peor))} trabado ${mediana(res[p].map((r) => r.malos))} 1er ${mediana(res[p].map((r) => r.primero))}`);
  console.log(`${v.padEnd(16)} ${filas.join("  |  ")}   [${orden.map((p) => res[p].map((r) => r.malos).join("/")).join(" ")}]`);
}
process.exit(0);
