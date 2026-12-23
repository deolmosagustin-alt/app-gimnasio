// La medición en la red, con el gtag REAL de Google (22/12). Nada llega a Analytics:
// los pedidos de datos se contestan acá. node scripts/probar-medicion.mjs <dist-con> <dist-sin>
import { readFileSync } from "node:fs";
import { chromium } from "playwright"; import { preview } from "vite";
const RAIZ = process.cwd();
const [CON, SIN] = process.argv.slice(2);
const demo = JSON.parse(readFileSync(RAIZ + "/.taste-skill/demo-storage.json", "utf8"));
const b = await chromium.launch();
const PII = "prueba.privada@example.com";
let puerto = 4640;
async function caso(nombre, dir, { extra = {}, zona = "America/Argentina/Buenos_Aires", hacer = false, reprender = false } = {}) {
  const p = puerto++;
  const srv = await preview({ root: RAIZ, logLevel: "error", build: { outDir: dir }, preview: { port: p } });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "es-AR", timezoneId: zona, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const page = await ctx.newPage();
  const ev = [], google = [], errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await ctx.route((u) => !u.href.startsWith(`http://localhost:${p}`), async (x) => {
    const u = x.request().url();
    if (/^(data|blob):/.test(u)) return x.continue();
    if (/googletagmanager\.com\/gtag\/js/.test(u)) { google.push("gtag.js"); return x.continue(); }
    if (/firebaseinstallations/.test(u)) { google.push("installations"); return x.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ name: "x", fid: "fPrueba000000000000000", refreshToken: "r", authToken: { token: "t", expiresIn: "604800s" } }) }); }
    if (/firebaseremoteconfig/.test(u)) { google.push("remoteconfig"); return x.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ entries: { cupo_ia_gratis: "18", cupo_ia_premium: "abc" }, state: "UPDATE", templateVersion: "1" }) }); }
    if (/firebase\.googleapis\.com.*webConfig/.test(u)) { google.push("webConfig"); return x.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ measurementId: "G-SM0T7ZKXKC", appId: "x" }) }); }
    if (/google|doubleclick/.test(u) && !/firestore|identitytoolkit|securetoken|apis\.google/.test(u)) {
      const q = new URL(u).searchParams, cuerpo = (x.request().postData() || "").split(/\r?\n/).filter(Boolean);
      for (const l of cuerpo.length ? cuerpo : [""]) ev.push({ host: new URL(u).host, ...Object.fromEntries(q), ...Object.fromEntries(new URLSearchParams(l)) });
      return x.fulfill({ status: 204, body: "" });
    }
    return x.abort();
  });
  await page.addInitScript(([d, e]) => { if (localStorage.getItem("__ya")) return; Object.entries({ ...d, ...e, __ya: "1" }).forEach(([a, c]) => localStorage.setItem(a, c)); }, [demo, { modusfit_medicion_prueba: "1", ...extra }]);
  await page.goto(`http://localhost:${p}/#amigo=ana1234`);
  await page.waitForTimeout(12000);
  const paso = async (n, f) => { try { await f(); } catch (e) { console.log(`   (${nombre}: no se pudo ${n}: ${e.message.split("\n")[0]})`); } await page.waitForTimeout(1200); };
  await page.keyboard.press("Escape");
  await page.evaluate(() => { document.querySelectorAll('[role="dialog"] button[aria-label="Cerrar"]').forEach((x) => x.click()); });
  if (hacer) {
    const tocar = (loc) => loc.first().evaluate((el) => el.click());
    await paso("Progreso", () => tocar(page.locator("nav button", { hasText: "Progreso" })));
    await paso("Social", () => tocar(page.locator("nav button", { hasText: "Social" })));
    await paso("Rutina", () => tocar(page.locator(".barra-pestanas button, nav button", { hasText: /^Rutina$/ })));
    await paso("Iniciar", () => tocar(page.getByRole("button", { name: /Iniciar sesión/ })));
    await page.waitForTimeout(4500);
    await paso("abrir ejercicio", () => page.locator(".ejercicio").first().click());
    await paso("guardar serie", () => page.getByRole("button", { name: /^Guardar serie|^Guardar|Marcar/ }).first().click());
    await paso("Finalizar", () => tocar(page.getByRole("button", { name: /Finalizar/ })));
    await paso("Confirmar", async () => { const l = page.getByRole("button", { name: /Sí, finalizar/ }); if (await l.count()) await l.first().evaluate((el) => { el.click(); el.click(); }); });
    // Lo que la medición mejorada de Google mira sola: un enlace con texto, un
    // formulario con un mail, el historial y un mail escrito en la pantalla.
    await page.evaluate((mail) => {
      const d = document.createElement("div");
      d.innerHTML = `<p>${mail}</p><form id="f1" onsubmit="return false"><input name="email" type="email" value="${mail}"><button>ok</button></form><a id="a1" target="_blank" href="https://wa.me/?text=${encodeURIComponent("SECRETO " + mail)}">x</a>`;
      document.body.append(d);
      history.pushState({}, "", "/#amigo=ana1234&secreto=1");
    }, PII);
    await page.waitForTimeout(500);
    await page.evaluate(() => { document.querySelector("#f1 input").dispatchEvent(new Event("change", { bubbles: true })); document.querySelector("#f1 button").click(); document.querySelector("#a1").click(); scrollTo(0, 1e6); });
    await page.waitForTimeout(6000);
  }
  if (reprender) {
    const tog = page.getByText("Medir el uso de la app").first();
    await paso("Perfil", () => page.locator('[aria-label*="erfil"]').first().evaluate((el) => el.click()));
    await paso("interruptor", () => tog.evaluate((el) => (el.closest("button") || el.closest("label") || el.closest("div").parentElement.querySelector('button,[role="switch"]')).click()));
    await page.waitForTimeout(5000);
  }
  await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("pagehide")); }).catch(() => {});
  await page.waitForTimeout(2500);
  await ctx.close(); await srv.httpServer.close();
  const texto = JSON.stringify(ev);
  return { nombre, google, ev, malo: /SECRETO|example\.com|wa\.me|amigo|ana1234|tv\.1|"em"|kilos|"ecid"/.exec(texto)?.[0] || null, errores: errores.slice(0, 3) };
}
const ver = (r) => {
  console.log(`\n== ${r.nombre}: google=[${r.google}] eventos=${r.ev.length} malo=${r.malo} errores=${r.errores}`);
  r.ev.forEach((e) => console.log("  ", e.host, e.en, Object.entries(e).filter(([k]) => /^(ep|epn|up|upn)\.|^(dl|dt|dr|em|ec_mode|uid|gcs|gcd|npa)$/.test(k)).map(([k, v]) => `${k}=${String(v).slice(0, 90)}`).join(" ")));
};
const rs = [];
rs.push(await caso("prendida", CON, { hacer: true }));
if (!process.env.SOLO) {
  rs.push(await caso("No en Perfil", CON, { extra: { modusfit_no_medir: "1" } }));
  for (const z of ["Europe/Madrid", "Africa/Ceuta", "Asia/Nicosia"]) rs.push(await caso(z, CON, { zona: z }));
  rs.push(await caso("de No a Sí", CON, { extra: { modusfit_no_medir: "1" }, reprender: true }));
  rs.push(await caso("bandera apagada", SIN, { hacer: true }));
}
rs.forEach(ver);
const [on, ...resto] = rs, nombres = on.ev.map((e) => e.en);
const una = (n) => nombres.filter((x) => x === n).length === 1;
const bien = nombres.includes("screen_view") && una("entrenamiento_iniciado") && una("entrenamiento_finalizado") && rs.every((r) => !r.malo && !r.errores.length) && resto.every((r) => r.nombre === "de No a Sí" ? r.google.length > 0 : !r.google.length && !r.ev.length);
console.log(bien ? "\nBIEN" : "\nMAL");
await b.close(); process.exit(bien ? 0 : 1);
