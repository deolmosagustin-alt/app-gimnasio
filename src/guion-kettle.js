// LO QUE DICE KETTLE en la ayuda (22/12, pedido: "que te vaya explicando sea
// más como Kettle hablando"). En primera persona, frases cortas, sin emojis ni
// signos de exclamación. Cada paso: la pieza (sel), lo que hay que abrir antes
// (toca) y qué dice (di). Si cambia una pieza de la app, revisá su paso.
const EJ = ".ejercicio:not(.completo) > .ejercicio-cabecera";
const SOC = (n) => `[aria-label="Secciones de Social"] button:nth-child(${n})`;

export const GUION = {
  rutina: [
    { sel: ".selector-dias", di: "Acá elegís el día. Ya te dejé marcado el de hoy." },
    { sel: ".dia-hero .barra-cargada", di: "Por cada serie que hacés, cargo un disco. Barra llena, día terminado." },
    { sel: '[data-recorrido="iniciar"]', di: "Cuando llegues al gimnasio, tocá este botón y arranco el reloj." },
    { sel: ".ejercicio.abierto .foco-visor", toca: EJ, di: "Acá ya te escribí las reps y los kilos de hoy. Hacés la serie y tocás el ✓." },
    { sel: ".ejercicio.abierto .foco-refs", toca: EJ, di: "El reloj es lo que hiciste la vez pasada. Tocalo y te muestro tu récord." },
    { sel: 'section[aria-label="Tu plan"]', di: "Y esta es tu hoja. Si querés una meta para cada semana, la armamos." },
  ],
  progreso: [
    { sel: ".cajones-pizarra", di: "Cada cajón es una semana del ciclo. El de color entero es el de ahora." },
    { sel: ".pestanas-internas", di: "Acá cambiás de mirada: tu rango, tu historial, cada ejercicio y tus medidas." },
    { sel: ".figura-cuerpo", toca: '[data-seccion="rank"]', di: "Este sos vos. Tocá un músculo y te digo cuánto le falta para subir." },
  ],
  social: [
    { sel: ".casillero-chico", di: "Este es tu casillero. Así te ven tus amigos." },
    { sel: ".carrera", di: "Acá llevo la cuenta de quién fue más veces esta semana." },
    { sel: 'section[aria-label="Sumar amigos"]', toca: SOC(2), di: "¿Falta alguien? Buscalo por su nombre o mandale tu link por WhatsApp." },
  ],
  rutinas: [
    { sel: ".rack-kb", di: "Tu semana, en pesas como yo. Tocá una y vamos a ese día." },
    { sel: ".rack-acciones", di: "En Balance ves qué músculo quedó corto. En Cronograma cambiás los días." },
    { sel: 'section[aria-label="Armá tu rutina"]', di: "¿Querés otra? La armamos de cero, o le sacás una foto a la hoja de tu profe." },
    { sel: ".corcho", di: "Y estas ya están listas. Tocá una para verla entera." },
  ],
  entrenador_ia: [
    { sel: ".pizarra-ia .ia-tarjetas", di: "Este es mi lugar. Tocá un pedido y empiezo." },
    { sel: '[data-recorrido="escribir"]', di: "O escribime como te salga. También corrijo marcas y cambio tu rutina." },
  ],
  perfil: [
    { sel: ".socio-foto", di: "Tu carnet. Tocá la foto si querés cambiarla." },
    { sel: 'section[aria-label="Tu entrenamiento"]', di: "Acá me decís cómo entrenás: el ciclo, los descansos y qué ves en cada serie." },
    { sel: 'section[aria-label="La app"]', di: "Y acá, los avisos, el tema y el tamaño de la letra." },
  ],
};
// Cómo presenta cada tema en la guía completa.
export const TEMAS = {
  rutina: "Acá entrenás. Yo llevo las series, los descansos y los récords.",
  progreso: "Acá ves si lo que hacés está funcionando.",
  social: "Acá entrenás con amigos, aunque vayan a otro gimnasio.",
  rutinas: "Acá decidís qué toca cada día.",
  entrenador_ia: "Acá hablamos vos y yo.",
  perfil: "Acá me decís cómo te gusta entrenar.",
};
export const SIGUE = { rutina: "progreso", progreso: "social", social: "rutinas", rutinas: "entrenador_ia", entrenador_ia: "perfil" };
export const NOMBRES = { rutina: "Rutina", progreso: "Progreso", social: "Social", rutinas: "Rutinas", entrenador_ia: "Kettle", perfil: "Perfil" };

