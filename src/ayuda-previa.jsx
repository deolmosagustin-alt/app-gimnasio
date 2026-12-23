// KETTLE TE EXPLICA (22/12, pedido: "que te vaya explicando sea más como
// Kettle hablando que un recuadro y arriba Kettle como animado"). El que
// explica es él: va hasta la pieza, la toca, la mira y habla. Un solo motor
// (KettleGuia) para el "?", el recorrido de cada pestaña, las novedades y cada
// función de la guía, con tres formas de hablar para elegir en la vista previa:
//   globo: camina hasta la pieza y habla al lado
//   primerplano: asoma enorme desde el borde y habla en letras grandes
//   cuelga: se cuelga de la pieza y lo que dice se graba en su panza
// Sólo en desarrollo y en la vista previa (App la carga aparte).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { FUNCIONES, GRUPOS, buscarFunciones } from "./funciones.js";
import { GUION, NOMBRES, SIGUE, TEMAS, alHablar, enFrases, ubicar } from "./guion-kettle.js";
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
  const el = document.querySelector("[data-kettle-previa]"), icono = pestanaDeKettle()?.querySelector("svg")?.getBoundingClientRect();
  if (!el || !icono?.width || quieto()) return;
  const r = el.getBoundingClientRect(), casa = el.closest(".ap"), capa = document.createElement("div"), copia = el.cloneNode(true);
  capa.className = `ap ${casa.classList.contains("light-mode") ? "light-mode" : ""}`; capa.style.cssText = casa.style.cssText;
  copia.removeAttribute("data-kettle-previa");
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

