// SACAR LA PANTALLA DE CARGA (ver #arranque en index.html): cuando React ya
// dibujó la primera pantalla y la letra está cargada (así no se ve el cambio
// de fuente), con dos cuadros de margen para que el navegador la pinte. Se
// sueltan las animaciones de entrada y, dos cuadros después, se desvanece
// (las animaciones terminan de verse durante la salida). Pase lo que
// pase, a los 6 s se va igual: nunca puede tapar la app.
let arranqueQuitado = false;
// Lo que espera a que la pantalla de carga se haya ido del todo (18/12): lo
// que no se ve al abrir (la lista de ejercicios, debajo de la pantalla) se
// arma recién ahí, así no demora la salida ni traba su desvanecido.
let arranqueTerminado = false;
const alTerminar = [];
function terminarArranque() {
  if (arranqueTerminado) return;
  arranqueTerminado = true;
  alTerminar.splice(0).forEach((cb) => { try { cb(); } catch (e) { console.error(e); } });
}
export function despuesDelArranque(cb) {
  if (arranqueTerminado || typeof document === "undefined" || !document.getElementById("arranque") && arranqueQuitado) { cb(); return () => {}; }
  alTerminar.push(cb);
  return () => { const i = alTerminar.indexOf(cb); if (i >= 0) alTerminar.splice(i, 1); };
}
export function quitarArranque() {
  if (arranqueQuitado || typeof document === "undefined") return;
  arranqueQuitado = true;
  const el = document.getElementById("arranque");
  const raiz = document.documentElement;
  if (!el) { raiz.classList.remove("arrancando"); terminarArranque(); return; }
  // Primero se sueltan las animaciones (11/12): sacar la clase recalcula el
  // estilo de toda la pantalla, y hacerlo con la mancuerna todavía entera
  // no se ve; antes caía en el primer cuadro de la salida y la trababa. Dos
  // cuadros después, con el hilo libre, la mancuerna se va.
  raiz.classList.remove("arrancando");
  requestAnimationFrame(() => requestAnimationFrame(() => {
    el.classList.add("sale");
    setTimeout(() => { el.remove(); terminarArranque(); }, 600);
  }));
}
if (typeof window !== "undefined") {
  window.__quitarArranque = quitarArranque;
  setTimeout(quitarArranque, 6000);
  // Lo que espera al arranque no depende de que el navegador dibuje (con la
  // pantalla apagada no hay cuadros): a los 6,6 s corre igual.
  setTimeout(terminarArranque, 6600);
}
export function avisarListo() {
  const letra = document.fonts?.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve();
  letra.then(() => requestAnimationFrame(() => requestAnimationFrame(quitarArranque)));
}

