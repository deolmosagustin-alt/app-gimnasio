// SACAR LA PANTALLA DE CARGA (ver #arranque en index.html): cuando React ya
// dibujó la primera pantalla y la letra está cargada (así no se ve el cambio
// de fuente) y además está pintada (cuandoEstePintada, abajo), se sueltan las
// animaciones de entrada y la mancuerna se desvanece, en el mismo cuadro.
// Desde el 23/12, antes de irse también arma y pinta las demás pestañas
// (alPreparar, abajo). Pase lo que pase se va igual: nunca puede tapar la app.
let arranqueQuitado = false;
// Lo que espera a que la pantalla de carga se haya ido del todo (18/12): lo
// que no se ve al abrir (la lista de ejercicios, debajo de la pantalla) se
// arma recién ahí, así no demora la salida ni traba su desvanecido.
let arranqueTerminado = false;
const alTerminar = [];
// Con calma (22/12, "la pantalla de carga se sigue trabando"): al irse la
// mancuerna todavía corren las animaciones de entrada de Rutina (se sueltan
// con la salida y duran hasta 1,1 s), y armar la lista de ejercicios ahí
// era una tarea de 0,2 a 0,3 s, con el procesador 4 veces más lento, en el
// medio de esas animaciones: se veían a los saltos. Ahora espera a que
// terminen (700 ms y un rato libre), salvo que la persona toque, deslice o
// escriba antes: entonces se arma enseguida, así nunca baja a una lista vacía.
// Tocar la barra de pestañas no cuenta: armar la lista competiría con el cambio
// de pestaña, y Rutina deja de verse.
const CALMA_MS = 700;
let yaCorrio = false;
function terminarArranque() {
  if (arranqueTerminado) return;
  arranqueTerminado = true;
  let espera = 0;
  const eventos = ["pointerdown", "touchstart", "wheel", "keydown", "scroll"];
  const correr = () => {
    if (yaCorrio) return;
    yaCorrio = true;
    clearTimeout(espera);
    eventos.forEach((e) => window.removeEventListener(e, alGesto, true));
    alTerminar.splice(0).forEach((cb) => { try { cb(); } catch (e) { console.error(e); } });
  };
  const alGesto = (e) => { if (!e.target?.closest?.(".barra-pestanas")) correr(); };
  eventos.forEach((e) => window.addEventListener(e, alGesto, { capture: true, passive: true }));
  espera = setTimeout(() => {
    if (window.requestIdleCallback) window.requestIdleCallback(correr, { timeout: 600 }); else correr();
  }, CALMA_MS);
}
export function despuesDelArranque(cb) {
  if (yaCorrio || typeof document === "undefined") { cb(); return () => {}; }
  alTerminar.push(cb);
  return () => { const i = alTerminar.indexOf(cb); if (i >= 0) alTerminar.splice(i, 1); };
}
export function quitarArranque() {
  if (arranqueQuitado || typeof document === "undefined") return;
  arranqueQuitado = true;
  const el = document.getElementById("arranque");
  const raiz = document.documentElement;
  if (!el) { raiz.classList.remove("arrancando"); terminarArranque(); return; }
  // Todo en el mismo cuadro (22/12): soltar las animaciones recalcula el
  // estilo de toda la pantalla, y el desvanecido empieza recién cuando ese
  // cuadro está listo (es sólo opacidad y escala: lo mueve el compositor, no
  // el hilo principal). Lo pesado, el primer pintado, ya pasó: ver
  // cuandoEstePintada. Antes se esperaban dos cuadros entre una cosa y la otra.
  raiz.classList.remove("arrancando");
  el.style.transition = ""; el.style.opacity = "";
  el.classList.add("sale");
  setTimeout(() => { el.remove(); terminarArranque(); }, 600);
}
// El seguro (23/12). Antes la sacaba siempre a los 6 s, y en un teléfono lento
// eso caía en el medio del primer pintado: se iba igual de trabada que antes.
// Ahora, si la app ya avisó que está y sigue trabajando, a los 6 s sólo se deja
// de preparar y sale al terminar lo que está pintando; a los 9 s sale igual.
let avisado = false;
if (typeof window !== "undefined") {
  window.__quitarArranque = quitarArranque;
  setTimeout(() => { abrirYa(); if (!avisado) quitarArranque(); }, 6000);
  setTimeout(quitarArranque, 9000);
  // Lo que espera al arranque no depende de que el navegador dibuje (con la
  // pantalla apagada no hay cuadros): a los 9,6 s corre igual.
  setTimeout(terminarArranque, 9600);
}
// Que lo de abajo ya esté PINTADO, no sólo armado (22/12, trazado en Android):
// el primer pintado lo hace la GPU y no se ve en ninguna tarea larga del hilo
// principal. Con la mancuerna opaca, el navegador lo dejaba para cuando
// empezaba a irse, y la salida quedaba congelada. Ahora la mancuerna va a .999
// (index.html), así lo de abajo se pinta detrás, y acá se espera a que los
// cuadros vuelvan a salir seguidos: `seguidos` cuadros de menos de CUADRO_MS.
// Cada cuadro cambia apenas la opacidad: sin un cambio, el navegador contesta
// aunque la GPU siga ocupada. Tope corto, para no demorar a un teléfono con
// cuadros lentos pero parejos: si la GPU está trabada no llega ningún cuadro,
// así que el primero que llega pasado el tope ya es después del pintado. Con la
// pantalla apagada no hay cuadros: lo resuelve el reloj (largo, que en el
// emulador hay pintados de más de 5 s y cortar en el medio es lo que se arregló).
const CUADRO_MS = 50, TOPE_PINTADO_MS = 1200;
export function cuandoEstePintada(cb, seguidos = 3) {
  const el = document.getElementById("arranque");
  let listo = false;
  const fin = () => { if (listo) return; listo = true; clearTimeout(reloj); cb(); };
  const reloj = setTimeout(fin, document.hidden ? 0 : 7000);
  if (!el) { fin(); return; }
  const inicio = performance.now();
  let antes = 0, bien = 0, n = 0;
  const cuadro = (ahora) => {
    if (listo) return;
    // Si ya la sacó el seguro, no volver a ponerle opacidad.
    if (arranqueQuitado) { fin(); return; }
    bien = antes && ahora - antes < CUADRO_MS ? bien + 1 : 0;
    antes = ahora;
    if (bien >= seguidos || performance.now() - inicio > TOPE_PINTADO_MS) { fin(); return; }
    el.style.transition = "none";
    el.style.opacity = n++ % 2 ? ".999" : ".998";
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
}
// ARMAR Y PINTAR LAS DEMÁS PESTAÑAS DETRÁS DE LA MANCUERNA (23/12, pedido: "que
// en la pantalla de carga se dibujen todas las pestañas… que tarde un poquito
// más, pero que cuando ya se abra se puedan cambiar directamente"). El corte de
// la primera visita es de una sola vez: la GPU prepara cada letra, sombra y
// degradé la primera vez que lo pinta. App registra acá qué armar (mientras la
// GPU está con Rutina) y qué pintar después, de a una: `sigue(ms)` dice si queda
// tiempo para una que tarde eso. Lo que no entra se arma con la app abierta, como
// antes.
const PRESUPUESTO_MS = 2000;
let preparar = null;
let cortado = typeof window !== "undefined" && /^#(amigo|r)=/.test(window.location.hash);
const sePuede = () => !cortado && !arranqueQuitado;
export function alPreparar(tareas) {
  preparar = tareas;
  return () => { if (preparar === tareas) preparar = null; };
}
// Se abrió para algo puntual (un widget, una notificación, un link): no demorar.
export function abrirYa() { cortado = true; }
async function prepararYSalir(tardoRutina) {
  if (preparar && sePuede()) {
    const inicio = performance.now();
    document.getElementById("arranque")?.classList.add("preparando");
    try { await preparar.pintar((falta = 0) => sePuede() && performance.now() - inicio + falta < PRESUPUESTO_MS, tardoRutina); } catch (e) { console.error(e); }
  }
  quitarArranque();
}
export function avisarListo() {
  avisado = true;
  const letra = document.fonts?.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve();
  letra.then(() => {
    const t0 = performance.now();
    cuandoEstePintada(() => prepararYSalir(performance.now() - t0));
    if (preparar && sePuede()) Promise.resolve(preparar.armar(sePuede)).catch((e) => console.error(e));
  });
}
