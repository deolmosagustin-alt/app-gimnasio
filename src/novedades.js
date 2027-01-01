// EL HISTORIAL DE NOVEDADES (22/12, pedido: "que los cambios tengan en cuenta
// el último login del usuario y que le informe de todos los cambios que están
// desde que no se loguea"). Sin React y con pruebas (novedades.test.js).
//
// CADA CAMBIO VISIBLE QUE SE PUBLICA SUMA SU RENGLÓN AL FINAL, con el número
// que sigue. Lo que ordena es el número y no la fecha: la marca de cada
// persona es "hasta qué número le contamos", así no depende del reloj del
// teléfono ni de cuántas veces abrió la app sin llegar a verlas.
//   n: el número · fecha: cuándo se publicó (sólo se muestra)
//   clave: de qué función habla. Si un renglón posterior tiene la misma, el
//     viejo no se cuenta más: vale cómo quedó.
//   sacada: true si la función ya no existe (no se cuenta ni se lista)
//   peso: 3 cambia cómo usás la app · 2 función nueva · 1 detalle
//   para(ctx): a quién le sirve (ctx: { descargas, google, android })
//   t: el título · di: lo que dice Kettle, en primera persona
//   f: la función de funciones.js que da la pieza; o tab, sel y toca
export const HISTORIAL = [
  { n: 1, fecha: "2026-11-26", clave: "extra", peso: 2, f: "extra", t: "Un ejercicio sólo por hoy", di: "¿Hoy tenés ganas de un ejercicio más? Sumalo desde este botón. Mañana ya no está." },
  { n: 2, fecha: "2026-11-26", clave: "queves", peso: 1, f: "queves", t: "Elegís cuánto ver en cada serie", di: "¿Te muestro de más? Elegí cuánto querés ver en cada serie." },
  { n: 3, fecha: "2026-11-28", clave: "lado", peso: 2, f: "lado", t: "Izquierda y derecha", di: "Ahora anoto cada mano por separado." },
  { n: 4, fecha: "2026-12-04", clave: "plan", peso: 2, f: "plan", t: "Planificar con IA, por pasos", di: "Contame qué querés lograr y te armo la meta de cada semana." },
  { n: 5, fecha: "2026-12-04", clave: "amigos", peso: 1, f: "amigos", para: (c) => c.google, t: "Amigos por su nombre", di: "Para sumar a alguien me alcanza con su nombre." },
  { n: 6, fecha: "2026-12-18", clave: "kettle", peso: 2, f: "pedidos", t: "Kettle mira tus entrenamientos", di: "Ya leí todo lo que anotaste. Preguntame cómo venís." },
  { n: 7, fecha: "2026-12-21", clave: "pesas", peso: 2, f: "pesas", t: "Tu semana, en las pesas", di: "Cada pesa lleva grabado lo que toca ese día. Tocá una y vamos." },
  { n: 8, fecha: "2026-12-21", clave: "sello", peso: 2, f: "sello", para: (c) => c.descargas, t: "Saltear la descarga", di: "¿Te sentís bien? Tocá el sello y salteamos la descarga." },
  { n: 9, fecha: "2026-12-21", clave: "marcas", peso: 2, f: "marcas", t: "La vez pasada y tu récord, juntos", di: "Arriba de cada serie te dejo la vez pasada y tu récord." },
  { n: 10, fecha: "2026-12-22", clave: "lado", peso: 3, f: "lado", t: "Cada lado, por separado", di: "¿Un lado te cuesta más? Tocá «A un lado» y anoto cada uno con sus reps." },
  { n: 11, fecha: "2026-12-22", clave: "campana", peso: 2, f: "campana", t: "Una campana por serie", di: "Si superás tu mejor marca en esa serie, toco la campana." },
  { n: 12, fecha: "2026-12-22", clave: "sello", peso: 2, f: "sello", para: (c) => c.descargas, t: "El sello te pregunta", di: "¿Toca descarga y no la querés? Tocá el sello. Te pregunto antes, por las dudas." },
  { n: 13, fecha: "2026-12-22", clave: "evolucion", peso: 2, f: "evolucion", t: "Tu evolución, con el dedo", di: "Pasá el dedo por la gráfica y te leo cada día." },
  { n: 14, fecha: "2026-12-22", clave: "chequeo", peso: 3, f: "chequeo", t: "Un chequeo cada 4 semanas", di: "Cada cuatro semanas te pido peso, cintura y una foto. Después comparamos." },
  { n: 15, fecha: "2026-12-22", clave: "abanico", peso: 1, f: "marcasciclo", t: "Tus marcas del ciclo", di: "Un ciclo entero, ejercicio por ejercicio. Fijate cuánto cambió cada uno." },
  { n: 16, fecha: "2026-12-22", clave: "corregir", peso: 3, f: "pedidos", t: "Kettle corrige tus marcas", di: "¿Anotaste mal una serie, aunque sea del lunes? Decímelo y la arreglamos." },
  { n: 17, fecha: "2026-12-22", clave: "privacidad", peso: 2, f: "privacidad", para: (c) => c.google, t: "Elegís qué ven tus amigos", di: "¿Qué comparto con tus amigos y qué me guardo? Lo decidís vos." },
  { n: 18, fecha: "2026-12-22", clave: "alinstante", peso: 2, tab: "entrenador_ia", sel: '[data-recorrido="escribir"]', t: "Kettle contesta al instante", di: "Preguntame tu récord en un ejercicio. Me lo sé de memoria." },
  { n: 19, fecha: "2026-12-22", clave: "antesahora", peso: 1, f: "chequeo", t: "Tus fotos, antes y ahora", di: "Antes de cada foto te recuerdo cómo sacarla igual. Con dos, deslizás el dedo y ves el cambio." },
  { n: 20, fecha: "2026-12-23", clave: "ayuda", peso: 1, tab: "rutina", t: "Kettle te explica la app", di: "Si algo no se entiende, tocá el signo de pregunta. Voy y te lo muestro en su lugar." },
  { n: 21, fecha: "2026-12-23", clave: "profe", peso: 1, f: "entrenador", para: (c) => c.google, t: "Las rutinas de tu profe", di: "Cuando tu profe te mande una rutina, me avisás si la querés o no." },
  { n: 22, fecha: "2026-12-23", clave: "evolucion", peso: 2, f: "evolucion", t: "Tocá cada punto de tu evolución", di: "Tocá un punto y te digo qué hiciste ese día." },
  { n: 23, fecha: "2026-12-23", clave: "calendario", peso: 1, f: "historial", t: "El calendario, más claro", di: "Los días que viniste se pintan enteros, con el color de lo que hiciste." },
  { n: 24, fecha: "2026-12-23", clave: "paron", peso: 2, f: "progresion", t: "Volver después de un parón", di: "¿Tres semanas sin hacer un ejercicio? Volvés con un 10 % menos. Sin apuro." },
  { n: 25, fecha: "2026-12-23", clave: "ladoprogresion", peso: 2, f: "lado", t: "Cada lado a su ritmo", di: "El lado que hizo menos suma una rep. El otro lo espera hasta emparejar." },
  { n: 26, fecha: "2026-12-23", clave: "borrado", peso: 1, f: "google", para: (c) => c.google, t: "Lo borrado, borrado en todos lados", di: "Lo que borrás en un teléfono ya no vuelve desde el otro." },
  { n: 27, fecha: "2026-12-23", clave: "bloquear", peso: 2, f: "bloquear", para: (c) => c.google, t: "Reportar y bloquear", di: "¿Alguien te molesta? Tocá los tres puntos de su perfil. No se entera." },
  { n: 28, fecha: "2026-12-23", clave: "alternar", peso: 2, f: "marcas", t: "La vez pasada o tu récord", di: "Tocá esta marca y pasa a tu récord. ¿Está mal? Mantenelo apretado y lo corregís." },
  { n: 29, fecha: "2026-12-28", clave: "candado", peso: 1, f: "iniciar", t: "Primero, iniciar la sesión", di: "Si anotás sin iniciar la sesión, te llevo al botón. Lo que escribiste no se pierde." },
  { n: 30, fecha: "2026-12-28", clave: "avisosdiseno", peso: 2, f: "avisos", para: (c) => c.android, t: "Las notificaciones, con otro diseño", di: "Actualizá la app desde Google Play y tus avisos llegan con diseño nuevo." },
  { n: 31, fecha: "2026-12-28", clave: "widgetkettle", peso: 1, f: "widgets", para: (c) => c.android, t: "Mis consejos, en el widget", di: "Actualizá la app y tocá lo que digo en mi widget: hay más de un consejo." },
  { n: 32, fecha: "2026-12-28", clave: "balanza", peso: 2, f: "balance", t: "La balanza, a tu elección", di: "Tocá un lado de la balanza y elegí qué comparar: un músculo o medio cuerpo." },
  { n: 33, fecha: "2026-12-28", clave: "calendario", peso: 1, f: "historial", t: "El calendario, otra vez de papel", di: "Cada día que viniste lleva el color de lo que hiciste. Tocalo y te cuento." },
  { n: 34, fecha: "2026-12-31", clave: "vibra", peso: 1, f: "descanso", para: (c) => c.android, t: "El teléfono vibra", di: "Actualizá la app y vas a sentir cada serie guardada y el final del descanso." },
  { n: 35, fecha: "2026-12-31", clave: "rangos", peso: 3, f: "rango", t: "Tus rangos, más a la vista", di: "Tocá un músculo y te digo qué serie te falta para subir. También ves la insignia en Rutina." },
];

