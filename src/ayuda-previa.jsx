// PROPUESTA (22/12): el recuadro de novedades, la ventana del "?" y Kettle.
// Sólo en desarrollo y en la vista previa (App la carga aparte). Todas las
// direcciones comparten un gesto: Kettle vive en su pestaña de abajo (su ícono
// ya es una pesa), salta de ahí, muestra algo y vuelve.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check, ChevronDown, ChevronRight, Eye, Search, X } from "lucide-react";
import { FUNCIONES, GRUPOS, buscarFunciones } from "./funciones.js";

const quieto = () => window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
const pestanaDeKettle = () => [...document.querySelectorAll(".barra-pestanas button")].pop() || null;
const TONOS = { rutina: "#14b8a6", progreso: "#3b82f6", social: "#8b5cf6", rutinas: "#3b82f6", entrenador_ia: "#14b8a6", perfil: "#14b8a6" };

/* ── KETTLE, CON MÁS CARAS ─────────────────────────────────────────────────
   El mismo dibujo de siempre, con ojos que siguen lo que pasa y cuatro
   gestos: normal, contento, sorprendido y "no encontré". */
const BOCAS = { normal: "M13 24.2 Q16 27.4 19 24.2", feliz: "M12 23.6 Q16 29 20 23.6", sorpresa: "M14.8 25.4 Q16 27.4 17.2 25.4 Q16 23.6 14.8 25.4", nada: "M13.4 25.6 Q16 24 18.6 25.6" };
export function Kettle({ tam = 64, ojos = [0, 0], cara = "normal", className = "" }) {
  const [cierra, setCierra] = useState(false);
  useEffect(() => {
    let a = 0, b = 0;
    const ciclo = () => { a = setTimeout(() => { setCierra(true); b = setTimeout(() => { setCierra(false); ciclo(); }, 140); }, 2600 + Math.random() * 3200); };
    ciclo();
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return (
    <svg className={`kv ${cierra ? "kv-cierra" : ""} ${className}`} viewBox="0 0 32 32" width={tam} height={tam} aria-hidden="true">
      <path d="M10.6 12.4 V9 Q10.6 3.6 16 3.6 Q21.4 3.6 21.4 9 V12.4" className="kv-manija" />
      <path d="M16 9.4 C7.8 9.4 3.4 14.6 3.4 20.6 C3.4 26.8 8.6 30.6 16 30.6 C23.4 30.6 28.6 26.8 28.6 20.6 C28.6 14.6 24.2 9.4 16 9.4 Z" className="kv-cara" />
      <path d="M7.4 15 Q11 12.2 15 11.8" className="kv-brillo" />
      <ellipse cx="8.6" cy="23.4" rx="2.3" ry="1.5" className="kv-cachete" /><ellipse cx="23.4" cy="23.4" rx="2.3" ry="1.5" className="kv-cachete" />
      <g className="kv-ojos" style={{ transform: `translate(${ojos[0] * 1.7}px, ${ojos[1] * 1.5}px)` }}>
        <ellipse cx="12" cy="19.6" rx="2.1" ry={cara === "sorpresa" ? 2.9 : 2.5} /><ellipse cx="20" cy="19.6" rx="2.1" ry={cara === "sorpresa" ? 2.9 : 2.5} />
        <circle cx="12.7" cy="18.7" r=".75" className="kv-luz" /><circle cx="20.7" cy="18.7" r=".75" className="kv-luz" />
      </g>
      <path d={BOCAS[cara] || BOCAS.normal} className="kv-boca" />
    </svg>
  );
}

// EL SALTO: del ícono de su pestaña hasta donde va, en arco. Mientras está
// afuera, el ícono de la pestaña queda vacío (salió de verdad); al irse,
// vuelve. Sin barra a la vista (escritorio) o con menos movimiento, aparece.
function useSalto(ref, activo = true) {
  useLayoutEffect(() => {
    const el = ref.current, boton = pestanaDeKettle();
    if (!el || !activo) return undefined;
    const icono = boton?.querySelector("svg")?.getBoundingClientRect();
    if (boton) boton.dataset.kettleAfuera = "1";
    if (icono?.width && !quieto() && el.animate) {
      const r = el.getBoundingClientRect(), e = icono.width / r.width;
      const dx = icono.left + icono.width / 2 - (r.left + r.width / 2), dy = icono.top + icono.height / 2 - (r.top + r.height / 2);
      const alto = Math.min(90, 30 + Math.abs(dy) * 0.12);
      el.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(${e})`, easing: "cubic-bezier(.2,.7,.3,1)" },
        { transform: `translate(${dx * 0.42}px, ${Math.min(dy * 0.3, 0) - alto}px) scale(${0.45 + e / 2}) rotate(-10deg)`, offset: 0.55, easing: "cubic-bezier(.5,0,.8,.5)" },
        { transform: "translate(0, 0) scale(1.06, .92)", offset: 0.82, easing: "cubic-bezier(.2,.8,.3,1)" },
        { transform: "none" },
      ], { duration: 620, fill: "backwards" });
    }
    return () => { if (boton) delete boton.dataset.kettleAfuera; };
  }, [ref, activo]);
}
// La vuelta a la barra: una copia viaja sola, así cerrar no se hace esperar.
function volverALaBarra() {
  const el = document.querySelector("[data-kettle-previa]");
  const icono = pestanaDeKettle()?.querySelector("svg")?.getBoundingClientRect();
  if (!el || !icono?.width || quieto()) return;
  const r = el.getBoundingClientRect(), copia = el.cloneNode(true), casa = el.closest(".ap") || document.body;
  const capa = document.createElement("div");
  capa.className = casa.className.replace(/\bap-\S+/g, "") + " ap ap-vuelo";
  capa.style.cssText = casa.style.cssText;
  Object.assign(copia.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, margin: 0, width: `${r.width}px`, height: `${r.height}px`, zIndex: 200, pointerEvents: "none" });
  const hoja = document.createElement("style"); hoja.textContent = CSS; capa.append(hoja, copia); document.body.appendChild(capa);
  const dx = icono.left + icono.width / 2 - (r.left + r.width / 2), dy = icono.top + icono.height / 2 - (r.top + r.height / 2);
  const a = copia.animate([{ transform: "none" }, { transform: `translate(${dx * 0.4}px, ${dy * 0.25 - 30}px) scale(.8) rotate(8deg)`, offset: 0.4 }, { transform: `translate(${dx}px, ${dy}px) scale(${icono.width / r.width})` }], { duration: 420, easing: "cubic-bezier(.4,0,.5,1)" });
  a.onfinish = a.oncancel = () => capa.remove();
}

function Capa({ claro, tono, clase = "", style, children, ...resto }) {
  return <div className={`ap ${claro ? "light-mode" : ""} ${clase}`} style={{ "--tono": tono, ...style }} {...resto}><style>{CSS}</style>{children}</div>;
}
// Escape y el "atrás" de Android cierran; el foco entra a la ventana y vuelve.
function useVentana(cerrar, atras) {
  atras(cerrar);
  const ref = useRef(null);
  useEffect(() => {
    const antes = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    const tecla = (e) => {
      if (e.key === "Escape") { cerrar(); return; }
      if (e.key !== "Tab" || !ref.current) return;
      const f = [...ref.current.querySelectorAll("button, input, [tabindex='0']")].filter((x) => !x.disabled && x.checkVisibility());
      const p = f[0], u = f[f.length - 1];
      if (!p) return;
      if (e.shiftKey && (document.activeElement === p || document.activeElement === ref.current)) { e.preventDefault(); u.focus(); }
      else if (!e.shiftKey && document.activeElement === u) { e.preventDefault(); p.focus(); }
    };
    window.addEventListener("keydown", tecla);
    return () => { window.removeEventListener("keydown", tecla); antes?.focus?.({ preventScroll: true }); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}

/* ══ NOVEDADES A: PROBALO ══════════════════════════════════════════════════
   La novedad no se cuenta: se toca. Cada una es la pieza andando. */
function DemoLado({ alUsar }) {
  const [lado, setLado] = useState("i"), [reps, setReps] = useState({ i: 10, d: 8 }), [hechos, setHechos] = useState({});
  const listo = hechos.i && hechos.d;
  const guardar = () => { setHechos((h) => ({ ...h, [lado]: true })); if (lado === "i") setLado("d"); alUsar(lado === "d"); };
  return (
    <div className="ap-demo-lado">
      <div className="ap-lados" role="tablist" aria-label="Lado">
        {[["i", "Izq."], ["d", "Der."]].map(([k, l]) => <button key={k} role="tab" aria-selected={lado === k} onClick={() => setLado(k)}>{hechos[k] && <Check size={13} strokeWidth={3} />}{l}</button>)}
      </div>
      <div key={lado} className="ap-visor ap-gira">
        <button onClick={() => setReps((r) => ({ ...r, [lado]: Math.max(1, r[lado] - 1) }))} aria-label="Una repetición menos">−</button>
        <span><b className="num-display">{reps[lado]}</b><small>reps</small></span>
        <button onClick={() => setReps((r) => ({ ...r, [lado]: r[lado] + 1 }))} aria-label="Una repetición más">+</button>
        <button className="ap-ok" onClick={guardar} aria-label="Guardar este lado"><Check size={22} strokeWidth={2.8} /></button>
      </div>
      <p className="ap-pie-demo" aria-live="polite">{listo ? `Quedó ${reps.i} y ${reps.d}.` : lado === "i" ? "Guardá la izquierda." : "Se dio vuelta: ahora la derecha."}</p>
    </div>
  );
}
function DemoCampana({ alUsar }) {
  const [reps, setReps] = useState(7), [golpe, setGolpe] = useState(0);
  const sumar = () => { const n = reps + 1; setReps(n); if (n > 8) { setGolpe((g) => g + 1); alUsar(true); } else alUsar(false); };
  return (
    <div className="ap-demo-campana">
      <svg key={golpe} viewBox="0 0 120 92" className={golpe ? "ap-suena" : ""} aria-hidden="true">
        <path d="M60 4 V14" stroke="var(--text-faint)" strokeWidth="4" strokeLinecap="round" />
        <g className="ap-campana"><path d="M60 12 C38 12 34 34 32 54 Q30 64 22 70 H98 Q90 64 88 54 C86 34 82 12 60 12 Z" fill="var(--record)" /><path d="M44 30 Q47 20 57 18" stroke="rgba(255,255,255,.55)" strokeWidth="4" fill="none" strokeLinecap="round" /><circle className="ap-badajo" cx="60" cy="77" r="7" fill="color-mix(in oklab, var(--record) 60%, #2a2320)" /></g>
      </svg>
      <div className="ap-visor">
        <button onClick={() => { setReps((r) => Math.max(1, r - 1)); }} aria-label="Una repetición menos">−</button>
        <span><b className="num-display">{reps}</b><small>reps × 60 kg</small></span>
        <button className="ap-lleno" onClick={sumar} aria-label="Una repetición más">+</button>
      </div>
      <p className="ap-pie-demo" aria-live="polite">{reps > 8 ? "Récord de esta serie." : "Tu récord en esta serie: 8. Pasalo."}</p>
    </div>
  );
}
const PUNTOS = [[8, 60, "3 ago"], [15, 60, "10 ago"], [22, 62.5, "17 ago"], [29, 61, "24 ago"], [36, 65, "31 ago"], [43, 67.5, "7 sep"]];
function DemoEvolucion({ alUsar }) {
  const [i, setI] = useState(PUNTOS.length - 1), ref = useRef(null);
  const X = (k) => 14 + k * 52, Y = (v) => 108 - (v - 58) * 9.6;
  const mover = (e) => { const r = ref.current.getBoundingClientRect(); const k = Math.max(0, Math.min(PUNTOS.length - 1, Math.round((((e.clientX - r.left) / r.width) * 288 - 14) / 52))); if (k !== i) { setI(k); alUsar(true); } };
  return (
    <div className="ap-demo-evo">
      <p><b className="num-display">{String(PUNTOS[i][1]).replace(".", ",")}</b><small>kg</small><em>{PUNTOS[i][2]}</em></p>
      <svg ref={ref} viewBox="0 0 288 120" role="slider" tabIndex={0} aria-label="Gráfica de muestra" aria-valuemin={0} aria-valuemax={5} aria-valuenow={i} aria-valuetext={`${PUNTOS[i][1]} kilos, ${PUNTOS[i][2]}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); mover(e); }} onPointerMove={(e) => { if (e.buttons || e.pointerType === "touch") mover(e); }}
        onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.stopPropagation(); setI((n) => Math.max(0, Math.min(5, n + d))); alUsar(true); } }}>
        {[60, 64, 68].map((v) => <line key={v} x1="0" x2="288" y1={Y(v)} y2={Y(v)} stroke="var(--hairline)" />)}
        <polyline points={PUNTOS.map((p, k) => `${X(k)},${Y(p[1])}`).join(" ")} fill="none" stroke="color-mix(in oklab, var(--tono) 72%, white)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <line x1={X(i)} x2={X(i)} y1="0" y2="120" stroke="var(--text-faint)" strokeDasharray="3 4" />
        <circle cx={X(i)} cy={Y(PUNTOS[i][1])} r="8" fill="var(--text-strong)" /><circle cx={X(i)} cy={Y(PUNTOS[i][1])} r="4" fill="var(--tono)" />
      </svg>
      <p className="ap-pie-demo">Pasá el dedo por la línea.</p>
    </div>
  );
}
function DemoChequeo({ alUsar }) {
  const [h, setH] = useState([]);
  const pasos = ["Peso", "Cintura", "Foto"];
  const tocar = (k) => { const n = h.includes(k) ? h.filter((x) => x !== k) : [...h, k]; setH(n); alUsar(n.length === 3); };
  return (
    <div className="ap-demo-chequeo">
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" /><circle cx="50" cy="50" r="42" pathLength="3" style={{ strokeDasharray: `${h.length} 3` }} /><text x="50" y="50" className="num-display">{h.length === 3 ? 28 : "Hoy"}</text>{h.length === 3 && <text x="50" y="67" className="ap-dias">días</text>}</svg>
      <ul>{pasos.map((p) => <li key={p}><button aria-pressed={h.includes(p)} onClick={() => tocar(p)}><i>{h.includes(p) && <Check size={14} strokeWidth={3} />}</i>{p}</button></li>)}</ul>
      <p className="ap-pie-demo" aria-live="polite">{h.length === 3 ? "Listo hasta dentro de 4 semanas." : "Tocá los tres."}</p>
    </div>
  );
}
function DemoSello({ alUsar }) {
  const [d, setD] = useState(true);
  return (
    <div className="ap-demo-sello">
      <button onClick={() => { setD((x) => !x); alUsar(true); }} aria-label={d ? "Esta semana, descarga. Tocar para entrenar normal" : "Esta semana, entrenamiento. Tocar para hacer la descarga"}><span key={String(d)} className={d ? "ap-sello rojo" : "ap-sello"}>{d ? "Descarga" : "Entrenamiento"}</span></button>
      <p className="ap-pie-demo">{d ? "Tocá el sello." : "Esta semana entrenás normal."}</p>
    </div>
  );
}
function DemoPesas({ alUsar }) {
  const [e, setE] = useState(null);
  return (
    <div className="ap-demo-pesas">
      <div>{["Push", "Pull", "Legs"].map((n, k) => (
        <button key={n} aria-pressed={e === k} onClick={() => { setE(k); alUsar(true); }} style={{ "--p": ["#14b8a6", "#3b82f6", "#f97316"][k] }}>
          <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10.6 12.4 V9 Q10.6 3.6 16 3.6 Q21.4 3.6 21.4 9 V12.4" /><path d="M16 9.4 C7.8 9.4 3.4 14.6 3.4 20.6 C3.4 26.8 8.6 30.6 16 30.6 C23.4 30.6 28.6 26.8 28.6 20.6 C28.6 14.6 24.2 9.4 16 9.4 Z" className="b" /><text x="16" y="22.6">{n}</text></svg>
        </button>))}</div>
      <p className="ap-pie-demo">{e == null ? "Tocá una pesa." : "En la app, te lleva a ese día."}</p>
    </div>
  );
}
const DEMOS = { lado: DemoLado, campana: DemoCampana, evolucion: DemoEvolucion, chequeo: DemoChequeo, descarga: DemoSello, pesas: DemoPesas };

