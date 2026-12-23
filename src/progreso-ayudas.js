// Lo que comparten las piezas de Progreso: cómo se escribe un número, una
// fecha corta y el ancho de una caja.
import { useLayoutEffect, useState } from "react";
import { numeroEsAR } from "./formato.js";

export const coma = (n, d = 1) => (n == null || !isFinite(n) ? "–" : numeroEsAR(n, d, 0));
export const signo = (n, d = 1) => (n > 0 ? `+${coma(n, d)}` : n < 0 ? `−${coma(Math.abs(n), d)}` : "0");
export const corta = (iso) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;

export function useAncho(ref) {
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}
