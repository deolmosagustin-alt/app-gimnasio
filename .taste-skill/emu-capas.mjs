// Cuenta las capas que compone la GPU en cada pestaña (emulador) y su
// superficie, y lista las más grandes con el motivo. node .taste-skill/emu-capas.mjs [pestaña...]
import { execFileSync } from "node:child_process";
const ADB = `${process.env.LOCALAPPDATA}/Android/Sdk/platform-tools/adb.exe`;
const adb = (...a) => execFileSync(ADB, a, { encoding: "utf8" });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const PESTANAS = ["rutina", "progreso", "social", "rutinas", "entrenador_ia"];

const sockets = adb("shell", "cat", "/proc/net/unix").split("\n").map((l) => (l.match(/webview_devtools_remote_\d+/) || [])[0]).filter(Boolean);
const pid = adb("shell", "pidof", "com.modusfit.fitness").trim().split(/\s+/)[0];
adb("forward", "tcp:9333", `localabstract:${sockets.find((x) => x.endsWith(`_${pid}`)) || sockets.at(-1)}`);
const paginas = await (await fetch("http://127.0.0.1:9333/json")).json();
const ws = new WebSocket(paginas.find((p) => p.type === "page").webSocketDebuggerUrl);
let n = 0; const esp = new Map(); let ultimoArbol = null;
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && esp.has(m.id)) { esp.get(m.id)(m); esp.delete(m.id); } else if (m.method === "LayerTree.layerTreeDidChange" && m.params.layers) ultimoArbol = m.params.layers; };
await new Promise((ok) => (ws.onopen = ok));
const enviar = (method, params = {}) => new Promise((ok) => { const id = ++n; esp.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
await enviar("DOM.enable");
await enviar("LayerTree.enable");

const lista = process.argv.slice(2).length ? process.argv.slice(2) : PESTANAS;
for (const p of lista) {
  await enviar("Runtime.evaluate", { expression: `document.querySelectorAll('.barra-pestanas button')[${PESTANAS.indexOf(p)}].click()` });
  await esperar(3500);
  ultimoArbol = null;
  await enviar("Runtime.evaluate", { expression: "window.scrollBy(0,1); window.scrollBy(0,-1)" });
  await esperar(1200);
  const capas = (ultimoArbol || []).filter((l) => l.drawsContent);
  const area = capas.reduce((s, l) => s + l.width * l.height, 0);
  const vista = await (await enviar("Runtime.evaluate", { expression: "innerWidth*innerHeight", returnByValue: true })).result.result.value;
  const grandes = capas.sort((a, b) => b.width * b.height - a.width * a.height).slice(0, 8);
  const filas = [];
  for (const l of grandes) {
    let quien = "";
    if (l.backendNodeId) {
      const d = await enviar("DOM.describeNode", { backendNodeId: l.backendNodeId });
      const nodo = d.result?.node; if (nodo) { const a = nodo.attributes || []; const i = a.indexOf("class"); quien = `${nodo.localName}${i >= 0 ? "." + a[i + 1].split(/\s+/).slice(0, 3).join(".") : ""}`; }
    }
    const r = await enviar("LayerTree.compositingReasons", { layerId: l.layerId });
    filas.push(`    ${String(Math.round(l.width)).padStart(4)}×${String(Math.round(l.height)).padEnd(5)} ${quien.slice(0, 50).padEnd(50)} ${(r.result?.compositingReasonIds || r.result?.compositingReasons || []).slice(0, 3).join(",")}`);
  }
  console.log(`${p}: ${capas.length} capas que pintan, ${(area / vista).toFixed(1)} pantallas de superficie\n${filas.join("\n")}`);
}
ws.close();
process.exit(0);
