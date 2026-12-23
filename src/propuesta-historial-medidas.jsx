/* PROPUESTA DEL 22/12 (rama previa-progreso; esto no va a main).
   El mismo calendario del mes con tres diseños, y Evolución con dos. El
   selector existe sólo en la vista previa. La que elija el usuario pasa a la
   app y los archivos propuesta-* se borran. */
import { useEffect, useMemo, useRef, useState } from "react";
import { localDateStr, todayStr } from "./utils";
import { DIAS_LARGOS, MESES_LARGOS } from "./formato.js";
import { grabadosDeLaSemana } from "./grabado.js";
import { CLAVES, claveDe, lunes, planContraHecho, sumarDias } from "./propuesta-historial.js";
import { Evolucion } from "./propuesta-evolucion.jsx";
import { filasDeMuestra } from "./propuesta-evolucion.js";

/* ---------- el selector de la vista previa ---------- */
const EN_VISTA_PREVIA = typeof location !== "undefined" && /(-git-|^localhost$|^127\.)/.test(location.hostname);
const EVENTO = "modusfit-propuesta";
const leer = (k, def) => { try { return localStorage.getItem(`modusfit_propuesta_${k}`) ?? def; } catch { return def; } };
const poner = (k, v) => { try { localStorage.setItem(`modusfit_propuesta_${k}`, v); } catch { /* sin guardar */ } window.dispatchEvent(new Event(EVENTO)); };
function useAjuste(k, def) {
  const [v, setV] = useState(() => leer(k, def));
  useEffect(() => { const f = () => setV(leer(k, def)); window.addEventListener(EVENTO, f); return () => window.removeEventListener(EVENTO, f); }, [k, def]);
  return v;
}
const OPCIONES = {
  mes: [["hoy", "Como hoy", "La tarjeta de cartón."], ["a", "Con nombre", "Debajo de cada día, qué hiciste."], ["b", "Columnas", "Cada entrenamiento es una columna: más alta, más series que en el resto del mes."], ["c", "Números", "Sólo números: el día que fuiste, grande y en su color."]],
  evolucion: [["hoy", "Como hoy", "La gráfica integrada en la tarjeta."], ["a", "La línea", "La gráfica en su recuadro, sin grilla. Arrastrá el dedo y el número lo sigue."], ["b", "Por tramos", "Cada semana o mes es una barra a la altura de su promedio."]],
};
function Selector({ pieza, elegida, datos, claveDatos }) {
  return (
    <div className="pv-selector">
      <p className="pv-titulo">Vista previa: probá cada opción</p>
      <div className="pv-opciones" role="radiogroup" aria-label="Opción">
        {OPCIONES[pieza].map(([k, l]) => <button key={k} role="radio" aria-checked={elegida === k} className={elegida === k ? "activo" : ""} onClick={() => poner(pieza, k)}>{l}</button>)}
      </div>
      <p className="pv-que">{OPCIONES[pieza].find(([k]) => k === elegida)?.[2]}</p>
      <div className="pv-opciones chicas" role="radiogroup" aria-label="Con qué datos">
        {[["muchos", "Seis semanas"], ["pocos", "Recién empieza"], ...(pieza === "evolucion" ? [["anio", "Un año"], ["corporal", "Sin peso"]] : []), ["mios", "Mis datos"]].map(([k, l]) => <button key={k} role="radio" aria-checked={datos === k} className={datos === k ? "activo" : ""} onClick={() => poner(claveDatos, k)}>{l}</button>)}
      </div>
    </div>
  );
}

