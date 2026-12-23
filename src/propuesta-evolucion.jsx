/* PROPUESTA DE EVOLUCIÓN, SEGUNDA TANDA (22/12, rama previa-progreso; no va a
   main así). Pedido: "más con este formato de línea… distintas variantes",
   "no hay ningún recuadro que lo separe, y además hay mucho texto abajo".
   Cuatro gráficas de línea en un panel hundido, como el del muñeco. Sin
   leyenda: la descarga, la adaptación y tus semanas se dicen al tocar ese día. */
import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import { coma, corta, signo, useAncho } from "./progreso-piezas.jsx";
import { conRecords, marcasRedondas, ms, porSemana } from "./propuesta-evolucion.js";
import { localDateStr } from "./utils";

const DIA = 86400000;
const lunesDe = (iso) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDateStr(d); };
const PERIODOS = [{ k: "4s", l: "4 sem", largo: "4 semanas", dias: 28 }, { k: "3m", l: "3 meses", dias: 91 }, { k: "1a", l: "1 año", dias: 365 }];
// Los márgenes de cada dibujo: izquierda, derecha, arriba, abajo y alto.
const LUGAR = { a: [0, 16, 26, 10, 176], b: [18, 48, 14, 14, 176], c: [18, 18, 26, 16, 176], d: [18, 134, 24, 22, 200] };

// Dónde va cada punto. La descarga no entra en la escala ni en la línea.
function medir(puntos, w, forma) {
  const [iz, dcha, ar, ab, alto] = LUGAR[forma], de = forma === "d" && w < 300 ? 112 : dcha;
  const buenos = puntos.map((p, i) => ({ ...p, i })).filter((p) => !p.descarga), lista = buenos.length ? buenos : puntos.map((p, i) => ({ ...p, i }));
  const vs = lista.map((p) => p.v), t0 = ms(puntos[0].fecha), t1 = ms(puntos[puntos.length - 1].fecha);
  // Medio kilo no puede parecer una caída: la escala abarca al menos un 5 %.
  let lo = Math.min(...vs), hi = Math.max(...vs); const falta = hi * 0.05 - (hi - lo); if (falta > 0) { lo -= falta / 2; hi += falta / 2; }
  const rayas = forma === "b" ? marcasRedondas(lo, hi) : [];
  if (rayas.length) { lo = rayas[0]; hi = rayas[rayas.length - 1]; }
  const x = (t) => iz + (t1 === t0 ? 0.5 : (t - t0) / (t1 - t0)) * (w - iz - de), y = (v) => ar + (1 - (v - lo) / (hi - lo)) * (alto - ar - ab);
  const xs = puntos.map((p) => x(ms(p.fecha)));
  // Una descarga se lee tocándola: el dedo la encuentra a la altura de la línea.
  const enLinea = (px) => { const k = lista.findIndex((p) => xs[p.i] >= px); if (k <= 0) return y(lista[k < 0 ? lista.length - 1 : 0].v); const a = lista[k - 1], b = lista[k], f = (px - xs[a.i]) / (xs[b.i] - xs[a.i] || 1); return y(a.v + (b.v - a.v) * f); };
  const ys = puntos.map((p, i) => (p.descarga ? enLinea(xs[i]) : y(p.v)));
  const d = lista.map((p, k) => `${k ? "L" : "M"}${xs[p.i].toFixed(1)} ${ys[p.i].toFixed(1)}`).join("");
  let r = -1; lista.forEach((p) => { if (p.record) r = p.i; });
  return { w, alto, iz, de, xs, ys, y, d, lista, rayas, r, inicio: lista[0].i, fin: lista[lista.length - 1].i };
}
const area = (m, hasta) => `${m.d}L${m.xs[m.fin].toFixed(1)} ${hasta}L${m.xs[m.inicio].toFixed(1)} ${hasta}Z`;
const Punto = ({ m, i, r = 5, clase }) => <circle className={clase} cx={m.xs[i]} cy={m.ys[i]} r={r} />;
// El número del récord, arriba de su punto y sin salirse.
const Rotulo = ({ m, i, children }) => { const x = m.xs[i], q = x < 40 ? "start" : x > m.w - 40 ? "end" : "middle"; return <text className="ev-oro" x={q === "start" ? Math.max(x, 14) : q === "end" ? Math.min(x, m.w - 14) : x} y={m.ys[i] - 13} textAnchor={q}>{children}</text>; };

