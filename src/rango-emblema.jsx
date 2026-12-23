/* EL DETALLE DEL RANGO DE UN MÚSCULO (23/12, pedido: "el cinturón este no me
   gusta. Hacerlo que sea más como un rango en específico que sea épico"). Dos
   direcciones para elegir (?rango=a o b):
   A, el emblema: el del rango, grande, en la tarjeta. Cae, golpea y abre las alas.
   B, el músculo fundido: a pantalla entera, la cámara va del cuerpo a tu
   músculo, hecho del material de su rango, y el marco se cierra encima.
   El color va sólo en el emblema. Se mueven opacidad y transformación, una vez. */
import { memo, useEffect, useMemo, useRef } from "react";
import { X } from "lucide-react";
import { MATERIALES, RADIO_MEDALLA, emblema, figura, marco, nivelDe } from "./rango-formas.js";

const Caras = memo(function Caras({ lista }) { return lista.map(([p, c], i) => <polygon key={i} points={p} fill={c} stroke={c} strokeWidth=".35" strokeLinejoin="round" />); });
const Capa = ({ clase, caja = "-130 -118 260 200", children }) => <svg className={`re-capa ${clase}`} viewBox={caja} aria-hidden="true">{children}</svg>;
// Las esquirlas del golpe: doce, repartidas a mano para que no se vean parejas.
const ESQUIRLAS = [12, 47, 71, 108, 139, 163, 198, 221, 259, 284, 311, 342].map((g, i) => { const a = (g * Math.PI) / 180, r = 78 + (i % 3) * 13, s = 2.2 + (i % 4); return `${Math.cos(a) * r},${Math.sin(a) * r - s} ${Math.cos(a) * r + s * 0.7},${Math.sin(a) * r} ${Math.cos(a) * r},${Math.sin(a) * r + s} ${Math.cos(a) * r - s * 0.7},${Math.sin(a) * r}`; });

export function EmblemaRango({ tier, sub }) {
  const e = useMemo(() => emblema(tier, sub), [tier, sub]);
  return (
    <div className="re-emblema" role="img" aria-label={`Emblema de ${tier} ${sub}`}>
      <Capa clase="re-esquirlas">{ESQUIRLAS.map((p) => <polygon key={p} points={p} fill={e.cara[0][1]} />)}</Capa>
      {e.ala.length > 0 && <><Capa clase="re-ala izq"><g transform="scale(-1 1)"><Caras lista={e.ala} /></g></Capa><Capa clase="re-ala der"><Caras lista={e.ala} /></Capa></>}
      {e.corona.length > 0 && <Capa clase="re-corona"><Caras lista={e.corona} /></Capa>}
      <Capa clase="re-nucleo"><Caras lista={e.cara} /></Capa>
      <Capa clase="re-destello"><polygon points={e.contorno} fill="#fff" /></Capa>
    </div>
  );
}

export function MedallaMusculo({ tier, sub, musculo, cuerpo, es }) {
  const f = useMemo(() => figura({ cuerpo, es, musculo, tier }), [cuerpo, es, musculo, tier]), aro = useMemo(() => marco(tier), [tier]);
  const n = nivelDe(sub), caja = "-130 -130 260 260", de = f.zoom, donde = `scale(${de}) translate(${-f.x} ${-f.y})`;
  // La cámara arranca con el cuerpo entero a la vista y termina en el músculo.
  const entero = 0.72, lejos = entero / de, corre = (v) => `${(v * entero * 100) / (RADIO_MEDALLA * 2)}%`;
  return (
    <div className="re-medalla" role="img" aria-label={`Medalla de ${tier} ${sub}`} style={{ "--lejos": lejos, "--dx": corre(f.x - 50), "--dy": corre(f.y - 100) }}>
      <Capa clase="re-fondo" caja={caja}><circle r={RADIO_MEDALLA + 4} fill="#121316" /></Capa>
      <div className="re-recorte"><Capa clase="re-figura" caja={`${-RADIO_MEDALLA} ${-RADIO_MEDALLA} ${RADIO_MEDALLA * 2} ${RADIO_MEDALLA * 2}`}><g transform={donde}><Caras lista={f.detras} /><Caras lista={f.delante} /></g></Capa></div>
      <Capa clase="re-esquirlas" caja={caja}>{ESQUIRLAS.map((p) => <polygon key={p} points={p} fill={aro[0][1]} transform="scale(1.24)" />)}</Capa>
      <Capa clase="re-marco" caja={caja}><Caras lista={aro} /></Capa>
      <Capa clase="re-destello" caja={caja}><circle r="98" fill="#fff" /></Capa>
      <span className="re-niveles">{[1, 2, 3].map((i) => <i key={i} className={i <= n ? "si" : ""} style={i <= n ? { background: MATERIALES[tier].tonos[tier === "Maestro" ? 2 : 3] } : null} />)}</span>
    </div>
  );
}

