/* PROPUESTA DE EVOLUCIÓN (22/12, rama previa-progreso; no va a main así).
   Pedido: "que esté en su propio recuadro, como el muñeco y el calendario… es
   el que visualmente tiene que estar mejor, más limpio de todos". */
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { coma, corta, signo, useAncho } from "./progreso-piezas.jsx";
import { MUCHAS, alPie, conRecords, ms, porSemana, rotulos, tramos } from "./propuesta-evolucion.js";
import { localDateStr } from "./utils";

const DIA = 86400000, NADA = [], SIN = {};
const lunesDe = (iso) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDateStr(d); };
const PERIODOS = [{ k: "4s", l: "4 sem", largo: "4 semanas", dias: 28 }, { k: "3m", l: "3 meses", dias: 91 }, { k: "1a", l: "1 año", dias: 365 }];
const ARRIBA = 30, ABAJO = 34, PIE = 9, LADO = 18;

// Las cuentas del dibujo: dónde va cada punto.
// Las descargas no entran en la escala: van al pie, como las semanas marcadas.
function medir(puntos, w, alto, lista) {
  const t0 = lista.length ? Math.min(lista[0].desde, ms(puntos[0].fecha)) : ms(puntos[0].fecha), t1 = lista.length ? Math.max(lista[lista.length - 1].hasta, ms(puntos[puntos.length - 1].fecha)) : ms(puntos[puntos.length - 1].fecha);
  const buenos = puntos.filter((p) => !p.descarga), valores = (buenos.length ? buenos : puntos).map((p) => p.v);
  // Medio kilo no puede parecer una caída: la escala abarca al menos un 5 %.
  let lo = Math.min(...valores), hi = Math.max(...valores);
  const falta = hi * 0.05 - (hi - lo);
  if (falta > 0) { lo -= falta / 2; hi += falta / 2; }
  const x = (t) => (t1 === t0 ? w / 2 : LADO + ((t - t0) / (t1 - t0)) * (w - LADO * 2));
  const y = (v) => (hi === lo ? alto / 2 : ARRIBA + (1 - (v - lo) / (hi - lo)) * (alto - ARRIBA - ABAJO));
  return { t0, t1, x, xs: puntos.map((p) => x(ms(p.fecha))), ys: puntos.map((p) => (p.descarga && buenos.length ? alto - PIE : y(p.v))), y };
}

// Al pie, con su palabra y sin dibujitos: descarga, adaptación y tus semanas.
const loDelPie = (puntos, m, w, semanas, marcas) => alPie([
  ...puntos.map((p, i) => ({ p, x: m.xs[i] })).filter(({ p }) => p.descarga || p.adaptacion).map(({ p, x }) => (p.descarga ? { x, texto: "descarga", corto: "D" } : { x, texto: "adaptación", corto: "A" })),
  ...semanas.map((l) => ({ x: m.x(ms(l) + 3 * DIA), texto: marcas[l], corto: "S" })).filter((q) => q.x > 0 && q.x < w),
], w - 20);
function Pie({ lista, w, alto }) {
  return lista.map((q, i) => { const an = q.dice.length * 3; return <text key={i} className="ev-pietexto" x={Math.max(10 + an, Math.min(w - 10 - an, q.x))} y={alto - PIE + 4} textAnchor="middle">{q.dice}</text>; });
}

// A. LA LÍNEA. Sin grilla ni eje: sobre la línea, los dos números que le dan
// escala (de dónde saliste y tu récord). La descarga no tira la línea para
// abajo: se lee al pie.
const Linea = memo(function Linea({ puntos, w, alto, m, pie, decimales }) {
  const buenos = puntos.map((p, i) => ({ ...p, i })).filter((p) => !p.descarga), n = buenos.length;
  const xs = buenos.map((p) => m.xs[p.i]), ys = buenos.map((p) => m.ys[p.i]);
  const d = xs.map((x, k) => `${k ? "L" : "M"}${x.toFixed(1)} ${ys[k].toFixed(1)}`).join("");
  return (
    <>
      <Pie lista={pie} w={w} alto={alto} />
      {n > 1 && <path d={d} className={`ev-linea ${n > 30 ? "fina" : ""}`} pathLength="1" />}
      {n > 0 && <circle className={`ev-ultimo ${buenos[n - 1].record ? "record" : ""}`} cx={xs[n - 1]} cy={ys[n - 1]} r="6.5" />}
      {rotulos(buenos, xs, w).map(({ i, record, ultimo }) => (
        // El récord, arriba de su punto (nada lo supera). El del arranque, del
        // lado por donde la línea no se va.
        <g key={i} className={record ? "ev-record" : "ev-inicio"}>
          {!ultimo && <circle cx={xs[i]} cy={ys[i]} r={record ? 5 : 3.5} />}
          <text x={xs[i] < 60 ? LADO - 4 : xs[i] > w - 60 ? w - LADO + 7 : xs[i]} y={ys[i] + (record || ys[1] > ys[0] ? -14 : 21)} textAnchor={xs[i] < 60 ? "start" : xs[i] > w - 60 ? "end" : "middle"}>{ultimo ? "Récord" : record ? `Récord ${coma(buenos[i].v, decimales)}` : coma(buenos[i].v, decimales)}</text>
        </g>
      ))}
    </>
  );
});

