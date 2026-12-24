// Las cuentas de ListaQueSeAcomoda (lista-que-se-acomoda.jsx).
// El mismo resorte de siempre (rebote 0,16 en medio segundo), sacado del
// generador de motion: spring({ bounce: .16, duration: 500 }).toString().
export const RESORTE = "linear(0, 0.1099, 0.3234, 0.5377, 0.7114, 0.8358, 0.9167, 0.965, 0.9909, 1.003, 1.0072, 1.0076, 1.0062, 1.0045, 1.003, 1.0018, 1)";
export const SIN_LINEAR = "cubic-bezier(0.3, 1.05, 0.5, 1)"; // un WebView anterior al 113

// Cuánto se corrió cada pieza que ya estaba. Las nuevas no se deslizan.
export function corrimientos(antes, ahora) {
  const out = [];
  ahora.forEach((y, el) => { const d = antes.has(el) ? antes.get(el) - y : 0; if (Math.abs(d) >= 0.5) out.push([el, d]); });
  return out;
}

export const alturas = (caja) => {
  const base = caja.getBoundingClientRect().top;
  return new Map([...caja.children].map((el) => [el, el.getBoundingClientRect().top - base]));
};
