// Arma la página que compara tres maneras de abrir la app (rama previa-arranque,
// SÓLO para medir: no va a main). dist/index.html es la página de medición;
// dist/medir/<variante>.html, la app de verdad con la sonda y el perfil de muestra.
import { build } from "vite";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, rmSync, cpSync, mkdirSync } from "node:fs";

const leer = (f) => readFileSync(f, "utf8");
// Social de muestra: en la app publicada esas ramas no existen (sólo en desarrollo).
const socialDeMuestra = {
  name: "medir-social", enforce: "pre",
  transform(codigo, id) {
    if (!/src[\\/](App\.jsx|social\.js)$/.test(id.split("?")[0])) return null;
    return codigo
      .replace(/import\.meta\.env\.DEV(?= && demoSocialMarcado\(\))/g, "true")
      .replace(/import\.meta\.env\.DEV(?= && (typeof localStorage !== "undefined" && )?localStorage\.getItem\("modusfit_demo_social"\))/g, "true");
  },
};
const cambiar = (archivo, pares) => {
  let t = leer(archivo);
  for (const [a, b] of pares) { if (!t.includes(a)) throw new Error(`${archivo}: no está "${a}"`); t = t.replace(a, b); }
  writeFileSync(archivo, t);
};
// Nada sale del teléfono: la app medida no puede conectarse a ningún lado.
const CSP = "default-src 'self' 'unsafe-inline' data: blob:; connect-src data: blob:; worker-src 'none'; frame-src 'none'; form-action 'none'";
const sonda = leer("medir/sonda.js").replace("__MUESTRA__", () => leer("medir/muestra.json").replace(/</g, "\\u003c"));

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/medir", { recursive: true });
cpSync("public", "dist", { recursive: true });
const archivos = {};
async function variante(nombre) {
  const salida = `dist-${nombre}`;
  await build({ logLevel: "warn", plugins: [socialDeMuestra], build: { outDir: salida, emptyOutDir: true, copyPublicDir: false, reportCompressedSize: false } });
  cpSync(`${salida}/assets`, "dist/assets", { recursive: true });
  const html = leer(`${salida}/index.html`);
  archivos[nombre] = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  writeFileSync(`dist/medir/${nombre}.html`, html.replace("<head>", () => `<head><meta http-equiv="Content-Security-Policy" content="${CSP}"><meta name="robots" content="noindex"><meta name="google" content="notranslate"><script>${sonda}</script>`));
  rmSync(salida, { recursive: true, force: true });
}
const guardados = ["src/arranque.js", "index.html", "src/App.jsx"].map((f) => [f, leer(f)]);
const reponer = () => guardados.forEach(([f, t]) => writeFileSync(f, t));
try {
  await variante("tope");
  cambiar("src/arranque.js", [["PRESUPUESTO_MS = 2000", "PRESUPUESTO_MS = 30000"], ["}, 6000);", "}, 26000);"], ["quitarArranque, 9000", "quitarArranque, 29000"], ["terminarArranque, 9600", "terminarArranque, 29600"]]);
  cambiar("index.html", [["}, 10000);", "}, 30000);"]]);
  await variante("todas");
  reponer();
  execFileSync("git", ["apply", "medir/publicada.patch"], { stdio: "inherit" });
  await variante("publicada");
} finally { reponer(); }
const todos = [...new Set(Object.values(archivos).flat())];
writeFileSync("dist/index.html", leer("medir/pagina.html").replace("__ARCHIVOS__", () => JSON.stringify(todos)));
console.log("listo", archivos);