// No se abre de golpe: Kettle se asoma con el aviso y la hoja sale si querés.
export function NovedadesProbalo(props) {
  const [abierta, setAbierta] = useState(!!props.vuelve);
  if (!abierta) return <KettleDice frase={{ tab: "entrenador_ia", texto: props.pasos.length === 1 ? "Hay una cosa nueva." : `Hay ${props.pasos.length} cosas nuevas. ¿Las probamos?`, boton: "Probarlas", cara: "feliz" }} claro={props.claro} fijo onHacer={() => setAbierta(true)} onCerrar={props.onCerrar} />;
  return <HojaProbalo {...props} />;
}
function HojaProbalo({ pasos, claro, atras, onVer, onCerrar }) {
  const kettle = useRef(null);
  const [i, setI] = useState(0), [usada, setUsada] = useState(0), [festeja, setFesteja] = useState(false), [ojos, setOjos] = useState([0, 0.6]);
  const cerrar = useCallback(() => { volverALaBarra(); onCerrar(); }, [onCerrar]);
  const ref = useVentana(cerrar, atras);
  useSalto(kettle);
  const p = pasos[i], Demo = DEMOS[p.demo] || DemoSello, ultimo = i === pasos.length - 1;
  const alUsar = (logro) => { setUsada((u) => u + 1); if (logro) { setFesteja(true); setTimeout(() => setFesteja(false), 1400); } };
  const ir = (n) => { setI(n); setFesteja(false); setOjos([0, 0.6]); };
  return createPortal(
    <Capa claro={claro} tono={TONOS[p.tab]} clase="ap-hoja-capa" onPointerMove={(e) => { const r = kettle.current?.getBoundingClientRect(); if (r) setOjos([Math.max(-1, Math.min(1, (e.clientX - r.left - 36) / 120)), Math.max(-1, Math.min(1, (e.clientY - r.top - 36) / 160))]); }}>
      <button className="ap-velo" aria-label="Cerrar" tabIndex={-1} onClick={cerrar} />
      <section ref={ref} tabIndex={-1} className="ap-hoja" role="dialog" aria-modal="true" aria-labelledby="ap-t">
        <span ref={kettle} data-kettle-previa="" className="ap-kettle-borde"><span key={usada} className={usada ? "ap-asiente" : ""}><Kettle tam={76} ojos={ojos} cara={festeja ? "feliz" : "normal"} /></span></span>
        <button className="ap-cerrar" onClick={cerrar} aria-label="Cerrar las novedades"><X size={18} /></button>
        <div key={p.demo} className="ap-cambia">
          <h2 id="ap-t" className="ap-grande">{p.titulo}</h2>
          <div className="ap-escenario"><Demo alUsar={alUsar} /></div>
        </div>
        <div className="ap-pie">
          <span className="ap-tramos" role="img" aria-label={`Novedad ${i + 1} de ${pasos.length}`}>{pasos.map((x, k) => <i key={x.demo} className={k <= i ? "on" : ""} />)}</span>
          <button className="ap-suave" onClick={() => onVer([p])}><Eye size={16} />Ver dónde está</button>
          <button className="ap-fuerte" onClick={() => (ultimo ? cerrar() : ir(i + 1))}>{ultimo ? "Listo" : "La próxima"}</button>
        </div>
      </section>
    </Capa>, document.body);
}