// Lo que se lee, igual en las dos: el músculo, el rango, tu marca y qué falta.
function Textos({ musculo, tier, sub, marca, falta }) {
  return (
    <div className="re-textos">
      <p className="re-musculo">{musculo}</p>
      <p className="re-rango">{tier} {sub}</p>
      {marca && <p className="re-marca">{marca}</p>}
      <p className="re-falta">{falta}</p>
    </div>
  );
}
// La pantalla baja hasta la tarjeta: el emblema espera a que esté a la vista,
// que si no el golpe se pierde.
function esperarALaVista(el) {
  if (!el || typeof IntersectionObserver === "undefined") { el?.classList.add("a-la-vista"); return undefined; }
  const ver = () => el.classList.add("a-la-vista"), o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { ver(); o.disconnect(); } }, { threshold: 0.7 }), tope = setTimeout(ver, 900);
  o.observe(el);
  return () => { clearTimeout(tope); o.disconnect(); };
}
export const DetalleEmblema = ({ textos }) => <div ref={esperarALaVista} className="re-tarjeta"><EmblemaRango tier={textos.tier} sub={textos.sub} /><Textos {...textos} /></div>;
export function DetalleMedalla({ textos, claro, onCerrar, ...medalla }) {
  const cerrar = useRef(null);
  useEffect(() => { const antes = document.activeElement; cerrar.current?.focus({ preventScroll: true }); return () => antes?.focus?.({ preventScroll: true }); }, []);
  return (
    <div className={`re-escena ${claro ? "light-mode" : ""}`} role="dialog" aria-modal="true" aria-label={`${textos.musculo}: ${textos.tier} ${textos.sub}`} onClick={onCerrar} onKeyDown={(e) => { if (e.key === "Escape") onCerrar(); if (e.key === "Tab") e.preventDefault(); }}>
      <button ref={cerrar} type="button" className="boton-redondo re-cerrar" aria-label="Cerrar" onClick={onCerrar}><X size={18} /></button>
      <MedallaMusculo tier={textos.tier} sub={textos.sub} {...medalla} />
      <Textos {...textos} />
    </div>
  );
}

