// KETTLE TE EXPLICA (22/12, pedido: "que te vaya explicando sea más como
// Kettle hablando que un recuadro y arriba Kettle como animado"; elegido por el
// usuario: "Kettle hablando, el que está al lado, me gustó"). El que explica es
// él: sale de su pestaña, va hasta la pieza, la toca, la mira y habla al lado.
// Un solo motor (KettleGuia) para el "?", el recorrido de cada pestaña, la
// primera vez, las novedades y cada función de la guía. El encuadre (dónde va
// cada cosa) se calcula en componer(), en guion-kettle.js, con pruebas. App la
// carga aparte, al usarla.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { FUNCIONES, GRUPOS, buscarFunciones } from "./funciones.js";
import { GUION, NOMBRES, SIGUE, TEMAS, alHablar, componer, enFrases, filaDe } from "./guion-kettle.js";
import { porFecha } from "./novedades.js";
import { diaMesAR } from "./formato.js";

const quieto = () => window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
const pestanaDeKettle = () => [...document.querySelectorAll(".barra-pestanas button")].pop() || null;
const TONOS = { rutina: "#14b8a6", progreso: "#3b82f6", social: "#8b5cf6", rutinas: "#3b82f6", entrenador_ia: "#14b8a6", perfil: "#14b8a6" };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const FUNCION = Object.fromEntries(FUNCIONES.map((f) => [f.id, f]));

/* ── KETTLE ────────────────────────────────────────────────────────────────
   El dibujo de siempre, con ojos que siguen lo que pasa, cuatro gestos y la
   boca que se mueve mientras habla (`habla`: cuántos ms; no se repite sola). */