const ultimo = (h) => h.reduce((m, x) => Math.max(m, x.n), 0);
export const ULTIMA_NOVEDAD = ultimo(HISTORIAL);
// Lo que sigue en pie: sin lo que se sacó ni lo que después cambió.
export function vigentes(historial = HISTORIAL) {
  const tope = new Map();
  for (const x of historial) tope.set(x.clave, Math.max(tope.get(x.clave) || 0, x.n));
  const sacadas = new Set(historial.filter((x) => x.sacada && tope.get(x.clave) === x.n).map((x) => x.clave));
  return historial.filter((x) => tope.get(x.clave) === x.n && !sacadas.has(x.clave));
}
// Las tandas de antes del historial (21/12 y 22/12) guardaban su fecha.
const PRIMERA_TANDA = "2026-12-21";
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const hastaLaFecha = (h, f, incluye) => h.reduce((m, x) => (x.fecha < f || (incluye && x.fecha === f) ? Math.max(m, x.n) : m), 0);

// HASTA DÓNDE LE CONTAMOS. Con marca, la más adelantada entre los ajustes (que
// viajan a la nube) y la del teléfono. Sin marca:
//  - quien recién empieza arranca al día: todo es nuevo para esa persona. Queda
//    anotado cuándo y en qué número (`inicio`), aparte de la marca: si después
//    vincula una cuenta de antes, con entrenamientos anteriores a ese día, ese
//    inicio no vale y no le tapa nada;
//  - quien vio una tanda de las de antes, desde esa tanda;
//  - quien no vio ninguna, desde la última vez que entrenó, y a lo sumo desde
//    antes de la primera tanda. La fecha de una sesión la pone el teléfono: si
//    está en el futuro o rota, el tope la corrige.
export function hastaDonde({ marca = null, local = null, tanda = null, tandaLocal = null, inicio = null, sesiones = 0, antesDelInicio = 0, ultimaSesion = "" } = {}, historial = HISTORIAL) {
  const marcas = [marca, local].map((x) => (x === null || x === "" ? NaN : Number(x))).filter((x) => Number.isFinite(x) && x >= 0);
  if (marcas.length) return Math.max(...marcas);
  if (sesiones < 3) return ultimo(historial);
  if (Number.isFinite(inicio?.n) && antesDelInicio < 3) return inicio.n;
  const vista = [tanda, tandaLocal].filter((x) => FECHA.test(x || "")).sort().pop();
  if (vista) return hastaLaFecha(historial, vista, true);
  const desde = FECHA.test(ultimaSesion || "") && ultimaSesion < PRIMERA_TANDA ? ultimaSesion : PRIMERA_TANDA;
  return hastaLaFecha(historial, desde, false);
}

