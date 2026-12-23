// LO QUE KETTLE PROPONE, LEÍDO CON CUIDADO (22/12/2026). La IA escribe sus
// propuestas en bloques (###ACCION###{…}###FIN###) y no siempre salen bien: la
// respuesta se corta por la mitad, sobra una coma, falta el ###FIN###, un
// número viene entre comillas o el día con otra tilde. Acá se lee todo eso, y
// se arman los planes de Kettle respetando el día (un ejercicio que está en dos
// días se planifica por día, como sus marcas).
// Sin React ni catálogo. Pruebas: src/kettle-acciones.test.js.
import { copiasDeRutina, deAPoco, suenaAPesoCorporal, ultimaDeCopia } from "./entrenamiento.js";
import { displayToKg, kgToDisplay } from "./utils.js";

/* ------------------------------ los bloques ------------------------------ */
const NOMBRES = "ACCI[OÓ]N|PREGUNTA|CONSULTA";
const MARCA = (n) => new RegExp(`(?:\`\`\`\\w*\\s*)?###\\s*(?:${n})\\s*###`, "i");
const PATRON = { ACCION: "ACCI[OÓ]N", PREGUNTA: "PREGUNTA", CONSULTA: "CONSULTA" };
const FIN = /^\s*(?:```)?\s*###\s*FIN\s*###\s*(?:```)?/i;

// Dónde termina el objeto que abre en `desde` (contando llaves, sin mirar las
// de adentro de un texto). -1 si no cierra: la respuesta se cortó.
function finDelObjeto(s, desde) {
  let hondo = 0, enTexto = false;
  for (let i = desde; i < s.length; i++) {
    const c = s[i];
    if (enTexto) { if (c === "\\") i++; else if (c === '"') enTexto = false; continue; }
    if (c === '"') enTexto = true;
    else if (c === "{" || c === "[") hondo++;
    else if ((c === "}" || c === "]") && --hondo === 0) return i + 1;
  }
  return -1;
}
function interpretar(json) {
  try { return JSON.parse(json); } catch { /* se prueba arreglado */ }
  // Comas de más antes de cerrar: lo que más se les escapa.
  try { return JSON.parse(json.replace(/,\s*([}\]])/g, "$1")); } catch { return null; }
}
// El primer bloque de ese nombre: { text (sin el bloque), datos, roto }.
// `roto`: el bloque estaba pero no se entiende (cortado o mal escrito).
export function leerBloque(texto, nombre) {
  const s = String(texto || "");
  const m = s.match(MARCA(PATRON[nombre]));
  if (!m) return { text: s, datos: null, roto: false };
  const antes = s.slice(0, m.index), resto = s.slice(m.index + m[0].length);
  const abre = resto.search(/\S/) >= 0 && /^\s*(?:```\w*\s*)?\{/.test(resto) ? resto.indexOf("{") : -1;
  const cierra = abre >= 0 ? finDelObjeto(resto, abre) : -1;
  const datos = cierra > 0 ? interpretar(resto.slice(abre, cierra)) : null;
  let despues = "";
  if (cierra > 0) despues = resto.slice(cierra).replace(FIN, "");
  else { const f = resto.search(/###\s*FIN\s*###/i); if (f >= 0) despues = resto.slice(f).replace(FIN, ""); }
  const ok = !!datos && typeof datos === "object" && !Array.isArray(datos);
  return { text: `${antes}${despues}`.trim(), datos: ok ? datos : null, roto: !ok };
}
// Lo que nunca tiene que verse: bloques de más y marcas sueltas.
export function sinBloques(texto) {
  let s = String(texto || "");
  for (let k = 0; k < 6; k++) {
    const n = Object.keys(PATRON).find((x) => MARCA(PATRON[x]).test(s));
    if (!n) break;
    s = leerBloque(s, n).text;
  }
  return s.replace(/###\s*FIN\s*###/gi, "").trim();
}
// Lo que se ve mientras escribe: hasta el primer bloque, aunque su marca esté
// a medio llegar ("##", "###ACC"). Un título con ### no corta nada.
export function borradorVisible(texto) {
  const s = String(texto || "");
  const m = s.match(new RegExp(`(?:\`\`\`\\w*\\s*)?###\\s*(?:${NOMBRES}|FIN)`, "i"));
  if (m) return s.slice(0, m.index).trimEnd();
  return s.replace(/#{1,3}\s?[A-ZÓ]{0,8}$/, "").trimEnd();
}

// Con el modelo de respaldo, la acción llega con otra forma (visto el 22/12):
// {"config":{…}} en vez de "type", o "ejercicio" en vez de "exercise".
const OTRO_NOMBRE = { ejercicio: "exercise", tipo_de_accion: "type", accion: "type", repeticiones: "reps", peso: "kg", serie: "setIndex", fecha_nueva: "fechaNueva", nuevo_ejercicio: "nuevoEjercicio", operacion: "op" };
export function normalizarAccion(datos, tipos) {
  if (!datos || typeof datos !== "object" || Array.isArray(datos)) return null;
  const arreglar = (o) => (o && typeof o === "object" && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).map(([k, v]) => { const n = Object.hasOwn(OTRO_NOMBRE, k) && !(OTRO_NOMBRE[k] in o) ? OTRO_NOMBRE[k] : k; return [n, ["series", "sets", "metas"].includes(n) && Array.isArray(v) ? v.map(arreglar) : v]; })) : o);
  let out = arreglar(datos);
  const suelta = Object.keys(out).filter((k) => tipos.test(k) && out[k] && typeof out[k] === "object" && !Array.isArray(out[k]));
  if (!out.type && suelta.length === 1) out = { ...arreglar(out[suelta[0]]), type: suelta[0] };
  // Una rutina entera sin "type" (22/12): antes se la volvía a pedir a la IA.
  if (!out.type && typeof out.name === "string" && Array.isArray(out.days) && out.days.length && tipos.test("crear_rutina")) out = { ...out, type: "crear_rutina" };
  return typeof out.type === "string" && out.type ? out : null;
}
// Lo que el modelo completa por su cuenta al corregir o borrar y la persona no
// dijo: qué serie era, "todas", o las reps de antes. Sin eso, si hay más de una
// posible, la app pregunta cuál. `dicho`: sus últimos mensajes.
export function sinInventar(accion, dicho) {
  if (!["corregir_serie", "borrar_serie"].includes(accion?.type)) return accion;
  const t = String(dicho || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), out = { ...accion };
  const tiene = (v) => new RegExp(`(^|[^\\d])${String(v).replace(".", "[.,]")}([^\\d]|$)`).test(t);
  if (out.setIndex != null && !/seri|primer|segund|tercer|cuart|quint|ultim|\b(la|s) ?\d\b/.test(t)) delete out.setIndex;
  if (out.todas && !/tod[ao]s|ambas|las (dos|tres|cuatro|\d)\b|series/.test(t)) delete out.todas;
  if (out.todas) delete out.setIndex;
  // Las mismas reps de antes no son un cambio (y a "todas" se las pisaría).
  if (out.reps != null && String(out.reps) === String(out.repsAntes ?? "")) delete out.reps;
  if (out.repsAntes != null && !tiene(out.repsAntes)) delete out.repsAntes;
  if (out.reps != null && !tiene(out.reps) && !/(una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|\d) ?(rep|mas|menos|x|por)?/.test(t)) delete out.reps;
  return out;
}