export const CSS_RANGO = `
.re-emblema, .re-medalla { position: relative; margin-inline: auto; }
.re-emblema { width: min(100%, 330px); aspect-ratio: 260 / 200; }
.re-capa { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.re-tarjeta { display: grid; gap: 14px; padding: 22px 16px 22px; border-radius: 22px; background: var(--panel-sunken); box-shadow: inset 0 1px 2px rgba(0, 0, 0, .25), inset 0 0 0 1px var(--hairline); overflow: hidden; }
.light-mode .re-tarjeta { box-shadow: inset 0 1px 2px rgba(20, 24, 34, .06), inset 0 0 0 1px var(--hairline); }
.re-textos { display: grid; justify-items: center; text-align: center; }
.re-musculo { font-size: 14px; font-weight: 600; color: var(--text-muted); }
.re-rango { margin-top: 2px; font-size: 44px; font-weight: 850; font-stretch: 76%; letter-spacing: -.015em; line-height: 1; color: var(--text-strong); }
.re-marca { margin-top: 8px; font-size: 14px; color: var(--text-muted); text-wrap: balance; }
.re-falta { margin-top: 14px; font-size: 15px; line-height: 1.35; font-weight: 600; color: var(--text-strong); text-wrap: balance; }

.re-tarjeta:not(.a-la-vista) * { animation-play-state: paused !important; }
/* A: cae con peso (260 ms), golpea, y recién ahí abren las alas y la corona. */
.re-nucleo { transform-origin: 50% 59%; animation: reCae 280ms cubic-bezier(.55, 0, .9, .5) both; }
.re-emblema .re-destello { opacity: 0; animation: reDestello 420ms ease-out 270ms; }
.re-ala { animation: reAbre 460ms var(--sale) 270ms both; }
.re-ala.der { transform-origin: 62% 62%; --giro: 34deg; }
.re-ala.izq { transform-origin: 38% 62%; --giro: -34deg; }
.re-corona { transform-origin: 50% 36%; animation: reSube 380ms var(--sale) 400ms both; }
.re-esquirlas { opacity: 0; transform-origin: 50% 59%; animation: reEstalla 620ms var(--sale) 260ms; }
.re-tarjeta .re-textos > * { animation: reTexto 320ms var(--sale) 460ms both; }
.re-tarjeta .re-textos > .re-falta { animation-delay: 620ms; }
@keyframes reCae { from { opacity: 0; transform: translateY(-14%) scale(1.75); } 55% { opacity: 1; } to { opacity: 1; transform: none; } }
@keyframes reDestello { from { opacity: .85; } to { opacity: 0; } }
@keyframes reAbre { from { opacity: 0; transform: rotate(var(--giro)) scale(.35); } 40% { opacity: 1; } to { opacity: 1; transform: none; } }
@keyframes reSube { from { opacity: 0; transform: translateY(16%) scale(.6); } to { opacity: 1; transform: none; } }
@keyframes reEstalla { from { opacity: 0; transform: scale(.45); } 20% { opacity: 1; } to { opacity: 0; transform: scale(1.35); } }
@keyframes reTexto { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }

/* B: del cuerpo al músculo, el marco se cierra y golpea. */
.re-escena { position: fixed; inset: 0; z-index: 140; display: grid; align-content: center; gap: 44px; padding: 72px 20px 40px; background: #0b0b0d; overflow: hidden auto; animation: reVelo 220ms ease-out both; }
.re-escena.light-mode { background: #e9e9e6; }
.re-cerrar { position: absolute; top: calc(12px + env(safe-area-inset-top)); right: 16px; }
.re-medalla { width: min(100%, 350px, 52vh); aspect-ratio: 1; }
.re-recorte { position: absolute; inset: 20%; border-radius: 50%; overflow: hidden; }
.re-recorte::after { content: ""; position: absolute; inset: 0; border-radius: 50%; box-shadow: inset 0 6px 18px rgba(0, 0, 0, .55); pointer-events: none; }
.re-fondo { animation: reVelo 300ms ease-out 420ms both; }
.re-figura { animation: reCamara 820ms cubic-bezier(.6, 0, .2, 1) both; }
.re-marco { transform-origin: 50% 50%; animation: reCierra 380ms cubic-bezier(.55, 0, .9, .5) 520ms both; }
.re-medalla .re-destello { opacity: 0; animation: reDestello 460ms ease-out 890ms; }
.re-medalla .re-esquirlas { transform-origin: 50% 50%; animation-delay: 880ms; }
.re-niveles { position: absolute; left: 50%; bottom: -8%; display: flex; gap: 8px; transform: translateX(-50%); animation: reVelo 300ms ease-out 1000ms both; }
.re-niveles i { width: 13px; height: 13px; rotate: 45deg; border-radius: 2px; background: transparent; box-shadow: inset 0 0 0 1.5px var(--text-faint); }
.re-niveles i.si { box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .28); }
.re-escena .re-textos > * { animation: reTexto 340ms var(--sale) 980ms both; }
.re-escena .re-textos > .re-falta { animation-delay: 1140ms; }
@keyframes reVelo { from { opacity: 0; } to { opacity: 1; } }
@keyframes reCamara { from { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(var(--lejos)); } 22% { opacity: 1; transform: translate(var(--dx), var(--dy)) scale(var(--lejos)); } to { opacity: 1; transform: none; } }
@keyframes reCierra { from { opacity: 0; transform: scale(1.8) rotate(-24deg); } 45% { opacity: 1; } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .re-capa, .re-textos > *, .re-escena, .re-niveles { animation: none !important; }
  .re-destello, .re-esquirlas { opacity: 0; }
}
`;
