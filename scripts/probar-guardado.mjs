// Prueba del guardado en el teléfono (análisis de calidad 2.3, 18/12):
// 1) con localStorage lleno, la app avisa y no se cae;
// 2) si el respaldo de IndexedDB es más nuevo que localStorage, al abrir se
//    usa ése (antes se cargaba la copia vieja y la app pisaba el respaldo).
// Necesita el perfil de muestra (npm run capturas -- --datos). No toca Firebase.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
if (!existsSync(join(RAIZ, ".taste-skill", "demo-storage.json"))) { console.error("Falta el perfil de muestra: npm run capturas -- --datos"); process.exit(1); }
const server = await createServer({ root: RAIZ, logLevel: "error", server: { port: 0, strictPort: false } });
await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();
let fallas = 0;
const ok = (n, c, d = "") => { if (!c) fallas++; console.log(`${c ? "  ✓" : "  ✗"} ${n}${d ? ` (${d})` : ""}`); };
const errores = [];

const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "es-AR" });
const page = await context.newPage();
page.on("pageerror", (e) => errores.push(e.message));
await page.goto(`${url}/?demo=rutina`);
await page.waitForTimeout(4000);

// 2) El respaldo más nuevo, con una serie que localStorage no tiene.
await page.evaluate(async () => {
  const perfiles = JSON.parse(localStorage.getItem("gym_profiles_v2"));
  const nombre = Object.keys(perfiles)[0];
  perfiles[nombre].logs.prueba_respaldo_0 = [{ date: "2026-12-18", kg: 42, reps: 7 }];
  localStorage.setItem("modusfit_guardado_en", "2026-01-01T00:00:00.000Z");
  await new Promise((res, rej) => {
    const r = indexedDB.open("gym_app_backup_v1", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("snapshots");
    r.onsuccess = () => { const tx = r.result.transaction("snapshots", "readwrite"); tx.objectStore("snapshots").put({ value: perfiles, savedAt: new Date(Date.now() + 60000).toISOString() }, "profiles"); tx.oncomplete = () => { r.result.close(); res(); }; tx.onerror = () => rej(tx.error); };
  });
});
await page.goto(`${url}/?pestana=rutina`);
await page.waitForTimeout(4000);
const tiene = await page.evaluate(() => { const p = JSON.parse(localStorage.getItem("gym_profiles_v2")); return Object.values(p).some((x) => x.logs?.prueba_respaldo_0?.length); });
ok("Con el respaldo de IndexedDB más nuevo, la app usa ése", tiene);
const sigueDemo = await page.evaluate(() => { const p = JSON.parse(localStorage.getItem("gym_profiles_v2")); return Object.values(p).some((x) => Object.keys(x.logs || {}).length > 5); });
ok("y no pierde lo que ya tenía", sigueDemo);

// 1) localStorage lleno.
await page.addInitScript(() => {
  const orig = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === "gym_profiles_v2") { const e = new Error("lleno"); e.name = "QuotaExceededError"; throw e; }
    return orig.call(this, k, v);
  };
});
await page.goto(`${url}/?pestana=rutina`);
await page.waitForTimeout(4000);
const aviso = await page.getByText("El teléfono no tiene más lugar para tus datos").count();
ok("Con localStorage lleno, la app avisa", aviso > 0);
const rutina = await page.locator(".dia-hero").count();
ok("y sigue andando", rutina > 0);
await page.screenshot({ path: join(RAIZ, ".taste-skill", "pruebas", "guardado-lleno.png") }).catch(() => {});
ok("Sin errores de la página", errores.length === 0, errores.join(" | ").slice(0, 300));
await browser.close(); await server.close();
process.exit(fallas ? 1 : 0);
