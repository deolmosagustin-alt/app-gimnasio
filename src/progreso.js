// LA LÓGICA DE LAS PIEZAS DE PROGRESO (21/12), sin React, para poder probarla
// (casos en progreso.test.js).

const DIA = 86400000;
const ms = (iso) => new Date(`${iso}T12:00:00`).getTime();
const iso = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

// La escala del abanico: números redondos, el cero siempre a la vista, y
// hasta el 90 % de los cambios para que uno enorme (un ejercicio a peso
// corporal de 5 a 20 reps) no aplaste a los demás. Lo que pasa de ahí se
// dibuja en el borde con una flecha.
export function escalaAbanico(cambios) {
  const vs = (cambios || []).filter((v) => Number.isFinite(v));
  const p90 = (lista) => { if (!lista.length) return 0; const s = [...lista].sort((a, b) => a - b); return s.length < 10 ? s[s.length - 1] : s[Math.floor((s.length - 1) * 0.9)]; };
  const pos = vs.filter((v) => v > 0);
  // Si el más alto no se escapa mucho del resto (hasta 2,5 veces), entra entero.
  const tope = pos.length ? Math.max(...pos) : 0, p = p90(pos);
  const arriba = Math.max(5, tope <= p * 2.5 ? tope : p);
  const abajo = Math.max(0, p90(vs.filter((v) => v < 0).map((v) => -v)));
  const paso = arriba <= 10 ? 5 : arriba <= 25 ? 10 : arriba <= 60 ? 20 : 50;
  const hi = Math.ceil(arriba / paso) * paso;
  const lo = abajo > 0 ? -Math.ceil(abajo / paso) * paso : -paso;
  const marcas = [];
  for (let v = lo; v <= hi; v += paso) marcas.push(v);
  return { lo, hi, paso, marcas };
}

// Los chequeos: ventanas de 28 días desde la primera vez que anotaste algo
// (una medida o una foto). Cada ventana con datos es un chequeo, con sus
// fechas. Así, quien se pesa todos los días o una vez por mes tiene la misma
// cuenta: un chequeo cada cuatro semanas.
export function chequeosDeMedidas(measurements = {}, photos = []) {
  const fechas = new Set();
  Object.values(measurements || {}).forEach((h) => { if (Array.isArray(h)) h.forEach((x) => { if (x?.date && Number.isFinite(x.value)) fechas.add(x.date); }); });
  (photos || []).forEach((p) => { if (p?.date) fechas.add(p.date); });
  const orden = [...fechas].sort();
  if (!orden.length) return [];
  const t0 = ms(orden[0]);
  const porVentana = new Map();
  orden.forEach((d) => {
    const k = Math.floor((ms(d) - t0) / (28 * DIA));
    if (!porVentana.has(k)) porVentana.set(k, { n: k, desde: d, fechas: [] });
    porVentana.get(k).fechas.push(d);
  });
  return [...porVentana.values()].map((c) => ({ ...c, inicio: iso(t0 + c.n * 28 * DIA) }));
}

// Dónde estás: cuánto falta para el próximo chequeo, qué anotaste en los
// últimos 7 días (el chequeo "en curso") y con qué comparar.
export function estadoDelChequeo(chequeos, hoy) {
  if (!chequeos?.length) return { proximo: hoy, faltan: 0, avance: 1, actual: null, ultimo: null, anterior: null };
  const t0 = ms(chequeos[0].inicio);
  const ventanaHoy = Math.max(0, Math.floor((ms(hoy) - t0) / (28 * DIA)));
  const proximo = iso(t0 + (ventanaHoy + 1) * 28 * DIA);
  const ultimo = chequeos[chequeos.length - 1];
  const recientes = ultimo.fechas.filter((d) => ms(hoy) - ms(d) < 7 * DIA && d <= hoy);
  const actual = recientes.length ? { ...ultimo, desde: recientes[0], fechas: recientes } : null;
  // Si lo de estos días cae al principio de una ventana nueva, el chequeo
  // anterior es la ventana de antes; si no hay nada reciente, se compara el
  // último chequeo con el de antes.
  // Con un solo chequeo de varios días (quien se pesa seguido, el primer
  // mes), se compara su primer día con el último.
  const anterior = chequeos.length > 1 ? chequeos[chequeos.length - 2]
    : ultimo.fechas.length > 1 ? { ...ultimo, fechas: [ultimo.fechas[0]] } : null;
  const faltanCrudo = Math.round((ms(proximo) - ms(hoy)) / DIA);
  // Con el chequeo ya hecho en los últimos días, el próximo es en 4 semanas
  // desde ahí, no mañana.
  const yaHecho = actual && faltanCrudo <= 7;
  const prox = yaHecho ? iso(ms(actual.desde) + 28 * DIA) : proximo;
  const faltan = Math.round((ms(prox) - ms(hoy)) / DIA);
  return { proximo: prox, faltan, avance: Math.max(0, Math.min(1, 1 - faltan / 28)), actual, ultimo, anterior };
}

// El valor de una medida en un chequeo: el último que anotaste en esas fechas.
export function valorDelChequeo(measurements, tipo, chequeo) {
  if (!chequeo) return null;
  const fechas = new Set(chequeo.fechas);
  const h = (measurements?.[tipo] || []).filter((x) => fechas.has(x.date) && Number.isFinite(x.value)).sort((a, b) => (a.date < b.date ? 1 : -1));
  return h.length ? h[0].value : null;
}

// Los topes de lo que se puede anotar, en kg y cm: un 600 tipeado sin querer
// no queda como tu peso.
export const RANGO_MEDIDA = { weight: [20, 400], waist: [30, 250], chest: [40, 250], arm: [10, 100], leg: [20, 150] };
export function medidaValida(tipo, valorKgOCm) {
  const r = RANGO_MEDIDA[tipo] || [1, 999];
  return Number.isFinite(valorKgOCm) && valorKgOCm >= r[0] && valorKgOCm <= r[1];
}
