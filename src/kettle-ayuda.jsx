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
import { CIERRE, GUION, NOMBRES, SIGUE, TEMAS, alHablar, compas, componer, enFrases, filaDe, gestoDe } from "./guion-kettle.js";
import { porFecha } from "./novedades.js";
import { diaMesAR } from "./formato.js";

const quieto = () => window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
const pestanaDeKettle = () => [...document.querySelectorAll(".barra-pestanas button")].pop() || null;
const EN_LA_BARRA = ["rutina", "progreso", "social", "rutinas", "entrenador_ia"];
const TONOS = { rutina: "#14b8a6", progreso: "#3b82f6", social: "#8b5cf6", rutinas: "#3b82f6", entrenador_ia: "#14b8a6", perfil: "#14b8a6" };
// La barra está escondida durante la ayuda; se asoma mientras Kettle la aprieta.
const barra = (seVe) => document.querySelector(".barra-pestanas")?.toggleAttribute("data-viaje", seVe);
const cuadro = () => new Promise((r) => requestAnimationFrame(() => r()));
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const FUNCION = Object.fromEntries(FUNCIONES.map((f) => [f.id, f]));

/* ── KETTLE ────────────────────────────────────────────────────────────────
   El dibujo de siempre. Mientras habla (`habla`: cuántos ms), la boca sigue las
   sílabas de la frase, el cuerpo cabecea en las palabras que pesan y los ojos
   van de la pieza a vos y vuelven (compas(), en guion-kettle.js). Al terminar,
   remata con el gesto del paso. Todo es transform y opacity, una vez por frase:
   quieto, no corre nada (sólo parpadea, con un temporizador). */
