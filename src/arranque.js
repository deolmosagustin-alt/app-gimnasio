// SACAR LA PANTALLA DE CARGA (ver #arranque en index.html): cuando React ya
// dibujó la primera pantalla y la letra está cargada (así no se ve el cambio
// de fuente) y además está pintada (cuandoEstePintada, abajo), se sueltan las
// animaciones de entrada y la mancuerna se desvanece, en el mismo cuadro.
// Pase lo que pase, a los 6 s se va igual: nunca puede tapar la app.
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
if (typeof window !== "undefined") {
  window.__quitarArranque = quitarArranque;
  setTimeout(quitarArranque, 6000);
  // Lo que espera al arranque no depende de que el navegador dibuje (con la
  // pantalla apagada no hay cuadros): a los 6,6 s corre igual.
  setTimeout(terminarArranque, 6600);
}
// Que la primera pantalla ya esté PINTADA, no sólo armada (22/12,
// trazado en Android): el primer pintado de Rutina lo hace la GPU y no se ve
// en ninguna tarea larga del hilo principal. Con la mancuerna opaca, el
// navegador lo dejaba para cuando empezaba a irse, y la salida quedaba
// congelada. Ahora la mancuerna va a .999 (index.html), así lo de abajo se
// pinta detrás, y acá se espera a que los cuadros vuelvan a salir seguidos:
// SEGUIDOS cuadros de menos de CUADRO_MS. Cada cuadro cambia apenas la
// opacidad: sin un cambio, el navegador contesta aunque la GPU siga ocupada.
// Tope corto, para no demorar a un teléfono con cuadros lentos pero parejos:
// si la GPU está trabada no llega ningún cuadro, así que el primero que llega
// pasado el tope ya es después del pintado.
const SEGUIDOS = 3, CUADRO_MS = 50, TOPE_PINTADO_MS = 1200;
function cuandoEstePintada(cb) {
  const el = document.getElementById("arranque");
  if (!el) { cb(); return; }
  const inicio = performance.now();
  let antes = 0, bien = 0, n = 0;
  const cuadro = (ahora) => {
    // Si ya la sacó el reloj de los 6 s, no volver a ponerle opacidad.
    if (arranqueQuitado) return;
    bien = antes && ahora - antes < CUADRO_MS ? bien + 1 : 0;
    antes = ahora;
    if (bien >= SEGUIDOS || performance.now() - inicio > TOPE_PINTADO_MS) { cb(); return; }
    el.style.transition = "none";
    el.style.opacity = n++ % 2 ? ".999" : ".998";
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
}
// LO QUE SE ARMA DETRÁS DE LA MANCUERNA (24/12): las pestañas, de a una, mientras
// quede tiempo. TOPE_DETRAS_MS es lo máximo que la salida se puede demorar por
// esto: no se empieza una si, tardando lo que tardó la más lenta, se pasaría.
const TOPE_DETRAS_MS = 2500; // con 800 entraban 2 o 3 de 5 en un teléfono lento
let detras = false, pasos = [], alFinal = null;
export const estaDetras = () => detras;
export function prepararDetras(lista, fin) {
  if (arranqueQuitado) return () => {};
  pasos = lista; alFinal = fin;
  return () => { pasos = []; alFinal = null; };
}
const dosCuadros = () => new Promise((r) => {
  const t = setTimeout(r, 400); // con la pantalla apagada no hay cuadros
  requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); r(); }));
});
async function armarDetras() {
  const inicio = performance.now();
  let peor = 0, hechas = 0;
  detras = true;
  try {
    while (hechas < pasos.length && !arranqueQuitado) {
      const desde = performance.now();
      if (desde - inicio + peor > TOPE_DETRAS_MS) break;
      pasos[hechas]();
      hechas++;
      await dosCuadros();
      peor = Math.max(peor, performance.now() - desde);
    }
  } catch (e) { console.error(e); }
  detras = false;
  alFinal?.(hechas);
}
export function avisarListo() {
  const letra = document.fonts?.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve();
  letra.then(() => requestAnimationFrame(() => armarDetras().then(() => cuandoEstePintada(() => quitarArranque()))));
}

