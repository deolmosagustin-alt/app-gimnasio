// SACAR LA PANTALLA DE CARGA (ver #arranque en index.html): cuando React ya
// dibujó la primera pantalla y la letra está cargada (así no se ve el cambio
// de fuente), con dos cuadros de margen para que el navegador la pinte. Se
// desvanece y recién ahí arrancan las animaciones de entrada. Pase lo que
// pase, a los 6 s se va igual: nunca puede tapar la app.
let arranqueQuitado = false;
export function quitarArranque() {
  if (arranqueQuitado || typeof document === "undefined") return;
  arranqueQuitado = true;
  const el = document.getElementById("arranque");
  const raiz = document.documentElement;
  if (!el) { raiz.classList.remove("arrancando"); return; }
  el.classList.add("sale");
  requestAnimationFrame(() => raiz.classList.remove("arrancando"));
  setTimeout(() => el.remove(), 600);
}
if (typeof window !== "undefined") {
  window.__quitarArranque = quitarArranque;
  setTimeout(quitarArranque, 6000);
}
export function avisarListo() {
  const letra = document.fonts?.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve();
  letra.then(() => requestAnimationFrame(() => requestAnimationFrame(quitarArranque)));
}