/* ══ NOVEDADES B: EL BALANCEO ══════════════════════════════════════════════
   Kettle cuelga de la barra, enorme, con la novedad grabada en la panza. Lo
   empujás con el dedo y trae la siguiente. */
export function NovedadesBalanceo({ pasos, claro, atras, onVer, onCerrar }) {
  const [i, setI] = useState(0), [dir, setDir] = useState(0), [sale, setSale] = useState(0), [angulo, setAngulo] = useState(null), [ojos, setOjos] = useState([0, 0.7]);
  const ini = useRef(null), t = useRef(0);
  const ref = useVentana(onCerrar, atras);
  useEffect(() => { const b = pestanaDeKettle(); if (b) b.dataset.kettleAfuera = "1"; return () => { clearTimeout(t.current); if (b) delete b.dataset.kettleAfuera; }; }, []);
  const p = pasos[i];
  const ir = (d) => {
    if (sale || i + d < 0 || i + d >= pasos.length) { setAngulo(null); return; }
    setSale(d); setAngulo(null);
    t.current = setTimeout(() => { setI(i + d); setDir(d); setSale(0); setOjos([0, 0.7]); }, quieto() ? 0 : 230);
  };
  const baja = (e) => { if (e.target.closest("button")) return; ini.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); };
  const mueve = (e) => { if (ini.current == null) return; const dx = e.clientX - ini.current; setAngulo(Math.max(-38, Math.min(38, -dx * 0.16))); setOjos([Math.max(-1, Math.min(1, dx / 90)), 0.4]); };
  const suelta = (e) => { if (ini.current == null) return; const dx = e.clientX - ini.current; ini.current = null; if (Math.abs(dx) > 56) ir(dx < 0 ? 1 : -1); else { setAngulo(null); setOjos([0, 0.7]); } };
  const lineas = partir(p.titulo, 14);
  return createPortal(
    <Capa claro={claro} tono={TONOS[p.tab]} clase="ap-balanceo">
      <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Novedades"
        onKeyDown={(e) => { if (e.key === "ArrowRight") ir(1); if (e.key === "ArrowLeft") ir(-1); }}>
        <span className="ap-barra" aria-hidden="true" />
        <button className="ap-cerrar" onClick={onCerrar} aria-label="Cerrar las novedades"><X size={18} /></button>
        <div className="ap-pista" onPointerDown={baja} onPointerMove={mueve} onPointerUp={suelta} onPointerCancel={() => { ini.current = null; setAngulo(null); }}>
          <div key={i} className={`ap-colgada ${sale ? (sale > 0 ? "sale-izq" : "sale-der") : dir > 0 ? "entra-der" : dir < 0 ? "entra-izq" : "cae"}`}>
            <svg viewBox="0 0 320 430" style={angulo != null ? { transform: `rotate(${angulo}deg)`, transition: "none" } : undefined} aria-hidden="true">
              <defs><radialGradient id="ap-goma" cx=".34" cy=".2" r=".95"><stop offset="0" stopColor="color-mix(in oklab, var(--tono) 62%, #8f959c)" /><stop offset=".55" stopColor="color-mix(in oklab, var(--tono) 50%, #3a3e45)" /><stop offset="1" stopColor="color-mix(in oklab, var(--tono) 34%, #16181c)" /></radialGradient>
                <linearGradient id="ap-hierro" x1="0" x2="1"><stop offset="0" stopColor="#6d7279" /><stop offset=".35" stopColor="#d5d9dd" /><stop offset="1" stopColor="#7b8087" /></linearGradient></defs>
              <path d="M92 168 V84 Q92 14 160 14 Q228 14 228 84 V168" fill="none" stroke="url(#ap-hierro)" strokeWidth="30" strokeLinecap="round" />
              <path d="M160 118 C66 118 14 180 14 262 C14 352 74 416 160 416 C246 416 306 352 306 262 C306 180 254 118 160 118 Z" fill="url(#ap-goma)" />
              <path d="M52 200 Q82 154 138 144" fill="none" stroke="rgba(255,255,255,.34)" strokeWidth="9" strokeLinecap="round" />
              <g className="ap-b-cara">
                <g style={{ transform: `translate(${ojos[0] * 9}px, ${ojos[1] * 7}px)`, transition: "transform .3s ease" }}>
                  <ellipse cx="126" cy="196" rx="13" ry="16" /><ellipse cx="194" cy="196" rx="13" ry="16" /><circle cx="130.500" cy="190" r="4.600" fill="#fff" /><circle cx="198.500" cy="190" r="4.600" fill="#fff" />
                </g>
                <ellipse cx="96" cy="222" rx="13" ry="8" className="kv-cachete" /><ellipse cx="224" cy="222" rx="13" ry="8" className="kv-cachete" />
                <path d="M144 224 Q160 242 176 224" fill="none" stroke="#1d2024" strokeWidth="7" strokeLinecap="round" />
              </g>
              <g className="ap-grabado" textAnchor="middle">
                {lineas.map((l, k) => { const y = (lineas.length > 1 ? 292 : 312) + k * 42; return <g key={l}><text x="160" y={y + 2} className="luz">{l}</text><text x="160" y={y - 1.500} className="sombra">{l}</text><text x="160" y={y}>{l}</text></g>; })}
              </g>
            </svg>
          </div>
        </div>
        <div className="ap-b-pie">
          <h2 className="sr-only" aria-live="polite">{p.titulo}</h2>
          <p key={i} className="ap-cambia">{p.texto}</p>
          <div className="ap-b-botones">
            <button className="ap-suave" onClick={() => ir(-1)} disabled={i === 0} aria-label="La anterior"><ArrowLeft size={18} /></button>
            <button className="ap-fuerte" onClick={() => onVer([p])}>Mostrámelo</button>
            {i < pasos.length - 1 ? <button className="ap-suave" onClick={() => ir(1)} aria-label="La siguiente"><ChevronRight size={18} /></button> : <button className="ap-suave" onClick={onCerrar} aria-label="Listo"><Check size={18} /></button>}
          </div>
          <span className="ap-tramos" role="img" aria-label={`Novedad ${i + 1} de ${pasos.length}`}>{pasos.map((x, k) => <i key={x.demo} className={k === i ? "on" : ""} style={{ "--tono": TONOS[x.tab] }} />)}</span>
        </div>
      </section>
    </Capa>, document.body);
}
function partir(t, max) {
  const r = [""];
  for (const w of t.split(" ")) { const u = r[r.length - 1]; if (u && (u + " " + w).length > max) r.push(w); else r[r.length - 1] = u ? `${u} ${w}` : w; }
  return r;
}

/* ══ NOVEDADES C: SE ASOMA ═════════════════════════════════════════════════
   Sin ventana: Kettle se sienta en la barra y avisa. Si querés, se abre. */
