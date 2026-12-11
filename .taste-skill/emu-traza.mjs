// Traza en el emulador de un cambio de pestaña: en qué se van los cuadros
// (estilos, armado, pintado, rasterizado, GPU), por hilo.
// node .taste-skill/emu-traza.mjs <pestaña> [--salida archivo.json]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const ADB = `${process.env.LOCALAPPDATA}/Android/Sdk/platform-tools/adb.exe`;
const adb = (...a) => execFileSync(ADB, a, { encoding: "utf8" });
const PESTANAS = ["rutina", "progreso", "social", "rutinas", "entrenador_ia"];
const destino = process.argv[2] || "progreso";
const salida = process.argv.includes("--salida") ? process.argv[process.argv.indexOf("--salida") + 1] : null;

const sockets = adb("shell", "cat", "/proc/net/unix").split("\n").map((l) => (l.match(/webview_devtools_remote_\d+/) || [])[0]).filter(Boolean);
const pid = adb("shell", "pidof", "com.modusfit.fitness").trim().split(/\s+/)[0];
adb("forward", "tcp:9333", `localabstract:${sockets.find((x) => x.endsWith(`_${pid}`)) || sockets.at(-1)}`);
const version = await (await fetch("http://127.0.0.1:9333/json/version")).json();
const paginas = await (await fetch("http://127.0.0.1:9333/json")).json();
// La traza va por el navegador entero (ve todos los hilos), si está; si no, por la página.
const url = version.webSocketDebuggerUrl || paginas.find((p) => p.type === "page").webSocketDebuggerUrl;
const pagUrl = paginas.find((p) => p.type === "page").webSocketDebuggerUrl;

function abrir(u) {
  const ws = new WebSocket(u);
  let n = 0; const esperando = new Map(); const oyentes = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && esperando.has(m.id)) { esperando.get(m.id)(m); esperando.delete(m.id); } else oyentes.forEach((f) => f(m)); };
  const enviar = (method, params = {}) => new Promise((ok) => { const id = ++n; esperando.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
  return new Promise((ok, mal) => { ws.onopen = () => ok({ ws, enviar, oir: (f) => oyentes.push(f) }); ws.onerror = mal; });
}

const tr = await abrir(url);
const pag = url === pagUrl ? tr : await abrir(pagUrl);
const eventos = [];
let fin;
const terminado = new Promise((r) => (fin = r));
tr.oir((m) => { if (m.method === "Tracing.dataCollected") eventos.push(...m.params.value); if (m.method === "Tracing.tracingComplete") fin(); });

const r = await tr.enviar("Tracing.start", {
  transferMode: "ReportEvents",
  traceConfig: { includedCategories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "blink", "cc", "gpu", "viz", "toplevel", "disabled-by-default-devtools.timeline.frame", "benchmark", "loading"], recordMode: "recordAsMuchAsPossible" },
});
if (r.error) { console.log("Tracing.start:", JSON.stringify(r.error)); process.exit(1); }
await new Promise((x) => setTimeout(x, 300));
if (destino !== "nada") await pag.enviar("Runtime.evaluate", { expression: `document.querySelectorAll(".barra-pestanas button")[${PESTANAS.indexOf(destino)}].click()` });
await new Promise((x) => setTimeout(x, 3000));
await tr.enviar("Tracing.end");
await terminado;
if (salida) writeFileSync(salida, JSON.stringify(eventos));

// Hilos.
const hilos = {};
for (const e of eventos) if (e.ph === "M" && e.name === "thread_name") hilos[`${e.pid}:${e.tid}`] = e.args.name;
// Sumar duraciones de eventos completos (X) y pares B/E, sólo los de nivel alto por nombre.
const porHilo = {};
const sumar = (h, nombre, d) => { porHilo[h] ??= {}; porHilo[h][nombre] = (porHilo[h][nombre] || 0) + d; };
for (const e of eventos) if (e.ph === "X" && e.dur) sumar(hilos[`${e.pid}:${e.tid}`] || `${e.pid}:${e.tid}`, e.name, e.dur / 1000);
const INTERES = /^(RunTask|ThreadControllerImpl::RunTask|UpdateLayoutTree|Layout|Paint|PaintImage|Layerize|UpdateLayer|PrePaint|Commit|RasterTask|GPUTask|ImageDecodeTask|Decode Image|FunctionCall|EvaluateScript|v8\.run|TimerFire|EventDispatch|ParseAuthorStyleSheet|ScheduleStyleRecalculation|ProxyMain::BeginMainFrame|ThreadProxy::BeginMainFrame|LayerTreeHost::UpdateLayers|PaintArtifactCompositor::Update|LocalFrameView::RunPostLifecycleSteps|Document::updateStyle|TileManager::FlushAndIssueSignals|RasterizerTaskImpl::RunOnWorkerThread|GpuImageDecodeCache::DecodeImage|SkiaGpuRaster|DisplayScheduler::DrawAndSwap|Graphics.Pipeline|CommandBufferStub::OnAsyncFlush|GLES2DecoderImpl::HandleDrawElements|SkiaOutputSurfaceImplOnGpu::SwapBuffers|Scheduler::RunNextTask|DrawFrame|DirectRenderer::DrawFrame)/;
for (const [h, m] of Object.entries(porHilo)) {
  const filas = Object.entries(m).filter(([n, d]) => d > 15 && INTERES.test(n)).sort((a, b) => b[1] - a[1]).slice(0, 12);
  if (filas.length) console.log(`\n${h}\n` + filas.map(([n, d]) => `  ${Math.round(d).toString().padStart(6)} ms  ${n}`).join("\n"));
}
// Cuadros dibujados.
const cuadros = eventos.filter((e) => e.name === "DrawFrame" || e.name === "Graphics.Pipeline.DrawAndSwap").length;
console.log(`\neventos: ${eventos.length}, cuadros: ${cuadros}`);
process.exit(0);