export const MAX_PASOS = 4;
const ORDEN = ["rutina", "progreso", "social", "rutinas", "entrenador_ia", "perfil"];
// Qué contarle: `pasos`, lo más importante de lo que le sirve (a lo sumo
// cuatro, ordenado por pestaña para no ir y volver), y `todas`, la lista
// entera desde su marca, de la más nueva a la más vieja.
export function novedadesDesde(marca, ctx = {}, { historial = HISTORIAL, tabDe = (x) => x.tab, max = MAX_PASOS } = {}) {
  const todas = vigentes(historial).filter((x) => x.n > marca && (!x.para || x.para(ctx))).sort((a, b) => b.n - a.n);
  const pasos = [...todas].sort((a, b) => b.peso - a.peso || b.n - a.n).slice(0, max)
    .sort((a, b) => ORDEN.indexOf(tabDe(a)) - ORDEN.indexOf(tabDe(b)) || a.n - b.n);
  return { pasos, todas };
}
// Un detalle solo no interrumpe: espera a la próxima novedad de verdad o a
// juntarse con otros tres.
export const valeLaPena = (todas) => todas.some((x) => x.peso >= 2) || todas.length >= 4;

// EL AVISO QUE NADIE TOCA. Kettle se asoma una vez por día; si lo ignoraste
// tres días, no insiste con lo mismo (queda en el "?"). La marca no se mueve.
export function puedeAsomarse(aviso, hasta, hoy) {
  if (!aviso || aviso.hasta !== hasta) return true;
  return aviso.veces < 3 && aviso.dia !== hoy;
}
export const anotarAsomo = (aviso, hasta, hoy) => ({ hasta, dia: hoy, veces: aviso?.hasta === hasta ? aviso.veces + 1 : 1 });

// Para "ver todas": por fecha, con lo más nuevo primero.
export function porFecha(lista) {
  const g = [];
  for (const x of lista) { const u = g[g.length - 1]; if (u?.fecha === x.fecha) u.items.push(x); else g.push({ fecha: x.fecha, items: [x] }); }
  return g;
}