// Un texto largo se dice en varias frases, no en un bloque: se corta en los
// puntos y se juntan las cortas hasta `max` letras.
export function enFrases(texto, max = 92) {
  const r = [];
  for (const f of String(texto || "").split(/(?<=[.?])\s+/).filter(Boolean)) {
    const u = r[r.length - 1];
    if (u && u.length + f.length + 1 <= max) r[r.length - 1] = `${u} ${f}`; else r.push(f);
  }
  return r;
}
// Cuándo aparece cada palabra (ms) y cuánto dura la frase entera: al ritmo de
// quien habla, con una pausa después de una coma o un punto.
export function alHablar(frase, porLetra = 30) {
  let t = 0;
  const palabras = String(frase).split(/\s+/).filter(Boolean).map((p) => { const x = { p, t }; t += Math.max(70, p.length * porLetra) + (/[.,:?]$/.test(p) ? 130 : 0); return x; });
  return { palabras, dura: t };
}
// EL ENCUADRE (22/12, pedido: "mejoremos cómo se recuadra todo"). La pieza
// iluminada, Kettle y el globo son una sola composición: los mismos bordes a
// izquierda y derecha, el mismo aire entre la pieza y ellos, y los dos adentro
// del escenario (`techo` a `piso`: abajo van los controles, siempre ahí).
//   r: la pieza en la pantalla (null: no hay) · radio y aire: ver formaDe
//   W: el ancho de la pantalla · izq y an: la columna de la app
//   tam: Kettle · h: el alto del globo (nunca menos que Kettle)
export const SEPARA = 14, BORDE = 8, HUECO_MINIMO = 36;
const entre = (a, x, b) => Math.max(a, Math.min(b, x));
// Los bordes de la fila de Kettle y su globo. Con una pieza ancha, los de la
// pieza; con una chica (la foto del carnet), los de la columna.
export function filaDe({ r, aire = 8, W, izq, an, tam }) {
  const x = r ? Math.max(BORDE, r.left - aire) : 0, fin = r ? Math.min(W - BORDE, r.right + aire) : 0;
  const ancha = r && fin - x >= an * 0.7, f = ancha ? { x, w: Math.min(fin - x, an - 2 * BORDE) } : { x: izq + 16, w: an - 32 };
  const medio = r ? (x + fin) / 2 : 0, derecha = !!r && !ancha && medio > f.x + f.w / 2;
  return { ...f, hx: x, hw: fin - x, medio, derecha, globo: f.w - tam - SEPARA };
}
export function componer({ r, radio = 16, aire: pide = 8, W, izq, an, tam, h, techo, piso }) {
  // Una pieza chica (el reloj y la copa) no queda apretada: 42 de alto o más.
  const aire = r ? Math.max(pide, (42 - (r.bottom - r.top)) / 2) : pide;
  const f = filaDe({ r, aire, W, izq, an, tam }), alto = Math.max(h, tam);
  const kx = f.derecha ? f.x + f.w - tam : f.x, gx = f.derecha ? f.x : f.x + tam + SEPARA;
  const lado = f.derecha ? "izq" : "der";
  if (!r) { const y = Math.round(techo + Math.max(0, piso - techo - alto) / 2); return { debajo: true, lado, k: { x: kx, y }, v: { x: gx, y, w: f.globo }, ojos: [0.6, 0] }; }
  // Abajo de la pieza si entra; si no, arriba; si en ninguno, donde haya más
  // lugar, y la pieza se ilumina sólo hasta donde queda a la vista.
  const a = Math.max(techo, r.top - aire), b = Math.min(piso, r.bottom + aire), ocupa = alto + SEPARA;
  const debajo = piso - b >= ocupa || (a - techo < ocupa && piso - b >= a - techo);
  const fin = debajo ? Math.min(b, piso - ocupa) : b, top = Math.min(debajo ? a : Math.max(a, techo + ocupa), fin - HUECO_MINIMO);
  const y = debajo ? fin + SEPARA : top - ocupa, hh = fin - top;
  const dx = entre(-1, (f.medio - kx - tam / 2) / 90, 1);
  return {
    debajo, lado, hueco: { x: Math.round(f.hx), y: Math.round(top), w: Math.round(f.hw), h: Math.round(hh), r: Math.round(entre(12, radio + aire, Math.min(34, hh / 2, f.hw / 2))) },
    k: { x: kx, y: Math.round(debajo ? y : y + alto - tam) }, v: { x: gx, y: Math.round(debajo ? y : y + alto - h), w: f.globo },
    ojos: [dx, debajo ? -1 : 1], golpe: [dx * 8, debajo ? -SEPARA + 2 : SEPARA - 4],
  };
}