/* ------------------------- los números y los pesos ------------------------ */
// "82,5", "82.5 kg" y 82.5 son lo mismo; lo que no es un número, null.
export function numero(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const m = String(v ?? "").trim().replace(",", ".").match(/^-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}
// La serie: 0 es la primera. null si no la dice o no es una posición.
export const indiceDeSerie = (v) => { const n = numero(v); return n != null && n >= 0 && Number.isInteger(n) ? n : null; };
// Kettle lee y escribe los pesos en la unidad de la persona; las acciones
// trabajan en kilos. Se convierte una sola vez, al recibir la respuesta.
export function accionEnKilos(accion, unidad) {
  if (!accion || unidad !== "lbs") return accion;
  const aKg = (v) => { const n = numero(v); return n == null ? v : displayToKg(n, "lbs"); };
  const conKg = (o) => (o && typeof o === "object" ? { ...o, ...(o.kg != null ? { kg: aKg(o.kg) } : {}), ...(o.kgAntes != null ? { kgAntes: aKg(o.kgAntes) } : {}) } : o);
  const out = conKg(accion);
  return {
    ...out,
    // El peso corporal a veces llega como una medida más ("valor").
    ...(out.tipo === "weight" && out.valor != null ? { valor: aKg(out.valor) } : {}),
    ...(out.bodyWeightKg != null ? { bodyWeightKg: aKg(out.bodyWeightKg) } : {}),
    ...(Array.isArray(out.metas) ? { metas: out.metas.map(conKg) } : {}),
    ...(Array.isArray(out.sets) ? { sets: out.sets.map(conKg) } : {}),
    ...(Array.isArray(out.series) ? { series: out.series.map(conKg) } : {}),
  };
}

/* --------------------------------- el día --------------------------------- */
const limpio = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
// Los días que corresponden a lo que pidió, el mejor primero: el nombre igual,
// después el que tiene todas sus palabras ("piernas" en "Piernas A"; "dia 1" no
// es "Día 10"), después al revés ("Día 1 Push" para "Push").
export function buscarDias(dias, orden, pedido) {
  const q = limpio(pedido);
  if (!q) return [];
  const claves = (orden?.length ? orden : Object.keys(dias || {})).filter((dk) => dias?.[dk]);
  const pal = q.split(" ");
  const puntaje = (dk) => {
    const l = limpio(dias[dk].label);
    if (!l) return limpio(dk) === q ? 4 : 0;
    if (l === q || limpio(dk) === q) return 4;
    const suyas = l.split(" ");
    if (pal.every((p) => suyas.includes(p))) return 3;
    if (suyas.every((p) => pal.includes(p))) return 2;
    return q.length >= 3 && !/\d/.test(q) && l.includes(q) ? 1 : 0;
  };
  const con = claves.map((dk) => ({ dk, p: puntaje(dk) })).filter((x) => x.p > 0);
  const tope = Math.max(0, ...con.map((x) => x.p));
  return con.filter((x) => x.p === tope).map((x) => x.dk);
}
// Por nombre entre varias rutinas: el igual o, si no, los que lo contienen.
export function buscarPorTitulo(lista, pedido, nombreDe = (x) => x.name) {
  const q = limpio(pedido);
  if (!q) return [];
  const iguales = lista.filter((x) => limpio(nombreDe(x)) === q);
  return iguales.length ? iguales : lista.filter((x) => limpio(nombreDe(x)).includes(q));
}

/* --------------------------------- el plan -------------------------------- */
// A qué copias del ejercicio va el plan: con día, la de ese día; sin día, una
// por cada día que lo tenga. `dia` va sólo si está repetido.
export function copiasParaPlan(model, exerciseId, pedidoDeDia) {
  const todas = copiasDeRutina(model).filter((c) => c.id === exerciseId);
  if (!limpio(pedidoDeDia)) return { copias: todas };
  const claves = buscarDias(model?.days, model?.dayOrder, pedidoDeDia);
  const copias = todas.filter((c) => claves.includes(c.dayKey));
  // En un solo día no hay confusión posible: vale aunque el día venga mal.
  if (!copias.length && todas.length === 1) return { copias: todas };
  return copias.length ? { copias } : { copias: [], sinDia: true };
}
// Las metas de la IA para esas copias, de a poco y desde las marcas de cada
// serie en ese día. Sin `setIndex`, todas las series, cada una desde lo suyo.
// Devuelve [{ exerciseId, setIndex, dia?, entries }] en kilos.
export function planesDesdeMetas({ metas, copias, setIndex = null, logs, fechasPorDia, unidad = "kg", salto }) {
  const planes = [];
  copias.forEach((c) => {
    (c.sets || []).forEach((serie, i) => {
      if (setIndex != null && i !== setIndex) return;
      const ultima = ultimaDeCopia(logs, c, i, fechasPorDia);
      // Sin kilos sólo vale a peso corporal (lo dicen sus marcas o su nombre).
      if (metas.some((m) => !(m.kg > 0)) && (ultima ? ultima.kg > 0 : !suenaAPesoCorporal(c.name))) return;
      const entries = deAPoco(metas.map((m) => ({ ...m, kg: kgToDisplay(m.kg, unidad) })), {
        base: ultima ? { kg: kgToDisplay(ultima.kg, unidad), reps: ultima.reps } : null,
        repRange: serie.repRange,
        salto,
      }).map((m) => ({ ...m, kg: displayToKg(m.kg, unidad) }));
      planes.push({ exerciseId: c.id, setIndex: i, ...(c.repetido ? { dia: c.dayKey } : {}), entries });
    });
  });
  return planes;
}
// "serie 1", "series 1 y 2", "series 1 a 3".
export function textoDeSeries(indices) {
  const n = [...indices].sort((a, b) => a - b).map((i) => i + 1);
  if (n.length === 1) return `serie ${n[0]}`;
  if (n.length === 2) return `series ${n[0]} y ${n[1]}`;
  return n.every((x, i) => i === 0 || x === n[i - 1] + 1) ? `series ${n[0]} a ${n.at(-1)}` : `series ${n.slice(0, -1).join(", ")} y ${n.at(-1)}`;
}
// Las series con las mismas metas, juntas, para leerlas de una vez.
export function agruparPlanes(planes) {
  const grupos = new Map();
  planes.forEach((p) => {
    const k = JSON.stringify([p.exerciseId, p.dia || null, p.entries]);
    if (!grupos.has(k)) grupos.set(k, { exerciseId: p.exerciseId, dia: p.dia || null, entries: p.entries, series: [] });
    grupos.get(k).series.push(p.setIndex);
  });
  return [...grupos.values()];
}

/* ------------------------------ lo que se manda --------------------------- */
// "8-10 | 8-10 | 8-10" es "3x8-10"; "3-5, 3-5, 8-10" es "2x3-5, 1x8-10".
export function seriesCortas(sets) {
  const out = [];
  (sets || []).forEach((s) => {
    const r = String(s?.repRange || "").trim();
    const u = out.at(-1);
    if (u && u.r === r) u.n++; else out.push({ r, n: 1 });
  });
  return out.map((x) => (x.r ? `${x.n}x${x.r}` : `${x.n}`)).join(", ");
}
// Series ya escritas, juntando las iguales que van seguidas: "2 series de 9
// reps con 80 kg, 1 serie de 8 reps con 80 kg".
export function juntarSeries(textos) {
  const grupos = [];
  textos.forEach((t) => { const g = grupos[grupos.length - 1]; if (g && g.t === t) g.n++; else grupos.push({ t, n: 1 }); });
  return grupos.map(({ t, n }) => `${n} ${n === 1 ? "serie" : "series"} ${t === "sin marca" ? t : `de ${t}`}`).join(", ");
}
