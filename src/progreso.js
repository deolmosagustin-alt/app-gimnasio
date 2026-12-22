// LA LÓGICA DE LAS PIEZAS DE PROGRESO (21/12), sin React, para poder probarla
// (casos en progreso.test.js).

const DIA = 86400000;
const CADA = 28; // un chequeo cada cuatro semanas
const ms = (iso) => new Date(`${iso}T12:00:00`).getTime();
// Al mediodía y redondeado: un cambio de hora no corre la cuenta de días.
const diasEntre = (a, b) => Math.round((ms(b) - ms(a)) / DIA);
const sumarDias = (fecha, dias) => {
  const d = new Date(`${fecha}T12:00:00`);
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// La escala del abanico: números redondos y el cero siempre a la vista. Un
// cambio que se escapa (más de 2,5 veces) del resto no aplasta a los demás:
// la escala llega hasta el resto y ése se dibuja en el borde, con una flecha.
// "El resto" es el que le sigue o, con diez o más, el percentil 90.
function limiteAbanico(tamanos) {
  if (!tamanos.length) return 0;
  const s = [...tamanos].sort((a, b) => a - b), tope = s[s.length - 1];
  const resto = s.length < 10 ? s[Math.max(0, s.length - 2)] : s[Math.floor((s.length - 1) * 0.9)];
  return tope <= Math.max(5, resto) * 2.5 ? tope : resto;
}
export function escalaAbanico(cambios) {
  const vs = (cambios || []).filter((v) => Number.isFinite(v));
  const arriba = Math.max(5, limiteAbanico(vs.filter((v) => v > 0)));
  const abajo = limiteAbanico(vs.filter((v) => v < 0).map((v) => -v));
  // A lo sumo seis rayas, contando para arriba y para abajo.
  const paso = [5, 10, 20, 25, 50, 100, 200, 500].find((p) => Math.ceil(arriba / p) + Math.max(1, Math.ceil(abajo / p)) <= 5) || 1000;
  const hi = Math.ceil(arriba / paso) * paso;
  const lo = -Math.max(1, Math.ceil(abajo / paso)) * paso;
  const marcas = [];
  for (let v = lo; v <= hi; v += paso) marcas.push(v);
  return { lo, hi, marcas };
}

// Los chequeos: el primero empieza la primera vez que anotaste algo (una
// medida o una foto), y cada uno dura cuatro semanas desde que lo empezaste.
// Volver una semana antes, si venías de más de una semana sin anotar, también
// empieza uno nuevo; quien se pesa seguido sigue en el mismo.
export function chequeosDeMedidas(measurements = {}, photos = []) {
  const fechas = new Set();
  Object.values(measurements || {}).forEach((h) => { if (Array.isArray(h)) h.forEach((x) => { if (x?.date && Number.isFinite(x.value)) fechas.add(x.date); }); });
  (photos || []).forEach((p) => { if (p?.date) fechas.add(p.date); });
  const chequeos = [];
  [...fechas].sort().forEach((d) => {
    const c = chequeos[chequeos.length - 1];
    const pasaron = c ? diasEntre(c.desde, d) : CADA;
    if (pasaron >= CADA || (pasaron >= CADA - 7 && diasEntre(c.fechas[c.fechas.length - 1], d) > 7)) chequeos.push({ desde: d, fechas: [d] });
    else c.fechas.push(d);
  });
  return chequeos;
}

// Cuánto falta para el próximo, y cuál es el que está en curso: ninguno, si
// ya te toca el que sigue (aunque te hayas salteado varios).
export function estadoDelChequeo(chequeos, hoy) {
  const ultimo = chequeos?.[chequeos.length - 1] || null;
  const proximo = ultimo ? sumarDias(ultimo.desde, CADA) : hoy;
  const faltan = Math.max(0, diasEntre(hoy, proximo));
  return { proximo, faltan, avance: Math.max(0, 1 - faltan / CADA), actual: faltan > 0 ? ultimo : null };
}

// Lo último que anotaste en un chequeo, de una lista de una medida o de fotos.
export function ultimoDelChequeo(lista, chequeo) {
  return (lista || []).reduce((m, x) => (chequeo?.fechas.includes(x?.date) && (!m || x.date > m.date) ? x : m), null);
}

// Con qué se compara: lo último del chequeo de antes contra lo último de éste,
// cada uno con su fecha. Con un solo chequeo, lo primero contra lo último.
export function parDeChequeos(lista, chequeos) {
  const b = ultimoDelChequeo(lista, chequeos[chequeos.length - 1]);
  if (!b) return null;
  const a = chequeos.length > 1 ? ultimoDelChequeo(lista, chequeos[chequeos.length - 2])
    : lista.reduce((m, x) => (x.date < m.date ? x : m), b);
  return a && a.date !== b.date ? { a, b } : null;
}

// Los topes de lo que se puede anotar, en kg y cm: un 600 tipeado sin querer
// no queda como tu peso.
const RANGO_MEDIDA = { weight: [20, 400], waist: [30, 250], chest: [40, 250], arm: [10, 100], leg: [20, 150] };
export function medidaValida(tipo, valor) {
  const [min, max] = RANGO_MEDIDA[tipo] || [1, 999];
  return Number.isFinite(valor) && valor >= min && valor <= max;
}