export function KettleGuia({ forma, inicio, tab, setTab, claro, atras, buscar, novedades, onVistas, onCerrar }) {
  const [escena, setEscena] = useState(() => abrir(inicio));
  const [i, setI] = useState(0);
  const ir = (e) => { setI(0); setEscena(e); };
  const cerrar = useCallback(() => { volverALaBarra(); onCerrar(); }, [onCerrar]);
  useAfuera();
  function abrir(que, extra = {}) {
    if (que === "hola") return { pasos: [{ di: tab === "entrenador_ia" ? "Acá estoy. ¿Qué te muestro?" : "¿Te perdiste? Decime qué te muestro.", cara: "feliz", opciones: [["Esta pantalla", "recorrido"], ["Toda la app", "indice"], ["Lo nuevo", "todas"]] }] };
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
  return <Escena key={escena.pasos[0].di} {...comun} forma={forma} pasos={escena.pasos} i={i} setI={setI} tab={tab} setTab={setTab} buscar={buscar} elegir={elegir} onVistas={onVistas} />;
}
const deNovedad = (x) => { const f = FUNCION[x.f] || {}; return { tab: x.tab || f.tab, sel: x.sel || f.sel, toca: x.toca || f.toca, di: x.di, prende: f.prende, cuando: f.cuando }; };

const ANCHO = 460; // la columna de la app en una pantalla ancha
function Escena({ forma, pasos: todos, i, setI, tab, setTab, buscar, elegir, onVistas, claro, atras, cerrar }) {
  atras(cerrar);
  const ref = useFoco(), voz = useRef(null), tabAhora = useRef(tab), sentido = useRef(1);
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
    const el = en.el, medir = () => {
      const W = window.innerWidth, H = window.innerHeight, izq = Math.max(0, (W - ANCHO) / 2), an = Math.min(W, ANCHO), h = voz.current?.offsetHeight || 0;
      setLugar(FORMAS[forma].lugar({ r: el?.getBoundingClientRect() || null, radio: el ? parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 : 0, W, H, izq, an, h }));
    };
    let c = 0;
    if (el && !el.closest(".barra-pestanas")) {
      const r = el.getBoundingClientRect(), H = window.innerHeight, total = r.height + voz.current.offsetHeight + FORMAS[forma].suma;
      const y = Math.max(72, (H - total) / 2 + (H > 760 ? -20 : 0));
      const a = Math.max(0, Math.min(document.documentElement.scrollHeight - H, r.top + window.scrollY - y));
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
  }, [llego, en, forma]);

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
  const l = lugar || ultimoLugar, k = l?.k, tam = FORMAS[forma].tam(Math.min(window.innerWidth, ANCHO));
  const cx = k ? k.x : casa.x - tam / 2, cy = k ? k.y : casa.y - tam / 2;
  const cara = !llego ? "sorpresa" : paso.cara || "normal";
  const ojos = l ? l.ojos : [0, -0.5];
  const cuenta = todos.map((_, n) => n).filter((n) => !saltados.includes(n));
  const F = FORMAS[forma].Voz;
  return createPortal(
    <Capa claro={claro} tono={TONOS[paso.tab || tab]} clase={`kh kh-${forma} ${lugar ? "listo" : "viaja"}`} onClick={tocar}>
      <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Kettle te explica">
        <p className="sr-only" aria-live="polite">{frase}</p>
        {l?.hueco ? <div className="kh-hueco" aria-hidden="true" style={{ transform: `translate(${l.hueco.x}px, ${l.hueco.y}px)`, width: l.hueco.w, height: l.hueco.h, borderRadius: l.hueco.r }} /> : <div className="kh-velo" aria-hidden="true" />}
        {lugar?.hueco && <svg key={i} className="kh-trazo" aria-hidden="true" style={{ transform: `translate(${lugar.hueco.x}px, ${lugar.hueco.y}px)` }} width={lugar.hueco.w} height={lugar.hueco.h}><rect x="1.500" y="1.500" width={Math.max(0, lugar.hueco.w - 3)} height={Math.max(0, lugar.hueco.h - 3)} rx={lugar.hueco.r} pathLength="1" /></svg>}
        <span className="kh-x" style={{ transform: `translateX(${cx}px)` }}><span className="kh-y" style={{ transform: `translateY(${cy}px)` }}>
          <span key={`${i}-${!!lugar}`} className={lugar ? "kh-golpe" : "kh-salta"} style={{ "--dx": `${l?.golpe?.[0] || 0}px`, "--dy": `${l?.golpe?.[1] || 0}px` }}>
            <span data-kettle-previa="" className={`kh-kettle ${k ? "" : "en-casa"}`} style={{ rotate: l?.gira ? `${l.gira}deg` : undefined }}><Kettle tam={tam} ojos={ojos} cara={cara} habla={forma === "cuelga" ? 0 : habla} desde={j === 0 ? 420 : 0} /></span>
          </span>
        </span></span>
        {llego && <div ref={voz} className={`kh-voz ${lugar?.debajo ? "debajo" : "arriba"} ${lugar?.lado || ""}`} style={lugar ? { left: lugar.v.x, top: lugar.v.y, width: lugar.v.w, "--ox": `${lugar.v.ox ?? 50}%` } : { left: 0, top: 0, width: FORMAS[forma].ancho(Math.min(window.innerWidth, ANCHO)), visibility: "hidden" }}>
          <F cara={cara} ojos={ojos} habla={habla} desde={j === 0 ? 420 : 0} key={i}>
            <div className="kh-frases" aria-hidden="true">{en.frases.map((f, n) => <p key={n} className={n === j ? "" : "otra"}>{n === j && lugar ? <Voz key={`${i}-${n}`} frase={f} ya={ya} desde={j === 0 ? 420 : 0} /> : f}</p>)}</div>
            {opciones && <div className="kh-opciones">{opciones.map((o, n) => <button key={o[0]} className={n ? "ap-tonal" : "ap-fuerte"} onClick={() => elegir(o)}>{o[0]}</button>)}</div>}
            {(todos.length > 1 || en.frases.length > 1) && <div className="kh-mandos">
              <button onClick={vuelve} disabled={j === 0 && !cuenta.some((n) => n < i)} aria-label="Atrás"><ChevronLeft size={22} /></button>
              {todos.length > 1 && <span role="img" aria-label={`${cuenta.indexOf(i) + 1} de ${cuenta.length}`}>{cuenta.map((n) => <i key={n} className={n <= i ? "on" : ""} />)}</span>}
              <button onClick={sigue} disabled={ultimaFrase && ultimo} aria-label="Seguir"><ChevronRight size={22} /></button>
            </div>}
          </F>
        </div>}
        <button className={`kh-cerrar ${lugar?.cerrarAbajo ? "abajo" : ""}`} onClick={cerrar} aria-label="Salir"><X size={20} /></button>
      </section>
    </Capa>, document.body);
}