// A. RELLENO: de borde a borde, con la montaña abajo de la línea.
const Relleno = memo(function Relleno({ m, decimales, id }) {
  return <>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="ev-g1" /><stop offset="1" className="ev-g2" /></linearGradient></defs>
    <path d={area(m, m.alto)} fill={`url(#${id})`} />
    <path d={m.d} className="ev-linea" style={{ strokeWidth: 3 }} pathLength="1" />
    {m.r >= 0 && <><Punto m={m} i={m.r} clase="ev-dorado" /><Rotulo m={m} i={m.r}>{coma(m.lista.find((p) => p.i === m.r).v, decimales)}</Rotulo></>}
  </>;
});
// B. PUNTOS: cada sesión es un punto sobre una línea fina, con la escala a la derecha.
const Puntos = memo(function Puntos({ m }) {
  const muchos = m.lista.length > 30;
  return <>
    {m.rayas.map((v) => <g key={v}><line className="ev-raya" x1="18" x2={m.w - 46} y1={m.y(v)} y2={m.y(v)} /><text x={m.w - 14} y={m.y(v) + 4} textAnchor="end">{coma(v)}</text></g>)}
    <path d={m.d} className="ev-linea ev-hilo" pathLength="1" />
    {m.lista.map((p) => <Punto key={p.i} m={m} i={p.i} r={muchos ? 2.6 : 5} clase={`${p.i === m.r ? "ev-dorado" : "ev-sesion"} ${muchos ? "chico" : ""}`} />)}
  </>;
});
// C. EL TECHO: tu récord es la raya de arriba y la línea va hacia ella.
const Techo = memo(function Techo({ m, decimales }) {
  const y = m.r >= 0 ? m.ys[m.r] : null;
  return <>
    {y != null && <><path d={area(m, y)} className="ev-hueco" /><line className="ev-techo" x1="18" x2={m.w - 18} y1={y} y2={y} /><text className="ev-oro" x="18" y={y - 9}>Récord {coma(m.lista.find((p) => p.i === m.r).v, decimales)}</text></>}
    <path d={m.d} className="ev-linea" style={{ strokeWidth: m.lista.length > 30 ? 3 : 5 }} pathLength="1" />
  </>;
});
// D. AL LADO: la línea termina en el número. Lo viejo en gris y el último mes
// (o el último tramo, si entrenaste menos) en color y más grueso.
const AlLado = memo(function AlLado({ m }) {
  const tFin = ms(m.lista[m.lista.length - 1].fecha), k = m.lista.findIndex((p) => ms(p.fecha) >= tFin - 28 * DIA), desde = Math.min(k, m.lista.length - 2);
  const ultimo = m.lista.slice(Math.max(0, desde)).map((p, j) => `${j ? "L" : "M"}${m.xs[p.i].toFixed(1)} ${m.ys[p.i].toFixed(1)}`).join("");
  return <><path d={m.d} className="ev-linea ev-viejo" /><path d={ultimo} className="ev-linea" style={{ strokeWidth: 4.5 }} pathLength="1" />{m.r >= 0 && m.r !== m.fin && <Punto m={m} i={m.r} clase="ev-dorado" />}</>;
});
const DIBUJO = { a: Relleno, b: Puntos, c: Techo, d: AlLado };

/* El panel. Tiene su propio estado: arrastrar el dedo cambia el número y la
   marca, y la gráfica no se vuelve a dibujar. */