// B. LOS TRAMOS. Nada de línea: cada sesión es un puntito y cada semana (o mes)
// una barra a la altura de su promedio. Se lee como una escalera.
const Tramos = memo(function Tramos({ puntos, w, m, alto, pie, lista, decimales }) {
  // Con el número de cada barra a la vista, los puntitos de las sesiones sobran.
  const cabe = w / lista.length > 46;
  return (
    <>
      <Pie lista={pie} w={w} alto={alto} />
      {!cabe && puntos.map((p, i) => (p.descarga ? null : <circle key={i} className="ev-sesion" cx={m.xs[i]} cy={m.ys[i]} r={puntos.length > 60 ? 1.8 : 2.4} />))}
      {lista.map((t) => <g key={t.texto + t.desde} className="ev-tramo"><line x1={t.caja[0]} x2={t.caja[1]} y1={m.y(t.v)} y2={m.y(t.v)} />{cabe && <text x={(t.caja[0] + t.caja[1]) / 2} y={m.y(t.v) - 12} textAnchor="middle">{coma(t.v, decimales)}</text>}</g>)}
    </>
  );
});

/* La escena: el número grande, la gráfica de punta a punta y las fechas. Tiene
   su propio estado: arrastrar el dedo sólo cambia el número y la guía. */
export function EscenaEvo({ puntos: todos, unidad, decimales = 1, forma = "linea", semanas = NADA, marcas = SIN, alto = 190, nombre, titulo, pie }) {
  const caja = useRef(null), w = useAncho(caja), svg = useRef(null), inicio = useRef(null);
  const [activo, setActivo] = useState(null);
  const porTramos = forma === "tramos", muchas = !porTramos && todos.length > MUCHAS;
  const puntos = useMemo(() => (porTramos ? todos : porSemana(todos)), [porTramos, todos]);
  const n = puntos.length;
  const lista = useMemo(() => (porTramos ? tramos(puntos) : []), [porTramos, puntos]);
  const m = useMemo(() => (w ? medir(puntos, w, alto, lista) : null), [puntos, w, alto, lista]);
  // Cada tramo ocupa su tiempo en la gráfica, con aire entre uno y otro.
  const conCaja = useMemo(() => (!m ? [] : lista.map((t) => { let a = Math.max(10, m.x(t.desde) + 4), b = Math.min(w - 10, m.x(t.hasta) - 4); if (m.t0 === m.t1) { a = w / 2 - 30; b = w / 2 + 30; } else if (b - a < 12) { const c = Math.max(14, Math.min(w - 14, (a + b) / 2)); a = c - 6; b = c + 6; } return { ...t, caja: [a, b] }; })), [lista, m, w]);
  const abajo = useMemo(() => (m ? loDelPie(puntos, m, w, porTramos ? [] : semanas, marcas) : []), [m, puntos, w, porTramos, semanas, marcas]);
  // Si al pie entraron sólo las letras, acá dice qué son.
  const clave = [...new Map(abajo.filter((q) => q.dice === q.corto).map((q) => [q.corto + q.texto, `${q.corto} ${q.texto}`])).values()].join(", ");
  const total = porTramos ? lista.length : n;
  // Quieta, dice tu última sesión de verdad: no una descarga.
  let fin = total - 1; if (!porTramos) while (fin > 0 && puntos[fin].descarga) fin--;
  const i = activo != null && activo < total ? activo : fin;
  const dato = porTramos ? lista[i] : puntos[i], primero = porTramos ? lista[0] : puntos.find((p) => !p.descarga) || puntos[0];
  const cambio = dato && dato !== primero ? Math.round((dato.v - primero.v) * 10 ** decimales) / 10 ** decimales : null;
  const marca = !porTramos && dato ? marcas[lunesDe(dato.fecha)] : null;
  const detalle = !dato ? "" : porTramos ? `${dato.largo}, ${dato.n === 1 ? "1 sesión" : `promedio de ${dato.n} sesiones`}`
    : activo == null && n > 1 ? muchas ? `${titulo}, la mejor por semana` : titulo : [corta(dato.fecha), dato.serie, dato.descarga && "descarga", dato.adaptacion && "adaptación", marca].filter(Boolean).join(" · ");
  const conAnio = (f) => `${corta(f)}${f.slice(0, 4) === puntos[n - 1].fecha.slice(0, 4) ? "" : `/${f.slice(2, 4)}`}`;
  const [dicho, setDicho] = useState("");
  const leido = activo == null || !dato ? "" : `${coma(dato.v, decimales)} ${unidad}${dato.record ? ", récord" : ""}, ${detalle}`;
  useEffect(() => { const t = setTimeout(() => setDicho(leido), 500); return () => clearTimeout(t); }, [leido]);
  const cual = (e) => {
    const x = e.clientX - svg.current.getBoundingClientRect().left;
    const xs = porTramos ? conCaja.map((t) => (t.caja[0] + t.caja[1]) / 2) : m.xs;
    let k = 0; for (let j = 1; j < xs.length; j++) if (Math.abs(xs[j] - x) < Math.abs(xs[k] - x)) k = j;
    return k;
  };
  const tocar = (e) => { inicio.current = e.clientX; const k = cual(e); setActivo((a) => (a === k ? null : k)); };
  const mover = (e) => { if (e.pointerType !== "mouse" && (inicio.current == null || Math.abs(e.clientX - inicio.current) < 6)) return; setActivo(cual(e)); };
  const teclas = (e) => { const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (paso) { e.preventDefault(); setActivo(Math.max(0, Math.min(total - 1, i + (activo == null ? 0 : paso)))); } else if (e.key === "Escape") setActivo(null); };
  if (!dato) return <div className="ev-escena"><p className="ev-detalle">En este período sólo hay sesiones de descarga.</p>{pie}</div>;
  return (
    <div className="ev-escena">
      <span className="sr-only" aria-live="polite">{dicho}</span>
      <div className="ev-cabeza">
        <p className="ev-numero"><b className="num-display">{coma(dato.v, decimales)}</b><small>{unidad}</small></p>
        {cambio != null && <p className={`ev-cambio ${cambio > 0 ? "sube" : ""}`}><b>{cambio === 0 ? "Igual" : `${signo(cambio, decimales)} ${unidad}`}</b><span>desde {porTramos ? `${/[a-z]/.test(primero.pie) ? "" : "el "}${primero.pie}` : `el ${conAnio(primero.fecha)}`}</span></p>}
        <p className="ev-detalle">{detalle}</p>
      </div>
      <div ref={caja} className="ev-plano" style={{ height: n > 1 ? alto : undefined }}>
        {m && n > 1 && (
          <svg ref={svg} width={w} height={alto} role="img" tabIndex={0} aria-label={`${nombre}: de ${coma(puntos[0].v, decimales)} a ${coma(puntos[n - 1].v, decimales)} ${unidad} en ${n} registros. Usá las flechas para recorrerlos.`}
            onPointerDown={tocar} onPointerMove={mover} onPointerUp={() => { inicio.current = null; }} onPointerCancel={() => { inicio.current = null; setActivo(null); }} onPointerLeave={(e) => { inicio.current = null; if (e.pointerType === "mouse") setActivo(null); }} onKeyDown={teclas} onBlur={() => setActivo(null)}>
            {porTramos ? <Tramos puntos={puntos} w={w} m={m} alto={alto} pie={abajo} lista={conCaja} decimales={decimales} /> : <Linea puntos={puntos} w={w} alto={alto} m={m} pie={abajo} decimales={decimales} />}
          </svg>
        )}
        {/* Lo que sigue al dedo va en su capa: la gráfica no se vuelve a dibujar. */}
        {m && n > 1 && porTramos && <span className="ev-barra" aria-hidden="true" style={{ transform: `translate(${conCaja[i].caja[0] - 3.5}px, ${m.y(dato.v) - 3.5}px)`, width: conCaja[i].caja[1] - conCaja[i].caja[0] + 7 }}>{w / conCaja.length <= 46 && <b>{coma(dato.v, decimales)}</b>}</span>}
        {m && n > 1 && !porTramos && activo != null && <span className={`ev-dedo ${dato.record ? "record" : ""}`} aria-hidden="true" style={{ transform: `translate(${m.xs[i]}px, ${m.ys[i]}px)` }}><i style={{ height: Math.max(0, alto - m.ys[i]) }} /></span>}
      </div>
      {n > 1 && <div className="ev-fechas" aria-hidden="true">{porTramos ? <><span>{lista[0].pie}</span><span>{lista.length > 1 && lista[lista.length - 1].pie}</span></> : <><span>{conAnio(puntos[0].fecha)}</span><span>{corta(puntos[n - 1].fecha)}</span></>}</div>}
      {n > 1 && clave && <p className="ev-clave">{clave}</p>}
      {n === 1 && <p className="ev-nota">Con la próxima vez empieza la línea.</p>}
      {pie}
    </div>
  );
}

