// Lo que comparten los rieles (ver riel.jsx): el lado, la entrada y su CSS.
import { useState } from "react";

// Hacia dónde fuiste: 1 a la derecha, -1 a la izquierda, 0 si todavía no cambió.
export function useLado(i) {
  const [e, setE] = useState({ i, lado: 0 });
  if (e.i !== i) setE({ i, lado: i > e.i ? 1 : -1 });
  return e.lado;
}
// El contenido que cambia: <div key={cual} {...cambia(lado, "clases")}>
export const cambia = (lado, className = "") => ({ className: `${className} ${lado ? "cambia" : ""}`.trim(), style: { "--lado": lado } });

export const CSS_RIEL = `
.riel { position: relative; isolation: isolate; --aire: 3px; --entre: 3px; }
.riel.pestanas-internas { --aire: 4px; } .riel.me-segmento { --aire: 4px; --entre: 4px; }
.riel-pildora, .dia-pildora { transition: transform .32s cubic-bezier(.32, .72, 0, 1), background-color var(--dur-chico) ease; }
.riel-pildora {
  position: absolute; z-index: -1; top: var(--aire); bottom: var(--aire); left: var(--aire); border-radius: 999px; pointer-events: none;
  width: calc((100% - 2 * var(--aire) - (var(--n) - 1) * var(--entre)) / var(--n)); transform: translateX(calc(var(--i) * (100% + var(--entre))));
  background: color-mix(in oklab, var(--c, var(--tono)) 20%, var(--surface-1));
}
.light-mode .riel-pildora { background: color-mix(in oklab, var(--c, var(--tono)) 15%, white); }
.riel.medido > .riel-pildora { transform: none; transform-origin: 0 50%; }
.riel > [data-opcion][data-opcion] { background: transparent !important; box-shadow: none !important; }
.grupo-ajustes .riel-pildora, .light-mode .grupo-ajustes .riel-pildora { background: var(--accion-fondo); box-shadow: 0 1px 0 rgba(255,255,255,.25) inset, 0 2px 6px -2px rgba(0,0,0,.45); }
.riel.me-segmento > .riel-pildora { background: var(--luz); }
/* Los que se corren de costado: cada uno conserva su placa; la píldora va encima. */
.riel.armado-riel > .riel-pildora { top: 2px; bottom: 2px; }
.riel.armado-riel > [data-opcion]:not(.activo) { box-shadow: inset 0 0 0 1px var(--hairline) !important; }
/* Lo que cambia entra desde el lado hacia el que vas; el resto queda quieto. */
/* Con 16 px no se notaba fuera de Rutina (31/12): entra desde más lejos y se
   aclara antes de frenar, para que se lea mientras llega. */
.cambia { animation: cambiaDeLado .32s cubic-bezier(.2, .8, .2, 1) backwards; }
@keyframes cambiaDeLado { from { opacity: 0; transform: translateX(calc(var(--lado, 0) * 40px)); } 50% { opacity: 1; } }
/* La barra al cambiar de día: el acero no se mueve; los discos entran por las puntas. */
.discos-lado.entra { animation: discosEntran .3s var(--sale) backwards; }
@keyframes discosEntran { from { opacity: 0; transform: translateX(var(--desde-lado)); } }
@media (prefers-reduced-motion: reduce) { .cambia, .discos-lado.entra { animation: none; } .riel-pildora { transition: none; } }
`;
