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
    { sel: ".ejercicio.abierto .foco-refs", toca: EJ, di: "El reloj es lo que hiciste la vez pasada. La copa, tu récord." },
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
// DÓNDE SE PONE Kettle para no tapar la pieza. `r`: la pieza en la pantalla;
// `alto` y `ancho`: la pantalla; `h`: lo que ocupa Kettle hablando. Va abajo si
// entra; si no, arriba; si no entra en ninguno, en el lado con más lugar, y la
// pieza se ilumina sólo hasta donde queda a la vista.
export function ubicar(r, alto, h, aire = 8, borde = 6) {
  const arriba = Math.max(borde, r.top - aire), abajo = Math.min(alto - borde, r.bottom + aire);
  const debajo = alto - abajo >= h || (arriba < h && alto - abajo >= arriba);
  const top = debajo ? arriba : Math.max(arriba, h), bottom = debajo ? Math.min(abajo, alto - h) : abajo;
  return { debajo, top: Math.min(top, bottom - 36), alto: Math.max(36, bottom - top) };
}