export function NovedadesSeAsoma({ pasos, claro, atras, onVer, onCerrar }) {
  const kettle = useRef(null), [abierto, setAbierto] = useState(false);
  const cerrar = useCallback(() => { volverALaBarra(); onCerrar(); }, [onCerrar]);
  atras(cerrar);
  useSalto(kettle);
  useEffect(() => { const t = (e) => { if (e.key === "Escape") cerrar(); }; window.addEventListener("keydown", t); return () => window.removeEventListener("keydown", t); }, [cerrar]);
  return createPortal(
    <Capa claro={claro} tono={TONOS.entrenador_ia} clase="ap-asoma">
      <section className={`ap-globo ${abierto ? "abierto" : ""}`} role="region" aria-label="Novedades">
        <button className="ap-globo-cabeza" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}><b>{pasos.length} cosas nuevas</b><ChevronDown size={18} /></button>
        <button className="ap-globo-x" onClick={cerrar} aria-label="Cerrar las novedades"><X size={16} /></button>
        <div className="ap-plegable" inert={!abierto}><ul>
          {pasos.map((p) => <li key={p.demo} style={{ "--tono": TONOS[p.tab] }}><button onClick={() => onVer([p])}><span>{p.titulo}<small>{p.texto}</small></span><Eye size={18} /></button></li>)}
        </ul></div>
      </section>
      <button ref={kettle} data-kettle-previa="" className="ap-kettle-barra" aria-hidden="true" tabIndex={-1} onClick={() => setAbierto(!abierto)}><Kettle tam={66} ojos={abierto ? [-0.7, 0.9] : [-0.8, 0.2]} cara={abierto ? "feliz" : "normal"} /></button>
    </Capa>, document.body);
}

/* ══ EL ÍNDICE COMPLETO ════════════════════════════════════════════════════
   Lo comparten las tres direcciones del "?": 75 funciones, buscador y
   "Mostrámelo". */