/* ---------- los datos de muestra (no se guardan en ningún lado) ---------- */
const RUTINA_MUESTRA = { push: { label: "Push", color: "#14B8A6" }, pull: { label: "Pull", color: "#3B82F6" }, legs: { label: "Piernas", color: "#F97316" }, cardio: { label: "Cardio", color: "#A855F7" } };
const CRONOGRAMA_MUESTRA = { mon: "push", tue: null, wed: "pull", thu: null, fri: "legs", sat: null, sun: null };
const EJ_MUESTRA = {
  push: [["Press banca", 77.5, 8, 4], ["Press inclinado con mancuernas", 26, 10, 3], ["Vuelos laterales", 10, 14, 3], ["Tríceps en polea", 30, 12, 3]],
  pull: [["Peso muerto", 120, 5, 3], ["Dorsalera", 60, 10, 4], ["Remo unilateral", 32, 10, 3], ["Bíceps alternado", 14, 11, 3], ["Face pull", 25, 14, 3]],
  legs: [["Sentadilla", 100, 6, 5], ["Curl femoral", 45, 11, 4], ["Extensión de cuádriceps", 60, 12, 4], ["Hip thrust", 110, 9, 4]],
  cardio: [["Cinta", 0, 1, 1]],
};
function sesionesDeMuestra(hoy, pocas) {
  const l = lunes(hoy);
  // Semanas atrás, día de la semana y qué. Con faltas, un viernes que pasó al
  // sábado, un día con dos entrenamientos y alguna sesión más corta.
  const fui = pocas ? [[1, 4, ["legs"]], [0, 0, ["push"]]] : [[5, 0, ["push"]], [5, 2, ["pull"]], [5, 4, ["legs"]], [4, 0, ["push"]], [4, 2, ["pull"]], [4, 5, ["legs"]], [3, 0, ["push"]], [3, 2, ["pull"]], [3, 4, ["legs", "cardio"]], [2, 0, ["push"]], [2, 2, ["pull"], 6], [1, 0, ["push"]], [1, 1, ["pull"]], [1, 4, ["legs"]], [0, 0, ["push"]], [0, 2, ["pull"]]];
  return fui.map(([atras, d, dks, corta], n) => ({ date: sumarDias(l, d - atras * 7), dks, corta, n })).filter((x) => x.date <= hoy).map(({ date, dks, corta, n }) => {
    const items = dks.flatMap((dk) => EJ_MUESTRA[dk].flatMap(([nombre, kg, reps, series], e) => Array.from({ length: series }, (_, i) => ({ exerciseId: `m_${dk}_${e}`, exerciseName: nombre, exerciseMuscle: null, dayKey: dk, setIndex: i, reps, kg: Math.round((kg * (0.93 + n * 0.005)) / 2.5) * 2.5, minutes: dk === "cardio" ? 25 : null, km: null, rpe: null, isImprovement: false, recordDelEjercicio: [7, 13].includes(n) && e === 0 && i === 0, pctOfBest: null, deload: false })))).slice(0, corta || 99);
    return { date, dayKeys: dks, items, totalSets: items.length, totalVolume: items.reduce((t, x) => t + x.kg * x.reps, 0), durationMin: 52 + ((n * 7) % 19), completionPct: 100, missedExercises: [], improvedCount: 0, avgRpe: null };
  }).sort((a, b) => (a.date < b.date ? 1 : -1));
}

/* ---------- los enchufes ---------- */
export function EvolucionPropuesta({ children, filas, cardio, uLabel, marcas, nombre, onMarcar }) {
  const elegida = useAjuste("evolucion", "a"), datos = useAjuste("datosEvo", "muchos"), hoy = todayStr();
  const muestra = useMemo(() => (datos === "mios" ? null : filasDeMuestra(hoy, datos)), [datos, hoy]);
  if (!EN_VISTA_PREVIA) return children;
  return (
    <>
      <Selector pieza="evolucion" elegida={elegida} datos={datos} claveDatos="datosEvo" />
      {elegida === "hoy" ? children : <Evolucion key={datos} forma={elegida === "b" ? "tramos" : "linea"} filas={muestra || filas} cardio={muestra ? false : cardio} uLabel={muestra ? "kg" : uLabel} nombre={nombre} marcas={muestra ? (datos === "muchos" ? { [lunes(sumarDias(hoy, -17))]: "viaje" } : {}) : marcas} onMarcar={onMarcar} />}
    </>
  );
}
// El historial entero sigue siendo el de la app: cambia sólo el dibujo del mes.
export function useMesPropuesto(rutina, cronograma) {
  const elegida = useAjuste("mes", "c"), datos = useAjuste("datos", "muchos"), hoy = todayStr();
  const muestra = useMemo(() => (datos === "mios" ? null : sesionesDeMuestra(hoy, datos === "pocos")), [datos, hoy]);
  if (!EN_VISTA_PREVIA) return {};
  return {
    selector: <Selector pieza="mes" elegida={elegida} datos={datos} claveDatos="datos" />,
    muestra: elegida === "hoy" ? null : muestra,
    dibujar: elegida === "hoy" ? null : (sesiones, onAbrir) => <Mes key={datos} forma={elegida} sesiones={sesiones} rutina={muestra ? RUTINA_MUESTRA : rutina} cronograma={muestra ? CRONOGRAMA_MUESTRA : cronograma} onAbrir={onAbrir} hoy={hoy} />,
  };
}

