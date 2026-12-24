// Guardar una serie en dos tiempos (24/12). El toque llega pegado al cuadro, así
// que la cuenta, el redibujo y la disposición caían en una sola tarea. Ahora en
// el toque se escribe la serie, suena y arranca el descanso; el redibujo va
// apenas se pintó ese cuadro. Un toque o una tecla en el medio lo hace primero:
// nadie llega a ver ni a tocar la pantalla de antes.
import { flushSync } from "react-dom";

let pendiente = null;
// Los dos últimos: si la app se tapa o se cierra, el guardado completo sale ahí
// (se escuchan en captura, antes que la copia en la nube y el respaldo).
const EVENTOS = ["pointerdown", "touchstart", "keydown", "click", "visibilitychange", "pagehide"];

function hacer() {
  const p = pendiente;
  if (!p) return;
  pendiente = null;
  p.soltar();
  p.fn();
}
export function dibujarYa() { if (pendiente) flushSync(hacer); }

export function dibujarDespues(fn) {
  dibujarYa();
  // La respuesta del propio toque (el click que sigue burbujeando) no cuenta.
  const nacio = performance.now();
  const alTocar = (e) => { if (e.timeStamp > nacio) dibujarYa(); };
  const cuadro = requestAnimationFrame(() => { reloj = setTimeout(hacer, 0); });
  const respaldo = setTimeout(hacer, 200); // con la app tapada no hay cuadros
  let reloj = 0;
  EVENTOS.forEach((t) => window.addEventListener(t, alTocar, true));
  pendiente = { fn, soltar: () => { cancelAnimationFrame(cuadro); clearTimeout(reloj); clearTimeout(respaldo); EVENTOS.forEach((t) => window.removeEventListener(t, alTocar, true)); } };
}