// Evolución entera: la escena con el período adentro y las métricas abajo.
export function Evolucion({ forma, filas, cardio, uLabel, marcas = {}, nombre, onMarcar }) {
  const [metrica, setMetrica] = useState(0), [rango, setRango] = useState("todo");
  const sinPeso = !cardio && filas.length > 0 && filas.every((d) => !d.kg);
  const metricas = cardio ? [{ l: "Minutos", v: (d) => d.minutos || 0, u: "min" }, ...(filas.some((d) => d.km) ? [{ l: "Distancia", v: (d) => d.km || 0, u: "km" }] : [])]
    : sinPeso ? [{ l: "Mejor serie", v: (d) => d.reps || 0, u: "reps", d: 0 }, { l: "Reps totales", v: (d) => d.repsDia || 0, u: "reps", d: 0 }]
      : [{ l: "1RM", t: "1RM estimado", v: (d) => d.e1rm, u: uLabel }, { l: "Peso", v: (d) => d.kg, u: uLabel }, { l: "Volumen", v: (d) => d.volDia, u: uLabel, d: 0 }];
  const iMet = Math.min(metrica, metricas.length - 1), met = metricas[iMet];
  const fin = filas.length ? ms(filas[filas.length - 1].fecha) : 0, dias = filas.length ? (fin - ms(filas[0].fecha)) / DIA : 0;
  const periodos = PERIODOS.filter((r) => dias > r.dias + 6), per = periodos.find((r) => r.k === rango);
  const puntos = useMemo(() => {
    const records = conRecords(filas, metricas[0].v);
    return filas.map((d, i) => ({ fecha: d.fecha, v: met.v(d), record: iMet === 0 && records[i], descarga: d.deload, adaptacion: d.adapt, serie: cardio ? `${d.minutos} min` : d.kg ? `${d.reps} × ${coma(d.kg)} ${uLabel}` : `${d.reps} reps` })).filter((p) => p.v > 0 && (!per || ms(p.fecha) >= fin - per.dias * DIA));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filas, iMet, per?.k, cardio, uLabel]);
  if (!puntos.length) return <p className="pv-vacio">Guardá una serie de este ejercicio en Rutina y acá empieza tu evolución.</p>;
  const semanas = Object.keys(marcas).filter((l) => l >= lunesDe(puntos[0].fecha) && l <= puntos[puntos.length - 1].fecha);
  // Sobre toda tu historia: si el récord quedó fuera del período, igual cuenta.
  const enTodo = conRecords(filas, metricas[0].v), ultimoRecord = enTodo.lastIndexOf(true);
  const desdeRecord = iMet === 0 && forma === "linea" && ultimoRecord >= 0 ? filas.slice(ultimoRecord + 1).filter((d) => !d.deload).length : 0;
  return (
    <div className="ev">
      <EscenaEvo key={`${nombre}${iMet}${rango}${forma}`} puntos={puntos} unidad={met.u} decimales={met.d ?? 1} forma={forma} semanas={semanas} marcas={marcas} nombre={`${met.l} de ${nombre}`} titulo={met.t || met.l}
        pie={periodos.length > 0 && <div className="ev-periodo" role="tablist" aria-label="Período">{[...periodos, { k: "todo", l: "Todo" }].map((p) => <button key={p.k} role="tab" aria-label={p.largo} aria-selected={(per?.k || "todo") === p.k} onClick={() => setRango(p.k)}>{p.l}</button>)}</div>} />
      {metricas.length > 1 && <div className="segmentado chico" role="tablist" aria-label="Qué ver">{metricas.map((x, i) => <button key={x.l} role="tab" aria-selected={i === iMet} className={i === iMet ? "activo" : ""} onClick={() => setMetrica(i)}>{x.l}</button>)}</div>}
      <div className="ev-pie">{desdeRecord >= 3 && <span>{desdeRecord} sesiones sin superar tu récord</span>}{onMarcar && <button className="enlace-suave" onClick={() => onMarcar(lunesDe(puntos[puntos.length - 1].fecha))}>Marcar una semana</button>}</div>
    </div>
  );
}