/* ── LAS TRES FORMAS ───────────────────────────────────────────────────────
   Cada una dice dónde va Kettle (k), dónde la voz (v) y qué se ilumina. */
const entre = (a, x, b) => Math.max(a, Math.min(b, x));
const huecoDe = (r, u, radio, W) => { const x = Math.max(6, r.left - 8), w = Math.min(W - 6, r.right + 8) - x; return { x: Math.round(x), y: Math.round(u.top), w: Math.round(w), h: Math.round(u.alto), r: entre(12, radio + 8, 32) }; };
const FORMAS = {
  // Camina hasta la pieza, se para pegado a ella y habla en un globo.
  globo: {
    tam: () => 78, suma: 40, ancho: (an) => an - 32 - 78 - 12,
    lugar({ r, radio, W, H, izq, an, h }) {
      const v = Math.max(h, 78), w = an - 32 - 78 - 12;
      if (!r) { const y = H - v - Math.max(120, H * 0.2); return { debajo: true, lado: "der", k: { x: izq + 16, y: y - 12 }, v: { x: izq + 106, y, w, ox: 0 }, ojos: [0.5, -0.1] }; }
      const u = ubicar(r, H, v + 32), medio = (Math.max(0, r.left) + Math.min(W, r.right)) / 2, der = medio > W / 2 + 8;
      const kx = der ? izq + an - 16 - 78 : izq + 16;
      const base = u.debajo ? u.top + u.alto : u.top;
      return { debajo: u.debajo, lado: der ? "izq" : "der", hueco: huecoDe(r, u, radio, W), k: { x: kx, y: u.debajo ? base + 6 : base - 78 - 2 }, v: { x: der ? izq + 16 : izq + 106, y: u.debajo ? base + 18 : base - h - 14, w, ox: der ? 100 : 0 },
        ojos: [entre(-1, (medio - kx - 39) / 90, 1), u.debajo ? -1 : 1], golpe: [entre(-10, (medio - kx - 39) / 14, 10), u.debajo ? -9 : 7] };
    },
    Voz: ({ children }) => <div className="globo-voz"><span className="kh-pico" />{children}</div>,
  },
  // Asoma enorme desde el borde de la pantalla: letras grandes, sin recuadro.
  primerplano: {
    tam: (an) => (an < 360 ? 168 : 210), suma: 30, ancho: (an) => an - 40,
    lugar({ r, radio, W, H, izq, an, h }) {
      const w = an - 40, T = this.tam(an), baja = T * 0.886;
      if (!r) return { debajo: true, k: { x: izq + an - T * 0.933, y: H - baja }, v: { x: izq + 20, y: H - h - 14, w }, ojos: [-0.5, -0.7], gira: -8 };
      const u = ubicar(r, H, h + 26), medio = (Math.max(0, r.left) + Math.min(W, r.right)) / 2;
      const kx = u.debajo ? izq + an - T * 0.933 : izq - 6, dx = entre(-1, (medio - kx - T / 2) / 120, 1);
      return { debajo: u.debajo, hueco: huecoDe(r, u, radio, W), k: { x: kx, y: u.debajo ? H - baja : T * -0.24 }, v: { x: izq + 20, y: u.debajo ? H - h - 14 : 10, w }, ojos: [dx, u.debajo ? -1 : 1], gira: u.debajo ? dx * 12 : dx * -8, golpe: [dx * 14, u.debajo ? -16 : 16] };
    },
    Voz: ({ children }) => <div className="kh-letras">{children}</div>,
  },
  // Se cuelga de la pieza por la manija (o se le sienta arriba) y crece: lo que
  // dice queda grabado en la goma, como los días en las pesas de Rutinas.
  cuelga: {
    tam: () => 60, suma: 60, ancho: (an) => Math.min(300, an - 28),
    lugar({ r, radio, W, H, izq, an, h }) {
      const w = Math.min(300, an - 28);
      if (!r) { const x = (W - w) / 2, y = Math.max(20, (H - h) / 2 - 10); return { debajo: true, k: { x: W / 2 - 30, y: y + 20 }, v: { x, y, w }, ojos: [0, 0.4] }; }
      const u = ubicar(r, H, h + 14), medio = (Math.max(0, r.left) + Math.min(W, r.right)) / 2, x = entre(izq + 14, medio - w / 2, izq + an - 14 - w);
      const y = u.debajo ? u.top + u.alto + 1 : u.top - h - 1, arribaDeTodo = !u.debajo && y < 60;
      return { debajo: u.debajo, hueco: huecoDe(r, u, radio, W), k: { x: x + w / 2 - 30, y: u.debajo ? y : y + h - 60 }, v: { x, y, w }, ojos: [entre(-1, (medio - x - w / 2) / 60, 1), u.debajo ? -1 : 1], cerrarAbajo: arribaDeTodo };
    },
    Voz: ({ children, cara, ojos, habla, desde }) => (
      <div className="kh-panza">
        <svg className="kh-manija" viewBox="0 0 150 58" aria-hidden="true"><path d="M22 60 V44 Q22 10 75 10 Q128 10 128 44 V60" /></svg>
        <div className="kh-goma"><svg viewBox="5 16.6 22 11.4" className="kh-cara-panza" aria-hidden="true"><Cara ojos={ojos} cara={cara} habla={habla} desde={desde} /></svg>{children}</div>
      </div>
    ),
  },
};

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
          <span data-kettle-previa=""><Kettle tam={72} ojos={ojos} cara={busca && !hay.length ? "nada" : busca && hay.length <= 3 ? "feliz" : "normal"} habla={habla} /></span>
          <p className="kh-dice"><span className="sr-only" role="status">{frase}</span><Voz key={frase} frase={frase} ya={ya} /></p>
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
      <section className="globo-voz" onClick={(e) => { if (!e.target.closest("button")) completar(); }}>
        <p className="sr-only" role="status">{frase}</p>
        <p><Voz frase={frase} ya={ya} desde={520} /></p>
        <div>{botones.map(([t, fn], n) => <button key={t} className={n ? "ap-suave" : "ap-tonal"} onClick={() => { onCerrar(); fn(); }}>{t}</button>)}<button className="ap-x" onClick={cerrar} aria-label="Cerrar"><X size={17} /></button></div>
      </section>
      <span ref={kettle} data-kettle-previa="" className="ap-kettle-barra" aria-hidden="true"><Kettle tam={66} ojos={[-0.8, 0.3]} cara={cara} habla={habla} desde={520} /></span>
    </Capa>, document.body);
}