const BOCAS = { normal: "M13 24.2 Q16 27.4 19 24.2", feliz: "M12 23.6 Q16 29 20 23.6", sorpresa: "M14.8 25.4 Q16 27.4 17.2 25.4 Q16 23.6 14.8 25.4", nada: "M13.4 25.6 Q16 24 18.6 25.6" };
function Cara({ ojos, cara, habla, desde = 0 }) {
  const [cierra, setCierra] = useState(false);
  useEffect(() => {
    if (quieto()) return undefined;
    let a = 0, b = 0;
    const ciclo = () => { a = setTimeout(() => { setCierra(true); b = setTimeout(() => { setCierra(false); ciclo(); }, 140); }, 2600 + Math.random() * 3200); };
    ciclo();
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return (
    <g className={`${cierra ? "kv-cierra" : ""} ${habla ? "kv-hablando" : ""}`} style={habla ? { "--veces": Math.max(1, Math.round(habla / 230)), "--espera": `${desde}ms` } : undefined}>
      <ellipse cx="8.6" cy="23.4" rx="2.3" ry="1.5" className="kv-cachete" /><ellipse cx="23.4" cy="23.4" rx="2.3" ry="1.5" className="kv-cachete" />
      <g className="kv-ojos" style={{ transform: `translate(${ojos[0] * 1.7}px, ${ojos[1] * 1.5}px)` }}>
        <ellipse cx="12" cy="19.6" rx="2.1" ry={cara === "sorpresa" ? 2.9 : 2.5} /><ellipse cx="20" cy="19.6" rx="2.1" ry={cara === "sorpresa" ? 2.9 : 2.5} />
        <circle cx="12.7" cy="18.7" r=".75" className="kv-luz" /><circle cx="20.7" cy="18.7" r=".75" className="kv-luz" />
      </g>
      <path d={BOCAS[cara] || BOCAS.normal} className="kv-boca" />
      <ellipse cx="16" cy="25.2" rx="2.7" ry="2.2" className="kv-abierta" />
    </g>
  );
}
export function Kettle({ tam = 64, ojos = [0, 0], cara = "normal", habla = 0, desde = 0 }) {
  return (
    <svg className="kv" viewBox="0 0 32 32" width={tam} height={tam} aria-hidden="true">
      <path d="M10.6 12.4 V9 Q10.6 3.6 16 3.6 Q21.4 3.6 21.4 9 V12.4" className="kv-manija" />
      <path d="M16 9.4 C7.8 9.4 3.4 14.6 3.4 20.6 C3.4 26.8 8.6 30.6 16 30.6 C23.4 30.6 28.6 26.8 28.6 20.6 C28.6 14.6 24.2 9.4 16 9.4 Z" className="kv-cara" />
      <path d="M7.4 15 Q11 12.2 15 11.8" className="kv-brillo" />
      <Cara ojos={ojos} cara={cara} habla={habla} desde={desde} />
    </svg>
  );
}

/* ── LA VOZ ────────────────────────────────────────────────────────────────
   Las palabras aparecen al ritmo de quien habla. El lugar de cada una ya está
   reservado (nada salta) y es una sola animación por palabra, sin redibujar.
   El lector de pantalla lee la frase entera, de una vez. */
function Voz({ frase, ya, desde = 0 }) {
  const { palabras } = useMemo(() => alHablar(frase), [frase]);
  return <span className={`voz ${ya ? "voz-dicha" : ""}`} aria-hidden="true">{palabras.map((x, i) => <span key={i}><i style={{ animationDelay: `${desde + x.t}ms` }}>{x.p}</i>{" "}</span>)}</span>;
}
// [ya dijo todo, cuánto le dura la boca, completar]
function useHablar(frase, activo, desde = 0) {
  const [dicha, setDicha] = useState(null);
  const dura = useMemo(() => alHablar(frase).dura, [frase]);
  useEffect(() => {
    if (!activo || dicha === frase) return undefined;
    const t = setTimeout(() => setDicha(frase), quieto() ? 0 : desde + dura + 160);
    return () => clearTimeout(t);
  }, [frase, activo, dura, dicha, desde]);
  const ya = dicha === frase;
  return [ya, activo && !ya && !quieto() ? dura : 0, useCallback(() => setDicha(frase), [frase])];
}

function Capa({ claro, tono, clase = "", children, ...resto }) {
  return <div className={`ap ${claro ? "light-mode" : ""} ${clase}`} style={{ "--tono": tono }} {...resto}><style>{CSS}</style>{children}</div>;
}
// Mientras Kettle anda por la pantalla, su ícono de la barra queda vacío.
function useAfuera() {
  useEffect(() => { const b = pestanaDeKettle(); if (b) b.dataset.kettleAfuera = "1"; return () => { if (b) delete b.dataset.kettleAfuera; }; }, []);
}
// La vuelta a la barra: una copia viaja sola, así cerrar no se hace esperar.
function volverALaBarra() {
  const el = document.querySelector("[data-kettle-suelto]"), icono = pestanaDeKettle()?.querySelector("svg")?.getBoundingClientRect();
  if (!el || !icono?.width || quieto()) return;
  const r = el.getBoundingClientRect(), casa = el.closest(".ap"), capa = document.createElement("div"), copia = el.cloneNode(true);
  capa.className = `ap ${casa.classList.contains("light-mode") ? "light-mode" : ""}`; capa.style.cssText = casa.style.cssText;
  copia.removeAttribute("data-kettle-suelto");
  Object.assign(copia.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, margin: 0, width: `${r.width}px`, height: `${r.height}px`, zIndex: 200, pointerEvents: "none", transform: "none", opacity: 1 });
  const hoja = document.createElement("style"); hoja.textContent = CSS; capa.append(hoja, copia); document.body.appendChild(capa);
  const dx = icono.left + icono.width / 2 - (r.left + r.width / 2), dy = icono.top + icono.height / 2 - (r.top + r.height / 2);
  const a = copia.animate([{ transform: "none" }, { transform: `translate(${dx * 0.4}px, ${dy * 0.25 - 30}px) scale(.8) rotate(8deg)`, offset: 0.4 }, { transform: `translate(${dx}px, ${dy}px) scale(${icono.width / r.width})` }], { duration: 420, easing: "cubic-bezier(.4,0,.5,1)" });
  a.onfinish = a.oncancel = () => capa.remove();
}
// El foco entra, no se escapa con Tab y vuelve a donde estaba.
function useFoco() {
  const ref = useRef(null);
  useEffect(() => {
    const antes = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    const tecla = (e) => {
      if (e.key !== "Tab" || !ref.current) return;
      const f = [...ref.current.querySelectorAll("button, input")].filter((x) => !x.disabled && x.checkVisibility({ visibilityProperty: true }));
      const p = f[0], u = f[f.length - 1];
      if (!p) return;
      const a = document.activeElement, afuera = !ref.current.contains(a) || a === ref.current;
      if (e.shiftKey && (a === p || afuera)) { e.preventDefault(); u.focus(); }
      else if (!e.shiftKey && (a === u || afuera)) { e.preventDefault(); p.focus(); }
    };
    window.addEventListener("keydown", tecla);
    return () => { window.removeEventListener("keydown", tecla); antes?.focus?.({ preventScroll: true }); };
  }, []);
  return ref;
}

/* ══ EL MOTOR ══════════════════════════════════════════════════════════════
   Una escena es una lista de pasos; cada paso, una pieza y lo que Kettle dice
   de ella. Va (cambia de pestaña o abre lo que haga falta), se acomoda sin
   tapar la pieza y habla. Un toque en cualquier lado completa la frase; el
   siguiente, avanza. */
const deFuncion = (f) => ({ tab: f.tab, sel: f.sel, toca: f.toca, di: f.d, cuando: f.cuando, prende: f.prende });

export function KettleGuia({ inicio, tab, setTab, claro, atras, buscar, novedades, onVistas, onCerrar }) {
  const [escena, setEscena] = useState(() => abrir(inicio));
  const [i, setI] = useState(0);
  const ir = (e) => { setI(0); setEscena(e); };
  const cerrar = useCallback(() => { volverALaBarra(); onCerrar(); }, [onCerrar]);
  useAfuera();
  function abrir(que, extra = {}) {
    if (que === "hola") return { pasos: [{ di: tab === "entrenador_ia" ? "Acá estoy. ¿Qué te muestro?" : "¿Te perdiste? Decime qué te muestro.", cara: "feliz", opciones: [["Esta pantalla", "recorrido"], ["Toda la app", "indice"], ["Lo nuevo", "todas"]] }] };
    if (que === "primera") return { pasos: [{ di: tab === "entrenador_ia" ? "Hola, soy Kettle. ¿Te muestro qué hago?" : `Hola, soy Kettle. ¿Te muestro ${NOMBRES[tab]}?`, cara: "feliz", opciones: [["Mostrame", "recorrido"], ["Ahora no", null]] }] };
    if (que === "recorrido") {
      const t = extra.tab || tab, s = SIGUE[t];
      const pasos = GUION[t].map((p) => ({ ...p, tab: t, opcional: true }));
      return { pasos: [...pasos, { di: t === "perfil" ? "Y eso es toda la app. Si te perdés, tocá el signo de pregunta." : t === "entrenador_ia" ? "Y ese soy yo." : `Eso es ${NOMBRES[t]}.`, cara: "feliz", opciones: [...(s ? [[`Seguir con ${NOMBRES[s]}`, "recorrido", { tab: s }]] : []), ["Listo", null]] }] };
    }
    if (que === "nuevo") return { pasos: [...novedades.pasos.map(deNovedad), { vistas: true, di: "Eso es lo más importante.", cara: "feliz", opciones: [...(novedades.todas.length > novedades.pasos.length ? [["Ver todas", "todas"]] : []), ["Listo", null]] }] };
    if (que === "una") { const p = extra.f ? deFuncion(extra.f) : deNovedad(extra.x); return { pasos: [{ ...p, opciones: [["Volver a la lista", extra.vuelve, extra.memoria], ["Listo", null]] }] }; }
    return { panel: que, memoria: extra };
  }
  const elegir = ([, que, extra]) => { if (!que) { cerrar(); return; } ir(abrir(que, extra)); };
  const comun = { claro, atras, cerrar };
  if (escena.panel) return <Lista key={escena.panel} {...comun} que={escena.panel} tab={tab} memoria={escena.memoria} novedades={novedades} onVistas={onVistas} onUna={(extra) => ir(abrir("una", extra))} />;
  return <Escena key={escena.pasos[0].di} {...comun} pasos={escena.pasos} i={i} setI={setI} tab={tab} setTab={setTab} buscar={buscar} elegir={elegir} onVistas={onVistas} />;
}
const deNovedad = (x) => { const f = FUNCION[x.f] || {}; return { tab: x.tab || f.tab, sel: x.sel || f.sel, toca: x.toca || f.toca, di: x.di, prende: f.prende, cuando: f.cuando }; };

const ANCHO = 460; // la columna de la app en una pantalla ancha
const PIE = 76; // los controles, en el lugar de la barra de pestañas
const TECHO = 68; // la barra de arriba, con la cruz donde estaba el "?"
const columna = () => { const W = window.innerWidth, an = Math.min(W, ANCHO); return { W, an, izq: (W - an) / 2, tam: an < 360 ? 60 : 76 }; };
// LA FORMA DE LA PIEZA: su caja, sus esquinas y cuánto aire pide. La caja suma
// lo que le asoma por afuera (la cámara de la foto, la ficha de un récord): si
// no, el borde la cortaba al medio. Si no tiene esquinas propias (una fila de
// botones), son las de lo primero que hay en su punta. Una sección suelta, sin
// fondo (un título y sus tarjetas), pide un poco más de aire.
function cajaDe(el) {
  const r = el.getBoundingClientRect(), c = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  if (getComputedStyle(el).overflowX !== "visible") return c;
  for (const h of el.querySelectorAll("*")) {
    const b = h.getBoundingClientRect();
    if (!b.width || !b.height || b.right < r.left || b.left > r.right || b.bottom < r.top || b.top > r.bottom || h.closest(".sr-only")) continue;
    const m = 16; if (b.left < r.left - m || b.right > r.right + m || b.top < r.top - m || b.bottom > r.bottom + m) continue;
    c.left = Math.min(c.left, b.left); c.right = Math.max(c.right, b.right); c.top = Math.min(c.top, b.top); c.bottom = Math.max(c.bottom, b.bottom);
  }
  return c;
}
function formaDe(el) {
  const caja = el.getBoundingClientRect();
  let e = el;
  for (let n = 0; e && n < 5; n++) {
    const s = getComputedStyle(e), r = parseFloat(s.borderTopLeftRadius) || 0, b = e.getBoundingClientRect();
    if (r && b.width > caja.width * 0.3) return { radio: Math.min(r, b.height / 2), aire: 8 };
    if (n === 0 && s.backgroundImage === "none" && /rgba\(.*, 0\)|transparent/.test(s.backgroundColor) && /^(SECTION)$/.test(e.tagName)) return { radio: 14, aire: 10 };
    e = [...e.children].find((h) => { const c = h.getBoundingClientRect(); return c.width && c.left - caja.left < 6 && c.top - caja.top < 6; });
  }
  return { radio: 8, aire: 8 };
}
function Escena({ pasos: todos, i, setI, tab, setTab, buscar, elegir, onVistas, claro, atras, cerrar }) {
  atras(cerrar);
  const ref = useFoco(), voz = useRef(null), pie = useRef(null), tabAhora = useRef(tab), sentido = useRef(1);
  useEffect(() => { tabAhora.current = tab; }, [tab]);
  // Los pasos cuya pieza no está hoy en la pantalla (Social sin amigos) se
  // saltean al llegar; `saltados` corrige la cuenta de los puntitos.
  const [saltados, setSaltados] = useState([]);
  const paso = todos[i];
  const [en, setEn] = useState(null); // { paso, el, frases }: ya llegó
  const [j, setJ] = useState(0);
  const [lugar, setLugar] = useState(null);
  const llego = en?.paso === paso;
  const frase = llego ? en.frases[Math.min(j, en.frases.length - 1)] : "";
  const [ya, habla, completar] = useHablar(frase, llego && !!lugar, j === 0 ? 420 : 0);
  const ultimaFrase = llego && j >= en.frases.length - 1, ultimo = i === todos.length - 1;

  // 1. IR HASTA LA PIEZA.
  useEffect(() => {
    let vivo = true;
    const buscarPieza = async (p) => {
      if (!p.sel) return null;
      if (p.tab && p.tab !== tabAhora.current) { setTab(p.tab); await espera(460); }
      let el = buscar(p.sel), tocado = false;
      for (let n = 0; vivo && !el && n < 12; n++) {
        const abre = !tocado && p.toca && buscar(p.toca);
        if (abre) { abre.click(); tocado = true; await espera(320); } else await espera(90);
        el = buscar(p.sel);
      }
      return el;
    };
    // Un instante después: si el efecto se repite (StrictMode), no abre y cierra.
    const t = setTimeout(async () => {
      let el = await buscarPieza(paso), di = paso.di;
      if (!vivo) return;
      if (paso.sel && !el && paso.opcional) { setSaltados((s) => [...s, i]); if (i + sentido.current < 0) sentido.current = 1; setI(i + sentido.current); return; }
      if (paso.sel && !el) {
        const donde = paso.prende && FUNCION[paso.prende];
        if (donde) { el = await buscarPieza(deFuncion(donde)); if (!vivo) return; }
        di = `${paso.di} ${donde && el ? "Ahora está apagado: se prende acá." : `Ahora no lo tenés en pantalla. ${paso.cuando || ""}`}`;
      }
      setJ(0); setLugar(null); setEn({ paso, el, frases: enFrases(di) });
    }, 0);
    return () => { vivo = false; clearTimeout(t); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paso]);

  // 2. ACOMODARSE: primero se lleva la pieza a donde entre todo; después se
  // mide de verdad. Lo que ocupa Kettle sale de la frase más larga del paso.
  useLayoutEffect(() => {
    if (!llego || !voz.current) return undefined;
    const el = en.el, forma = el ? formaDe(el) : null, abajo = parseFloat(getComputedStyle(pie.current).paddingBottom) || 0;
    // El ancho del globo sale de la pieza: primero se fija y recién ahí se mide.
    const medidas = () => { const c = columna(), r = el ? cajaDe(el) : null, e = { ...c, ...forma, r, techo: TECHO, piso: window.innerHeight - PIE - abajo }; voz.current.style.width = `${filaDe(e).globo}px`; return { ...e, h: voz.current.offsetHeight }; };
    const medir = () => { if (voz.current) setLugar(componer(medidas())); };
    let c = 0;
    if (el && !el.closest(".barra-pestanas")) {
      // La composición entera, al medio del escenario.
      const m = medidas(), alto = m.r.bottom - m.r.top + 2 * m.aire + 14 + Math.max(m.h, m.tam), y = TECHO + Math.max(0, (m.piso - TECHO - alto) / 2) + m.aire;
      const a = Math.max(0, Math.min(document.documentElement.scrollHeight - window.innerHeight, m.r.top + window.scrollY - y));
      if (Math.abs(a - window.scrollY) > 1) window.scrollTo({ top: a, behavior: "auto" });
    }
    const remedir = () => { cancelAnimationFrame(c); c = requestAnimationFrame(medir); };
    remedir();
    // Otra vez cuando la pieza terminó de armarse (los cajones que suben).
    const t = setTimeout(remedir, 320), o = new ResizeObserver(remedir);
    if (el) o.observe(el);
    o.observe(voz.current);
    window.addEventListener("resize", remedir); window.addEventListener("scroll", remedir, { passive: true });
    return () => { cancelAnimationFrame(c); clearTimeout(t); o.disconnect(); window.removeEventListener("resize", remedir); window.removeEventListener("scroll", remedir); };
  }, [llego, en]);

  // El botón que tenías enfocado se fue con el paso anterior: el foco vuelve a
  // la ventana. Y las novedades cuentan como vistas recién al final.
  useEffect(() => { if (llego && document.activeElement === document.body) ref.current?.focus({ preventScroll: true }); }, [llego, ref]);
  const alFinal = llego && paso.vistas;
  useEffect(() => { if (alFinal) onVistas(); /* eslint-disable-line react-hooks/exhaustive-deps */ }, [alFinal]);

  // 3. AVANZAR.
  const opciones = ultimaFrase ? paso.opciones : null;
  const sigue = () => { if (!llego) return; if (!ultimaFrase) { setJ(j + 1); return; } if (!ultimo) { sentido.current = 1; setI(i + 1); } };
  const vuelve = () => { if (j > 0) { setJ(j - 1); return; } let k = i - 1; while (k >= 0 && saltados.includes(k)) k--; if (k >= 0) { sentido.current = -1; setI(k); } };
  const tocar = (e) => { if (e.target.closest("button")) return; if (llego && !ya) completar(); else if (!opciones) sigue(); };
  const teclas = useRef(null);
  useEffect(() => { teclas.current = (e) => { if (e.key === "Escape") cerrar(); else if (e.key === "ArrowRight") { if (llego && !ya) completar(); else sigue(); } else if (e.key === "ArrowLeft") vuelve(); }; });
  useEffect(() => { const t = (e) => teclas.current?.(e); window.addEventListener("keydown", t); return () => window.removeEventListener("keydown", t); }, []);
  // Lo que se señala se dibuja liviano (ver .en-recorrido en App).
  useEffect(() => { const r = document.documentElement; r.classList.add("en-recorrido"); return () => r.classList.remove("en-recorrido"); }, []);

  // El primer lugar es su pestaña: sale de ahí.
  const [casa] = useState(() => { const s = pestanaDeKettle()?.querySelector("svg")?.getBoundingClientRect(); return s?.width ? { x: s.left + s.width / 2, y: s.top + s.height / 2 } : { x: window.innerWidth / 2, y: window.innerHeight + 60 }; });
  const [ultimoLugar, setUltimoLugar] = useState(null);
  if (lugar && lugar !== ultimoLugar) setUltimoLugar(lugar);
  const l = lugar || ultimoLugar, k = l?.k, { tam } = columna();
  const cx = k ? k.x : casa.x - tam / 2, cy = k ? k.y : casa.y - tam / 2;
  const cara = !llego ? "sorpresa" : paso.cara || "normal";
  const ojos = l ? l.ojos : [0, -0.5];
  const cuenta = todos.map((_, n) => n).filter((n) => !saltados.includes(n));
  const seMueve = todos.length > 1 || (llego && en.frases.length > 1);
  return createPortal(
    <Capa claro={claro} tono={TONOS[paso.tab || tab]} clase={`kh ${lugar ? "listo" : "viaja"}`} onClick={tocar}>
      <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Kettle te explica">
        <p className="sr-only" aria-live="polite">{frase}</p>
        {l?.hueco ? <div className="kh-hueco" aria-hidden="true" style={{ transform: `translate(${l.hueco.x}px, ${l.hueco.y}px)`, width: l.hueco.w, height: l.hueco.h, borderRadius: l.hueco.r }} /> : <div className="kh-velo" aria-hidden="true" />}
        {lugar?.hueco && <svg key={i} className="kh-trazo" aria-hidden="true" style={{ transform: `translate(${lugar.hueco.x}px, ${lugar.hueco.y}px)` }} width={lugar.hueco.w} height={lugar.hueco.h}><rect x="1.500" y="1.500" width={Math.max(0, lugar.hueco.w - 3)} height={Math.max(0, lugar.hueco.h - 3)} rx={lugar.hueco.r} pathLength="1" /></svg>}
        <span className="kh-x" style={{ transform: `translateX(${cx}px)` }}><span className="kh-y" style={{ transform: `translateY(${cy}px)` }}>
          <span key={`${i}-${!!lugar}`} className={lugar ? "kh-golpe" : "kh-salta"} style={{ "--dx": `${l?.golpe?.[0] || 0}px`, "--dy": `${l?.golpe?.[1] || 0}px` }}>
            <span data-kettle-suelto="" className={`kh-kettle ${k ? "" : "en-casa"}`}><Kettle tam={tam} ojos={ojos} cara={cara} habla={habla} desde={j === 0 ? 420 : 0} /></span>
          </span>
        </span></span>
        {llego && <div ref={voz} className={`kh-voz ${lugar?.debajo ? "debajo" : "arriba"} ${lugar?.lado || ""}`} style={lugar ? { left: lugar.v.x, top: lugar.v.y, width: lugar.v.w, "--tam": `${tam}px` } : { left: 0, top: 0, "--tam": `${tam}px`, visibility: "hidden" }}>
          <Globo key={i}>
            <div className="kh-frases" aria-hidden="true">{en.frases.map((f, n) => <p key={n} className={n === j ? "" : "otra"}>{n === j && lugar ? <Voz key={`${i}-${n}`} frase={f} ya={ya} desde={j === 0 ? 420 : 0} /> : f}</p>)}</div>
            {opciones && <div className="kh-opciones">{opciones.map((o, n) => <button key={o[0]} className={n ? "ap-tonal" : "ap-fuerte"} onClick={() => elegir(o)}>{o[0]}</button>)}</div>}
          </Globo>
        </div>}
        <div ref={pie} className={`kh-pie ${seMueve ? "con" : ""}`}>{seMueve && <div>
          <button onClick={vuelve} disabled={!llego || (j === 0 && !cuenta.some((n) => n < i))} aria-label="Atrás"><ChevronLeft size={24} /></button>
          {todos.length > 1 && <span role="img" aria-label={`${cuenta.indexOf(i) + 1} de ${cuenta.length}`}>{cuenta.map((n) => <i key={n} className={n === i ? "es" : n < i ? "on" : ""} />)}</span>}
          <button onClick={sigue} disabled={ultimaFrase && ultimo} aria-label="Seguir"><ChevronRight size={24} /></button>
        </div>}</div>
        <button className="kh-cerrar" onClick={cerrar} aria-label="Salir"><X size={20} /></button>
      </section>
    </Capa>, document.body);
}

/* ── EL GLOBO ──────────────────────────────────────────────────────────────
   Uno solo para todo lo que dice Kettle. Nunca es más bajo que él y la cola
   sale a la altura de su boca. */
function Globo({ children, ...resto }) {
  return <div className="globo-voz" {...resto}><svg className="kh-cola" viewBox="0 0 14 20" width="14" height="20" aria-hidden="true"><path d="M14 0 C12 6 7 9.500 .8 10.600 C6 12.500 11 14.500 14 20 Z" /></svg>{children}</div>;
}

/* ══ TODA LA APP y LO NUEVO ════════════════════════════════════════════════
   La lista para encontrar rápido. Kettle presenta cada tema; tocás un renglón
   y te lo explica en su lugar. */
function Lista({ que, tab, memoria, novedades, claro, atras, cerrar, onUna, onVistas }) {
  atras(cerrar);
  useEffect(() => { if (que === "todas") onVistas(); /* eslint-disable-line react-hooks/exhaustive-deps */ }, [que]);
  const ref = useFoco(), lista = useRef(null), nuevas = que === "todas";
  useEffect(() => { const t = (e) => { if (e.key === "Escape") cerrar(); }; window.addEventListener("keydown", t); return () => window.removeEventListener("keydown", t); }, [cerrar]);
  const [q, setQ] = useState(memoria?.q || ""), [zona, setZona] = useState(memoria?.zona || tab);
  const hay = useMemo(() => buscarFunciones(q), [q]), busca = !!q.trim();
  const grupos = useMemo(() => {
    if (nuevas) return porFecha(novedades.historial).map((g) => ({ k: g.fecha, n: diaMesAR(new Date(`${g.fecha}T12:00:00`)), f: g.items.map((x) => ({ id: x.n, n: x.t, tab: x.tab || FUNCION[x.f]?.tab, x, sin: x.n > novedades.marca })) }));
    return (busca ? [{ k: "", n: "", f: hay }] : GRUPOS.map((x) => ({ ...x, f: hay.filter((f) => f.tab === x.k) }))).filter((x) => x.f.length);
  }, [nuevas, novedades, busca, hay]);
  const irA = (k, suave) => { const c = lista.current, s = c?.querySelector(`[data-grupo="${k}"]`); if (s) c.scrollTo({ top: s.offsetTop, behavior: suave && !quieto() ? "smooth" : "auto" }); };
  const yendo = useRef(0);
  useEffect(() => {
    if (memoria?.id) lista.current?.querySelector(`[data-f="${memoria.id}"]`)?.scrollIntoView({ block: "center" });
    else if (!nuevas) irA(tab, false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const alBajar = () => { if (nuevas || Date.now() < yendo.current) return; const c = lista.current; let z = null; c.querySelectorAll("[data-grupo]").forEach((s) => { if (s.offsetTop <= c.scrollTop + 60) z = s.dataset.grupo; }); if (z && z !== zona) setZona(z); };
  const sinVer = nuevas ? novedades.todas.length : 0;
  const frase = nuevas ? (sinVer ? `${sinVer === 1 ? "Hay una cosa que no viste" : `Hay ${sinVer} cosas que no viste`}. Tocá una y te la muestro.` : "Todo lo que fue cambiando. Tocá uno y te lo muestro.")
    : busca ? (hay.length ? (hay.length === 1 ? "Es esto. Tocalo y te lo muestro." : `Encontré ${hay.length}. Tocá uno y te lo muestro.`) : "Eso no lo encontré. Probá con otra palabra.") : TEMAS[zona];
  const [ya, habla, completar] = useHablar(frase, true);
  const ojos = busca ? [Math.min(1, -0.9 + q.length * 0.09), 0.8] : [-0.6, 0.5];
  return createPortal(
    <Capa claro={claro} tono={TONOS[nuevas || busca ? tab : zona]} clase="kh-lista">
      <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={nuevas ? "Lo nuevo" : "Toda la app"}>
        <header onClick={completar}>
          <span data-kettle-suelto=""><Kettle tam={64} ojos={ojos} cara={busca && !hay.length ? "nada" : busca && hay.length <= 3 ? "feliz" : "normal"} habla={habla} /></span>
          <div className="kh-voz-fija"><p className="sr-only" role="status">{frase}</p><Globo><p><Voz key={frase} frase={frase} ya={ya} /></p></Globo></div>
          <button className="ap-x" onClick={cerrar} aria-label="Salir"><X size={20} /></button>
        </header>
        {!nuevas && <label className="ap-buscar"><Search size={18} aria-hidden="true" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar: descanso, libras, foto…" aria-label="Buscar una función" enterKeyHint="search" />{q && <button onClick={() => setQ("")} aria-label="Borrar la búsqueda"><X size={16} /></button>}</label>}
        {!nuevas && !busca && <div className="ap-zonas" role="group" aria-label="Ir a una parte de la app">{GRUPOS.map((g) => <button key={g.k} aria-pressed={zona === g.k} onClick={() => { yendo.current = Date.now() + 700; irA(g.k, true); setZona(g.k); }} style={{ "--tono": TONOS[g.k] }}>{g.n}</button>)}</div>}
        <div ref={lista} className="ap-filas" onScroll={alBajar}>
          {grupos.map((g) => (
            <section key={g.k} data-grupo={g.k}>
              {g.n && <h3>{g.n}</h3>}
              <ul>{g.f.map((f) => <li key={f.id} data-f={f.id}><button onClick={() => onUna({ ...(nuevas ? { x: f.x, vuelve: "todas" } : { f, vuelve: "indice" }), memoria: { q, id: f.id, zona: f.tab } })}><span>{f.n}</span>{f.sin && <em>Sin ver</em>}{(busca || nuevas) && !f.sin && <small>{NOMBRES[f.tab]}</small>}<ChevronRight size={17} aria-hidden="true" /></button></li>)}</ul>
            </section>))}
          <div className="ap-aire" />
        </div>
      </section>
    </Capa>, document.body);
}

/* ══ KETTLE SE ASOMA ═══════════════════════════════════════════════════════
   Sin frenar la pantalla: una frase sobre el título, con uno o dos botones. Se
   va solo (a los 12 s, o si bajás) salvo que lo toques. */
export function KettleSeAsoma({ frase, botones, cara = "normal", claro, tab, onSalio, onCerrar }) {
  const kettle = useRef(null), [tocado, setTocado] = useState(false);
  // Los 12 s corren desde que salió, aunque la app se redibuje mientras tanto.
  const alCerrar = useRef(onCerrar);
  useEffect(() => { alCerrar.current = onCerrar; });
  const cerrar = useCallback(() => { volverALaBarra(); alCerrar.current(); }, []);
  useEffect(() => { onSalio?.(); /* eslint-disable-line react-hooks/exhaustive-deps */ }, []);
  useAfuera();
  const [ya, habla, completar] = useHablar(frase, true, 520);
  useLayoutEffect(() => {
    const el = kettle.current, e = pestanaDeKettle()?.querySelector("svg")?.getBoundingClientRect();
    if (!el?.animate || !e?.width || quieto()) return;
    const r = el.getBoundingClientRect(), dx = e.left + e.width / 2 - r.left - r.width / 2, dy = e.top + e.height / 2 - r.top - r.height / 2;
    el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${e.width / r.width})` }, { transform: `translate(${dx * 0.4}px, ${dy * 0.3 - 40}px) scale(.7) rotate(-10deg)`, offset: 0.55 }, { transform: "scale(1.06, .92)", offset: 0.84 }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.3,.5,.4,1)", fill: "backwards" });
  }, []);
  useEffect(() => { if (tocado) return undefined; const t = setTimeout(cerrar, 12000); return () => clearTimeout(t); }, [cerrar, tocado]);
  useEffect(() => { const y = window.scrollY, s = () => { if (Math.abs(window.scrollY - y) > 24) cerrar(); }; window.addEventListener("scroll", s, { passive: true }); return () => window.removeEventListener("scroll", s); }, [cerrar]);
  return createPortal(
    <Capa claro={claro} tono={TONOS[tab]} clase="ap-asoma" onPointerDown={() => setTocado(true)} onFocus={() => setTocado(true)}>
      <span ref={kettle} data-kettle-suelto="" className="ap-kettle-barra" aria-hidden="true"><Kettle tam={76} ojos={[0.6, 0.2]} cara={cara} habla={habla} desde={520} /></span>
      <section onClick={(e) => { if (!e.target.closest("button")) completar(); }}>
        <p className="sr-only" role="status">{frase}</p>
        <Globo>
          <button className="ap-x" onClick={cerrar} aria-label="Cerrar"><X size={17} /></button>
          <p><Voz frase={frase} ya={ya} desde={520} /></p>
          <div className="kh-opciones">{botones.map(([t, fn], n) => <button key={t} className={n ? "ap-tonal" : "ap-fuerte"} onClick={() => { onCerrar(); fn(); }}>{t}</button>)}</div>
        </Globo>
      </section>
    </Capa>, document.body);
}

const escalar = (css) => css.replace(/font-size:\s*([\d.]+)px/g, (_, n) => (Number(n) >= 24 ? `font-size: calc(${n}px * var(--escala-titulo, 1))` : `font-size: max(11px, calc(${n}px * var(--escala-letra, 1)))`));
const CSS = escalar(`
.ap { --sale: cubic-bezier(.2,.8,.2,1); --pastel: color-mix(in oklab, var(--tono) 72%, white); --tinta: color-mix(in oklab, var(--tono) 14%, #07080a); --placa: #1b1d21; --hundido: #121417; color: var(--text-strong); font-family: inherit; }
.ap.light-mode { --placa: #f6f6f7; --hundido: #e9eaec; --pastel: color-mix(in oklab, var(--tono) 78%, white); }
.ap button { -webkit-tap-highlight-color: transparent; } .ap :focus-visible { outline: 2px solid var(--pastel); outline-offset: 2px; } .ap [tabindex="-1"]:focus { outline: none; }
.barra-pestanas button[data-kettle-afuera] svg { opacity: 0; }
.kv { display: block; overflow: visible; } .kv-manija { fill: none; stroke: #b8bdc4; stroke-width: 3.4; stroke-linecap: round; }
.kv-cara { fill: color-mix(in oklab, var(--tono) 62%, #2a2d33); stroke: color-mix(in oklab, var(--tono) 55%, white); stroke-width: 1.2; }
.light-mode .kv-cara { fill: color-mix(in oklab, var(--tono) 70%, white); stroke: color-mix(in oklab, var(--tono) 80%, #1d2024); }
.kv-brillo { fill: none; stroke: rgba(255,255,255,.45); stroke-width: 1.6; stroke-linecap: round; } .kv-cachete { fill: #f2a7a0; opacity: .75; }
.kv-ojos { fill: #1d2024; transition: transform .26s ease-out; } .kv-ojos ellipse { transform-box: fill-box; transform-origin: center; transition: transform .07s; } .kv-cierra .kv-ojos ellipse { transform: scaleY(.1); } .kv-luz { fill: #fff; }
.kv-boca { fill: none; stroke: #1d2024; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; } .kv-abierta { fill: #1d2024; opacity: 0; transform-box: fill-box; transform-origin: 50% 30%; }
.kv-hablando .kv-boca { opacity: 0; } .kv-hablando .kv-abierta { opacity: 1; animation: kvHabla .23s ease-in-out var(--espera, 0s) var(--veces) backwards; } @keyframes kvHabla { 0%, 100% { transform: scale(.8, .28); } 45% { transform: scale(1, 1); } }
.voz i { font-style: normal; display: inline-block; animation: vozSale .16s ease-out backwards; } .voz.voz-dicha i { animation: none; } @keyframes vozSale { from { opacity: 0; transform: translateY(.22em); } }

.ap-fuerte, .ap-suave, .ap-tonal { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 16px; border-radius: 999px; font-size: 15px; font-weight: 700; line-height: 1.15; }
.ap-fuerte { background: var(--pastel); color: var(--tinta); } .ap-suave { color: var(--text-muted); padding: 0 10px; } .ap-tonal { background: color-mix(in oklab, var(--tono) 18%, transparent); color: color-mix(in oklab, var(--tono) 58%, white); }
.light-mode .ap-tonal { color: color-mix(in oklab, var(--tono) 58%, black); } .ap-fuerte:active, .ap-tonal:active { transform: scale(.96); }
.ap-x { width: 44px; height: 44px; flex: none; display: grid; place-items: center; color: var(--text-muted); }

.kh { position: fixed; inset: 0; z-index: 150; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; } .kh > section { position: absolute; inset: 0; }
.kh { --velo-kh: rgba(6,7,9,.84); } .kh.light-mode { --velo-kh: rgba(17,19,23,.87); }
.kh-velo { position: absolute; inset: 0; background: var(--velo-kh); animation: khAparece .24s; } @keyframes khAparece { from { opacity: 0; } }
.kh-hueco { position: absolute; left: 0; top: 0; box-shadow: 0 0 0 200vmax var(--velo-kh); transition: transform .42s var(--sale), width .42s var(--sale), height .42s var(--sale), border-radius .42s var(--sale); animation: khAparece .24s; }
.kh-trazo { position: absolute; left: 0; top: 0; overflow: visible; } .kh-trazo rect { fill: none; stroke: var(--pastel); stroke-width: 2.5; stroke-linecap: round; stroke-dasharray: 1; animation: khTraza .5s .44s cubic-bezier(.4,0,.2,1) backwards; } @keyframes khTraza { from { stroke-dashoffset: 1; opacity: 0; } 5% { opacity: 1; } }
.kh-x, .kh-y { position: absolute; left: 0; top: 0; pointer-events: none; } .kh-x { z-index: 2; transition: transform .5s cubic-bezier(.45,.05,.35,1); } .kh-y { transition: transform .5s cubic-bezier(.4,0,.3,1); }
.barra-pestanas { transition: opacity .2s; } .en-recorrido .barra-pestanas { opacity: 0; }
.kh-golpe, .kh-salta, .kh-kettle { display: block; } .kh-salta { animation: khSalta .5s cubic-bezier(.3,.6,.4,1) both; } @keyframes khSalta { 0% { transform: scale(1.08, .88); } 40% { transform: translateY(-26px) rotate(-6deg); } 100% { transform: none; } }
.kh-golpe { animation: khGolpe .46s .4s backwards; } @keyframes khGolpe { 0% { transform: none; } 34% { transform: translate(var(--dx), var(--dy)) scale(1.03, .97); } 62% { transform: translate(calc(var(--dx) * -.25), calc(var(--dy) * -.25)); } 100% { transform: none; } }
.kh-kettle { transition: rotate .5s var(--sale), scale .5s var(--sale), opacity .16s; } .kh-kettle.en-casa { scale: .28; }
.kh-voz { position: absolute; z-index: 3; } .kh-voz .globo-voz { animation: khVoz .26s .38s var(--sale) backwards; transform-origin: -14px calc(var(--tam, 76px) * .74); } .kh-voz.izq .globo-voz { transform-origin: calc(100% + 14px) calc(var(--tam, 76px) * .74); } .kh-voz.arriba .globo-voz { transform-origin: -14px calc(100% - var(--tam, 76px) * .26); } @keyframes khVoz { from { opacity: 0; transform: scale(.7); } }
.kh-frases { display: grid; } .kh-frases > p { grid-area: 1 / 1; text-wrap: balance; } .kh-frases .otra { visibility: hidden; } .listo .kh-frases .otra { display: none; }
.kh-opciones { display: grid; gap: 8px; margin-top: 12px; } .kh-opciones button { width: 100%; min-height: 46px; padding-block: 8px; }
.kh-pie { position: absolute; z-index: 2; left: 0; right: 0; bottom: 0; padding: 28px 0 env(safe-area-inset-bottom); pointer-events: none; } .kh-pie.con { background: linear-gradient(transparent, rgba(6,7,9,.9) 46%); } .light-mode .kh-pie.con { background: linear-gradient(transparent, rgba(24,26,30,.92) 46%); } .kh-pie > div { height: 64px; max-width: 460px; margin: 0 auto; padding: 0 10px; display: flex; align-items: center; justify-content: space-between; color: #e8eaed; } .kh-pie button { width: 48px; height: 48px; display: grid; place-items: center; border-radius: 50%; pointer-events: auto; transition: opacity .16s; } .kh-pie button:disabled { opacity: 0; } .kh-pie span { display: flex; gap: 7px; margin: 0 auto; } .kh-pie i { width: 6px; height: 6px; border-radius: 3px; background: currentColor; opacity: .32; transition: width .24s var(--sale), opacity .24s; } .kh-pie i.on { opacity: .75; } .kh-pie i.es { width: 18px; opacity: 1; }
.kh-cerrar { position: absolute; z-index: 3; top: calc(env(safe-area-inset-top) + 8px); right: max(10px, calc(50vw - 220px)); width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; color: #e8eaed; background: rgba(255,255,255,.12); }

.globo-voz { position: relative; min-height: var(--tam, 76px); padding: 13px 16px; border-radius: 22px; background: var(--globo, #f1f2f3); color: #17191c; display: grid; align-content: center; } .globo-voz p { font-size: 17px; font-weight: 640; line-height: 1.3; }
.kh-cola { position: absolute; top: calc(var(--tam, 76px) * .74 - 11px); left: -13px; fill: var(--globo, #f1f2f3); } .kh-lista.light-mode { --globo: #e3e6e9; } .kh-voz.izq .kh-cola { left: auto; right: -13px; transform: scaleX(-1); } .kh-voz.arriba .kh-cola { top: auto; bottom: calc(var(--tam, 76px) * .26 - 9px); transform: scaleY(-1); } .kh-voz.arriba.izq .kh-cola { transform: scale(-1); }
.globo-voz .ap-fuerte { background: color-mix(in oklab, var(--tono) 76%, white); } .globo-voz .ap-tonal { background: color-mix(in oklab, var(--tono) 20%, white); color: color-mix(in oklab, var(--tono) 46%, black); } .globo-voz .ap-x { color: #50555c; }
@media (max-width: 359px) { .globo-voz { padding: 12px 13px; } .globo-voz p { font-size: 16px; } .kh-opciones button { padding-inline: 8px; } }

.kh-lista { position: fixed; inset: 0; z-index: 150; background: var(--placa); animation: khAparece .2s; } .kh-lista > section { height: 100%; max-width: 520px; margin: 0 auto; padding: calc(env(safe-area-inset-top) + 14px) 20px 0; display: flex; flex-direction: column; }
.kh-lista header { flex: none; display: flex; align-items: center; gap: 14px; margin-bottom: 16px; min-height: 90px; --tam: 64px; } .kh-voz-fija { flex: 1; min-width: 0; } .kh-lista header > span { flex: none; } .kh-lista header > .ap-x { align-self: flex-start; margin: 0 -12px 0 -12px; }
.ap-buscar { display: flex; align-items: center; gap: 8px; height: 50px; flex: none; padding: 0 4px 0 14px; border-radius: 16px; background: var(--hundido); color: var(--text-muted); } .ap-buscar input { flex: 1; min-width: 0; height: 100%; background: none; outline: none !important; font-size: 16px; color: var(--text-strong); } .ap-buscar:focus-within { box-shadow: 0 0 0 2px var(--pastel); } .ap-buscar button { width: 44px; height: 44px; display: grid; place-items: center; }
.ap-zonas { display: flex; flex: none; gap: 2px; overflow-x: auto; scrollbar-width: none; margin: 6px -20px 0; padding: 0 14px; } .ap-zonas button { flex: 1 0 auto; min-height: 44px; padding: 0 6px; font-size: 14px; font-weight: 700; color: var(--text-faint); } .ap-zonas [aria-pressed="true"] { color: color-mix(in oklab, var(--tono) 60%, white); } .light-mode .ap-zonas [aria-pressed="true"] { color: color-mix(in oklab, var(--tono) 62%, black); }
.ap-filas { position: relative; flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; margin: 0 -20px; padding: 0 20px; border-top: 1px solid var(--hairline); } .ap-filas h3 { padding: 20px 0 4px; font-size: 22px; font-weight: 770; font-stretch: 86%; } .ap-aire { height: 60px; } .ap-filas li { border-bottom: 1px solid var(--hairline); }
.ap-filas li button { width: 100%; min-height: 50px; padding: 8px 0; display: flex; align-items: center; gap: 10px; text-align: left; font-size: 16px; font-weight: 600; line-height: 1.2; } .ap-filas li span { flex: 1; } .ap-filas small, .ap-filas em { font-size: 13px; font-style: normal; color: var(--text-faint); } .ap-filas em { font-weight: 700; color: color-mix(in oklab, var(--tono) 60%, white); } .light-mode .ap-filas em { color: color-mix(in oklab, var(--tono) 62%, black); } .ap-filas svg { flex: none; color: var(--text-faint); }

.ap-asoma { position: fixed; z-index: 90; left: max(12px, calc(50vw - 218px)); right: max(12px, calc(50vw - 218px)); top: calc(env(safe-area-inset-top) + 60px); height: 0; display: flex; align-items: flex-start; gap: 14px; --tam: 76px; }
.ap-asoma::before { content: ""; position: fixed; inset: 0 0 auto; height: 250px; pointer-events: none; background: linear-gradient(rgba(8,9,11,.95) 55%, transparent); animation: khAparece .3s .2s both; } .ap-asoma.light-mode::before { background: linear-gradient(rgba(240,241,243,.96) 55%, transparent); } .ap-asoma > * { position: relative; }
.ap-kettle-barra { flex: none; width: 76px; height: 76px; } .ap-asoma > section { flex: 1; min-width: 0; } .ap-asoma .globo-voz { box-shadow: 0 18px 40px -14px rgba(0,0,0,.7); transform-origin: -14px 56px; animation: khVoz .28s .42s var(--sale) both; }
.ap-asoma .globo-voz > p { padding-right: 30px; } .ap-asoma .ap-x { position: absolute; top: 2px; right: 2px; } .ap-asoma .kh-opciones { grid-auto-flow: column; grid-auto-columns: 1fr; } .ap-asoma .kh-opciones button { padding-inline: 6px; }
@media (max-width: 359px) { .ap-asoma { --tam: 60px; gap: 12px; } .ap-kettle-barra, .ap-kettle-barra svg { width: 60px; height: 60px; } .ap-asoma .kh-opciones { grid-auto-flow: row; } }

@media (prefers-reduced-motion: reduce) { .ap *, .ap { animation-duration: .01ms !important; animation-delay: 0s !important; transition-duration: .01ms !important; transition-delay: 0s !important; } }
`);