/* ============================================================================
   EL MES. El mismo calendario de siempre (semanas en filas, siete columnas,
   pasar de mes, tocar un día para ver qué hiciste), en su recuadro. Sin
   círculos, sin baldosas y sin letra a mano: ya se descartaron.
   ========================================================================== */
const LETRAS = ["L", "M", "M", "J", "V", "S", "D"];
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
function Mes({ forma, sesiones, rutina, cronograma, onAbrir, hoy }) {
  const [mes, setMes] = useState(hoy.slice(0, 7));
  const dedo = useRef(null);
  const [y, m] = mes.split("-").map(Number);
  const porFecha = useMemo(() => Object.fromEntries(sesiones.map((s) => [s.date, s])), [sesiones]);
  const primera = sesiones[sesiones.length - 1]?.date.slice(0, 7) || mes;
  const mover = (n) => { const x = localDateStr(new Date(y, m - 1 + n, 1, 12)).slice(0, 7); if (x >= primera && x <= hoy.slice(0, 7)) setMes(x); };
  const { filas, faltas, claves, tope, grabados } = useMemo(() => {
    const uno = `${mes}-01`, desde = lunes(uno), ultimo = localDateStr(new Date(y, m, 0, 12)), n = Math.round((new Date(`${lunes(ultimo)}T12:00:00`) - new Date(`${desde}T12:00:00`)) / 604800000) + 1;
    const semanas = Array.from({ length: n }, (_, f) => CLAVES.map((_k, d) => { const x = sumarDias(desde, f * 7 + d); return x.startsWith(mes) ? x : null; }));
    // Lo que faltó, sólo de las últimas ocho semanas (más atrás el cronograma
    // pudo ser otro) y nunca de esta semana, que todavía se puede completar.
    const f = new Set(planContraHecho({ fechas: sesiones.map((s) => s.date), cronograma, desde, semanas: n, hoy }).faltas.filter((x) => x < lunes(hoy) && x >= sumarDias(lunes(hoy), -56) && rutina[cronograma[claveDe(x)]]));
    const dias = semanas.flat().filter(Boolean);
    const k = [...new Set([...CLAVES.map((c) => cronograma?.[c]), ...dias.flatMap((d) => porFecha[d]?.dayKeys || [])].filter((d) => rutina[d] && dias.some((x) => porFecha[x]?.dayKeys.includes(d) || (f.has(x) && cronograma?.[claveDe(x)] === d))))];
    return { filas: semanas, faltas: f, claves: k, tope: Math.max(1, ...dias.map((d) => porFecha[d]?.totalSets || porFecha[d]?.items.length || 0)), grabados: grabadosDeLaSemana(k.map((d) => rutina[d].label)) };
  }, [mes, y, m, sesiones, cronograma, hoy, porFecha, rutina]);
  const info = (k) => ({ nombre: rutina[k]?.label || "Otra rutina", corto: grabados.get(rutina[k]?.label) || "Otra", color: rutina[k]?.color || "#8a8c92" });
  const veces = filas.flat().filter((d) => d && porFecha[d]).length, hayFalta = filas.flat().some((d) => faltas.has(d));
  const celda = (d, i) => {
    if (!d) return <span key={i} />;
    const s = porFecha[d], falta = faltas.has(d), n = Number(d.slice(8, 10)), ks = s ? (s.dayKeys.length ? s.dayKeys : ["otro"]) : falta ? [cronograma[claveDe(d)]] : [];
    const record = s?.items.some((x) => x.recordDelEjercicio), dias = ks.slice(0, 2).map(info);
    const dicho = `${mayus(DIAS_LARGOS[new Date(`${d}T12:00:00`).getDay()])} ${n} de ${MESES_LARGOS[m - 1]}${d === hoy ? ", hoy" : ""}${s ? `: ${ks.map((k) => info(k).nombre).join(" y ")}${record ? ", con récord" : ""}` : falta ? `: te faltó ${dias[0].nombre}` : ""}`;
    const Caja = s ? "button" : "span";
    return (
      <Caja key={i} {...(s ? { onClick: () => onAbrir(d), "aria-label": dicho } : falta || d === hoy ? { role: "img", "aria-label": dicho } : { "aria-hidden": true })} className={`mes-dia ${s ? "fue" : ""} ${falta ? "falta" : ""} ${d === hoy ? "hoy" : ""} ${d > hoy ? "futuro" : ""} ${dias.length > 1 ? "dos" : ""}`} style={dias.length ? { "--dia": dias[0].color, "--dia2": (dias[1] || dias[0]).color } : undefined}>
        {forma === "a" ? <><b>{n}{record && <Copa />}</b><span className="mes-nombres">{dias.map((x) => <em key={x.nombre} style={{ "--dia": x.color }}><i style={Array.from(x.corto).length > 7 ? { transform: `scaleX(${7 / Array.from(x.corto).length})`, margin: "0 -20px" } : undefined}>{x.corto}</i></em>)}</span></>
          : forma === "b" ? <><span className="mes-columna">{record && <Copa />}{s ? <i style={{ height: `${24 + 76 * ((s.totalSets || s.items.length) / tope)}%` }} /> : <i />}</span><b>{n}</b></>
            : <><b className="num-display">{n}</b>{record && <Copa />}</>}
      </Caja>
    );
  };
  return (
    <div className={`mes mes-${forma}`} onPointerDown={(e) => { dedo.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const [x, v] = dedo.current || []; dedo.current = null; if (x != null && Math.abs(e.clientX - x) > 60 && Math.abs(e.clientY - v) < 50) mover(e.clientX > x ? -1 : 1); }}>
      <div className="mes-cabeza">
        <p aria-live="polite">{mayus(MESES_LARGOS[m - 1])}{y !== Number(hoy.slice(0, 4)) && ` ${y}`}<span>{veces === 1 ? "1 entrenamiento" : `${veces} entrenamientos`}</span></p>
        <button onClick={() => mover(-1)} disabled={mes <= primera} aria-label="Mes anterior"><Flecha /></button>
        <button onClick={() => mover(1)} disabled={mes >= hoy.slice(0, 7)} aria-label="Mes siguiente"><Flecha der /></button>
      </div>
      <div className="mes-grilla" key={mes}>
        {LETRAS.map((l, i) => <span key={i} className="mes-letra" aria-hidden="true">{l}</span>)}
        {filas.map((f, i) => <div key={i} className="mes-semana">{f.map(celda)}</div>)}
      </div>
      {forma !== "a" && claves.length > 0 && <p className="mes-colores" aria-hidden="true">{claves.map((k) => <span key={k} style={{ "--dia": info(k).color }}>{info(k).nombre}</span>)}{hayFalta && <span className="falta">Te faltó</span>}</p>}
    </div>
  );
}
function Copa() { return <svg className="mes-copa" width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1h6v3.2a3 3 0 0 1-6 0zM3 2H1v1a2 2 0 0 0 2 2M9 2h2v1a2 2 0 0 1-2 2M6 7v2.4M3.6 11h4.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
function Flecha({ der }) { return <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d={der ? "M6 3l5 5-5 5" : "M10 3L5 8l5 5"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
