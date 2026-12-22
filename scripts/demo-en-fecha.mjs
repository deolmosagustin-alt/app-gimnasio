// El perfil de muestra tiene las fechas del día en que se armó (npm run
// capturas -- --datos). Una prueba que hace como si fuera otro día lo corre
// semanas enteras, para que lo último anotado sea de esa semana y no del futuro.
import { readFileSync } from "node:fs";
const DIA = 86400000;
export async function demoEnFecha(page, ruta, fecha) {
  const datos = JSON.parse(readFileSync(ruta, "utf8"));
  const es = /20\d\d-\d\d-\d\d/g;
  const perfil = Object.values(JSON.parse(datos.gym_profiles_v2))[0];
  const ultima = perfil.trainingSessions.map((s) => s.date).sort().pop();
  const semanas = Math.floor((Date.parse(fecha) - Date.parse(ultima)) / (7 * DIA));
  const correr = (f) => { const t = Date.parse(f); return Number.isNaN(t) ? f : new Date(t + semanas * 7 * DIA).toISOString().slice(0, 10); };
  datos.gym_profiles_v2 = datos.gym_profiles_v2.replace(es, correr);
  await page.route("**/.taste-skill/demo-storage.json", (r) => r.fulfill({ json: datos }));
}
