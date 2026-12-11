// Mide en el emulador (la app de verdad, con la web publicada) cuánto se traba
// cada cambio de pestaña: tareas largas del hilo principal desde el toque hasta
// que la pantalla queda quieta. node .taste-skill/emu-fluidez.mjs [--frio]
import { execFileSync } from "node:child_process";
import { conectar } from "./widgets-fotos.mjs";

const ADB = `${process.env.LOCALAPPDATA}/Android/Sdk/platform-tools/adb.exe`;
const adb = (...a) => execFileSync(ADB, a, { encoding: "utf8" });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

if (process.argv.includes("--frio")) {
  adb("shell", "am", "force-stop", "com.modusfit.fitness");
  await esperar(800);
  adb("shell", "am", "start", "-n", "com.modusfit.fitness/com.agustin.fitness.MainActivity");
  await esperar(9000);
}
const { evaluar, cerrar } = await conectar();
const info = await evaluar(`JSON.stringify({
  js: [...document.scripts].map(s => s.src).filter(s => s.includes('/assets/index-')).map(s => s.split('/').pop()),
  sw: !!navigator.serviceWorker?.controller,
  pestanas: [...document.querySelectorAll('.pestana-guardada')].map(p => p.dataset.pestana + (p.hidden ? '' : '*')),
  ancho: innerWidth, alto: innerHeight, dpr: devicePixelRatio,
})`);
console.log(info);

// Instala el observador una vez.
await evaluar(`(() => {
  if (window.__lt) return;
  window.__lt = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push({ t: e.startTime, d: e.duration }); }).observe({ type: 'longtask', buffered: false });
  window.__cuadros = [];
  const f = (t) => { window.__cuadros.push(t); requestAnimationFrame(f); }; requestAnimationFrame(f);
})()`);

const ORDEN = (process.argv.find((a) => a.startsWith("--orden="))?.slice(8) || "progreso,social,rutinas,entrenador_ia,rutina,progreso,social,rutina").split(",");
for (const p of ORDEN) {
  const r = await evaluar(`(async () => {
    const boton = document.querySelectorAll('.barra-pestanas button')[${JSON.stringify(["rutina","progreso","social","rutinas","entrenador_ia"].indexOf(p))}];
    if (!boton) return 'sin boton ${p}';
    const t0 = performance.now(); window.__lt.length = 0; window.__cuadros.length = 0;
    boton.click();
    await new Promise(r => setTimeout(r, 2500));
    const lt = window.__lt.filter(e => e.t >= t0 - 5);
    const c = window.__cuadros; let peor = 0; for (let i = 1; i < c.length; i++) peor = Math.max(peor, c[i] - c[i-1]);
    return '${p}: bloqueo ' + Math.round(lt.reduce((s, e) => s + e.d, 0)) + ' ms en ' + lt.length + ' tareas, la mayor ' + Math.round(Math.max(0, ...lt.map(e => e.d))) + ' ms, cuadro más largo ' + Math.round(peor) + ' ms';
  })()`);
  console.log(r);
  await esperar(800);
}
cerrar();