function Panel({ forma, puntos: todos, unidad, decimales, titulo, nombre, marcas, onMetrica, onMarcar, periodo }) {
  const caja = useRef(null), w = useAncho(caja), svg = useRef(null), inicio = useRef(null), id = `ev${useId().replace(/\W/g, "")}`;
  const [activo, setActivo] = useState(null);
  const puntos = useMemo(() => porSemana(todos), [todos]), n = puntos.length;
  const m = useMemo(() => (w && n > 1 ? medir(puntos, w, forma) : null), [puntos, n, w, forma]);
  let fin = n - 1; while (fin > 0 && puntos[fin].descarga) fin--;
  const i = activo != null && activo < n ? activo : fin, p = puntos[i], primero = puntos.find((q) => !q.descarga) || puntos[0];
  const redondo = (v) => Math.round(v * 10 ** decimales) / 10 ** decimales, cambio = redondo(p.v - primero.v);
  const tope = todos.reduce((t, q) => (q.record && q.v > t ? q.v : t), 0), falta = tope ? redondo(p.v - tope) : null;
  const tocado = activo != null;
  const dia = [corta(p.fecha), p.serie, p.descarga && "descarga", p.adaptacion && "adaptación", marcas[lunesDe(p.fecha)]].filter(Boolean).join(" · ");
  const [dicho, setDicho] = useState("");
  const leido = tocado ? `${coma(p.v, decimales)} ${unidad}${p.record ? ", récord" : ""}, ${dia}` : "";
  useEffect(() => { const t = setTimeout(() => setDicho(leido), 500); return () => clearTimeout(t); }, [leido]);
  const cual = (e) => { const x = e.clientX - svg.current.getBoundingClientRect().left; let k = 0; m.xs.forEach((q, j) => { if (Math.abs(q - x) < Math.abs(m.xs[k] - x)) k = j; }); return k; };
  const tocar = (e) => { inicio.current = e.clientX; const k = cual(e); setActivo((a) => (a === k ? null : k)); };
  const mover = (e) => { if (e.pointerType !== "mouse" && (inicio.current == null || Math.abs(e.clientX - inicio.current) < 6)) return; setActivo(cual(e)); };
  const teclas = (e) => { const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (paso) { e.preventDefault(); setActivo(Math.max(0, Math.min(n - 1, i + (tocado ? paso : 0)))); } else if (e.key === "Escape") setActivo(null); };
  const Dibujo = DIBUJO[forma];
  const grande = coma(p.v, decimales);
  const chico = forma === "c" ? (falta == null || n < 2 ? null : falta === 0 ? "Tu récord" : `${signo(falta, decimales)} ${unidad}`) : n > 1 && cambio !== 0 ? `${signo(cambio, decimales)} ${unidad}` : null;
  const color = forma === "c" ? "oro" : cambio > 0 ? "sube" : "";
  const numero = <p className={`ev-numero ${grande.length > 5 ? "largo" : ""}`}><b className="num-display">{grande}</b><small>{unidad}</small></p>;
  const delta = chico && <p className={`ev-cambio ${color}`}>{chico}</p>;
  const detalle = <div className="ev-detalle">{tocado ? <><span>{dia}</span>{onMarcar && <button onPointerDown={(e) => e.preventDefault()} onClick={() => onMarcar(lunesDe(p.fecha))} aria-label="Marcar esta semana">Marcar</button>}</> : onMetrica ? <button className="ev-metrica" onClick={onMetrica} aria-label={`${titulo}. Cambiar qué se ve`}>{titulo}<svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M2 4.5L5 1.5l3 3M2 7.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button> : <span>{titulo}</span>}</div>;
  const lectura = <div className="ev-lectura">{(forma !== "d" || n < 2) && <>{numero}{delta}</>}{detalle}</div>;
  return (
    <div className={`ev-escena ev-${forma}`}>
      <span className="sr-only" aria-live="polite">{dicho}</span>
      {forma !== "c" && lectura}
      <div ref={caja} className="ev-plano" style={{ height: n > 1 ? LUGAR[forma][4] : 0 }}>
        {m && <>
          <svg ref={svg} width={w} height={m.alto} role="img" tabIndex={0} aria-label={`${nombre}: de ${coma(primero.v, decimales)} a ${coma(puntos[fin].v, decimales)} ${unidad} en ${todos.length} sesiones. Usá las flechas para recorrerlas.`}
            onPointerDown={tocar} onPointerMove={mover} onPointerUp={() => { inicio.current = null; }} onPointerCancel={() => { inicio.current = null; setActivo(null); }} onPointerLeave={(e) => { inicio.current = null; if (e.pointerType === "mouse") setActivo(null); }} onKeyDown={teclas} onBlur={(e) => { if (!e.relatedTarget?.closest?.(".ev-detalle")) setActivo(null); }}>
            <Dibujo m={m} decimales={decimales} id={id} />
          </svg>
          <span className={`ev-dedo ${tocado ? "tocado" : ""} ${p.record && i === m.r ? "oro" : ""} ${p.descarga ? "hueco" : ""}`} aria-hidden="true" style={{ transform: `translate(${Math.max(8, Math.min(w - 8, m.xs[i]))}px, ${m.ys[i]}px)` }} />
          {forma === "d" && <div className="ev-allado" style={{ transform: `translateY(${Math.max(0, Math.min(m.alto - 76, m.ys[i] - 30))}px)` }}>{numero}{delta}</div>}
        </>}
      </div>
      {forma === "c" && lectura}
      {n > 1 && <div className="ev-fechas" aria-hidden="true"><span>{corta(puntos[0].fecha)}{puntos[0].fecha.slice(0, 4) !== puntos[n - 1].fecha.slice(0, 4) && `/${puntos[0].fecha.slice(2, 4)}`}</span>{periodo}<span>{corta(puntos[n - 1].fecha)}</span></div>}
    </div>
  );
}

export function Evolucion({ forma, filas, cardio, uLabel, marcas = {}, nombre, onMarcar }) {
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
    return filas.map((d, i) => ({ fecha: d.fecha, v: met.v(d), record: iMet === 0 && records[i], descarga: d.deload, adaptacion: d.adapt, serie: cardio ? `${d.minutos} min` : d.kg ? `${d.reps} × ${coma(d.kg)} ${uLabel}` : `${d.reps} reps` })).filter((p) => p.v > 0 && (!per || ms(p.fecha) >= fin - per.dias * DIA));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filas, iMet, per?.k, cardio, uLabel]);
  if (!puntos.length) return <div className="ev-escena"><p className="ev-vacio">Guardá una serie de este ejercicio en Rutina y acá empieza tu línea.</p></div>;
  return (
    <Panel key={`${nombre}${iMet}${rango}${forma}`} forma={forma} puntos={puntos} unidad={met.u} decimales={met.d ?? 1} titulo={met.l} nombre={`${met.l} de ${nombre}`} marcas={marcas}
      onMetrica={metricas.length > 1 ? () => setMetrica((iMet + 1) % metricas.length) : null} onMarcar={onMarcar}
      periodo={periodos.length > 0 && <div className="ev-periodo" role="tablist" aria-label="Período">{[...periodos, { k: "todo", l: "Todo" }].map((p) => <button key={p.k} role="tab" aria-label={p.largo} aria-selected={(per?.k || "todo") === p.k} onClick={() => setRango(p.k)}>{p.l}</button>)}</div>} />
  );
}
