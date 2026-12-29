/* EL MES DEL HISTORIAL Y LA EVOLUCIÓN (23/12, elegidos por el usuario:
   "yo iría con el 1, el de llenos… en un gris más claro, para que se
   diferencie" y "el relleno está bueno; que se pueda cliquear en cada punta
   para ver cómo van las sesiones"). La lógica sin React, en `progreso.js`. */
import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import { coma, corta, signo, useAncho } from "./progreso-ayudas.js";
import { conRecords, lunesDe, ms, porSemana, sumarDias } from "./progreso.js";
import { DIAS_LARGOS, MESES_LARGOS } from "./formato.js";
import { localDateStr } from "./utils";
import { Riel } from "./riel.jsx";
import { useLado, cambia } from "./riel-ayudas.js";

/* ============================================================================
   EL MES: el casillero entero en el color de lo que hiciste ese día (en
   diagonal, si fueron dos), en un panel gris más claro que las tarjetas.
   Tocar un día abre su hoja. Se pasa de mes con las flechas o deslizando.
   ========================================================================== */
const LETRAS = ["L", "M", "M", "J", "V", "S", "D"];
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// Los días de tu rutina que hiciste; uno que ya no está en ella es "otra".
const cuales = (s, rutina) => [...new Set((s.dayKeys.length ? s.dayKeys : ["otra"]).map((k) => (rutina[k] ? k : "otra")))];
export function MesHistorial({ sesiones, rutina, onAbrir, hoy }) {
  const [mes, setMes] = useState(hoy.slice(0, 7));
  const dedo = useRef(null), [y, m] = mes.split("-").map(Number);
  const porFecha = useMemo(() => Object.fromEntries(sesiones.map((s) => [s.date, s])), [sesiones]);
  const primera = sesiones[sesiones.length - 1]?.date.slice(0, 7) || mes;
  const mover = (n) => { const x = localDateStr(new Date(y, m - 1 + n, 1, 12)).slice(0, 7); if (x >= primera && x <= hoy.slice(0, 7)) setMes(x); };
  const lado = useLado(y * 12 + m);
  const { dias, claves } = useMemo(() => {
    const desde = lunesDe(`${mes}-01`), ultimo = localDateStr(new Date(y, m, 0, 12)), lista = [];
    for (let d = desde; d <= ultimo || lista.length % 7; d = sumarDias(d, 1)) lista.push(d.startsWith(mes) ? d : null);
    const hay = new Set(lista.flatMap((d) => (porFecha[d] ? cuales(porFecha[d], rutina) : [])));
    return { dias: lista, claves: [...Object.keys(rutina), "otra"].filter((k) => hay.has(k)) };
  }, [mes, y, m, porFecha, rutina]);
  // Un deslizamiento rápido de costado le dejaba impulso al navegador, que se
  // comía el primer toque a un día: ese gesto es nuestro, no del scroll.
  const caja = useRef(null);
  useEffect(() => {
    const el = caja.current; let de = null;
    const empieza = (e) => { de = e.touches[0]; };
    const sigue = (e) => { const t = e.touches[0]; if (de && e.cancelable && Math.abs(t.clientX - de.clientX) > Math.abs(t.clientY - de.clientY)) e.preventDefault(); };
    el.addEventListener("touchstart", empieza, { passive: true }); el.addEventListener("touchmove", sigue, { passive: false });
    return () => { el.removeEventListener("touchstart", empieza); el.removeEventListener("touchmove", sigue); };
  }, []);
  const info = (k) => ({ nombre: rutina[k]?.label || "Otra rutina", color: rutina[k]?.color || "#8a8c92" });
  return (
    <div ref={caja} className="mes" onPointerDown={(e) => { dedo.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const [x, v] = dedo.current || []; dedo.current = null; if (x != null && Math.abs(e.clientX - x) > 60 && Math.abs(e.clientY - v) < 50) mover(e.clientX > x ? -1 : 1); }}>
      <div className="mes-cabeza">
        <button className="boton-redondo" onClick={() => mover(-1)} disabled={mes <= primera} aria-label="Mes anterior"><Flecha /></button>
        <p aria-live="polite">{mayus(MESES_LARGOS[m - 1])} {y}</p>
        <button className="boton-redondo" onClick={() => mover(1)} disabled={mes >= hoy.slice(0, 7)} aria-label="Mes siguiente"><Flecha der /></button>
      </div>
      <div className="mes-letras" aria-hidden="true">{LETRAS.map((l, i) => <span key={i}>{l}</span>)}</div>
      <div key={mes} {...cambia(lado, "mes-grilla")}>
        {dias.map((d, i) => {
          if (!d) return <span key={i} />;
          const s = porFecha[d], n = Number(d.slice(8, 10)), ks = s ? cuales(s, rutina) : [], Caja = s ? "button" : "span";
          const dicho = `${mayus(DIAS_LARGOS[new Date(`${d}T12:00:00`).getDay()])} ${n} de ${MESES_LARGOS[m - 1]}${d === hoy ? ", hoy" : ""}${s ? `: ${ks.map((k) => info(k).nombre).join(" y ")}` : ""}`;
          return <Caja key={i} {...(s ? { onClick: () => onAbrir(d), "aria-label": dicho } : d === hoy ? { role: "img", "aria-label": dicho } : { "aria-hidden": true })} className={`mes-dia ${s ? "fue" : ""} ${ks.length > 1 ? "dos" : ""} ${d === hoy ? "hoy" : ""} ${d > hoy ? "futuro" : ""}`} style={s ? { "--dia": info(ks[0]).color, "--dia2": info(ks[1] || ks[0]).color } : undefined}>{n}</Caja>;
        })}
      </div>
      {claves.length > 0 && <p className="mes-colores" aria-hidden="true">{claves.map((k) => <span key={k} style={{ "--dia": info(k).color }}><i className="mes-dia fue" />{info(k).nombre}</span>)}</p>}
    </div>
  );
}
function Flecha({ der }) { return <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d={der ? "M6 3l5 5-5 5" : "M10 3L5 8l5 5"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>; }

/* ============================================================================
   LA EVOLUCIÓN: una línea recta de sesión a sesión, con su color debajo y el
   récord en dorado. Un punto por sesión mientras entren; tocás uno (o
   deslizás, o las flechas del teclado) y arriba dice qué hiciste ese día.
   Queda marcado hasta tocar otra cosa. Sin leyenda: la descarga, la
   adaptación y tus semanas marcadas se dicen al tocar esa sesión.
   ========================================================================== */
const DIA = 86400000, LADO = 10, ARRIBA = 28, ABAJO = 14;
const PERIODOS = [{ k: "4s", l: "4 sem", largo: "4 semanas", dias: 28 }, { k: "3m", l: "3 meses", dias: 91 }, { k: "1a", l: "1 año", dias: 365 }];

// Dónde va cada punto: todos a su altura, también la descarga (23/12, reporte:
// "98 kilos a la misma altura que 126,7": antes se dibujaba sobre la línea, sin
// bajar). Su punto va hueco y nunca es récord.
function medir(puntos, w, alto) {
  const vs = puntos.map((p) => p.v), t0 = ms(puntos[0].fecha), t1 = ms(puntos[puntos.length - 1].fecha);
  // Medio kilo no puede parecer una caída: la escala abarca al menos un 5 %.
  let lo = Math.min(...vs), hi = Math.max(...vs); const falta = hi * 0.05 - (hi - lo); if (falta > 0) { lo -= falta / 2; hi += falta / 2; }
  const y = (v) => ARRIBA + (1 - (v - lo) / (hi - lo)) * (alto - ARRIBA - ABAJO);
  const xs = puntos.map((p) => LADO + (t1 === t0 ? 0.5 : (ms(p.fecha) - t0) / (t1 - t0)) * (w - LADO * 2));
  const ys = vs.map(y);
  const d = puntos.map((p, i) => `${i ? "L" : "M"}${xs[i].toFixed(1)} ${ys[i].toFixed(1)}`).join("");
  let r = -1; puntos.forEach((p, i) => { if (p.record) r = i; });
  const area = `${d}L${xs[xs.length - 1].toFixed(1)} ${alto}L${xs[0].toFixed(1)} ${alto}Z`;
  return { w, alto, xs, ys, d, area, r, puntos, entran: (w - LADO * 2) / puntos.length >= 9 };
}
const Dibujo = memo(function Dibujo({ m, decimales, id }) {
  const x = m.xs[m.r], lado = x < 40 ? "start" : x > m.w - 40 ? "end" : "middle";
  return <>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="ev-g1" /><stop offset="1" className="ev-g2" /></linearGradient></defs>
    <path d={m.area} fill={`url(#${id})`} />
    <path d={m.d} className="ev-linea" pathLength="1" />
    {m.entran && m.puntos.map((p, i) => i !== m.r && <circle key={p.fecha} className={`ev-sesion ${p.descarga ? "hueca" : ""}`} cx={m.xs[i]} cy={m.ys[i]} r="4" />)}
    {m.r >= 0 && <><circle className="ev-dorado" cx={x} cy={m.ys[m.r]} r="5.5" /><text className="ev-oro" x={lado === "start" ? LADO : lado === "end" ? m.w - LADO : x} y={m.ys[m.r] - 13} textAnchor={lado}>{coma(m.puntos[m.r].v, decimales)}</text></>}
  </>;
});

// Tiene su propio estado: elegir una sesión no vuelve a dibujar la gráfica.
function Panel({ clave, puntos: todos, unidad, decimales, titulo, nombre, marcas, onMetrica, onMarcar, periodo, alto }) {
  const escena = useRef(null), caja = useRef(null), w = useAncho(caja), svg = useRef(null), dedo = useRef(null), id = `ev${useId().replace(/\W/g, "")}`;
  const [activo, setActivo] = useState(null);
  // Otra métrica, otro período u otro ejercicio (29/12): el recuadro se queda y
  // la línea nueva crece desde abajo. Sólo la primera se dibuja de punta a punta.
  const [vista, setVista] = useState({ clave, cambio: false });
  if (vista.clave !== clave) { setVista({ clave, cambio: true }); setActivo(null); }
  const puntos = useMemo(() => porSemana(todos), [todos]), n = puntos.length;
  const m = useMemo(() => (w && n > 1 ? medir(puntos, w, alto) : null), [puntos, n, w, alto]);
  let fin = n - 1; while (fin > 0 && puntos[fin].descarga) fin--;
  const tocado = activo != null, i = tocado ? activo : fin, p = puntos[i], primero = puntos.find((q) => !q.descarga) || puntos[0];
  const redondo = (v) => Math.round(v * 10 ** decimales) / 10 ** decimales, cambio = redondo(redondo(p.v) - redondo(primero.v));
  const dia = [corta(p.fecha), p.serie, p.descarga && "descarga", p.adaptacion && "adaptación", marcas[lunesDe(p.fecha)]].filter(Boolean).join(" · ");
  // Se suelta al tocar otra parte de la pestaña. Un deslizamiento no es un
  // toque, y la ventana de marcar la semana no cuenta: volvés a tu sesión.
  useEffect(() => {
    if (!tocado) return undefined;
    const fuera = (e) => { if (!escena.current?.contains(e.target) && e.target.closest?.("[data-pestana]")) setActivo(null); };
    document.addEventListener("click", fuera);
    return () => document.removeEventListener("click", fuera);
  }, [tocado]);
  // La sesión más cercana al dedo: se puede tocar en cualquier altura.
  const cual = (e) => { const x = e.clientX - svg.current.getBoundingClientRect().left; let k = 0; m.xs.forEach((q, j) => { if (Math.abs(q - x) < Math.abs(m.xs[k] - x)) k = j; }); return k; };
  const bajar = (e) => { dedo.current = { x: e.clientX, antes: activo }; setActivo(cual(e)); e.currentTarget.setPointerCapture?.(e.pointerId); };
  const mover = (e) => { if (dedo.current && Math.abs(e.clientX - dedo.current.x) > 5) setActivo(cual(e)); };
  // Si el dedo iba a bajar la pantalla, queda lo que estaba elegido.
  const cortar = () => { if (dedo.current) setActivo(dedo.current.antes); dedo.current = null; };
  const teclas = (e) => {
    const a = { ArrowLeft: i - 1, ArrowDown: i - 1, ArrowRight: i + 1, ArrowUp: i + 1, Home: 0, End: n - 1 }[e.key];
    if (a != null) { e.preventDefault(); setActivo(Math.max(0, Math.min(n - 1, a))); } else if (e.key === "Escape" && tocado) setActivo(null);
  };
  const grande = coma(p.v, decimales);
  const marcar = onMarcar && <button onClick={() => onMarcar(lunesDe(p.fecha))} aria-label="Marcar esta semana">Marcar</button>;
  return (
    <div ref={escena} className={`ev-escena ${n === 1 ? "ev-sola" : ""}`}>
      <div className="ev-lectura">
        <p className={`ev-numero ${grande.length > 5 ? "largo" : ""}`}><b className="num-display">{grande}</b><small>{unidad}</small></p>
        {n > 1 && cambio !== 0 && <p className={`ev-cambio ${cambio > 0 ? "sube" : ""}`}>{signo(cambio, decimales)} {unidad}</p>}
        <div className="ev-detalle">
          {tocado ? <><span>{dia}</span>{marcar}</> : onMetrica ? <button className="ev-metrica" onClick={onMetrica} aria-label={`${titulo}. Cambiar qué se ve`}>{titulo}<svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M2 4.5L5 1.5l3 3M2 7.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button> : <span>{titulo}</span>}
        </div>
        {/* Con una sola sesión no hay línea que tocar: lo que hiciste, a la vista. */}
        {n === 1 && <div className="ev-detalle"><span>{dia}</span>{marcar}</div>}
      </div>
      <div ref={caja} className="ev-plano" style={{ height: n > 1 ? alto : 0 }}>
        {m && <div key={clave} className={`ev-capa ${vista.cambio ? "crece" : ""}`}>
          <svg ref={svg} width={w} height={alto} role="slider" tabIndex={0} aria-label={`${nombre}, sesión por sesión`} aria-valuemin={1} aria-valuemax={n} aria-valuenow={i + 1} aria-valuetext={`${grande} ${unidad}${p.record ? ", récord" : ""}, ${dia}`}
            onPointerDown={bajar} onPointerMove={mover} onPointerUp={() => { dedo.current = null; }} onPointerCancel={cortar} onKeyDown={teclas}>
            <Dibujo m={m} decimales={decimales} id={id} />
          </svg>
          <span className={`ev-dedo ${tocado ? "tocado" : ""} ${i === m.r ? "oro" : ""} ${p.descarga ? "hueco" : ""}`} aria-hidden="true" style={{ transform: `translate(${m.xs[i]}px, ${m.ys[i]}px)` }} />
        </div>}
      </div>
      {n > 1 && <div className="ev-fechas"><span aria-hidden="true">{corta(puntos[0].fecha)}{puntos[0].fecha.slice(0, 4) !== puntos[n - 1].fecha.slice(0, 4) && `/${puntos[0].fecha.slice(2, 4)}`}</span>{periodo}<span aria-hidden="true">{corta(puntos[n - 1].fecha)}</span></div>}
    </div>
  );
}

const SIN_MARCAS = {};
export function Evolucion({ filas, cardio, uLabel = "kg", marcas = SIN_MARCAS, nombre, onMarcar, alto = 176, fija = false }) {
  const [metrica, setMetrica] = useState(0), [rango, setRango] = useState("todo");
  const sinPeso = !cardio && filas.length > 0 && filas.every((d) => !d.kg);
  const metricas = cardio ? [{ l: "Minutos", v: (d) => d.minutos || 0, u: "min" }, ...(filas.some((d) => d.km) ? [{ l: "Distancia", v: (d) => d.km || 0, u: "km" }] : [])]
    : sinPeso ? [{ l: "Mejor serie", v: (d) => d.reps || 0, u: "reps", d: 0 }, { l: "Reps totales", v: (d) => d.repsDia || 0, u: "reps", d: 0 }]
      : [{ l: "1RM estimado", v: (d) => d.e1rm, u: uLabel }, { l: "Peso", v: (d) => d.kg, u: uLabel }, { l: "Volumen", v: (d) => d.volDia, u: uLabel, d: 0 }];
  const iMet = Math.min(metrica, metricas.length - 1), met = metricas[iMet];
  const fin = filas.length ? ms(filas[filas.length - 1].fecha) : 0, dias = filas.length ? (fin - ms(filas[0].fecha)) / DIA : 0;
  const periodos = PERIODOS.filter((r) => dias > r.dias + 6), per = periodos.find((r) => r.k === rango);
  const puntos = useMemo(() => {
    const records = conRecords(filas, metricas[0].v);
    const serie = (d) => (cardio ? `${d.minutos} min${d.km ? ` · ${coma(d.km)} km` : ""}` : d.kg ? `${d.reps} × ${coma(d.kg, 2)} ${uLabel}` : `${d.reps} reps`);
    return filas.map((d, i) => ({ fecha: d.fecha, v: met.v(d), record: iMet === 0 && records[i], descarga: d.deload, adaptacion: d.adapt, serie: serie(d) })).filter((p) => p.v > 0 && (!per || ms(p.fecha) >= fin - per.dias * DIA));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filas, iMet, per?.k, cardio, uLabel]);
  if (!puntos.length) return <div className="ev-escena"><p className="ev-vacio">Guardá una serie de este ejercicio en Rutina y acá empieza tu línea.</p></div>;
  return (
    <Panel clave={`${nombre}|${iMet}|${per?.k || "todo"}`} puntos={puntos} unidad={met.u} decimales={met.d ?? 1} titulo={met.l} nombre={`${met.l} de ${nombre}`} marcas={marcas} alto={alto}
      onMetrica={metricas.length > 1 && !fija ? () => setMetrica((iMet + 1) % metricas.length) : null} onMarcar={onMarcar}
      periodo={periodos.length > 0 && !fija && <Riel medido className={`ev-periodo ${periodos.length > 2 ? "aparte" : ""}`} role="tablist" aria-label="Período">{[...periodos, { k: "todo", l: "Todo" }].map((r) => <button key={r.k} role="tab" aria-label={r.largo} aria-selected={(per?.k || "todo") === r.k} onClick={() => setRango(r.k)}>{r.l}</button>)}</Riel>} />
  );
}

export const CSS_HISTORIAL_EVOLUCION = `
/* EL RECUADRO DE PROGRESO (23/12, pedido: "una especie de borde, de una manera
   similar a la del muñeco"): el muñeco, el mes, la evolución y las listas de
   Medidas comparten las esquinas, el hundido y el canto. Lo de adentro no toca
   el borde. Balance y Cronograma, en Rutinas, usan el mismo. */
.rango-escena, .mes, .ev-escena, .chequeo .chequeo-pasos, .chequeo .chequeo-tabla, .chequeo .chequeo-lista, .recuadro-hundido { border-radius: 22px; box-shadow: inset 0 1px 2px rgba(0, 0, 0, .25), inset 0 0 0 1px var(--hairline); }
.chequeo .chequeo-pasos, .chequeo .chequeo-tabla, .chequeo .chequeo-lista, .recuadro-hundido { background: var(--panel-sunken); }
.chequeo .chequeo-anotar { background: var(--surface-2); }
.light-mode .rango-escena, .light-mode .mes, .light-mode .ev-escena, .light-mode .chequeo :is(.chequeo-pasos, .chequeo-tabla, .chequeo-lista), .light-mode .recuadro-hundido { box-shadow: inset 0 1px 2px rgba(20, 24, 34, .06), inset 0 0 0 1px var(--hairline); }
/* EL MES, DE PAPEL (28/12, pedido: "está muy chillón, capaz podamos volver al
   calendario de papel de antes, pero adaptado"): el cartón de la tarjeta de
   asistencia, impreso, con cada día teñido con la tinta apagada de lo que
   hiciste. Es papel también en oscuro, un poco más bajo. Sin letra a mano ni
   perforaciones, y con las esquinas de las demás piezas de Progreso. */
.mes { --papel: #d8d3c5; --papel2: #cec8b8; --mes-fondo: var(--papel); --mes-tinta: #2b2823; --mes-suave: #5d5547; --mes-raya: rgba(80, 68, 50, .24); padding: 14px 14px 16px; background: radial-gradient(rgba(110, 90, 60, .07) .7px, transparent 1px) 0 0 / 5px 5px, linear-gradient(var(--papel), var(--papel2)); touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.light-mode .mes { --papel: #f1ede2; --papel2: #e9e4d6; }
.mes, .light-mode .mes { box-shadow: inset 0 1px 0 rgba(255, 255, 255, .35), 0 1px 3px rgba(0, 0, 0, .22); }
.mes-cabeza { display: flex; align-items: center; justify-content: space-between; }
.mes-cabeza p { flex: 1; text-align: center; white-space: nowrap; font-size: 16px; font-weight: 800; color: var(--mes-tinta); }
.mes-cabeza button { width: 44px; height: 44px; color: var(--mes-tinta); background: transparent; box-shadow: inset 0 0 0 1.5px var(--mes-raya); } .mes-cabeza button:disabled { opacity: .35; }
.mes-letras, .mes-grilla { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 5px; }
.mes-letras { padding: 10px 0 8px; text-align: center; font-size: 12px; font-weight: 600; color: var(--mes-suave); }
.mes-dia { --lleno: color-mix(in oklab, var(--dia) 37%, var(--papel)); --lleno2: color-mix(in oklab, var(--dia2) 37%, var(--papel)); min-width: 0; height: 44px; display: grid; place-items: center; border-radius: 8px; font-size: 15px; font-weight: 550; color: var(--mes-suave); box-shadow: inset 0 0 0 1px var(--mes-raya); }
.mes-dia.futuro { opacity: .75; box-shadow: none; }
.mes-dia.fue { font-size: 16px; font-weight: 800; color: #201d19; background: var(--lleno); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--dia) 45%, rgba(70, 58, 40, .35)); }
.mes-dia.dos { background: linear-gradient(135deg, var(--lleno) 50%, var(--lleno2) 50%); }
.mes-dia.hoy { box-shadow: inset 0 0 0 2px var(--mes-tinta); }
.mes-dia.hoy:not(.fue) { font-weight: 800; color: var(--mes-tinta); }
button.mes-dia { transition: transform var(--dur-toque); } button.mes-dia:active { transform: scale(.93); }
.mes button:focus-visible { outline: 2px solid var(--mes-tinta); outline-offset: 2px; }
.mes-colores { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 16px; padding-top: 14px; font-size: 13px; font-weight: 600; color: var(--mes-suave); }
.mes-colores span { display: inline-flex; align-items: center; gap: 7px; }
.mes-colores .mes-dia { width: 18px; height: 18px; border-radius: 5px; }

/* LA EVOLUCIÓN, en su panel hundido, como el del muñeco. */
.ev-escena { --ev: color-mix(in oklab, var(--c, var(--tono)) 82%, #8a8c92); width: 100%; text-align: left; background: var(--panel-sunken); overflow: hidden; contain: layout paint style; }
.ev-vacio { padding: 26px 18px; font-size: 14px; color: var(--text-muted); }
.ev-lectura { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 10px; padding: 16px 18px 0; }
.ev-numero { min-height: 50px; display: flex; align-items: baseline; gap: 5px; color: var(--text-strong); }
.ev-numero b { font-size: 50px; line-height: 1; } .ev-numero.largo b { font-size: 36px; }
.ev-numero small { font-size: 15px; color: var(--text-muted); }
.ev-cambio { font-size: 16px; font-weight: 700; color: var(--text-muted); white-space: nowrap; }
.ev-cambio.sube { color: #4ade80; }
.light-mode .ev-cambio.sube { color: #15803d; }
.ev-detalle { width: 100%; min-height: 2.9em; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 13px; line-height: 1.25; color: var(--text-muted); }
.ev-detalle span { min-width: 0; }
.ev-detalle button { position: relative; flex-shrink: 0; font-weight: 600; color: var(--text-muted); }
.ev-detalle button::after { content: ""; position: absolute; inset: -14px -10px; }
.ev-sola .ev-lectura { padding-bottom: 12px; }
.ev-metrica { display: inline-flex; align-items: center; gap: 5px; }
.ev-plano { position: relative; margin: 0 8px; clip-path: inset(-20px -20px 0); touch-action: pan-y; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }
.ev-capa { position: absolute; inset: 0; transform-origin: 50% 100%; }
.ev-capa.crece { animation: evCrece .32s var(--sale) backwards; } .ev-capa.crece .ev-linea { animation: none; }
@keyframes evCrece { from { opacity: 0; transform: scaleY(.82); } }
.ev-plano svg { position: absolute; left: 0; top: 0; display: block; outline: none; cursor: pointer; touch-action: pan-y; }
.ev-plano svg:focus-visible { outline: 2px solid var(--text-muted); outline-offset: -3px; border-radius: 14px; }
.ev-oro { fill: var(--record); font-weight: 750; font-size: 13px; }
.ev-linea { fill: none; stroke: var(--ev); stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; animation: evTraza .9s cubic-bezier(.3, .7, .2, 1) backwards; }
@keyframes evTraza { from { stroke-dasharray: 1; stroke-dashoffset: 1; } to { stroke-dasharray: 1; stroke-dashoffset: 0; } }
.ev-g1 { stop-color: var(--ev); stop-opacity: .5; } .ev-g2 { stop-color: var(--ev); stop-opacity: .04; }
.ev-sesion { fill: var(--panel-sunken); stroke: var(--ev); stroke-width: 2.5; }
.ev-sesion.hueca { stroke: var(--text-faint); stroke-width: 2; }
.ev-dorado { fill: var(--record); stroke: var(--panel-sunken); stroke-width: 2.5; }
.ev-dedo { position: absolute; left: 0; top: 0; pointer-events: none; will-change: transform; }
.ev-dedo::after { content: ""; position: absolute; left: -8px; top: -8px; width: 16px; height: 16px; border-radius: 999px; background: var(--ev); border: 3px solid var(--panel-sunken); }
.ev-dedo.tocado::before { content: ""; position: absolute; left: -1px; top: 0; width: 2px; height: 400px; background: var(--text-strong); opacity: .35; }
.ev-dedo.tocado::after { left: -10px; top: -10px; width: 20px; height: 20px; background: var(--text-strong); }
.ev-dedo.oro::after { background: var(--record); }
.ev-dedo.hueco::after { background: var(--panel-sunken); border-color: var(--text-strong); }
.ev-fechas { display: flex; align-items: center; justify-content: space-between; min-height: 44px; padding: 0 18px; font-size: 12px; color: var(--text-faint); }
.ev-periodo { display: flex; }
.ev-periodo button { min-width: 44px; min-height: 44px; padding: 0 10px; font-size: 13px; font-weight: 650; color: var(--text-muted); white-space: nowrap; }
.ev-periodo button[aria-selected="true"] { color: var(--text-strong); }
.ev-periodo > .riel-pildora, .light-mode .ev-periodo > .riel-pildora { top: 7px; bottom: 7px; background: var(--velo-fuerte); }
/* Con cuatro períodos (o en un teléfono angosto) no entran entre las dos fechas. */
.ev-fechas:has(.aparte) { flex-wrap: wrap; padding-top: 10px; } .ev-periodo.aparte { order: 3; width: 100%; justify-content: center; }
@media (max-width: 360px) { .mes { padding-inline: 8px; } .mes-letras, .mes-grilla { gap: 3px; } .ev-numero b { font-size: 38px; } .ev-numero.largo b { font-size: 30px; } .ev-numero small, .ev-cambio { font-size: 13px; }
  .ev-fechas:has(.ev-periodo) { flex-wrap: wrap; padding-top: 10px; } .ev-periodo { order: 3; width: 100%; justify-content: center; } }
@media (prefers-reduced-motion: reduce) { .ev-linea, .ev-capa.crece { animation: none; } }
`;
