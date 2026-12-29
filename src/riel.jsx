/* UN SOLO MOVIMIENTO PARA TODOS LOS RIELES (29/12, pedido: "que los cambios sean
   limpios… lo mismo en todos"). Lo elegido es una píldora que viaja (antes se
   apagaba en un botón y se prendía en otro) y contesta en el mismo toque: lo
   pesado se dibuja después. El contenido entra desde el lado hacia el que vas,
   con `useLado` y la clase `cambia`; lo que no cambia, no se mueve. Es la
   transición lateral de Material 3 (m3.material.io/styles/motion/transitions). */
import { Children, cloneElement, isValidElement, useEffect, useLayoutEffect, useRef, useState } from "react";
import { dibujarDespues } from "./dibujar-despues.js";
import { haptic } from "./utils";

const CUAL = ["aria-selected", "aria-pressed"];
const marcaDe = (h) => (isValidElement(h) ? CUAL.find((a) => h.props[a] !== undefined) : undefined);

// `medido`: los botones tienen anchos distintos, la píldora se acomoda a cada uno.
// Lo que cambia se dibuja de una vez, en el cuadro siguiente: de a pedazos (con
// startTransition) el contenido tardaba hasta ocho veces más, y la píldora viaja
// igual, porque su movimiento no lo hace el hilo principal.
export function Riel({ className = "", medido = false, caja, children, style, ...resto }) {
  const [tocado, setTocado] = useState(null);
  const lista = Children.toArray(children), opciones = lista.filter(marcaDe);
  const activo = opciones.findIndex((h) => h.props[marcaDe(h)] === true);
  if (tocado !== null && tocado === activo) setTocado(null);
  const i = tocado ?? activo;
  // Si lo que tocaste no se pudo elegir, la píldora vuelve a lo de verdad.
  useEffect(() => { if (tocado === null) return undefined; const t = setTimeout(() => setTocado(null), 1500); return () => clearTimeout(t); }, [tocado]);
  const propia = useRef(null), aca = caja || propia, pildora = useRef(null), antes = useRef(null);
  useLayoutEffect(() => {
    if (!medido || !pildora.current) return;
    const b = aca.current.querySelectorAll(":scope > [data-opcion]")[i], p = pildora.current, x = b.offsetLeft, w = b.offsetWidth, a = antes.current;
    if (!w) return;
    p.style.left = `${x}px`; p.style.width = `${w}px`;
    if (a && a.i !== i && a.w && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) p.animate([{ transform: `translateX(${a.x - x}px) scaleX(${a.w / w})` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.32,.72,0,1)" });
    antes.current = { i, x, w };
  });
  return (
    <div ref={aca} className={`${className} riel ${medido ? "medido" : ""}`} style={{ ...style, "--n": opciones.length, "--i": Math.max(0, i) }} {...resto}>
      {i >= 0 && <span ref={pildora} className="riel-pildora" style={opciones[i].props.style} aria-hidden="true" />}
      {lista.map((h) => {
        const marca = marcaDe(h), k = opciones.indexOf(h);
        if (!marca) return h;
        return cloneElement(h, {
          [marca]: k === i, "data-opcion": "",
          className: `${(h.props.className || "").replace(/(^| )activo( |$)/, " ").trim()} ${k === i ? "activo" : ""}`.trim(),
          onClick: () => {
            if (k === i) { h.props.onClick?.(); return; }
            haptic(6); setTocado(k);
            dibujarDespues(() => h.props.onClick?.());
          },
        });
      })}
    </div>
  );
}
