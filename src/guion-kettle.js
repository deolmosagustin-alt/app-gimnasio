// LO QUE DICE KETTLE en la ayuda (22/12, pedido: "que te vaya explicando sea
// más como Kettle hablando"). En primera persona, frases cortas, sin emojis ni
// signos de exclamación. Cada paso: la pieza (sel), lo que hay que abrir antes
// (toca) y qué dice (di). Si cambia una pieza de la app, revisá su paso.
const EJ = ".ejercicio:not(.completo) > .ejercicio-cabecera";
const SOC = (n) => `[aria-label="Secciones de Social"] button:nth-child(${n})`;

// LA VOZ (23/12, pedido: "que hable mejor"). Alguien del gimnasio que te da una
// mano: una idea por globo, lo que hay que hacer al final, un chiste seco cada
// tanto. Sin signos de exclamación, emojis ni nada que ya se vea en la pantalla,
// y sin arrancar dos pasos seguidos igual. Fuentes: mascotengine.com, guía de
// mascotas a partir de Duolingo ("Expressive, not exhausting": el gesto grande,
// sólo cuando importa) y uxcontent.com, cómo escribir para voz (lo importante,
// al final). `gesto` es con qué remata Kettle la frase.
export const GUION = {
  rutina: [
    { sel: ".selector-dias", gesto: "mira", di: "Te marqué el día de hoy. ¿Preferís otro? Cambialo." },
    { sel: ".dia-hero .barra-cargada", gesto: "contento", di: "Cada serie que hacés es un disco más. Barra llena, y a casa." },
    { sel: '[data-recorrido="iniciar"]', gesto: "guino", di: "Ni bien llegás, dale a este. Del reloj me ocupo yo." },
    { sel: ".ejercicio.abierto .foco-visor", toca: EJ, gesto: "fuerza", di: "Te anoté con cuánto vas hoy. Vos levantá, marcá el ✓ y seguimos." },
    { sel: ".ejercicio.abierto .foco-refs", toca: EJ, gesto: "mira", di: "Tu última vez y tu récord, en el mismo lugar. Tocalo y pasás de uno al otro." },
    { sel: 'section[aria-label="Tu plan"]', gesto: "pregunta", di: "¿Te sirve ir con un objetivo? Armamos uno para cada semana." },
  ],
  progreso: [
    { sel: ".cajones-pizarra", gesto: "fuerza", di: "Un cajón por semana, y cada vez más alto. Vas por el que tiene todo el color." },
    { sel: ".pestanas-internas", gesto: "mira", di: "Tu nivel, los días que viniste, cada ejercicio, tus medidas. Mirá lo que te importe hoy." },
    { sel: ".figura-cuerpo", toca: '[data-seccion="rank"]', gesto: "pregunta", di: "Este sos vos. ¿Cómo venís de pecho? Tocalo y te cuento cuánto le falta para subir." },
  ],
  social: [
    { sel: ".casillero-chico", gesto: "guino", di: "Tu casillero. Tus amigos te ven así, ni más ni menos." },
    { sel: ".carrera", gesto: "fuerza", di: "La carrera de la semana. El que más viene, más lejos llega." },
    { sel: 'section[aria-label="Sumar amigos"]', toca: SOC(2), gesto: "pregunta", di: "¿Falta alguien? Buscalo por su nombre o mandale tu link por WhatsApp." },
  ],
  rutinas: [
    { sel: ".rack-kb", gesto: "contento", di: "Te presento a la familia: una pesa por día. Tocá una y te llevo a entrenarlo." },
    { sel: ".rack-acciones", gesto: "pregunta", di: "¿Algún músculo quedó olvidado? Balance no perdona. Y en Cronograma movés los días." },
    { sel: 'section[aria-label="Armá tu rutina"]', gesto: "mira", di: "¿Tu profe te la dio en papel? Sacale una foto y la paso yo. O la armamos de cero." },
    { sel: ".corcho", gesto: "guino", di: "Si hoy no querés pensar, llevate una hecha." },
  ],
  entrenador_ia: [
    { sel: ".pizarra-ia .ia-tarjetas", gesto: "contento", di: "Este es mi rincón. Elegí uno de estos y me pongo a trabajar." },
    { sel: '[data-recorrido="escribir"]', gesto: "guino", di: "O escribime como a cualquiera. ¿Anotaste mal una serie? Avisame y la arreglamos." },
  ],
  perfil: [
    { sel: ".socio-foto", gesto: "guino", di: "Tu carnet de socio. Si la foto ya no se te parece, tocala." },
    { sel: 'section[aria-label="Tu entrenamiento"]', gesto: "mira", di: "Contame cómo entrenás: cuánto descansás, cuánto dura tu ciclo y qué querés ver en cada serie." },
    { sel: 'section[aria-label="La app"]', gesto: "contento", di: "Lo último: los avisos, el modo claro y el tamaño de la letra. A tu gusto." },
  ],
};
// Cómo presenta cada tema en la guía completa.
export const TEMAS = {
  rutina: "Donde se transpira. Vos levantás y yo llevo la cuenta.",
  progreso: "¿Está dando resultado? Vamos a los números.",
  social: "Tus amigos, aunque entrenen en otro gimnasio.",
  rutinas: "Tu semana la decidís vos. Yo te la ordeno.",
  entrenador_ia: "Mi rincón. De entrenar, preguntame lo que quieras.",
  perfil: "Para que la app se acomode a vos, y no al revés.",
};
// Cómo se despide de cada pestaña: algo que deja, no "eso es todo".
export const CIERRE = {
  rutina: "Con esto ya podés entrenar.",
  progreso: "Un consejo: miralo cada tanto, no todos los días.",
  social: "Ahora sólo falta que vengan.",
  rutinas: "Y si te equivocás, se cambia. Tus marcas quedan.",
  entrenador_ia: "Cuando necesites una mano, me encontrás en esta pestaña.",
  perfil: "Ya conocés todo el gimnasio. Si te perdés, tocá el signo de pregunta.",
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
// LA BOCA Y EL CUERPO, AL COMPÁS DEL TEXTO (23/12, pedido: "que parezca que
// habla"). Como en Duolingo (blog.duolingo.com/world-character-visemes), cada
// sonido tiene su forma de boca; acá sale de las letras, sin audio: la a abre,
// la o y la u redondean, la e y la i estiran, y m, b y p la cierran. Devuelve
// los cuadros de una sola animación: la boca [ms, ancho, alto] y los cabezazos
// [ms, cuánto], uno por palabra que pesa.
const FORMAS = { a: [1.05, 1], e: [1.12, 0.62], i: [1.15, 0.42], o: [0.74, 1], u: [0.56, 0.68] }, CERRADA = [0.8, 0.14];
export function compas(frase) {
  const { palabras, dura } = alHablar(frase), boca = [[0, ...CERRADA]], cuerpo = [];
  const pone = (t, f) => { if (t > boca[boca.length - 1][0] + 24) boca.push([Math.round(t), ...f]); };
  palabras.forEach(({ p, t }, n) => {
    const llana = p.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), letras = llana.replace(/[^a-z0-9]/g, "") || "a";
    const paso = Math.max(70, p.length * 30) / letras.length;
    let sono = false;
    for (const m of letras.matchAll(/[mbp]|[aeiou]+|\d+/g)) {
      const v = m[0].match(/[aeo]/)?.[0] || m[0][0], f = FORMAS[v] || (/\d/.test(v) ? FORMAS.e : null);
      if (f) { pone(t + (m.index + 0.5) * paso, f); sono = true; } else if (sono || !m.index) pone(t + m.index * paso, CERRADA);
    }
    const fin = t + letras.length * paso;
    if (/[.,:?]$/.test(p) || n === palabras.length - 1) { if (fin <= boca[boca.length - 1][0] + 24) boca.pop(); pone(fin, CERRADA); }
    if (letras.length > 4 || n === palabras.length - 1) cuerpo.push([Math.round(t + Math.min(90, paso * 2)), letras.length > 7 ? 1 : 0.7]);
  });
  return { boca, cuerpo, dura };
}
// Con qué gesto remata una frase, si el paso no lo dice.
export const gestoDe = (frase) => (/\?$/.test(String(frase).trim()) ? "pregunta" : "mira");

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