/* ══ EL SELECTOR (sólo en la vista previa) ═════════════════════════════════ */
export function SelectorPrevia({ claro, forma, setForma, dice, onVer }) {
  const [abierto, setAbierto] = useState(true);
  const b = (t, fn, extra) => <button key={t} onClick={() => { setAbierto(false); fn(); }} {...extra}>{t}</button>;
  return createPortal(
    <Capa claro={claro} tono="#9aa0a8" clase="ap-previa">
      {abierto ? <div className="ap-previa-caja">
        <button className="ap-previa-cierra" onClick={() => setAbierto(false)}>Vista previa <X size={14} /></button>
        <p><span>Cómo habla Kettle</span>{[["globo", "A. Al lado"], ["primerplano", "B. Primer plano"], ["cuelga", "C. Se cuelga"]].map(([k, t]) => <button key={k} aria-pressed={forma === k} onClick={() => setForma(k)}>{t}</button>)}</p>
        <p><span>Verlo en</span>{b("El botón ?", () => onVer("hola"))}{b(dice ? "Una frase suelta" : "Acá no interrumpe", () => onVer("dice"), { disabled: !dice })}</p>
        <p><span>Novedades, si no entrás hace</span>{b("Un día", () => onVer("asoma", 13))}{b("Un mes", () => onVer("asoma", 0))}</p>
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
.kh-velo { position: absolute; inset: 0; background: rgba(6,7,9,.78); animation: khAparece .24s; } @keyframes khAparece { from { opacity: 0; } }
.kh-hueco { position: absolute; left: 0; top: 0; box-shadow: 0 0 0 200vmax rgba(6,7,9,.78); transition: transform .42s var(--sale), width .42s var(--sale), height .42s var(--sale); animation: khAparece .24s; } .light-mode .kh-hueco { box-shadow: 0 0 0 200vmax rgba(20,22,26,.72); } .light-mode .kh-velo { background: rgba(20,22,26,.72); }
.kh-trazo { position: absolute; left: 0; top: 0; overflow: visible; } .kh-trazo rect { fill: none; stroke: var(--pastel); stroke-width: 3; stroke-linecap: round; stroke-dasharray: 1; animation: khTraza .5s .44s cubic-bezier(.4,0,.2,1) backwards; } @keyframes khTraza { from { stroke-dashoffset: 1; opacity: 0; } 5% { opacity: 1; } }
.kh-x, .kh-y { position: absolute; left: 0; top: 0; pointer-events: none; } .kh-x { z-index: 2; transition: transform .5s cubic-bezier(.45,.05,.35,1); } .kh-y { transition: transform .5s cubic-bezier(.4,0,.3,1); }
.kh-golpe, .kh-salta, .kh-kettle { display: block; } .kh-salta { animation: khSalta .5s cubic-bezier(.3,.6,.4,1) both; } @keyframes khSalta { 0% { transform: scale(1.08, .88); } 40% { transform: translateY(-26px) rotate(-6deg); } 100% { transform: none; } }
.kh-golpe { animation: khGolpe .46s .4s backwards; } @keyframes khGolpe { 0% { transform: none; } 34% { transform: translate(var(--dx), var(--dy)) scale(1.03, .97); } 62% { transform: translate(calc(var(--dx) * -.25), calc(var(--dy) * -.25)); } 100% { transform: none; } }
.kh-kettle { transition: rotate .5s var(--sale), scale .5s var(--sale), opacity .16s; } .kh-kettle.en-casa { scale: .28; }
.kh-voz { position: absolute; } .kh-voz > div { animation: khVoz .26s .38s var(--sale) backwards; transform-origin: var(--ox, 50%) 24px; } .arriba > div { transform-origin: var(--ox, 50%) calc(100% - 24px); } @keyframes khVoz { from { opacity: 0; transform: scale(.7); } }
.kh-frases { display: grid; } .kh-frases > p { grid-area: 1 / 1; text-wrap: pretty; } .kh-frases .otra { visibility: hidden; }
.kh-opciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.kh-mandos { display: flex; align-items: center; gap: 2px; } .kh-mandos button { width: 44px; height: 44px; display: grid; place-items: center; color: inherit; opacity: .78; } .kh-mandos button:disabled { opacity: .22; } .kh-mandos > span { display: flex; gap: 5px; } .kh-mandos i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; opacity: .3; } .kh-mandos i.on { opacity: 1; }
.kh-cerrar { position: absolute; z-index: 3; top: calc(env(safe-area-inset-top) + 10px); right: max(10px, calc(50vw - 222px)); width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; color: #e8eaed; background: rgba(6,7,9,.55); } .kh-cerrar.abajo { top: auto; bottom: calc(env(safe-area-inset-bottom) + 10px); }

.globo-voz { position: relative; padding: 14px 16px; border-radius: 22px; background: #f1f2f3; color: #17191c; } .globo-voz p { font-size: 17px; font-weight: 640; line-height: 1.3; }
.kh-pico { position: absolute; top: 19px; left: -10px; border: 8px solid transparent; border-right: 11px solid #f1f2f3; border-left: 0; } .izq .kh-pico { left: auto; right: -10px; border-right: 0; border-left: 11px solid #f1f2f3; } .arriba .kh-pico { top: auto; bottom: 19px; }
.kh-globo .debajo { padding-bottom: 50px; } .kh-globo .arriba { padding-top: 50px; } .globo-voz .kh-mandos { position: absolute; left: 0; bottom: -48px; color: #e8eaed; border-radius: 22px; background: rgba(6,7,9,.55); } .kh .kh-mandos button { opacity: 1; } .kh .kh-mandos button:disabled { opacity: .3; } .arriba .globo-voz .kh-mandos { bottom: auto; top: -48px; }

.kh-primerplano .kh-hueco { box-shadow: 0 0 0 200vmax rgba(6,7,9,.94) !important; } .kh-primerplano .kh-velo { background: rgba(6,7,9,.94) !important; } .kh-letras { color: #fff; } .kh-letras .kh-frases > p { font-size: 28px; font-weight: 760; font-stretch: 84%; line-height: 1.12; letter-spacing: -.005em; }
.kh-letras .kh-opciones { flex-direction: column; align-items: flex-start; } .kh-letras .ap-tonal { background: rgba(255,255,255,.12); color: #fff; }
.debajo .kh-letras { padding-bottom: 172px; } .arriba .kh-letras { padding-top: 172px; } .kh-letras .kh-mandos { position: absolute; left: -12px; bottom: 6px; } .arriba .kh-letras .kh-mandos { left: auto; right: 0; bottom: auto; top: 84px; }

.kh-cuelga .kh-kettle { opacity: 1; } .kh-cuelga.listo .kh-kettle { opacity: 0; transition-delay: 0s, 0s, .42s; }
.kh-panza { position: relative; padding-top: 44px; } .kh-cuelga .kh-panza { animation: khCrece .44s .4s cubic-bezier(.3,1.35,.5,1) backwards; transform-origin: 50% 0; } .kh-cuelga .arriba .kh-panza { transform-origin: 50% 100%; } @keyframes khCrece { from { opacity: 0; transform: scale(.2); } 20% { opacity: 1; } }
.kh-manija { position: absolute; left: 50%; top: 0; width: 150px; margin-left: -75px; } .kh-manija path { fill: none; stroke: #b4b9c0; stroke-width: 19; stroke-linecap: round; }
.kh-goma { position: relative; display: grid; justify-items: center; align-content: center; min-height: 222px; padding: 18px 32px 24px; border-radius: 50% 50% 48% 48% / 46% 46% 54% 54%; color: #fff; text-align: center; background: radial-gradient(120% 90% at 32% 8%, color-mix(in oklab, var(--tono) 58%, #7c838b), color-mix(in oklab, var(--tono) 50%, #33373e) 52%, color-mix(in oklab, var(--tono) 38%, #17191d)); box-shadow: inset 0 1.5px 0 rgba(255,255,255,.28); }
.kh-cara-panza { width: 104px; overflow: visible; } .kh-goma .kh-frases { margin-top: 8px; } .kh-goma .kh-frases > p { font-size: 18px; font-weight: 720; font-stretch: 90%; line-height: 1.22; text-wrap: balance; text-shadow: 0 -1.5px 0 rgba(0,0,0,.42), 0 1.5px 0 rgba(255,255,255,.16); }
.kh-goma .kh-opciones { flex-direction: column; margin-top: 12px; } .kh-goma .ap-tonal { background: rgba(0,0,0,.24); color: #fff; } .kh-goma .kh-mandos { margin: 4px 0 -8px; }

.kh-lista { position: fixed; inset: 0; z-index: 150; background: var(--placa); animation: khAparece .2s; } .kh-lista > section { height: 100%; max-width: 520px; margin: 0 auto; padding: calc(env(safe-area-inset-top) + 14px) 20px 0; display: flex; flex-direction: column; }
.kh-lista header { flex: none; display: flex; align-items: center; gap: 14px; margin-bottom: 14px; min-height: 84px; } .kh-lista header > span { flex: none; } .kh-lista header .ap-x { align-self: flex-start; margin: -6px -10px 0 -8px; } .kh-dice { flex: 1; font-size: 20px; font-weight: 740; font-stretch: 88%; line-height: 1.16; text-wrap: pretty; min-height: 3.48em; display: flex; align-items: center; }
.ap-buscar { display: flex; align-items: center; gap: 8px; height: 50px; flex: none; padding: 0 4px 0 14px; border-radius: 16px; background: var(--hundido); color: var(--text-muted); } .ap-buscar input { flex: 1; min-width: 0; height: 100%; background: none; outline: none !important; font-size: 16px; color: var(--text-strong); } .ap-buscar:focus-within { box-shadow: 0 0 0 2px var(--pastel); } .ap-buscar button { width: 44px; height: 44px; display: grid; place-items: center; }
.ap-zonas { display: flex; flex: none; gap: 2px; overflow-x: auto; scrollbar-width: none; margin: 6px -20px 0; padding: 0 12px; } .ap-zonas button { flex: none; min-height: 44px; padding: 0 8px; font-size: 14px; font-weight: 700; color: var(--text-faint); } .ap-zonas [aria-pressed="true"] { color: color-mix(in oklab, var(--tono) 60%, white); } .light-mode .ap-zonas [aria-pressed="true"] { color: color-mix(in oklab, var(--tono) 62%, black); }
.ap-filas { position: relative; flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; margin: 0 -20px; padding: 0 20px; border-top: 1px solid var(--hairline); } .ap-filas h3 { padding: 20px 0 4px; font-size: 22px; font-weight: 770; font-stretch: 86%; } .ap-aire { height: 60px; } .ap-filas li { border-bottom: 1px solid var(--hairline); }
.ap-filas li button { width: 100%; min-height: 50px; padding: 8px 0; display: flex; align-items: center; gap: 10px; text-align: left; font-size: 16px; font-weight: 600; line-height: 1.2; } .ap-filas li span { flex: 1; } .ap-filas small, .ap-filas em { font-size: 13px; font-style: normal; color: var(--text-faint); } .ap-filas em { font-weight: 700; color: color-mix(in oklab, var(--tono) 60%, white); } .light-mode .ap-filas em { color: color-mix(in oklab, var(--tono) 62%, black); } .ap-filas svg { flex: none; color: var(--text-faint); }

.ap-asoma { position: fixed; z-index: 90; left: 0; right: 0; top: calc(env(safe-area-inset-top) + 58px); height: 0; } .ap-asoma > section, .ap-asoma > span { position: absolute; }
.ap-kettle-barra { right: max(10px, calc(50vw - 226px)); top: 0; width: 66px; height: 66px; }
.ap-asoma .globo-voz { right: max(84px, calc(50vw - 152px)); left: max(16px, calc(50vw - 224px)); top: 6px; padding: 14px 8px 8px 16px; box-shadow: 0 18px 40px -14px rgba(0,0,0,.7); transform-origin: 100% 24px; animation: khVoz .28s .42s var(--sale) both; } .ap-asoma .globo-voz p { font-size: 16px; padding-right: 8px; }
.ap-asoma .globo-voz > div { display: flex; flex-wrap: wrap; align-items: center; margin: 8px 0 0 -6px; } .ap-asoma .ap-x { margin-left: auto; } .globo-voz .ap-tonal { background: color-mix(in oklab, var(--tono) 26%, white); color: color-mix(in oklab, var(--tono) 46%, black); } .globo-voz .ap-suave, .globo-voz .ap-x { color: #50555c; }
.ap-asoma .globo-voz::after { content: ""; position: absolute; top: 20px; right: -9px; border: 8px solid transparent; border-left: 11px solid #f1f2f3; border-right: 0; }

.ap-previa { position: fixed; z-index: 80; left: 10px; top: calc(env(safe-area-inset-top) + 62px); --placa: #2b2417; --text-strong: #f6ecd6; --text-muted: #cdbf9f; } .ap-previa button { min-height: 44px; font-size: 13px; font-weight: 700; color: var(--text-strong); } .ap-previa-boton { padding: 0 12px; border-radius: 12px; background: var(--placa); box-shadow: 0 0 0 1px #5d4d2c; opacity: .92; } .ap-previa-caja { width: min(370px, calc(100vw - 20px)); padding: 4px 12px 10px; border-radius: 16px; background: var(--placa); box-shadow: 0 0 0 1px #5d4d2c, 0 20px 40px -10px #000; } .ap-previa-cierra { display: flex; align-items: center; gap: 6px; } .ap-previa-caja p { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; } .ap-previa-caja p > span { width: 100%; font-size: 13px; color: var(--text-muted); } .ap-previa-caja p button { padding: 0 11px; border-radius: 10px; background: rgba(255,255,255,.08); } .ap-previa-caja [aria-pressed="true"] { background: #d9b45b; color: #211a0a; } .ap-previa-caja button:disabled { opacity: .5; }
@media (prefers-reduced-motion: reduce) { .ap *, .ap { animation-duration: .01ms !important; animation-delay: 0s !important; transition-duration: .01ms !important; transition-delay: 0s !important; } }
`);