const BOCAS = { normal: "M13 24.2 Q16 27.4 19 24.2", feliz: "M12 23.6 Q16 29 20 23.6", sorpresa: "M14.8 25.4 Q16 27.4 17.2 25.4 Q16 23.6 14.8 25.4", nada: "M13.4 25.6 Q16 24 18.6 25.6" };
const CARA_DE = { contento: "feliz", guino: "feliz" };
// El remate de cada gesto, sobre el cuerpo entero.
const REMATES = {
  mira: [["none"], ["rotate(3deg) scale(1.02, .98)", 0.4], ["none"]],
  pregunta: [["none"], ["rotate(-9deg) translateY(-2%)", 0.35], ["rotate(-9deg) translateY(-2%)", 0.7], ["none"]],
  guino: [["none"], ["rotate(7deg) scale(1.02, .98)", 0.35], ["rotate(7deg) scale(1.02, .98)", 0.65], ["none"]],
  contento: [["none"], ["scale(1.08, .88)", 0.2], ["translateY(-14%) scale(.96, 1.06)", 0.48], ["scale(1.07, .92)", 0.74], ["none"]],
  fuerza: [["none"], ["scale(1.14, .82)", 0.32], ["scale(1.14, .82)", 0.46], ["translateY(-7%) scale(.92, 1.12)", 0.7], ["none"]],
};
const mirar = ([x, y]) => `translate(${x * 1.9}px, ${y * 1.7}px)`;
export function Kettle({ tam = 64, ojos = [0, 0], cara = "normal", habla = 0, desde = 0, frase = "", gesto = null }) {
  const svg = useRef(null), [cierra, setCierra] = useState(false), [ox, oy] = ojos, g = gesto || gestoDe(frase);
  useEffect(() => {
    if (quieto()) return undefined;
    let a = 0, b = 0;
    const ciclo = () => { a = setTimeout(() => { setCierra(true); b = setTimeout(() => { setCierra(false); ciclo(); }, 140); }, 2600 + Math.random() * 3200); };
    ciclo();
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  // Hablar.
  useEffect(() => {
    const s = svg.current;
    if (!habla || !frase || !s?.animate || quieto()) return undefined;
    const { boca, cuerpo, dura } = compas(frase), op = { duration: dura, delay: desde, fill: "backwards" }, en = (t) => Math.min(1, t / dura);
    const c = [{ offset: 0, transform: "none" }];
    for (const [t, f] of cuerpo) { const x = en(t), y = en(t + 150); if (x <= c[c.length - 1].offset || y >= 1) continue; c.push({ offset: x, transform: `translateY(${-2.6 * f}%) scale(${1 - 0.015 * f}, ${1 + 0.03 * f})` }, { offset: y, transform: `scale(${1 + 0.015 * f}, ${1 - 0.02 * f})` }); }
    c.push({ offset: 1, transform: "none" });
    const a = [
      s.querySelector(".kv-abierta").animate([...boca.map(([t, x, y]) => ({ offset: en(t), transform: `scale(${x}, ${y})` })), { offset: 1, transform: "scale(.8, .14)" }], op),
      s.animate(c, { ...op, easing: "ease-out" }),
    ];
    // Muestra la pieza, te mira a vos y vuelve a ella.
    if (dura > 1100) { const p = mirar([ox, oy]), v = "translate(0px, 0px)"; a.push(s.querySelector(".kv-ojos").animate([{ offset: 0, transform: p }, { offset: 0.34, transform: p }, { offset: 0.42, transform: v }, { offset: 0.8, transform: v }, { offset: 0.88, transform: p }, { offset: 1, transform: p }], op)); }
    return () => a.forEach((x) => x.cancel());
  }, [frase, habla, desde, ox, oy]);
  // Y rematar, cuando la frase ya está entera.
  const termino = !!frase && !habla, [hablo, setHablo] = useState("");
  if (habla && hablo !== frase) setHablo(frase);
  const remata = termino && hablo === frase;
  useEffect(() => {
    const s = svg.current;
    if (!remata || !s?.animate || quieto()) return undefined;
    const a = [s.animate(REMATES[g].map(([transform, offset]) => ({ transform, offset })), { duration: g === "fuerza" ? 760 : 620, easing: "cubic-bezier(.3,.6,.4,1)" })];
    if (g === "guino") a.push(s.querySelector(".kv-ojo-d").animate([{ transform: "none" }, { transform: "scaleY(.1)", offset: 0.3 }, { transform: "scaleY(.1)", offset: 0.62 }, { transform: "none" }], { duration: 620 }));
    return () => a.forEach((x) => x.cancel());
  }, [remata, g]);
  const c = remata && CARA_DE[g] && cara === "normal" ? CARA_DE[g] : cara, ry = cara === "sorpresa" ? 2.9 : 2.5;
  const ceja = cara === "sorpresa" || (frase && g === "pregunta") ? "arriba" : frase && g === "fuerza" ? "firme" : "";
  return (
    <svg ref={svg} className={`kv ${cierra ? "kv-cierra" : ""} ${habla ? "kv-hablando" : ""}`} viewBox="0 0 32 32" width={tam} height={tam} aria-hidden="true">
      <path d="M10.6 12.4 V9 Q10.6 3.6 16 3.6 Q21.4 3.6 21.4 9 V12.4" className="kv-manija" />
      <path d="M16 9.4 C7.8 9.4 3.4 14.6 3.4 20.6 C3.4 26.8 8.6 30.6 16 30.6 C23.4 30.6 28.6 26.8 28.6 20.6 C28.6 14.6 24.2 9.4 16 9.4 Z" className="kv-cara" />
      <path d="M7.4 15 Q11 12.2 15 11.8" className="kv-brillo" />
      <g className="kv-rostro" style={{ transform: `translate(${ox * 1.1}px, ${oy * 0.8}px)` }}>
        <ellipse cx="8.6" cy="23.4" rx="2.3" ry="1.5" className="kv-cachete" /><ellipse cx="23.4" cy="23.4" rx="2.3" ry="1.5" className="kv-cachete" />
        <g className={`kv-cejas ${ceja}`}><path d="M10 15.6 Q12 14.6 13.8 15.4" /><path d="M18.2 15.4 Q20 14.6 22 15.6" /></g>
        <g className="kv-ojos" style={{ transform: mirar([ox, oy]) }}>
          <g className="kv-ojo"><ellipse cx="12" cy="19.6" rx="2.1" ry={ry} /><circle cx="12.7" cy="18.7" r=".75" className="kv-luz" /></g>
          <g className="kv-ojo kv-ojo-d"><ellipse cx="20" cy="19.6" rx="2.1" ry={ry} /><circle cx="20.7" cy="18.7" r=".75" className="kv-luz" /></g>
        </g>
        <path d={BOCAS[c] || BOCAS.normal} className="kv-boca" />
        <ellipse cx="16" cy="25.2" rx="2.7" ry="2.2" className="kv-abierta" />
      </g>
    </svg>
  );
}

/* ── LA VOZ ────────────────────────────────────────────────────────────────
   Las palabras aparecen al ritmo de quien habla. El lugar de cada una ya está
   reservado (nada salta) y es una sola animación por palabra, sin redibujar.
   El lector de pantalla lee la frase entera, de una vez. */
// El ✓ se dibuja: la letra de la app no lo trae y escribirlo cargaba otra del
// sistema justo al cambiar de paso (0,2 s en la computadora). Al lector, la palabra.
const Tilde = () => <svg className="kh-tilde" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.6 L4.8 9.4 L10 3" /></svg>;
const conTilde = (t) => (t.includes("✓") ? t.split("✓").flatMap((x, n) => (n ? [<Tilde key={n} />, x] : [x])) : t);
const paraOir = (t) => t.replace(/✓/g, "tilde");
function Voz({ frase, ya, desde = 0 }) {
  const { palabras } = useMemo(() => alHablar(frase), [frase]);
  return <span className={`voz ${ya ? "voz-dicha" : ""}`} aria-hidden="true">{palabras.map((x, i) => <span key={i}><i style={{ animationDelay: `${desde + x.t}ms` }}>{conTilde(x.p)}</i>{" "}</span>)}</span>;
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
    if (que === "hola") return { pasos: [{ di: tab === "entrenador_ia" ? "Acá estoy. ¿Qué necesitás?" : "¿Qué andás buscando?", cara: "feliz", opciones: [["Esta pantalla", "recorrido"], ["Toda la app", "indice"], ["Lo nuevo", "todas"]] }] };
    if (que === "primera") return { pasos: [{ di: tab === "entrenador_ia" ? "Hola, soy Kettle. ¿Te cuento en qué te puedo ayudar?" : `Hola, soy Kettle. ¿Damos una vuelta por ${NOMBRES[tab]}?`, cara: "feliz", opciones: [["Mostrame", "recorrido"], ["Ahora no", null]] }] };
    if (que === "recorrido") {
      const t = extra.tab || tab, s = SIGUE[t];
      const pasos = GUION[t].map((p) => ({ ...p, tab: t, opcional: true }));
      return { clave: extra.sigue, pasos: [...pasos, { di: CIERRE[t], cara: "feliz", opciones: [...(s ? [[`Seguir con ${NOMBRES[s]}`, "recorrido", { tab: s }]] : []), ["Listo", null]] }] };
    }
    if (que === "nuevo") return { pasos: [...novedades.pasos.map(deNovedad), { vistas: true, di: "Esas son las que más vas a notar.", cara: "feliz", opciones: [...(novedades.todas.length > novedades.pasos.length ? [["Ver todas", "todas"]] : []), ["Listo", null]] }] };
    if (que === "una") { const p = extra.f ? deFuncion(extra.f) : deNovedad(extra.x); return { pasos: [{ ...p, opciones: [["Volver a la lista", extra.vuelve, extra.memoria], ["Listo", null]] }] }; }
    return { panel: que, memoria: extra };
  }
  const elegir = ([, que, extra]) => { if (!que) { cerrar(); return; }
    // De una pestaña a la siguiente es la misma escena: Kettle no se va, viaja.
    ir(abrir(que, que === "recorrido" && extra ? { ...extra, sigue: escena.clave || escena.pasos[0].di } : extra));
  };
  const comun = { claro, atras, cerrar };
  if (escena.panel) return <Lista key={escena.panel} {...comun} que={escena.panel} tab={tab} memoria={escena.memoria} novedades={novedades} onVistas={onVistas} onUna={(extra) => ir(abrir("una", extra))} />;
  return <Escena key={escena.clave || escena.pasos[0].di} {...comun} pasos={escena.pasos} i={i} setI={setI} tab={tab} setTab={setTab} buscar={buscar} elegir={elegir} onVistas={onVistas} />;
}
const deNovedad = (x) => { const f = FUNCION[x.f] || {}; return { tab: x.tab || f.tab, sel: x.sel || f.sel, toca: x.toca || f.toca, di: x.di, prende: f.prende, cuando: f.cuando }; };

const ARRANCA = 480; // la voz empieza cuando ya tocó la pieza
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
  const [salteo, setSalteo] = useState({ de: todos, n: [] }), saltados = salteo.de === todos ? salteo.n : [];
  const paso = todos[i];
  const [en, setEn] = useState(null); // { paso, el, frases }: ya llegó
  const [j, setJ] = useState(0);
  const [lugar, setLugar] = useState(null), [origen, setOrigen] = useState(null), dondeEstaba = useRef(null);
  useEffect(() => { if (lugar) dondeEstaba.current = lugar.k; }, [lugar]);
  // El viaje de una pestaña a otra: { k, hueco, ojos, piso } sobre el botón.
  const [viaje, setViaje] = useState(null);
  const llego = en?.paso === paso;
  const frase = llego ? en.frases[Math.min(j, en.frases.length - 1)] : "";
  const [ya, habla, completar] = useHablar(frase, llego && !!lugar, j === 0 ? ARRANCA : 0);
  const ultimaFrase = llego && j >= en.frases.length - 1, ultimo = i === todos.length - 1;

  // 1. IR HASTA LA PIEZA.
  useEffect(() => {
    let vivo = true;
    // DE UNA PESTAÑA A OTRA (24/12, pedido: "que haga algo propio de ese viaje").
    // Vuela hasta el botón de la pestaña que sigue y cae encima: se prende la
    // luz y el botón se hunde. Un solo gesto, que además muestra dónde queda
    // cada cosa. Una mascota guía da "un pulso compacto para confirmar" y nada
    // de rebotes seguidos (mascotengine.com/blog/brand-mascot-guidelines-duolingo-lessons);
    // y cada gesto es un estado que termina antes del que sigue, como en
    // blog.duolingo.com/world-character-visemes. La app cambia recién cuando
    // todo está quieto, y Kettle sale de ahí cuando el cambio ya se dibujó.
    const viajar = async (t) => {
      const b = document.querySelectorAll(".barra-pestanas button")[EN_LA_BARRA.indexOf(t)], c = b?.getBoundingClientRect(), { tam } = columna();
      if (!c?.width || !dondeEstaba.current || quieto()) { setTab(t); await espera(460); return; }
      const x = c.left + c.width / 2, k = { x: Math.max(8, Math.min(window.innerWidth - tam - 8, x - tam / 2)), y: c.top - tam + 7 };
      const v = { k, desde: dondeEstaba.current, hueco: { x: c.left, y: c.top, w: c.width, h: c.height, r: 18 }, ojos: [Math.sign(x - dondeEstaba.current.x - tam / 2) * 0.7, 0.9] };
      barra(true); setViaje(v); await espera(520); if (!vivo) return;
      setViaje({ ...v, piso: true });
      b.animate([{ transform: "none" }, { transform: "translateY(3px) scale(.93)", offset: 0.4 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
      await espera(300); if (!vivo) return;
      setTab(t);
      for (let n = 0; vivo && n < 90 && tabAhora.current !== t; n++) await cuadro();
      await cuadro(); await cuadro(); await espera(60);
      dondeEstaba.current = k;
    };
    const buscarPieza = async (p) => {
      if (!p.sel) return null;
      if (p.tab && p.tab !== tabAhora.current) await viajar(p.tab);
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
      // Primero mira para dónde va y se agacha; la luz de la pieza anterior se apaga.
      if (dondeEstaba.current && !quieto()) await espera(170);
      if (!vivo) return;
      let el = await buscarPieza(paso), di = paso.di;
      if (!vivo) return;
      if (paso.sel && !el && paso.opcional) { setSalteo((s) => ({ de: todos, n: [...(s.de === todos ? s.n : []), i] })); if (i + sentido.current < 0) sentido.current = 1; setI(i + sentido.current); return; }
      if (paso.sel && !el) {
        const donde = paso.prende && FUNCION[paso.prende];
        if (donde) { el = await buscarPieza(deFuncion(donde)); if (!vivo) return; }
        di = `${paso.di} ${donde && el ? "Lo tenés apagado: se prende acá." : `Ahora no lo ves en pantalla. ${paso.cuando || ""}`}`;
      }
      setJ(0); setLugar(null); setViaje(null); barra(false); setOrigen(dondeEstaba.current); setEn({ paso, n: i, el, frases: enFrases(di) });
    }, 0);
    return () => { vivo = false; clearTimeout(t); setViaje(null); barra(false); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paso]);

  // 2. ACOMODARSE: primero se lleva la pieza a donde entre todo; después se
  // mide de verdad. Lo que ocupa Kettle sale de la frase más larga del paso.
  useLayoutEffect(() => {
    if (!llego || !voz.current) return undefined;
    const el = en.el, forma = el ? formaDe(el) : null, abajo = parseFloat(getComputedStyle(pie.current).paddingBottom) || 0;
    // El ancho del globo sale de la pieza: primero se fija y recién ahí se mide.
    const medidas = () => { const c = columna(), r = el ? cajaDe(el) : null, e = { ...c, ...forma, r, techo: TECHO, piso: window.innerHeight - PIE - abajo }; voz.current.style.width = `${filaDe(e).globo}px`; return { ...e, h: voz.current.offsetHeight }; };
    const medir = () => { if (!voz.current) return; const nuevo = componer(medidas()), firma = JSON.stringify(nuevo); setLugar((v) => (v && JSON.stringify(v) === firma ? v : nuevo)); };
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
  // Si lo tocás a él y ya terminó de hablar, se ríe; no pasa de paso.
  const cosquillas = (e) => {
    if (!llego || !ya || quieto()) return;
    e.stopPropagation();
    const s = e.currentTarget.querySelector(".kv"); if (s.getAnimations().length) return;
    s.animate([{ transform: "none" }, { transform: "rotate(-9deg) scale(1.05, .93)", offset: 0.2 }, { transform: "translateY(-8%) rotate(8deg)", offset: 0.45 }, { transform: "rotate(-5deg) scale(1.03, .96)", offset: 0.72 }, { transform: "none" }], { duration: 560, easing: "ease-out" });
    s.querySelectorAll(".kv-ojo").forEach((o) => o.animate([{ transform: "none" }, { transform: "scaleY(.15)", offset: 0.2 }, { transform: "scaleY(.15)", offset: 0.75 }, { transform: "none" }], { duration: 560 }));
  };
  const teclas = useRef(null);
  useEffect(() => { teclas.current = (e) => { if (e.key === "Escape") cerrar(); else if (e.key === "ArrowRight") { if (llego && !ya) completar(); else sigue(); } else if (e.key === "ArrowLeft") vuelve(); }; });
  useEffect(() => { const t = (e) => teclas.current?.(e); window.addEventListener("keydown", t); return () => window.removeEventListener("keydown", t); }, []);
  // Lo que se señala se dibuja liviano (ver .en-recorrido en App).
  useEffect(() => { const r = document.documentElement; r.classList.add("en-recorrido"); return () => r.classList.remove("en-recorrido"); }, []);

  // El primer lugar es su pestaña: sale de ahí.
  const [casa] = useState(() => { const s = pestanaDeKettle()?.querySelector("svg")?.getBoundingClientRect(); return s?.width ? { x: s.left + s.width / 2, y: s.top + s.height / 2 } : { x: window.innerWidth / 2, y: window.innerHeight + 60 }; });
  const [ultimoLugar, setUltimoLugar] = useState(null);
  const donde = viaje || lugar;
  if (donde && donde !== ultimoLugar) setUltimoLugar(donde);
  const l = donde || ultimoLugar, luz = llego && lugar, /* ya está en la pieza */
    k = l?.k, { tam } = columna();
  const cx = k ? k.x : casa.x - tam / 2, cy = k ? k.y : casa.y - tam / 2;
  const cara = !llego ? (k ? "normal" : "sorpresa") : paso.cara || "normal";
  const ojos = viaje ? (viaje.piso ? [0, 0.2] : viaje.ojos) : !llego && en ? [i < en.n ? -0.9 : 0.9, 0.5] : l ? l.ojos : [0, -0.5];
  // Se inclina hacia donde vuela; parado queda derecho, con su borde en el de la pieza.
  const vuela = viaje ? Math.sign(viaje.k.x - viaje.desde.x) * 14 : k && origen ? (Math.abs(k.x - origen.x) > 20 ? Math.sign(k.x - origen.x) * 12 : Math.sign(k.y - origen.y) * -5) : 10;
  const cuenta = todos.map((_, n) => n).filter((n) => !saltados.includes(n));
  const seMueve = todos.length > 1 || (llego && en.frases.length > 1);
  return createPortal(
    <Capa claro={claro} tono={TONOS[llego ? paso.tab || tab : tab]} clase={`kh ${viaje ? "viajando" : ""} ${luz ? "listo" : "viaja"}`} onClick={tocar}>
      <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Kettle te explica">
        <p className="sr-only" aria-live="polite">{paraOir(frase)}</p>
        {l?.hueco ? <div className="kh-hueco" aria-hidden="true" style={{ left: l.hueco.x, top: l.hueco.y, width: l.hueco.w, height: l.hueco.h, borderRadius: l.hueco.r }}><i key={luz?.hueco ? `luz-${i}` : viaje?.piso ? "piso" : "tapa"} className={luz?.hueco || viaje?.piso ? "kh-luz" : "kh-tapa"} /></div> : <div className="kh-velo" aria-hidden="true" />}
        {luz?.hueco && <div key={i} className="kh-aro" aria-hidden="true" style={{ left: lugar.hueco.x, top: lugar.hueco.y, width: lugar.hueco.w, height: lugar.hueco.h, borderRadius: lugar.hueco.r }} />}
        <span className="kh-x" style={{ transform: `translateX(${cx}px)` }}><span className="kh-y" style={{ transform: `translateY(${cy}px)` }}>
          <span key={viaje ? `v-${!!viaje.piso}` : `${i}-${!!luz}`} className={viaje ? (viaje.piso ? "kh-pisa" : "kh-vuelo") : luz ? "kh-golpe" : k ? "kh-parte" : "kh-salta"} style={{ "--vuela": `${vuela}deg`, "--dx": `${l?.golpe?.[0] || 0}px`, "--dy": `${l?.golpe?.[1] || 0}px` }}>
            <span data-kettle-suelto="" className={`kh-kettle ${k ? "" : "en-casa"}`} onClick={cosquillas}><Kettle tam={tam} ojos={ojos} cara={cara} frase={llego ? frase : ""} gesto={ultimaFrase ? paso.gesto : null} habla={habla} desde={j === 0 ? ARRANCA : 0} /></span>
          </span>
        </span></span>
        {llego && <div ref={voz} className={`kh-voz ${lugar?.debajo ? "debajo" : "arriba"} ${lugar?.lado || ""}`} style={lugar ? { left: lugar.v.x, top: lugar.v.y, width: lugar.v.w, "--tam": `${tam}px` } : { left: 0, top: 0, "--tam": `${tam}px`, visibility: "hidden" }}>
          <Globo key={i}>
            <div className="kh-frases" aria-hidden="true">{en.frases.map((f, n) => <p key={n} className={n === j ? "" : "otra"}>{n === j && lugar ? <Voz key={`${i}-${n}`} frase={f} ya={ya} desde={j === 0 ? ARRANCA : 0} /> : conTilde(f)}</p>)}</div>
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
  const frase = nuevas ? (sinVer ? `${sinVer === 1 ? "Te debo una" : `Te debo ${sinVer}`}. Elegí por dónde arrancamos.` : "Todo lo que fuimos cambiando. Estás al día.")
    : busca ? (hay.length ? (hay.length === 1 ? "Es esto, ¿no? Tocalo y vamos." : `Encontré ${hay.length}. ¿Cuál era?`) : "Ni idea. Probá con otra palabra.") : TEMAS[zona];
  const [ya, habla, completar] = useHablar(frase, true);
  const ojos = busca ? [Math.min(1, -0.9 + q.length * 0.09), 0.8] : [-0.6, 0.5];
  return createPortal(
    <Capa claro={claro} tono={TONOS[nuevas || busca ? tab : zona]} clase="kh-lista">
      <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={nuevas ? "Lo nuevo" : "Toda la app"}>
        <header onClick={completar}>
          <span data-kettle-suelto=""><Kettle tam={64} ojos={ojos} cara={busca && !hay.length ? "nada" : busca && hay.length <= 3 ? "feliz" : "normal"} frase={frase} habla={habla} /></span>
          <div className="kh-voz-fija"><p className="sr-only" role="status">{paraOir(frase)}</p><Globo><p><Voz key={frase} frase={frase} ya={ya} /></p></Globo></div>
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
      <span ref={kettle} data-kettle-suelto="" className="ap-kettle-barra" aria-hidden="true"><Kettle tam={76} ojos={[0.6, 0.2]} cara={cara} frase={frase} gesto="contento" habla={habla} desde={520} /></span>
      <section onClick={(e) => { if (!e.target.closest("button")) completar(); }}>
        <p className="sr-only" role="status">{paraOir(frase)}</p>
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
.kv { transform-origin: 50% 94%; } .kv-rostro { transition: transform .34s var(--sale); } .kv-ojos { fill: #1d2024; transition: transform .24s ease-out; } .kv-ojo { transform-box: fill-box; transform-origin: center; transition: transform .07s; } .kv-cierra .kv-ojo { transform: scaleY(.1); }
.kv-cejas { opacity: 0; transition: opacity .16s; } .kv-cejas path { fill: none; stroke: #1d2024; stroke-width: 1.3; stroke-linecap: round; transform-box: fill-box; transform-origin: center; transition: transform .24s var(--sale); } .kv-cejas.arriba, .kv-cejas.firme { opacity: 1; } .kv-cejas.arriba path:first-child { transform: translateY(-.5px) rotate(-6deg); } .kv-cejas.arriba path:last-child { transform: translateY(-1.5px) rotate(8deg); } .kv-cejas.firme path:first-child { transform: translateY(.7px) rotate(14deg); } .kv-cejas.firme path:last-child { transform: translateY(.7px) rotate(-14deg); } .kv-luz { fill: #fff; }
.kv-boca { fill: none; stroke: #1d2024; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; } .kv-abierta { fill: #1d2024; opacity: 0; transform-box: fill-box; transform-origin: 50% 30%; }
.kv-hablando .kv-boca { opacity: 0; } .kv-hablando .kv-abierta { opacity: 1; transform: scale(.8, .14); }
.voz i { font-style: normal; display: inline-block; animation: vozSale .16s ease-out backwards; } .voz.voz-dicha i { animation: none; } @keyframes vozSale { from { opacity: 0; transform: translateY(.22em); } }

.ap-fuerte, .ap-suave, .ap-tonal { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 16px; border-radius: 999px; font-size: 15px; font-weight: 700; line-height: 1.15; }
.ap-fuerte { background: var(--pastel); color: var(--tinta); } .ap-suave { color: var(--text-muted); padding: 0 10px; } .ap-tonal { background: color-mix(in oklab, var(--tono) 18%, transparent); color: color-mix(in oklab, var(--tono) 58%, white); }
.light-mode .ap-tonal { color: color-mix(in oklab, var(--tono) 58%, black); } .ap-fuerte:active, .ap-tonal:active { transform: scale(.96); }
.ap-x { width: 44px; height: 44px; flex: none; display: grid; place-items: center; color: var(--text-muted); }

.kh { position: fixed; inset: 0; z-index: 150; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; } .kh > section { position: absolute; inset: 0; }
.kh { --velo-kh: rgba(6,7,9,.84); } .kh.light-mode { --velo-kh: rgba(17,19,23,.87); }
.kh-velo { position: absolute; inset: 0; background: var(--velo-kh); animation: khAparece .24s; } @keyframes khAparece { from { opacity: 0; } }
/* La luz: la pieza anterior se tapa y la nueva se destapa cuando Kettle la toca.
   Sólo opacidad: antes viajaban el ancho, el alto y una sombra de toda la pantalla. */
.kh-hueco { position: absolute; box-shadow: 0 0 0 200vmax var(--velo-kh); animation: khAparece .24s; } .kh-hueco i { position: absolute; inset: 0; border-radius: inherit; background: var(--velo-kh); }
.kh-tilde { display: inline-block; width: .82em; height: .82em; vertical-align: -.06em; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; } .kh-tapa { animation: khAparece .16s ease-out; } .kh-luz { opacity: 0; animation: khLuz .26s .42s ease-out backwards; } @keyframes khLuz { from { opacity: 1; } }
.kh-aro { position: absolute; border: 2.5px solid var(--pastel); animation: khAro .34s .5s var(--sale) backwards; } @keyframes khAro { from { opacity: 0; transform: scale(1.05, 1.12); } }
.kh-x, .kh-y { position: absolute; left: 0; top: 0; pointer-events: none; } .kh-x { z-index: 2; transition: transform .5s cubic-bezier(.45,.05,.35,1); } .kh-y { transition: transform .5s cubic-bezier(.4,0,.3,1); }
.barra-pestanas { transition: opacity .2s; } .en-recorrido .barra-pestanas { opacity: 0; } .en-recorrido .barra-pestanas[data-viaje] { opacity: 1; transition: opacity .2s; }
.kh-golpe, .kh-salta, .kh-kettle { display: block; } .kh-salta { animation: khSalta .5s cubic-bezier(.3,.6,.4,1) both; } @keyframes khSalta { 0% { transform: scale(1.08, .88); } 40% { transform: translateY(-26px) rotate(-6deg); } 100% { transform: none; } }
.kh-golpe, .kh-parte, .kh-salta { transform-origin: 50% 94%; } .kh-parte { animation: khParte .17s ease-out both; } @keyframes khParte { to { transform: scale(1.12, .84); } }
.kh-vuelo, .kh-pisa { display: block; transform-origin: 50% 94%; will-change: transform; } .kh-vuelo { animation: khVuelo .5s cubic-bezier(.35,.1,.5,1) both; } @keyframes khVuelo { 0% { transform: scale(1.12, .84); } 45% { transform: translateY(-34px) rotate(var(--vuela)) scale(.94, 1.08); } 100% { transform: scale(.95, 1.07); } }
.kh-pisa { animation: khPisa .28s ease-out both; } @keyframes khPisa { 0% { transform: scale(.95, 1.07); } 35% { transform: translateY(3px) scale(1.16, .8); } 100% { transform: none; } }
.kh-pie { transition: opacity .16s; } .viajando .kh-pie { opacity: 0; } .viajando .kh-luz { animation-delay: 0s; animation-duration: .16s; } .listo .kh-kettle { pointer-events: auto; }
.kh-golpe { animation: khGolpe .92s backwards; } @keyframes khGolpe { 0% { transform: scale(1.12, .84); } 24% { transform: translateY(-15px) rotate(var(--vuela)) scale(.93, 1.09); } 46% { transform: translateY(-3px) rotate(calc(var(--vuela) * -.3)) scale(.98, 1.03); } 55% { transform: scale(1.1, .87); } 67% { transform: translate(var(--dx), var(--dy)) scale(.98, 1.03); } 82% { transform: translate(calc(var(--dx) * -.2), calc(var(--dy) * -.2)) scale(1.03, .97); } 100% { transform: none; } }
.kh-kettle { transition: scale .5s var(--sale), opacity .16s; } .kh-x, .kh-y, .kh-golpe, .kh-parte { will-change: transform; } .kh-hueco i { will-change: opacity; } .kh-kettle.en-casa { scale: .28; }
.kh-voz { position: absolute; z-index: 3; } .kh-voz .globo-voz { animation: khVoz .26s .44s var(--sale) backwards; transform-origin: -14px calc(var(--tam, 76px) * .74); } .kh-voz.izq .globo-voz { transform-origin: calc(100% + 14px) calc(var(--tam, 76px) * .74); } .kh-voz.arriba .globo-voz { transform-origin: -14px calc(100% - var(--tam, 76px) * .26); } @keyframes khVoz { from { opacity: 0; transform: scale(.7); } }
.kh-frases { display: grid; } .kh-frases > p { grid-area: 1 / 1; text-wrap: balance; } .kh-frases .otra { visibility: hidden; } .listo .kh-frases .otra { display: none; }
.kh-opciones { display: grid; gap: 8px; margin-top: 12px; } .kh-opciones button { width: 100%; min-height: 46px; padding-block: 8px; }
.kh-pie { position: absolute; z-index: 2; left: 0; right: 0; bottom: 0; padding: 28px 0 env(safe-area-inset-bottom); pointer-events: none; } .kh-pie.con { background: linear-gradient(transparent, rgba(6,7,9,.9) 46%); } .light-mode .kh-pie.con { background: linear-gradient(transparent, rgba(24,26,30,.92) 46%); } .kh-pie > div { height: 64px; max-width: 460px; margin: 0 auto; padding: 0 10px; display: flex; align-items: center; justify-content: space-between; color: #e8eaed; } .kh-pie button { width: 48px; height: 48px; display: grid; place-items: center; border-radius: 50%; pointer-events: auto; transition: opacity .16s; } .kh-pie button:disabled { opacity: 0; } .kh-pie span { display: flex; gap: 7px; margin: 0 auto; } .kh-pie i { width: 6px; height: 6px; border-radius: 3px; background: currentColor; opacity: .32; transition: opacity .24s; } .kh-pie i.on { opacity: .75; } .kh-pie i.es { width: 18px; opacity: 1; }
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