function Detalle({ f, onVer }) {
  return (
    <div className="ap-detalle">
      <p>{f.d}</p>
      {f.sel ? <button className="ap-tonal" onClick={() => onVer(f.prende ? { ...f, prende: FUNCIONES.find((x) => x.id === f.prende) } : f)}><Eye size={16} />Mostrámelo</button> : <small>{f.cuando}</small>}
    </div>
  );
}
function Indice({ inicio, memoria, onVer, onBuscar, frase = false }) {
  const [q, setQ] = useState(memoria.q || ""), [abierta, setAbierta] = useState(memoria.id || null), lista = useRef(null);
  const hay = useMemo(() => buscarFunciones(q), [q]);
  const grupos = useMemo(() => { const g = q.trim() ? [{ k: "", n: "", f: hay }] : GRUPOS.map((x) => ({ ...x, f: hay.filter((f) => f.tab === x.k) })); return g.filter((x) => x.f.length); }, [q, hay]);
  const [zona, setZona] = useState(inicio);
  const irA = (k, suave = true) => { const c = lista.current, s = c?.querySelector(`[data-grupo="${k}"]`); if (s) c.scrollTo({ top: s.offsetTop, behavior: suave && !quieto() ? "smooth" : "auto" }); };
  useEffect(() => {
    if (memoria.id) lista.current?.querySelector(`[data-f="${memoria.id}"]`)?.scrollIntoView({ block: "center" });
    else if (inicio) irA(inicio, false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { onBuscar?.(q, hay.length); }, [q, hay.length, onBuscar]);
  const alBajar = () => { const c = lista.current; let z = null; c.querySelectorAll("[data-grupo]").forEach((s) => { if (s.offsetTop <= c.scrollTop + 60) z = s.dataset.grupo; }); if (z && z !== zona) setZona(z); };
  return (
    <div className={`ap-indice ${frase ? "ap-indice-frase" : ""}`}>
      <label className="ap-buscar"><Search size={18} aria-hidden="true" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={frase ? "anotar cada lado…" : "Buscar: descanso, libras, foto…"} aria-label="Buscar una función" enterKeyHint="search" />{q && <button onClick={() => setQ("")} aria-label="Borrar la búsqueda"><X size={16} /></button>}</label>
      {!q.trim() && <div className="ap-zonas" role="group" aria-label="Ir a una parte de la app">{GRUPOS.map((g) => <button key={g.k} aria-pressed={zona === g.k} onClick={() => { irA(g.k); setZona(g.k); }} style={{ "--tono": TONOS[g.k] }}>{g.n}</button>)}</div>}
      <span className="sr-only" role="status">{q.trim() ? `${hay.length} resultados` : ""}</span>
      <div ref={lista} className="ap-lista" onScroll={alBajar}>
        {!hay.length && <p className="ap-nada">No encontré eso. Probá con otra palabra o preguntame en mi pestaña.</p>}
        {grupos.map((g) => (
          <section key={g.k} data-grupo={g.k} style={{ "--tono": TONOS[g.k] || undefined }}>
            {g.n && <h3>{g.n}</h3>}
            <ul>{g.f.map((f) => (
              <li key={f.id} data-f={f.id} style={{ "--tono": TONOS[f.tab] }}>
                <button className="ap-fila" aria-expanded={abierta === f.id} onClick={() => setAbierta(abierta === f.id ? null : f.id)}><span>{frase ? f.c : f.n}</span>{q.trim() && <small>{GRUPOS.find((x) => x.k === f.tab).n}</small>}<ChevronDown size={17} aria-hidden="true" /></button>
                {abierta === f.id && <Detalle f={f} onVer={(x) => onVer(x, { q, id: f.id })} />}
              </li>))}</ul>
          </section>))}
        <div className="ap-aire" />
      </div>
    </div>
  );
}
// Los ojos de Kettle leen lo que escribís; si no hay nada, pone cara de no saber.
function useKettleBusca() {
  const [e, setE] = useState({ ojos: [-0.4, 0.8], cara: "normal" });
  const onBuscar = useCallback((q, n) => setE(q.trim() ? { ojos: [Math.min(1, -0.9 + q.length * 0.09), 0.8], cara: n === 0 ? "nada" : n <= 3 ? "feliz" : "normal" } : { ojos: [-0.4, 0.8], cara: "normal" }), []);
  return [e, onBuscar];
}

/* ══ "?" 1: EL MANUAL ══════════════════════════════════════════════════════
   Una hoja con dos solapas: esta pantalla (rápido) y toda la app (completo). */
export function AyudaManual({ tab, recorrido, nombre, claro, atras, memoria, onRapido, onVer, onCerrar }) {
  const kettle = useRef(null), [modo, setModo] = useState(memoria.id || memoria.q || !recorrido.length ? "todo" : "rapido");
  const [e, onBuscar] = useKettleBusca();
  const cerrar = useCallback(() => { volverALaBarra(); onCerrar(); }, [onCerrar]);
  const ref = useVentana(cerrar, atras);
  useSalto(kettle);
  return createPortal(
    <Capa claro={claro} tono={TONOS[tab]} clase="ap-hoja-capa">
      <button className="ap-velo" aria-label="Cerrar" tabIndex={-1} onClick={cerrar} />
      <section ref={ref} tabIndex={-1} className={`ap-hoja ap-manual ${modo}`} role="dialog" aria-modal="true" aria-label="Ayuda">
        <span ref={kettle} data-kettle-previa="" className="ap-kettle-borde"><Kettle tam={76} ojos={modo === "todo" ? e.ojos : [-0.5, 0.7]} cara={modo === "todo" ? e.cara : "normal"} /></span>
        <button className="ap-cerrar" onClick={cerrar} aria-label="Cerrar la ayuda"><X size={18} /></button>
        {recorrido.length > 0 && <div className="ap-solapas" role="tablist" aria-label="Qué querés ver">
          <button role="tab" aria-selected={modo === "rapido"} onClick={() => setModo("rapido")}>Esta pantalla</button>
          <button role="tab" aria-selected={modo === "todo"} onClick={() => setModo("todo")}>Toda la app</button>
        </div>}
        {modo === "rapido" ? (
          <div className="ap-rapido">
            <h2 className="ap-grande">{nombre} en {recorrido.length} {recorrido.length === 1 ? "paso" : "pasos"}</h2>
            <ol>{recorrido.map((p) => <li key={p.sel}><button onClick={() => onRapido(p)}>{p.titulo}<ChevronRight size={17} /></button></li>)}</ol>
            <button className="ap-fuerte ap-ancho" onClick={() => onRapido()}>Mostrame todo</button>
          </div>
        ) : <Indice inicio={tab} memoria={memoria} onVer={onVer} onBuscar={onBuscar} />}
      </section>
    </Capa>, document.body);
}

/* ══ "?" 2: SEÑALÁ ═════════════════════════════════════════════════════════
   La pantalla misma es la ayuda: se marcan sus piezas, tocás la que no
   entendés y Kettle te la explica. Podés seguir bajando. */
export function AyudaSenala({ tab, claro, atras, memoria, buscar, olvidar, onVer, onCerrar }) {
  const kettle = useRef(null), [todo, setTodo] = useState(!!(memoria.id || memoria.q)), [elegida, setElegida] = useState(null), [cajas, setCajas] = useState([]);
  const [e, onBuscar] = useKettleBusca(), capa = useRef(null);
  const cerrar = useCallback(() => { volverALaBarra(); onCerrar(); }, [onCerrar]);
  const ref = useVentana(() => (todo ? setTodo(false) : cerrar()), atras);
  useSalto(kettle, true);
  useEffect(() => {
    if (todo) return undefined;
    let id = 0;
    const medir = () => {
      const vistas = new Map(), r = [];
      for (const f of FUNCIONES) {
        if (f.tab !== tab || !f.sel) continue;
        const el = buscar(f.sel);
        if (!el) continue;
        if (vistas.has(el)) { vistas.get(el)?.mas.push(f); continue; }
        const c = el.getBoundingClientRect();
        if (c.bottom < 70 || c.top > window.innerHeight - 170 || c.width < 8) continue;
        const caja = { f, mas: [], x: Math.max(4, c.left - 4), y: c.top - 4, w: Math.min(window.innerWidth - 8, c.width + 8), h: c.height + 8 };
        vistas.set(el, caja); r.push(caja);
      }
      // Un ejercicio cerrado también se puede señalar.
      if (tab === "rutina" && !buscar(".ejercicio.abierto")) { const el = buscar(".ejercicio-cabecera"), c = el?.getBoundingClientRect(); if (c && c.top > 70 && c.bottom < window.innerHeight - 170) r.push({ f: FUNCIONES.find((x) => x.id === "serie"), mas: FUNCIONES.filter((x) => x.toca === FUNCIONES.find((y) => y.id === "serie").toca && ["marcas", "lado", "progresion"].includes(x.id)), x: c.left - 4, y: c.top - 4, w: c.width + 8, h: c.height + 8 }); }
      setCajas(r);
    };
    const pedir = () => { cancelAnimationFrame(id); id = requestAnimationFrame(medir); };
    pedir(); const t = setTimeout(pedir, 350);
    window.addEventListener("scroll", pedir, { passive: true }); window.addEventListener("resize", pedir);
    return () => { cancelAnimationFrame(id); clearTimeout(t); window.removeEventListener("scroll", pedir); window.removeEventListener("resize", pedir); };
  }, [tab, todo, buscar]);
  // Con el teclado o el lector, cada marca es un botón; con el dedo gana la más chica debajo.
  const caja = elegida && cajas.find((c) => c.f.id === elegida.id || c.mas.some((x) => x.id === elegida.id));
  const vecinas = caja ? [caja.f, ...caja.mas].filter((x) => x.id !== elegida.id).slice(0, 4) : [];
  // La pieza elegida nunca queda abajo del panel.
  const panel = useRef(null), destapada = useRef(null);
  useEffect(() => {
    if (!caja || !elegida || destapada.current === elegida.id) return;
    destapada.current = elegida.id;
    const tope = panel.current?.getBoundingClientRect().top - 34, abajo = Math.min(caja.y + caja.h, caja.y + 260);
    if (abajo > tope) window.scrollBy({ top: Math.min(abajo - tope, caja.y - 80), behavior: quieto() ? "auto" : "smooth" });
  }, [caja, elegida]);
  const ojos = caja ? [Math.max(-1, Math.min(1, (caja.x + caja.w / 2 - window.innerWidth + 60) / 150)), -1] : [-0.5, -0.8];
  const orden = [...cajas].sort((a, b) => b.w * b.h - a.w * a.h);
  return createPortal(
    <Capa claro={claro} tono={TONOS[tab]} clase={`ap-senala ${todo ? "todo" : ""}`}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Ayuda: tocá lo que no entiendas">
        {!todo && <>
          <svg className="ap-mascara" aria-hidden="true"><defs><mask id="ap-huecos"><rect width="100%" height="100%" fill="#fff" />{orden.map((c) => <rect key={c.f.id} x={c.x} y={c.y} width={c.w} height={c.h} rx="16" fill={caja && caja !== c ? "#999" : "#000"} />)}</mask></defs><rect width="100%" height="100%" mask="url(#ap-huecos)" className="ap-sombra" /></svg>
          <div ref={capa} className="ap-marcas">{orden.map((c, k) => <button key={c.f.id} className={`ap-marca ${caja === c ? "si" : ""}`} aria-label={c.f.n} style={{ left: c.x, top: c.y, width: c.w, height: c.h, "--n": Math.min(k, 6) }} onClick={() => setElegida(c.f)} />)}</div>
        </>}
        <section ref={panel} className="ap-panel" aria-live={todo ? "off" : "polite"}>
          <span ref={kettle} data-kettle-previa="" className="ap-kettle-borde"><span key={elegida?.id || (todo ? "t" : "n")} className={elegida ? "ap-asiente" : ""}><Kettle tam={76} ojos={todo ? e.ojos : ojos} cara={todo ? e.cara : "normal"} /></span></span>
          <button className="ap-cerrar" onClick={cerrar} aria-label="Cerrar la ayuda"><X size={18} /></button>
          {todo ? <><button className="ap-volver" onClick={() => { olvidar(); setTodo(false); }}><ArrowLeft size={16} />Esta pantalla</button><Indice inicio={tab} memoria={memoria} onVer={onVer} onBuscar={onBuscar} /></>
            : <div key={elegida?.id || "inicio"} className="ap-cambia">
              <h2 className="ap-medio">{elegida ? elegida.n : "Tocá lo que no entiendas"}</h2>
              {elegida ? <p>{elegida.d}</p> : null}
              {vecinas.length > 0 && <div className="ap-vecinas">{vecinas.map((x) => <button key={x.id} onClick={() => setElegida(x)}>{x.n}<ChevronRight size={15} /></button>)}</div>}
              <button className="ap-tonal" onClick={() => setTodo(true)}><Search size={16} />Toda la app</button>
            </div>}
        </section>
      </div>
    </Capa>, document.body);
}

/* ══ "?" 3: ¿CÓMO HAGO PARA…? ══════════════════════════════════════════════
   Puro texto grande: la pregunta fija y la lista que la completa. */
export function AyudaPregunta({ tab, recorrido, nombre, claro, atras, memoria, onRapido, onVer, onCerrar }) {
  const kettle = useRef(null), [e, onBuscar] = useKettleBusca();
  const cerrar = useCallback(() => { volverALaBarra(); onCerrar(); }, [onCerrar]);
  const ref = useVentana(cerrar, atras);
  useSalto(kettle);
  return createPortal(
    <Capa claro={claro} tono={TONOS[tab]} clase="ap-pregunta">
      <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="¿Cómo hago para…?">
        <div className="ap-pregunta-cabeza"><h2>¿Cómo hago para</h2><span ref={kettle} data-kettle-previa=""><Kettle tam={64} ojos={e.ojos} cara={e.cara} /></span><button className="ap-cerrar" onClick={cerrar} aria-label="Cerrar la ayuda"><X size={18} /></button></div>
        <Indice frase inicio={tab} memoria={memoria} onVer={onVer} onBuscar={onBuscar} />
        {recorrido.length > 0 && <div className="ap-franja"><button className="ap-fuerte ap-ancho" onClick={() => onRapido()}>{nombre} en {recorrido.length} pasos</button></div>}
      </section>
    </Capa>, document.body);
}

/* ══ KETTLE DICE ═══════════════════════════════════════════════════════════
   Una frase útil, con su botón. No tapa nada: se sienta en la barra, se va
   solo a los 12 segundos y no roba el foco. */
export function KettleDice({ frase, claro, fijo = false, onHacer, onCerrar }) {
  const kettle = useRef(null), [quietoAca, setQuietoAca] = useState(fijo);
  const cerrar = useCallback(() => { volverALaBarra(); onCerrar(); }, [onCerrar]);
  useSalto(kettle);
  useEffect(() => { if (quietoAca) return undefined; const t = setTimeout(cerrar, 12000); return () => clearTimeout(t); }, [cerrar, quietoAca]);
  // Va sobre el título de la pestaña: si bajás, ese lugar ya es de otra cosa.
  useEffect(() => { const y = window.scrollY, s = () => { if (Math.abs(window.scrollY - y) > 24) cerrar(); }; window.addEventListener("scroll", s, { passive: true }); return () => window.removeEventListener("scroll", s); }, [cerrar]);
  return createPortal(
    <Capa claro={claro} tono={TONOS[frase.tab]} clase="ap-asoma" onPointerDown={() => setQuietoAca(true)} onFocus={() => setQuietoAca(true)}>
      <section className="ap-globo ap-dice" role="status">
        <p>{frase.texto}</p>
        <div><button className="ap-tonal" onClick={() => { if (fijo) { onHacer(); return; } cerrar(); onHacer(FUNCIONES.find((f) => f.id === frase.funcion)); }}>{frase.boton}</button><button className="ap-globo-x" onClick={cerrar} aria-label="Cerrar"><X size={16} /></button></div>
      </section>
      <span ref={kettle} data-kettle-previa="" className="ap-kettle-barra" aria-hidden="true"><Kettle tam={66} ojos={[-0.8, 0.3]} cara={frase.cara || "normal"} /></span>
    </Capa>, document.body);
}

/* ══ EL SELECTOR (sólo en la vista previa) ═════════════════════════════════ */
export function SelectorPrevia({ claro, ayuda, dice, onNovedades, onAyuda, onDice }) {
  const [abierto, setAbierto] = useState(true);
  const G = [["Novedades", [["A", "Probalo"], ["B", "Balanceo"], ["C", "Se asoma"]], onNovedades], ["Botón ?", [["1", "Manual"], ["2", "Señalá"], ["3", "¿Cómo hago?"]], onAyuda]];
  return createPortal(
    <Capa claro={claro} tono="#9aa0a8" clase="ap-previa">
      {abierto ? <div className="ap-previa-caja">
        <button className="ap-previa-cierra" onClick={() => setAbierto(false)}>Vista previa <ChevronDown size={15} /></button>
        {G.map(([n, ops, fn]) => <p key={n}><span>{n}</span>{ops.map(([k, l]) => <button key={k} aria-pressed={fn === onAyuda && ayuda === k} onClick={() => { setAbierto(false); fn(k); }}>{k}. {l}</button>)}</p>)}
        <p><span>Kettle</span><button disabled={!dice} onClick={() => { setAbierto(false); onDice(); }}>{dice ? "Que diga algo de esta pantalla" : "Acá no interrumpe"}</button></p>
      </div> : <button className="ap-previa-boton" onClick={() => setAbierto(true)}>Vista previa</button>}
    </Capa>, document.body);
}

const escalar = (css) => css.replace(/font-size:\s*([\d.]+)px/g, (_, n) => (Number(n) >= 24 ? `font-size: calc(${n}px * var(--escala-titulo, 1))` : `font-size: max(11px, calc(${n}px * var(--escala-letra, 1)))`));
const CSS = escalar(`
.ap { --sale: cubic-bezier(.2,.8,.2,1); --pastel: color-mix(in oklab, var(--tono) 72%, white); --tinta: color-mix(in oklab, var(--tono) 14%, #07080a); --placa: #1b1d21; --hundido: #121417; color: var(--text-strong); font-family: inherit; }
.ap.light-mode { --placa: #f6f6f7; --hundido: #e9eaec; --pastel: color-mix(in oklab, var(--tono) 78%, white); }
.ap button { -webkit-tap-highlight-color: transparent; } .ap :focus-visible { outline: 2px solid var(--pastel); outline-offset: 2px; } .ap [tabindex="-1"]:focus { outline: none; }
.barra-pestanas button[data-kettle-afuera] svg { opacity: 0; }
.kv { display: block; overflow: visible; } .kv-manija { fill: none; stroke: #b8bdc4; stroke-width: 3.4; stroke-linecap: round; }
.kv-cara { fill: color-mix(in oklab, var(--tono) 62%, #2a2d33); stroke: color-mix(in oklab, var(--tono) 55%, white); stroke-width: 1.2; transition: fill .3s; }
.light-mode .kv-cara { fill: color-mix(in oklab, var(--tono) 70%, white); stroke: color-mix(in oklab, var(--tono) 80%, #1d2024); }
.kv-brillo { fill: none; stroke: rgba(255,255,255,.45); stroke-width: 1.6; stroke-linecap: round; } .kv-cachete { fill: #f2a7a0; opacity: .75; }
.kv-ojos { fill: #1d2024; transition: transform .22s ease-out; } .kv-ojos ellipse { transform-box: fill-box; transform-origin: center; transition: transform .07s; } .kv-cierra .kv-ojos ellipse { transform: scaleY(.1); } .kv-luz { fill: #fff; }
.kv-boca { fill: none; stroke: #1d2024; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.ap-asiente { display: block; transform-origin: 50% 90%; animation: apAs .42s var(--sale); } @keyframes apAs { 35% { transform: translateY(3px) scale(1.05,.93); } 70% { transform: translateY(-5px); } }
.ap-cambia { animation: apCambia .26s var(--sale); } @keyframes apCambia { from { opacity: 0; transform: translateY(6px); } }

.ap-grande { font-size: 34px; font-weight: 780; font-stretch: 82%; line-height: 1; letter-spacing: -.01em; text-wrap: balance; }
.ap-medio { font-size: 22px; font-weight: 760; font-stretch: 88%; line-height: 1.1; text-wrap: balance; padding-right: 128px; }
.ap-fuerte, .ap-suave, .ap-tonal { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 48px; padding: 0 18px; border-radius: 999px; font-size: 15px; font-weight: 700; line-height: 1.15; }
.ap-fuerte { background: var(--pastel); color: var(--tinta); } .ap-suave { color: var(--text-muted); padding: 0 10px; } .ap-tonal { min-height: 44px; padding: 0 16px; background: color-mix(in oklab, var(--tono) 16%, transparent); color: color-mix(in oklab, var(--tono) 62%, white); }
.light-mode .ap-tonal { color: color-mix(in oklab, var(--tono) 58%, black); } .ap-ancho { width: 100%; } .ap-fuerte:active, .ap-tonal:active { transform: scale(.96); } .ap-suave:disabled { opacity: .3; }
.ap-cerrar { position: absolute; z-index: 3; top: 10px; right: 10px; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 999px; color: var(--text-muted); }

.ap-hoja-capa { position: fixed; inset: 0; z-index: 150; display: flex; flex-direction: column; justify-content: flex-end; }
.ap-velo { position: absolute; inset: 0; background: rgba(6,7,9,.72); animation: aparece .24s; } .light-mode .ap-velo { background: rgba(20,22,26,.5); }
.ap-hoja { position: relative; width: 100%; max-width: 480px; margin: 0 auto; max-height: calc(100dvh - 76px); display: flex; flex-direction: column; padding: 24px 20px calc(16px + env(safe-area-inset-bottom)); border-radius: 28px 28px 0 0; background: var(--placa); box-shadow: inset 0 1px 0 rgba(255,255,255,.09); animation: apSube .34s var(--sale); }
@keyframes apSube { from { transform: translateY(100%); } }
.ap-kettle-borde { position: absolute; z-index: 2; right: 58px; top: -52px; width: 76px; height: 76px; pointer-events: none; }
.ap-hoja .ap-grande { padding-right: 48px; min-height: 2em; display: flex; align-items: flex-end; }
.ap-escenario { margin-top: 16px; min-height: 236px; display: grid; place-items: center; padding: 18px 14px 14px; border-radius: 20px; background: var(--hundido); }
.ap-escenario > div { width: 100%; display: grid; justify-items: center; gap: 14px; } .ap-pie-demo { font-size: 15px; font-weight: 600; color: var(--text-muted); text-align: center; min-height: 1.4em; }
.ap-pie { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 4px 8px; margin-top: 16px; } .ap-tramos { display: flex; gap: 5px; } .ap-pie .ap-tramos { width: 100%; margin-bottom: 8px; }
.ap-tramos i { flex: 1; height: 4px; border-radius: 9px; background: var(--hairline-fuerte); transition: background .3s; } .ap-tramos i.on { background: var(--pastel); } .ap-pie .ap-suave { margin-right: auto; }
.ap-visor { display: flex; align-items: center; justify-content: center; gap: 10px; } .ap-visor > span { min-width: 104px; text-align: center; } .ap-visor b { display: block; font-size: 64px; line-height: .9; font-weight: 780; } .ap-visor small { font-size: 13px; color: var(--text-muted); }
.ap-visor button { width: 48px; height: 48px; border-radius: 14px; font-size: 26px; font-weight: 500; background: var(--hairline); display: grid; place-items: center; } .ap-visor .ap-ok { border-radius: 50%; margin-left: 6px; } .ap-visor .ap-ok, .ap-visor .ap-lleno { background: var(--pastel); color: var(--tinta); } .ap-visor button:active { transform: scale(.93); }
.ap-gira { animation: apGira .36s var(--sale); } @keyframes apGira { from { transform: perspective(600px) rotateY(70deg); opacity: .2; } }
.ap-lados { display: flex; padding: 3px; border-radius: 999px; background: var(--hairline); } .ap-lados button { min-height: 44px; padding: 0 16px; border-radius: 999px; font-size: 14px; font-weight: 700; color: var(--text-muted); display: flex; align-items: center; gap: 5px; } .ap-lados [aria-selected="true"] { background: var(--pastel); color: var(--tinta); }
.ap-demo-campana svg { width: 108px; overflow: visible; } .ap-campana { transform-origin: 60px 12px; } .ap-badajo { transform-origin: 60px 30px; } .ap-suena .ap-campana { animation: apCamp 1.1s ease-out; } .ap-suena .ap-badajo { animation: apCamp 1.1s ease-out .04s reverse; } @keyframes apCamp { 12% { transform: rotate(20deg); } 32% { transform: rotate(-15deg); } 52% { transform: rotate(9deg); } 74% { transform: rotate(-4deg); } }
.ap-demo-evo p:first-child { justify-self: start; display: flex; align-items: baseline; gap: 6px; } .ap-demo-evo b { font-size: 52px; line-height: .9; font-weight: 780; } .ap-demo-evo small, .ap-demo-evo em { font-size: 15px; font-style: normal; color: var(--text-muted); } .ap-demo-evo svg { width: 100%; touch-action: pan-y; cursor: ew-resize; overflow: visible; }
.ap-demo-chequeo { grid-template-columns: 116px 1fr; align-items: center; } .ap-demo-chequeo .ap-pie-demo { grid-column: 1 / -1; } .ap-demo-chequeo circle { fill: none; stroke: var(--hairline); stroke-width: 9; transform: rotate(-90deg); transform-origin: center; } .ap-demo-chequeo circle + circle { stroke: var(--pastel); stroke-linecap: butt; transition: stroke-dasharray .5s var(--sale); } .ap-demo-chequeo text { fill: var(--text-strong); font-size: calc(25px * 1); font-weight: 780; text-anchor: middle; dominant-baseline: central; } .ap-demo-chequeo text.ap-dias { font-size: calc(12px * 1); font-weight: 500; fill: var(--text-muted); }
.ap-demo-chequeo ul { width: 100%; } .ap-demo-chequeo li button { width: 100%; min-height: 44px; display: flex; align-items: center; gap: 10px; font-size: 16px; font-weight: 650; } .ap-demo-chequeo i { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; box-shadow: inset 0 0 0 1.5px var(--hairline-fuerte); } .ap-demo-chequeo [aria-pressed="true"] i { background: var(--pastel); color: var(--tinta); box-shadow: none; }
.ap-demo-sello button { padding: 26px 10px; } .ap-sello { display: block; padding: 10px 18px; border: 4px double var(--pastel); border-radius: 10px; color: var(--pastel); font-size: 28px; font-weight: 800; font-stretch: 84%; rotate: -5deg; animation: apSello .26s cubic-bezier(.3,1.5,.5,1); } .ap-sello.rojo { color: #dd6b60; border-color: #dd6b60; } @keyframes apSello { from { transform: scale(1.5); opacity: 0; } }
.ap-demo-pesas > div { display: flex; gap: 8px; } .ap-demo-pesas button { transition: transform .4s cubic-bezier(.3,1.5,.5,1); } .ap-demo-pesas [aria-pressed="true"] { transform: translateY(-10px); } .ap-demo-pesas svg { width: 88px; } .ap-demo-pesas path { fill: none; stroke: #a9aeb5; stroke-width: 3.2; } .ap-demo-pesas path.b { fill: color-mix(in oklab, var(--p) 58%, #54575d); stroke: none; } .ap-demo-pesas text { font-size: 7.6px !important; font-weight: 800; font-stretch: 80%; text-anchor: middle; fill: color-mix(in oklab, var(--p) 30%, white); }

.ap-balanceo { position: fixed; inset: 0; z-index: 150; background: #0d0e10; animation: aparece .24s; overflow: hidden; } .ap-balanceo.light-mode { background: #dfe1e4; }
.ap-balanceo > section { position: absolute; inset: 0; max-width: 520px; margin: 0 auto; display: flex; flex-direction: column; }
.ap-barra { position: absolute; z-index: 2; left: -40px; right: -40px; top: calc(env(safe-area-inset-top) + 64px); height: 18px; border-radius: 9px; background: linear-gradient(#e2e5e8, #8d9299 45%, #5b5f66); box-shadow: 0 10px 18px -8px rgba(0,0,0,.6); }
.ap-pista { flex: 1; min-height: 0; padding-top: calc(env(safe-area-inset-top) + 58px); display: grid; grid-template-rows: minmax(0, 1fr); place-items: start center; touch-action: pan-y; cursor: grab; }
.ap-colgada { height: 100%; width: 100%; min-height: 0; display: grid; grid-template-rows: minmax(0, 1fr); place-items: start center; transform-origin: 50% 10px; } .ap-colgada svg { height: min(100%, 560px); max-width: 100vw; overflow: visible; transform-origin: 50% 12px; transition: transform .5s cubic-bezier(.3,1.6,.5,1); }
.ap-colgada.cae { animation: apCae .9s both; } @keyframes apCae { 0% { transform: translateY(-110%); animation-timing-function: cubic-bezier(.5,0,.9,.6); } 45% { transform: none; } 58% { transform: rotate(3deg); } 74% { transform: rotate(-2deg); } 100% { transform: none; } }
.ap-colgada.sale-izq { animation: apSaleI .24s cubic-bezier(.5,0,1,.6) both; } .ap-colgada.sale-der { animation: apSaleD .24s cubic-bezier(.5,0,1,.6) both; } @keyframes apSaleI { to { transform: rotate(82deg); } } @keyframes apSaleD { to { transform: rotate(-82deg); } }
.ap-colgada.entra-der { --g: -70deg; } .ap-colgada.entra-izq { --g: 70deg; } .ap-colgada.entra-der, .ap-colgada.entra-izq { animation: apEntra 1.15s both; }
@keyframes apEntra { 0% { transform: rotate(var(--g)); animation-timing-function: cubic-bezier(.3,0,.6,1); } 38% { transform: rotate(calc(var(--g) * -.2)); animation-timing-function: ease-in-out; } 62% { transform: rotate(calc(var(--g) * .09)); animation-timing-function: ease-in-out; } 82% { transform: rotate(calc(var(--g) * -.03)); animation-timing-function: ease-in-out; } 100% { transform: none; } }
.ap-b-cara { fill: #14161a; } .ap-grabado text { font-size: 38px !important; font-weight: 800; font-stretch: 80%; fill: color-mix(in oklab, var(--tono) 26%, #e9ecef); } .ap-grabado .luz { fill: rgba(255,255,255,.28); } .ap-grabado .sombra { fill: rgba(0,0,0,.55); }
.ap-b-pie { padding: 12px 24px calc(20px + env(safe-area-inset-bottom)); display: grid; gap: 14px; justify-items: center; } .ap-b-pie p { font-size: 17px; line-height: 1.35; text-align: center; text-wrap: balance; color: var(--text-strong); max-width: 21em; min-height: 2.7em; }
.ap-b-botones { display: flex; align-items: center; gap: 10px; } .ap-b-botones .ap-suave { width: 48px; padding: 0; } .ap-b-pie .ap-tramos { width: 132px; }

.ap-asoma { position: fixed; z-index: 90; left: 0; right: 0; top: calc(env(safe-area-inset-top) + 58px); height: 0; } .ap-asoma > * { position: absolute; }
.ap-kettle-barra { right: max(10px, calc(50vw - 226px)); top: 0; width: 66px; height: 66px; }
.ap-globo { right: max(80px, calc(50vw - 156px)); left: max(16px, calc(50vw - 224px)); top: 8px; padding: 6px; border-radius: 22px 6px 22px 22px; background: var(--placa); box-shadow: 0 0 0 1px var(--hairline-fuerte), 0 18px 40px -14px rgba(0,0,0,.7); transform-origin: 100% 0; animation: apGlobo .3s .42s cubic-bezier(.3,1.3,.5,1) both; }
@keyframes apGlobo { from { transform: scale(.3); opacity: 0; } } .ap-globo-cabeza { width: calc(100% - 44px); min-height: 44px; padding: 0 10px 0 12px; display: flex; align-items: center; gap: 6px; font-size: 16px; text-align: left; } .ap-globo-cabeza svg, .ap-fila svg { transition: transform .24s; } [aria-expanded="true"] > svg { transform: rotate(180deg); }
.ap-globo-x { position: absolute; top: 6px; right: 6px; width: 44px; height: 44px; display: grid; place-items: center; color: var(--text-muted); }
.ap-plegable { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .3s var(--sale); } .abierto .ap-plegable { grid-template-rows: 1fr; } .ap-plegable ul { overflow: hidden auto; min-height: 0; max-height: calc(100dvh - 250px); }
.ap-plegable li button { width: 100%; padding: 10px 12px; display: flex; align-items: center; gap: 10px; text-align: left; border-top: 1px solid var(--hairline); } .ap-plegable li span { flex: 1; font-size: 15px; font-weight: 700; line-height: 1.2; } .ap-plegable li small { display: block; margin-top: 3px; font-size: 13px; font-weight: 450; line-height: 1.35; color: var(--text-muted); } .ap-plegable li svg { flex: none; color: var(--pastel); } .light-mode .ap-plegable li svg { color: color-mix(in oklab, var(--tono) 70%, black); }
.ap-dice { padding: 12px 8px 8px 16px; } .ap-dice p { padding-right: 8px; font-size: 15px; font-weight: 600; line-height: 1.3; text-wrap: pretty; } .ap-dice div { display: flex; justify-content: space-between; margin: 6px 0 0 -4px; } .ap-dice .ap-globo-x { position: static; }

.ap-manual { padding-top: 26px; } .ap-rapido .ap-grande { min-height: 0; } .ap-manual.todo { height: calc(100dvh - 76px); padding-bottom: 0; } .ap-solapas { display: flex; align-self: flex-start; gap: 2px; margin: 0 44px 14px -8px; } .ap-solapas button { min-height: 44px; padding: 0 9px; font-size: 16px; font-weight: 700; line-height: 1.1; color: var(--text-faint); border-bottom: 3px solid transparent; } .ap-solapas [aria-selected="true"] { color: var(--text-strong); border-color: var(--pastel); }
.ap-rapido { min-height: 0; overflow: auto; } .ap-rapido ol { margin: 14px 0 16px; } .ap-rapido li button { width: 100%; min-height: 50px; display: flex; align-items: center; justify-content: space-between; gap: 8px; text-align: left; font-size: 17px; font-weight: 600; border-bottom: 1px solid var(--hairline); } .ap-rapido li svg { flex: none; color: var(--text-faint); }
.ap-indice { flex: 1; min-height: 0; display: flex; flex-direction: column; } .ap-buscar { display: flex; align-items: center; gap: 8px; height: 50px; flex: none; padding: 0 4px 0 14px; border-radius: 16px; background: var(--hundido); color: var(--text-muted); } .ap-buscar input { flex: 1; min-width: 0; height: 100%; background: none; outline: none !important; font-size: 16px; color: var(--text-strong); } .ap-buscar:focus-within { box-shadow: 0 0 0 2px var(--pastel); } .ap-buscar button { width: 44px; height: 44px; display: grid; place-items: center; }
.ap-zonas { display: flex; flex: none; gap: 2px; overflow-x: auto; scrollbar-width: none; margin: 6px -20px 0; padding: 0 16px; } .ap-zonas button { flex: none; min-height: 44px; padding: 0 8px; font-size: 14px; font-weight: 700; color: var(--text-faint); } .ap-zonas [aria-pressed="true"] { color: color-mix(in oklab, var(--tono) 60%, white); } .light-mode .ap-zonas [aria-pressed="true"] { color: color-mix(in oklab, var(--tono) 62%, black); }
.ap-lista { position: relative; flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; margin: 0 -20px; padding: 0 20px; border-top: 1px solid var(--hairline); } .ap-lista h3 { padding: 20px 0 4px; font-size: 22px; font-weight: 770; font-stretch: 86%; } .ap-aire { height: 60px; } .ap-lista li { border-bottom: 1px solid var(--hairline); }
.ap-fila { width: 100%; min-height: 50px; padding: 8px 0; display: flex; align-items: center; gap: 10px; text-align: left; font-size: 16px; font-weight: 600; line-height: 1.2; } .ap-fila span { flex: 1; } .ap-fila small { font-size: 13px; color: var(--text-faint); } .ap-fila svg { flex: none; color: var(--text-faint); }
.ap-detalle { padding: 0 24px 16px 0; animation: apCambia .22s var(--sale); } .ap-detalle p { font-size: 15px; line-height: 1.45; color: var(--text-muted); text-wrap: pretty; margin-bottom: 12px; } .ap-detalle small { font-size: 14px; font-weight: 600; color: var(--text-faint); } .ap-nada { padding: 28px 0; font-size: 16px; line-height: 1.4; color: var(--text-muted); }

.ap-senala { position: fixed; inset: 0; z-index: 150; touch-action: pan-y; } .ap-senala.todo { background: rgba(6,7,9,.72); } .ap-mascara { position: absolute; inset: 0; width: 100%; height: 100%; animation: aparece .3s; } .ap-sombra { fill: rgba(6,7,9,.74); } .light-mode .ap-sombra { fill: rgba(20,22,26,.6); } .ap-mascara mask rect { transition: fill .24s; }
.ap-marca { position: absolute; border-radius: 16px; box-shadow: inset 0 0 0 1.5px color-mix(in oklab, var(--tono) 60%, white); animation: apMarca .3s calc(.16s + var(--n) * 28ms) var(--sale) backwards; } .ap-marca.si { box-shadow: inset 0 0 0 3px var(--pastel); } .ap-marca:active { background: color-mix(in oklab, var(--tono) 14%, transparent); } @keyframes apMarca { from { opacity: 0; transform: scale(1.06); } }
.ap-panel { position: absolute; left: 0; right: 0; bottom: 0; max-width: 480px; margin: 0 auto; padding: 20px 20px calc(18px + env(safe-area-inset-bottom)); border-radius: 28px 28px 0 0; background: var(--placa); box-shadow: inset 0 1px 0 rgba(255,255,255,.09), 0 -20px 40px -20px rgba(0,0,0,.6); animation: apSube .34s var(--sale); touch-action: auto; } .ap-panel p { margin-top: 6px; font-size: 15px; line-height: 1.42; color: var(--text-muted); text-wrap: pretty; } .ap-panel .ap-cambia > .ap-tonal { margin-top: 14px; }
.ap-senala:not(.todo) .ap-panel > .ap-cambia { max-height: 46dvh; overflow-y: auto; } .ap-vecinas { margin-top: 8px; } .ap-vecinas button { width: 100%; min-height: 44px; display: flex; align-items: center; justify-content: space-between; text-align: left; font-size: 15px; font-weight: 650; border-top: 1px solid var(--hairline); }
.todo .ap-panel { height: calc(100dvh - 76px); display: flex; flex-direction: column; padding-bottom: 0; padding-top: 12px; } .ap-volver { align-self: flex-start; min-height: 44px; display: flex; align-items: center; gap: 6px; margin-bottom: 6px; font-size: 15px; font-weight: 700; color: var(--text-muted); }

.ap-pregunta { position: fixed; inset: 0; z-index: 150; background: var(--placa); animation: aparece .2s; } .ap-pregunta > section { height: 100%; max-width: 520px; margin: 0 auto; padding: calc(env(safe-area-inset-top) + 16px) 20px 0; display: flex; flex-direction: column; }
.ap-pregunta-cabeza { position: relative; display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; padding-top: 32px; margin-bottom: 10px; } .ap-pregunta-cabeza h2 { font-size: 44px; font-weight: 790; font-stretch: 78%; line-height: .92; letter-spacing: -.015em; } .ap-pregunta-cabeza > span { flex: none; } .ap-pregunta-cabeza .ap-cerrar { top: -8px; right: -10px; }
.ap-indice-frase .ap-fila { min-height: 56px; font-size: 21px; font-weight: 700; font-stretch: 86%; line-height: 1.12; } .ap-indice-frase .ap-lista h3 { font-size: 14px; font-stretch: 100%; font-weight: 700; color: var(--text-faint); } .ap-indice-frase .ap-aire { height: 24px; } .ap-franja { flex: none; margin: 0 -20px; padding: 12px 20px calc(16px + env(safe-area-inset-bottom)); border-top: 1px solid var(--hairline); }

.ap-previa { position: fixed; z-index: 80; left: 10px; top: calc(env(safe-area-inset-top) + 62px); --placa: #2b2417; --text-strong: #f6ecd6; --text-muted: #cdbf9f; } .ap-previa button { min-height: 44px; font-size: 13px; font-weight: 700; color: var(--text-strong); } .ap-previa-boton { padding: 0 12px; border-radius: 12px; background: var(--placa); box-shadow: 0 0 0 1px #5d4d2c; opacity: .92; } .ap-previa-caja { width: min(370px, calc(100vw - 20px)); padding: 4px 12px 10px; border-radius: 16px; background: var(--placa); box-shadow: 0 0 0 1px #5d4d2c, 0 20px 40px -10px #000; } .ap-previa-cierra { display: flex; align-items: center; gap: 4px; } .ap-previa-caja p { display: flex; flex-wrap: wrap; align-items: center; gap: 0 6px; margin-top: 2px; } .ap-previa-caja p span { width: 100%; font-size: 12px; color: var(--text-muted); } .ap-previa-caja p button { padding: 0 9px; border-radius: 10px; background: rgba(255,240,205,.09); } .ap-previa-caja [aria-pressed="true"] { box-shadow: inset 0 0 0 1.5px #d8b96a; }
@media (max-width: 359px) { .ap-hoja { padding: 32px 16px calc(16px + env(safe-area-inset-bottom)); } .ap-panel { padding-left: 16px; padding-right: 16px; } .ap-lista, .ap-zonas { margin-left: -16px; margin-right: -16px; } .ap-lista { padding: 0 16px; } .ap-pregunta .ap-lista { margin: 0 -20px; padding: 0 20px; } .ap-visor > span { min-width: 78px; } .ap-visor { gap: 6px; } .ap-demo-chequeo { grid-template-columns: 92px 1fr; } .ap-pregunta-cabeza h2 { font-size: 36px; } }
@media (max-height: 640px) { .ap-escenario { min-height: 190px; } }
@media (prefers-reduced-motion: reduce) { .ap *, .ap { animation-duration: .01ms !important; animation-delay: 0s !important; transition-duration: .01ms !important; } }
`);
