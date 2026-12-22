/* PROPUESTA DEL 22/12 (rama previa-progreso; esto no va a main).
   Tres formas nuevas para el calendario del Historial y tres para Medidas,
   con un selector que sólo existe en la vista previa. La que elija el usuario
   pasa a progreso-piezas.jsx y este archivo se borra. */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { KG_TO_LBS, displayToKg, kgToDisplay, temaClaro, todayStr } from "./utils";
import { DIAS_LARGOS, MESES_LARGOS } from "./formato.js";
import { chequeosDeMedidas, estadoDelChequeo, medidaValida, parDeChequeos } from "./progreso.js";
import { Anotar, DE_FABRICA, TIPOS, VisorFoto, coma, corta, larga, signo, useAncho } from "./progreso-piezas.jsx";
import { carriles, claveDe, diasEntre, haceCuanto, loQueSigue, lunes, planContraHecho, sumarDias } from "./propuesta-historial.js";
import { EscenaEvo, Evolucion } from "./propuesta-evolucion.jsx";
import { filasDeMuestra } from "./propuesta-evolucion.js";
import { ANTERIOR_POLY_ORDER, ANTERIOR_POLY_POINTS, MUJER_ANTERIOR_POLY_POINTS, capaDeVentanas, useAndroidBack } from "./App.jsx";

/* ---------- el selector de la vista previa ---------- */
// Sólo en la vista previa de Vercel (la rama) y en desarrollo: en la app de
// todos, aunque este archivo llegara, no hay selector ni propuesta.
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
  evolucion: [["hoy", "Como hoy", "La gráfica integrada en la tarjeta."], ["a", "La línea", "La gráfica en su recuadro, sin grilla. Arrastrá el dedo y el número lo sigue."], ["b", "Por tramos", "Cada semana o mes es una barra a la altura de su promedio."]],
  historial: [["hoy", "Como hoy", "La tarjeta con el mes."], ["a", "El camino", "Tu línea contra lo que marca tu cronograma. Tocá un punto para ver ese día."], ["b", "Los carriles", "Un carril por día de tu rutina: se ve cuál quedó atrás."], ["c", "Día por día", "Deslizás la regla y abajo lees qué hiciste. Punteado, lo que faltó."]],
  medidas: [["hoy", "Como hoy", "El chequeo de ahora."], ["a", "De a un paso", "El mismo chequeo: primero cómo venís, y anotar te lleva de la mano."], ["b", "La foto", "Antes y ahora en una sola imagen."], ["c", "La silueta", "Cada medida en su lugar del cuerpo."]],
};
function Selector({ pieza, elegida, datos }) {
  return (
    <div className="pv-selector">
      <p className="pv-titulo">Vista previa: probá cada opción</p>
      <div className="pv-opciones" role="radiogroup" aria-label="Opción">
        {OPCIONES[pieza].map(([k, l]) => <button key={k} role="radio" aria-checked={elegida === k} className={elegida === k ? "activo" : ""} onClick={() => poner(pieza, k)}>{l}</button>)}
      </div>
      <p className="pv-que">{OPCIONES[pieza].find(([k]) => k === elegida)?.[2]}</p>
      <div className="pv-opciones chicas" role="radiogroup" aria-label="Con qué datos">
        {[["muchos", "Seis semanas"], ["pocos", "Recién empieza"], ...(pieza === "evolucion" ? [["anio", "Un año"], ["corporal", "Sin peso"]] : []), ["mios", "Mis datos"]].map(([k, l]) => <button key={k} role="radio" aria-checked={datos === k} className={datos === k ? "activo" : ""} onClick={() => poner(pieza === "evolucion" ? "datosEvo" : "datos", k)}>{l}</button>)}
      </div>
    </div>
  );
}

/* ---------- los datos de muestra (no se guardan en ningún lado) ---------- */
const RUTINA_MUESTRA = { push: { label: "Push", color: "#14B8A6" }, pull: { label: "Pull", color: "#3B82F6" }, legs: { label: "Piernas", color: "#F97316" } };
const CRONOGRAMA_MUESTRA = { mon: "push", tue: null, wed: "pull", thu: null, fri: "legs", sat: null, sun: null };
const EJ_MUESTRA = {
  push: [["Press banca", 77.5, 8], ["Press inclinado con mancuernas", 26, 10], ["Vuelos laterales", 10, 14], ["Tríceps en polea", 30, 12]],
  pull: [["Peso muerto", 120, 5], ["Dorsalera", 60, 10], ["Remo unilateral", 32, 10], ["Bíceps alternado", 14, 11]],
  legs: [["Sentadilla", 100, 6], ["Curl femoral", 45, 11], ["Extensión de cuádriceps", 60, 12], ["Hip thrust", 110, 9]],
};
function sesionesDeMuestra(hoy, pocas) {
  const l = lunes(hoy);
  // Semanas atrás y día de la semana: con dos faltas y un viernes que pasó al sábado.
  const fui = pocas ? [[1, 4, "legs"], [0, 0, "push"]] : [[5, 0, "push"], [5, 2, "pull"], [5, 4, "legs"], [4, 0, "push"], [4, 2, "pull"], [4, 5, "legs"], [3, 0, "push"], [3, 2, "pull"], [2, 0, "push"], [2, 2, "pull"], [2, 4, "legs"], [1, 1, "push"], [1, 2, "pull"], [0, 0, "push"], [0, 2, "pull"]];
  return fui.map(([atras, d, dk], n) => ({ date: sumarDias(l, d - atras * 7), dk, n })).filter((x) => x.date <= hoy).map(({ date, dk, n }) => {
    const items = EJ_MUESTRA[dk].flatMap(([nombre, kg, reps], e) => [0, 1, 2].map((i) => ({ exerciseId: `m_${dk}_${e}`, exerciseName: nombre, exerciseMuscle: null, dayKey: dk, setIndex: i, reps: Math.max(1, reps - (i === 2 ? 1 : 0)), kg: Math.round((kg * (0.93 + n * 0.005)) / 2.5) * 2.5, minutes: null, km: null, rpe: null, isImprovement: false, recordDelEjercicio: n > 5 && n % 4 === 1 && e === 0 && i === 0, pctOfBest: null, deload: false })));
    return { date, dayKeys: [dk], items, totalSets: items.length, totalVolume: items.reduce((t, x) => t + x.kg * x.reps, 0), durationMin: 52 + ((n * 7) % 19), completionPct: 100, missedExercises: [], improvedCount: 0, avgRpe: null };
  }).sort((a, b) => (a.date < b.date ? 1 : -1));
}
// Un maniquí dibujado con el muñeco de la app: nunca la foto de una persona.
function maniqui(ancho, x, y, fondo) {
  const pol = ANTERIOR_POLY_ORDER.flatMap(([s]) => ANTERIOR_POLY_POINTS[s] || []).map((p, i) => `<polygon points="${p}" fill="${i % 2 ? "#a39a90" : "#968d83"}"/>`).join("");
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 150 200"><rect width="150" height="200" fill="${fondo}"/><rect y="168" width="150" height="32" fill="#00000022"/><rect x="14" y="20" width="34" height="120" fill="#ffffff14"/><g transform="translate(${75 + x} ${100 + y}) scale(${ancho * 0.92} .92) translate(-50 -98)">${pol}</g></svg>`)}`;
}
const medidasDeMuestra = (hoy, pocas) => (pocas ? { weight: [{ date: sumarDias(hoy, -2), value: 78.6 }] } : {
  weight: [-37, -30, -23, -16, -9, -2].map((d, i) => ({ date: sumarDias(hoy, d), value: [78.6, 78.5, 77.9, 77.8, 77.2, 77.1][i] })),
  waist: [-37, -23, -9].map((d, i) => ({ date: sumarDias(hoy, d), value: [86.5, 85.8, 84.9][i] })),
  chest: [-37, -9].map((d, i) => ({ date: sumarDias(hoy, d), value: [101, 102.5][i] })),
  arm: [-37, -9].map((d, i) => ({ date: sumarDias(hoy, d), value: [35.5, 36][i] })),
});
const fotosDeMuestra = (hoy, pocas) => (pocas ? [] : [
  { id: "m2", date: sumarDias(hoy, -9), dataUrl: maniqui(0.97, 0, 0, "#5b6168") },
  { id: "m1", date: sumarDias(hoy, -37), dataUrl: maniqui(1, 3, 1, "#6a6259") },
]);

/* ---------- los enchufes ---------- */
export function EvolucionPropuesta({ children, filas, cardio, uLabel, marcas, nombre, onMarcar }) {
  const elegida = useAjuste("evolucion", "a"), datos = useAjuste("datosEvo", "muchos"), hoy = todayStr();
  const muestra = useMemo(() => (datos === "mios" ? null : filasDeMuestra(hoy, datos)), [datos, hoy]);
  if (!EN_VISTA_PREVIA) return children;
  return (
    <>
      <Selector pieza="evolucion" elegida={elegida} datos={datos} />
      {elegida === "hoy" ? children : <Evolucion key={datos} forma={elegida === "b" ? "tramos" : "linea"} filas={muestra || filas} cardio={muestra ? false : cardio} uLabel={muestra ? "kg" : uLabel} nombre={nombre} marcas={muestra ? (datos === "muchos" ? { [lunes(sumarDias(hoy, -17))]: "viaje" } : {}) : marcas} onMarcar={onMarcar} />}
    </>
  );
}
export function HistorialPropuesta({ children, sesiones, cronograma, rutina, unidad, onAbrir, renderCuaderno }) {
  const elegida = useAjuste("historial", "a");
  const datos = useAjuste("datos", "muchos");
  const hoy = todayStr();
  const [abierta, setAbierta] = useState(null);
  const muestra = useMemo(() => (datos === "mios" ? null : sesionesDeMuestra(hoy, datos === "pocos")), [datos, hoy]);
  if (!EN_VISTA_PREVIA) return children;
  const props = muestra ? { sesiones: muestra, cronograma: CRONOGRAMA_MUESTRA, rutina: RUTINA_MUESTRA, onAbrir: setAbierta } : { sesiones, cronograma, rutina, onAbrir };
  const Pieza = { a: ElCamino, b: LosCarriles, c: DiaPorDia }[elegida];
  return (
    <>
      <Selector pieza="historial" elegida={elegida} datos={datos} />
      {!Pieza ? children : !props.sesiones.length ? <p className="pv-vacio">Cuando termines tu primera sesión, la ves acá.</p> : <Pieza key={datos} {...props} unidad={unidad} hoy={hoy} />}
      {abierta && renderCuaderno(muestra, abierta, setAbierta)}
    </>
  );
}
export function MedidasPropuesta({ children, sexo, ...reales }) {
  const elegida = useAjuste("medidas", "a");
  const datos = useAjuste("datos", "muchos");
  if (!EN_VISTA_PREVIA) return children;
  const Pieza = { a: ChequeoPorPasos, b: LaFoto, c: LaSilueta }[elegida];
  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
      <Selector pieza="medidas" elegida={elegida} datos={datos} />
      {!Pieza ? children : datos === "mios" ? <Pieza {...reales} sexo={sexo} /> : <ConMuestra key={datos} pocas={datos === "pocos"} Pieza={Pieza} unidad={reales.unidad} />}
    </div>
  );
}
// Con los datos de muestra se puede anotar y sacar fotos: queda en memoria.
function ConMuestra({ pocas, Pieza, unidad }) {
  const hoy = todayStr();
  const [medidas, setMedidas] = useState(() => medidasDeMuestra(hoy, pocas));
  const [fotos, setFotos] = useState(() => fotosDeMuestra(hoy, pocas));
  return <Pieza unidad={unidad} measurements={medidas} photos={fotos}
    onAddMeasurement={(k, v) => setMedidas((m) => ({ ...m, [k]: [...(m[k] || []).filter((x) => x.date !== hoy), { date: hoy, value: v }] }))}
    onAddPhoto={async (file) => { const dataUrl = await new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(file); }); setFotos((f) => [{ id: `n${Date.now()}`, date: hoy, dataUrl }, ...f]); }}
    onDeleteMeasurement={(k, fecha) => setMedidas((m) => ({ ...m, [k]: m[k].filter((x) => x.date !== fecha) }))}
    onDeletePhoto={(id) => setFotos((f) => f.filter((x) => x.id !== id))} />;
}

/* ============================================================================
   EL CALENDARIO DEL HISTORIAL
   ========================================================================== */
const semana = (iso) => new Date(`${iso}T12:00:00`).getDay();
const diaLargo = (iso) => `${DIAS_LARGOS[semana(iso)]} ${Number(iso.slice(8, 10))} de ${MESES_LARGOS[Number(iso.slice(5, 7)) - 1]}`;
const LETRA = ["D", "L", "M", "M", "J", "V", "S"];
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const infoDia = (rutina, dk) => ({ label: rutina?.[dk]?.label || "Otros", color: rutina?.[dk]?.color || "#8a8c92" });
const nombresDe = (rutina, s) => (s.dayKeys.length ? s.dayKeys : ["otro"]).map((k) => infoDia(rutina, k).label).join(" y ");
const colorDe = (rutina, s) => infoDia(rutina, s.dayKeys[0]).color;
const SEMANAS = 6;

// Las seis semanas que se miran, con ‹ y › para ir a las anteriores.
function useVentana(sesiones, hoy) {
  const [atras, setAtras] = useState(0);
  const desde = sumarDias(lunes(hoy), -7 * (SEMANAS - 1) - atras * 7 * SEMANAS);
  const primera = sesiones[sesiones.length - 1].date;
  return { atras, desde, hasta: sumarDias(desde, SEMANAS * 7 - 1), hayAntes: primera < desde, mover: (n) => setAtras((x) => Math.max(0, x + n)) };
}
function Periodo({ v }) {
  return (
    <div className="ph-periodo">
      <button className="boton-redondo" disabled={!v.hayAntes} onClick={() => v.mover(1)} aria-label="Seis semanas antes"><Flecha /></button>
      <span>{corta(v.desde)} al {corta(v.hasta)}</span>
      <button className="boton-redondo" disabled={!v.atras} onClick={() => v.mover(-1)} aria-label="Seis semanas después"><Flecha der /></button>
    </div>
  );
}
function Flecha({ der }) { return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d={der ? "M6 3l5 5-5 5" : "M10 3L5 8l5 5"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>; }

// La sesión elegida: qué fue, cuánto y su hoja con un toque.
function FichaSesion({ s, rutina, unidad, onAbrir }) {
  const records = s.items.filter((x) => x.recordDelEjercicio).length;
  return (
    <button className="ph-ficha" style={{ "--dia": colorDe(rutina, s) }} onClick={() => onAbrir(s.date)}>
      <i aria-hidden="true" />
      <span className="ph-ficha-texto" aria-live="polite">
        <b>{nombresDe(rutina, s)}</b>
        <span>{mayus(diaLargo(s.date))}</span>
        <span>{resumenSesion(s, unidad)}{records > 0 && <em>{records === 1 ? "1 récord" : `${records} récords`}</em>}</span>
      </span>
      <Flecha der />
    </button>
  );
}
const resumenSesion = (s, unidad) => [s.isDeload && "Descarga", `${s.items.length} series`, s.totalVolume > 0 && `${coma(kgToDisplay(s.totalVolume, unidad), 0)} ${unidad === "lbs" ? "lb" : "kg"}`, s.durationMin && `${s.durationMin} min`].filter(Boolean).join(" · ");
const masCerca = (lista, iso) => lista.reduce((m, s) => (!m || Math.abs(diasEntre(s.date, iso)) < Math.abs(diasEntre(m.date, iso)) ? s : m), null);

// El día entero, sin abrir nada: cada ejercicio con su mejor serie.
function DiaAbierto({ s, rutina, unidad, onAbrir, conFecha }) {
  const ejercicios = useMemo(() => { const m = new Map(); (s?.items || []).forEach((it) => { const e = m.get(it.exerciseId) || { nombre: it.exerciseName, series: 0, mejor: null, record: false }; e.series++; e.record ||= it.recordDelEjercicio; if (!e.mejor || (it.minutes || it.kg || 0) > (e.mejor.minutes || e.mejor.kg || 0) || (it.kg === e.mejor.kg && it.reps > e.mejor.reps)) e.mejor = it; m.set(it.exerciseId, e); }); return [...m.values()]; }, [s]);
  const marca = (x) => (x.minutes ? `${coma(x.minutes)} min` : x.kg ? <>{x.reps} × {coma(kgToDisplay(x.kg, unidad))}<small> {unidad === "lbs" ? "lb" : "kg"}</small></> : `${x.reps} reps`);
  return (
    <div className="ph-dia" style={{ "--dia": colorDe(rutina, s) }}>
          <div className="ph-dia-cabeza"><i aria-hidden="true" /><div><b>{nombresDe(rutina, s)}</b>{conFecha && <span>{mayus(diaLargo(s.date))}</span>}<span>{resumenSesion(s, unidad)}</span></div><button className="boton-tonal" onClick={() => onAbrir(s.date)}>Ver todo</button></div>
          <ul>{ejercicios.map((e) => <li key={e.nombre}><span>{e.nombre}<small>{e.series} {e.series === 1 ? "serie" : "series"}</small></span><b className={`num-display ${e.record ? "record" : ""}`}>{marca(e.mejor)}{e.record && <span className="sr-only">, récord</span>}</b></li>)}</ul>
        </div>
  );
}

// A. EL CAMINO: dos escaleras. La gris sube un escalón cada día que marca el
// cronograma; la tuya, cada vez que fuiste. Si van juntas, venís cumpliendo.
function ElCamino({ sesiones, cronograma, rutina, unidad, hoy, onAbrir }) {
  const ref = useRef(null), w = useAncho(ref), v = useVentana(sesiones, hoy);
  const fechas = useMemo(() => sesiones.map((s) => s.date), [sesiones]);
  const r = useMemo(() => planContraHecho({ fechas, cronograma, desde: v.desde, semanas: SEMANAS, hoy }), [fechas, cronograma, v.desde, hoy]);
  const suyas = sesiones.filter((s) => s.date >= v.desde && s.date <= v.hasta && s.date <= hoy);
  const [sel, setSel] = useState(null);
  const elegida = suyas.find((s) => s.date === sel) || suyas[0];
  const sigue = v.atras ? null : loQueSigue({ fechas, cronograma, hoy });
  const conPlan = r.plan > 0;
  const H = 206, arriba = 14, abajo = 44, n = SEMANAS * 7;
  const tope = Math.max(3, r.plan, r.filas.reduce((t, f) => t + f.cuentan.length, 0));
  const x = (i) => 6 + (i / n) * (w - 12), y = (k) => H - abajo - (k / tope) * (H - arriba - abajo);
  const fin = Math.min(n, diasEntre(v.desde, hoy) + 1);
  const primera = Math.max(0, diasEntre(v.desde, fechas[fechas.length - 1]));
  const escalera = (dias) => { const set = new Set(dias); let k = 0, d = `M${x(primera)},${y(0)}`; for (let i = primera; i < fin; i++) { if (set.has(sumarDias(v.desde, i))) { k++; d += `H${x(i + 0.5)}V${y(k)}`; } } return `${d}H${x(fin)}`; };
  const planD = escalera(r.filas.flatMap((f) => f.planeados));
  const elegir = (e) => { const b = e.currentTarget.getBoundingClientRect(); const s = masCerca(suyas, sumarDias(v.desde, Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - b.left - 6) / (w - 12)) * n))))); if (s) setSel(s.date); };
  const cuentan = r.filas.flatMap((f) => f.cuentan);
  const alto = (iso) => cuentan.filter((d) => d <= iso).length;
  return (
    <div className="ph">
      <Periodo v={v} />
      <div className="ph-titular">
        {conPlan ? <><b className="num-display">{r.cumplidas}<small> de {r.plan}</small></b><span>{r.cumplidas === r.plan ? "Cumpliste todo tu cronograma" : "sesiones de tu cronograma"}</span></> : <><b className="num-display">{r.hechas}</b><span>{r.hechas === 1 ? "sesión" : "sesiones"}</span></>}
      </div>
      <div ref={ref} className="ph-camino">
        {w > 0 && (
          <svg width={w} height={H} role="img" aria-label={conPlan ? `Fuiste ${r.hechas} veces; tu cronograma marcaba ${r.plan}` : `Fuiste ${r.hechas} veces`} onPointerDown={elegir} onPointerMove={(e) => e.buttons && elegir(e)}>
            {r.filas.map((f, i) => <g key={f.lunes}>{i > 0 && <line className="ph-raya" x1={x(i * 7)} x2={x(i * 7)} y1={arriba - 6} y2={H - abajo} />}<text className="ph-eje" x={x(i * 7 + 3.5)} y={H - 5} textAnchor="middle">{corta(f.lunes)}</text>{conPlan && f.planeados.length > 0 && <text className={`ph-semana ${f.faltas.length && !f.enCurso ? "corta" : ""}`} x={x(i * 7 + 3.5)} y={H - 24} textAnchor="middle">{f.enCurso ? `van ${f.hechos.length}` : `${Math.min(f.hechos.length, f.planeados.length)}/${f.planeados.length}`}</text>}</g>)}
            {conPlan && <><path className="ph-plan-area" d={`${planD}V${y(0)}H${x(primera)}Z`} /><path className="ph-plan" d={planD} /></>}
            <path className="ph-linea" d={escalera(cuentan)} />
            {suyas.map((s) => <circle key={s.date} className={`ph-punto ${s === elegida ? "elegido" : ""}`} style={{ "--dia": colorDe(rutina, s) }} cx={x(diasEntre(v.desde, s.date) + 0.5)} cy={y(alto(s.date))} r={s === elegida ? 7 : 4.5} />)}
          </svg>
        )}
      </div>
      {conPlan && <p className="ph-leyenda"><span><i className="tuya" />Vos</span><span><i className="plan" />Tu cronograma de ahora</span></p>}
      {sigue && <p className="ph-sigue">Sigue <b>{infoDia(rutina, sigue.dayKey).label}</b>, {sigue.date === hoy ? "hoy" : DIAS_LARGOS[semana(sigue.date)]}</p>}
      {elegida ? <DiaAbierto s={elegida} rutina={rutina} unidad={unidad} onAbrir={onAbrir} conFecha /> : <p className="pv-vacio">En estas semanas no fuiste.</p>}
    </div>
  );
}

// B. LOS CARRILES: cada día de tu rutina en su renglón. Se ve qué hiciste, cada
// cuánto y cuál quedó atrás.
function LosCarriles({ sesiones, cronograma, rutina, unidad, hoy, onAbrir }) {
  const ref = useRef(null), w = useAncho(ref), v = useVentana(sesiones, hoy);
  const filas = useMemo(() => carriles({ sesiones, cronograma, hoy, desde: v.desde, hasta: v.hasta }), [sesiones, cronograma, hoy, v.desde, v.hasta]);
  const suyas = sesiones.filter((s) => s.date >= v.desde && s.date <= v.hasta && s.date <= hoy);
  const [sel, setSel] = useState(null);
  const elegida = suyas.find((s) => s.date === sel) || suyas[0];
  const x = (i) => (i / (SEMANAS * 7)) * w;
  // Sólo los días del cronograma, y sólo si ya hiciste todos alguna vez.
  const tocan = filas.filter((f) => f.toca);
  const atrasada = v.atras || tocan.some((f) => f.hace == null) ? null : [...tocan].sort((a, b) => b.hace - a.hace)[0];
  return (
    <div className="ph">
      <Periodo v={v} />
      {atrasada && tocan.length > 1 && <div className="ph-titular"><b className="ph-frase">{infoDia(rutina, atrasada.dayKey).label}</b><span>{haceCuanto(atrasada.hace)}, lo que más esperó</span></div>}
      <div className="ph-carriles">
        {filas.map((f, n) => {
          const { label, color } = infoDia(rutina, f.dayKey);
          return (
            <div key={f.dayKey} className="ph-carril" style={{ "--dia": color }}>
              <p><b>{label}</b><span>{haceCuanto(f.hace)}</span></p>
              <div ref={n === 0 ? ref : undefined} className="ph-pista" onPointerDown={(e) => { const b = e.currentTarget.getBoundingClientRect(); const s = masCerca(f.sesiones, sumarDias(v.desde, Math.floor(((e.clientX - b.left) / b.width) * SEMANAS * 7))); if (s) setSel(s.date); }}>
                {w > 0 && <svg width={w} height={44} role="img" aria-label={`${label}: ${f.sesiones.length} ${f.sesiones.length === 1 ? "sesión" : "sesiones"}, la última ${haceCuanto(f.hace)}`}>
                  {Array.from({ length: SEMANAS - 1 }, (_, i) => <line key={i} className="ph-raya" x1={x((i + 1) * 7)} x2={x((i + 1) * 7)} y1="0" y2="44" />)}
                  {f.sesiones.map((s) => <rect key={s.date} className={`ph-marca ${s === elegida ? "elegida" : ""}`} x={x(diasEntre(v.desde, s.date)) + 1.5} width={Math.max(5, w / (SEMANAS * 7) - 2)} y="7" height="30" rx="2.5" />)}
                </svg>}
              </div>
            </div>
          );
        })}
        <div className="ph-carril-eje" aria-hidden="true">{Array.from({ length: SEMANAS }, (_, i) => <span key={i}>{corta(sumarDias(v.desde, i * 7))}</span>)}</div>
      </div>
      {elegida ? <FichaSesion s={elegida} rutina={rutina} unidad={unidad} onAbrir={onAbrir} /> : <p className="pv-vacio">En estas semanas no fuiste.</p>}
    </div>
  );
}

// C. DÍA POR DÍA: una regla que se desliza con el dedo, como la de un video.
// El día que queda en el medio se lee abajo, entero, sin abrir nada.
const PASO = 44;
function DiaPorDia({ sesiones, cronograma, rutina, unidad, hoy, onAbrir }) {
  const riel = useRef(null), espera = useRef(0);
  const dias = useMemo(() => { const n = Math.min(730, Math.max(27, diasEntre(sesiones[sesiones.length - 1].date, hoy) + 7)); return Array.from({ length: n + 1 }, (_, i) => sumarDias(hoy, i - n)); }, [sesiones, hoy]);
  const porFecha = useMemo(() => Object.fromEntries(sesiones.map((s) => [s.date, s])), [sesiones]);
  const max = useMemo(() => Math.max(1, ...sesiones.map((s) => s.items.length)), [sesiones]);
  const [i, setI] = useState(() => Math.max(0, dias.indexOf(sesiones.find((s) => s.date <= hoy)?.date ?? hoy)));
  const faltas = useMemo(() => { const l = lunes(dias[0]); return new Set(planContraHecho({ fechas: sesiones.map((s) => s.date), cronograma, desde: l, semanas: Math.ceil((diasEntre(l, hoy) + 1) / 7), hoy }).faltas); }, [dias, sesiones, cronograma, hoy]);
  const ir = (n, suave = true) => { setI(n); riel.current?.scrollTo({ left: n * PASO, behavior: suave && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" }); };
  const inicial = useRef(i);
  useEffect(() => { if (riel.current) riel.current.scrollLeft = inicial.current * PASO; }, []);
  const alDeslizar = () => { cancelAnimationFrame(espera.current); espera.current = requestAnimationFrame(() => { if (riel.current) setI(Math.max(0, Math.min(dias.length - 1, Math.round(riel.current.scrollLeft / PASO)))); }); };
  const d = dias[i], s = porFecha[d];
  let antes = -1, despues = -1;
  for (let k = i - 1; k >= 0; k--) if (porFecha[dias[k]]) { antes = k; break; }
  for (let k = i + 1; k < dias.length; k++) if (porFecha[dias[k]]) { despues = k; break; }
  const tocaba = cronograma?.[claveDe(d)];
  return (
    <div className="ph">
      <div className="ph-regla-caja">
        <div className="ph-regla-fecha">
          <button className="boton-redondo" disabled={antes < 0} onClick={() => ir(antes)} aria-label="La sesión anterior"><Flecha /></button>
          <p aria-live="polite">{mayus(diaLargo(d))}<span>{d === hoy ? "Hoy" : mayus(haceCuanto(diasEntre(d, hoy)))}</span></p>
          <button className="boton-redondo" disabled={despues < 0} onClick={() => ir(despues)} aria-label="La sesión siguiente"><Flecha der /></button>
        </div>
        <div ref={riel} className="ph-regla" onScroll={alDeslizar} role="slider" tabIndex={0} aria-label="Día" aria-valuemin={0} aria-valuemax={dias.length - 1} aria-valuenow={i} aria-valuetext={`${diaLargo(d)}, ${s ? nombresDe(rutina, s) : "sin sesión"}`}
          onKeyDown={(e) => { const n = e.key === "ArrowLeft" ? i - 1 : e.key === "ArrowRight" ? i + 1 : null; if (n != null && dias[n]) { e.preventDefault(); ir(n, false); } }}>
          {dias.map((f, k) => {
            const q = porFecha[f], unoDelMes = f.endsWith("-01") || k === 0;
            return (
              <span key={f} className={`ph-tick ${k === i ? "activo" : ""} ${semana(f) === 1 ? "lunes" : ""} ${faltas.has(f) ? "falta" : ""}`} onClick={() => ir(k)} style={q ? { "--dia": colorDe(rutina, q) } : undefined}>
                {unoDelMes && <em>{MESES_LARGOS[Number(f.slice(5, 7)) - 1]}</em>}
                <i style={{ height: q ? 18 + 38 * (q.items.length / max) : undefined }} className={q ? "fue" : ""} />
                <small>{LETRA[semana(f)]}</small><b>{Number(f.slice(8, 10))}</b>
              </span>
            );
          })}
        </div>
      </div>
      {s ? (
        <DiaAbierto s={s} rutina={rutina} unidad={unidad} onAbrir={onAbrir} />
      ) : <p className="pv-vacio">{faltas.has(d) ? `Te faltó ${infoDia(rutina, tocaba).label}.` : tocaba && d === hoy ? `Hoy toca ${infoDia(rutina, tocaba).label}.` : "Sin sesión."}</p>}
    </div>
  );
}

/* ============================================================================
   MEDIDAS
   ========================================================================== */
function useMedidas({ measurements = {}, photos = [], unidad = "kg", onAddMeasurement }) {
  const libras = unidad === "lbs";
  const unidadDe = (k) => (k !== "weight" ? "cm" : libras ? "lb" : "kg");
  const enPantalla = (k, v) => Math.round(v * (k === "weight" && libras ? KG_TO_LBS : 1) * 10) / 10;
  const aGuardar = (k, v) => (k === "weight" ? displayToKg(v, unidad) : v);
  const serie = (k) => (measurements[k] || []).filter((x) => x?.date && Number.isFinite(x.value)).sort((a, b) => (a.date < b.date ? -1 : 1));
  const ultima = (k) => { const s = serie(k); return s[s.length - 1] || null; };
  const chequeos = chequeosDeMedidas(measurements, photos);
  return {
    unidadDe, enPantalla, serie, ultima, chequeos,
    fotos: [...photos].sort((a, b) => (a.date < b.date ? -1 : 1)),
    conUnidad: (k, v) => `${coma(enPantalla(k, v))} ${unidadDe(k)}`,
    anotar: (k, alGuardar) => <Anotar key={k} tipo={k} unidad={unidadDe(k)} valida={(v) => medidaValida(k, aGuardar(k, v))} inicial={enPantalla(k, ultima(k)?.value ?? DE_FABRICA[k])} onGuardar={(v) => { onAddMeasurement?.(k, aGuardar(k, v)); alGuardar?.(); }} />,
  };
}
const Privada = () => <p className="pm-privada">Tus fotos quedan en este teléfono. No se suben a ningún lado.</p>;
// La medida más cercana a una fecha (la de ese día o la última anterior).
const enFecha = (serie, iso) => serie.filter((x) => x.date <= sumarDias(iso, 6)).pop() || null;

function Fila({ m, k, a, b }) {
  const l = TIPOS.find((t) => t.k === k).l;
  const va = a && m.enPantalla(k, a.value), vb = m.enPantalla(k, b.value);
  const distinta = a && a.date !== b.date;
  return <li><span>{l}</span>{distinta ? <span className="num-display pm-antes">{coma(va)}</span> : <span />}<b className="num-display">{coma(vb)}<small> {m.unidadDe(k)}</small></b><span className="pm-cambio">{distinta ? (va === vb ? "=" : signo(vb - va)) : ""}</span><small className="pm-cuando">{distinta ? `${corta(a.date)} al ${corta(b.date)}` : corta(b.date)}</small></li>;
}

// Todo lo anotado, para corregir: cada medida y cada foto se puede borrar.
function TodoLoAnotado({ m, onDeleteMeasurement, onDeletePhoto }) {
  const [seguro, setSeguro] = useState(null), [ver, setVer] = useState(null);
  const filas = TIPOS.flatMap((t) => m.serie(t.k).map((x) => ({ ...t, ...x }))).sort((a, b) => (a.date < b.date ? 1 : -1));
  if (!filas.length && !m.fotos.length) return null;
  return (
    <details className="chequeo-historia">
      <summary>Todo lo anotado <span>{filas.length + m.fotos.length}</span></summary>
      {m.fotos.length > 0 && <div className="chequeo-lista-fotos">{m.fotos.map((f) => <button key={f.id} className="chequeo-lista-foto" onClick={() => setVer(f)} aria-label={`Ver la foto del ${larga(f.date)}`}><img src={f.dataUrl} alt="" /></button>)}</div>}
      <ul className="chequeo-editar">{filas.map((x) => { const c = `${x.k}|${x.date}`; return <li key={c}><span>{x.l} · {corta(x.date)}</span><b className="num-display">{m.conUnidad(x.k, x.value)}</b><button className={`chequeo-borrar ${seguro === c ? "seguro" : ""}`} aria-label={`${seguro === c ? "Confirmar: borrar" : "Borrar"} ${x.l} del ${larga(x.date)}`} onClick={() => { if (seguro === c) { onDeleteMeasurement?.(x.k, x.date); setSeguro(null); } else setSeguro(c); }}>{seguro === c ? "¿Borrar?" : "✕"}</button></li>; })}</ul>
      {ver && createPortal(<VisorFoto foto={ver} onCerrar={() => setVer(null)} onBorrar={() => { onDeletePhoto?.(ver.id); setVer(null); }} />, capaDeVentanas())}
    </details>
  );
}

/* LA CÁMARA CON LA FOTO ANTERIOR DE FANTASMA: para pararte igual que la vez
   pasada. Todo pasa en el teléfono; la foto se guarda como siempre. */
function Camara({ fantasma, onFoto, onClose }) {
  useAndroidBack(onClose);
  const video = useRef(null), corriente = useRef(null);
  const [lado, setLado] = useState("user");
  const [estado, setEstado] = useState("abriendo");
  const [opacidad, setOpacidad] = useState(fantasma ? 40 : 0);
  const [cuenta, setCuenta] = useState(0);
  useEffect(() => {
    let vivo = true;
    const parar = () => { corriente.current?.getTracks().forEach((t) => t.stop()); corriente.current = null; };
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("sin cámara");
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: lado, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
        if (!vivo) { s.getTracks().forEach((t) => t.stop()); return; }
        corriente.current = s; video.current.srcObject = s; await video.current.play(); if (vivo) setEstado("lista");
      } catch { if (vivo) setEstado("error"); }
    })();
    return () => { vivo = false; parar(); };
  }, [lado]);
  const guardar = async (file) => { setEstado("guardando"); try { await onFoto(file); onClose(); } catch { setEstado("nose"); } };
  const sacar = () => {
    const v = video.current; if (!v?.videoWidth) return;
    // El mismo recorte de 3 × 4 que se ve, espejado si es la de adelante.
    const c = document.createElement("canvas"); c.width = 900; c.height = 1200; const g = c.getContext("2d");
    const e = Math.max(900 / v.videoWidth, 1200 / v.videoHeight);
    if (lado === "user") { g.translate(900, 0); g.scale(-1, 1); }
    g.drawImage(v, (900 - v.videoWidth * e) / 2, (1200 - v.videoHeight * e) / 2, v.videoWidth * e, v.videoHeight * e);
    c.toBlob((b) => (b ? guardar(new File([b], "foto.jpg", { type: "image/jpeg" })) : setEstado("nose")), "image/jpeg", 0.9);
  };
  const disparar = useRef(sacar);
  useEffect(() => { disparar.current = sacar; });
  useEffect(() => { if (!cuenta) return undefined; const t = setTimeout(() => { if (cuenta === 1) disparar.current(); setCuenta(cuenta - 1); }, 1000); return () => clearTimeout(t); }, [cuenta]);
  const cambiarLado = () => { setCuenta(0); setEstado("abriendo"); setLado((l) => (l === "user" ? "environment" : "user")); };
  return createPortal(
    <div className="pm-camara" role="dialog" aria-modal="true" aria-label="Sacar la foto" onClick={(e) => e.stopPropagation()}>
      <div className="pm-camara-arriba"><button onClick={onClose} aria-label="Cerrar">✕</button><span>{fantasma ? `Encimate con la del ${corta(fantasma.date)}` : "Tu primera foto: de frente, cuerpo entero"}</span></div>
      <div className="pm-visor">
        <video ref={video} playsInline muted className={lado === "user" ? "espejo" : ""} />
        {fantasma && <img src={fantasma.dataUrl} alt="" style={{ opacity: opacidad / 100 }} />}
        {estado === "error" && <p>No se pudo abrir la cámara. Elegí una foto de la galería.</p>}
        {estado === "nose" && <p>No se pudo guardar la foto. Probá de nuevo.</p>}
        {cuenta > 0 && <b className="num-display" aria-live="assertive">{cuenta}</b>}
      </div>
      {fantasma && <label className="pm-opacidad"><span>Foto anterior</span><input type="range" min="0" max="80" value={opacidad} onChange={(e) => setOpacidad(Number(e.target.value))} /></label>}
      <div className="pm-camara-abajo">
        <label className="pm-galeria">Galería<input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && guardar(e.target.files[0])} /></label>
        <button className="pm-disparo" disabled={!["lista", "nose"].includes(estado)} onClick={() => setCuenta(cuenta ? 0 : 5)} aria-label={cuenta ? "Frenar la cuenta" : "Sacar la foto en 5 segundos"}><span>{cuenta ? "✕" : "5 s"}</span></button>
        <button className="pm-girar" onClick={cambiarLado}>Dar vuelta</button>
      </div>
    </div>, capaDeVentanas());
}

// El antes y el ahora en una sola imagen: la línea se corre con el dedo.
function Comparador({ a, b }) {
  const [p, setP] = useState(50);
  return (
    <div className="pm-comparador" style={{ "--p": `${p}%` }}>
      <img src={b.dataUrl} alt={`Tu foto del ${larga(b.date)}`} />
      <img src={a.dataUrl} alt={`Tu foto del ${larga(a.date)}`} className="antes" />
      <i aria-hidden="true" />
      <span className="izq">{corta(a.date)}</span><span className="der">{corta(b.date)}</span>
      <input type="range" min="0" max="100" value={p} onChange={(e) => setP(Number(e.target.value))} aria-label="Correr entre el antes y el ahora" />
    </div>
  );
}

// A. DE A UN PASO: el chequeo elegido el 21/12, dado vuelta. Arriba, cómo
// venís, con la misma escena que Evolución: una medida grande con su línea y
// las demás para elegir. Anotar es una ventana que pide una cosa por vez.
function ChequeoPorPasos(props) {
  const m = useMedidas(props);
  const { proximo, faltan } = estadoDelChequeo(m.chequeos, todayStr());
  const [abierto, setAbierto] = useState(false), [sel, setSel] = useState(null);
  const con = TIPOS.filter((t) => m.serie(t.k).length), t = con.find((x) => x.k === sel) || con[0];
  const n = m.chequeos.length, toca = !n || faltan === 0;
  const fotos = parDeChequeos(m.fotos, m.chequeos), sola = m.fotos[m.fotos.length - 1];
  return (
    <section className="tarjeta-tonal p-4 pm" aria-label="Medidas">
      <div className="pm-cabeza"><p>{!n ? "Tu primer chequeo" : toca ? "Te toca el chequeo" : "Medidas"}<span>{toca ? "Peso, cintura y una foto" : `Próximo chequeo: ${larga(proximo)}`}</span></p><button className={toca ? "boton-pildora" : "boton-tonal"} onClick={() => setAbierto(true)}>{toca ? "Empezar" : "Anotar"}</button></div>
      {t && <EscenaEvo key={t.k} puntos={m.serie(t.k).map((x) => ({ fecha: x.date, v: m.enPantalla(t.k, x.value) }))} unidad={m.unidadDe(t.k)} nombre={t.l} titulo={t.l} alto={150} />}
      {con.length > 1 && <div className="pm-elegir" role="tablist" aria-label="Qué medida">{con.map((x) => <button key={x.k} role="tab" aria-selected={x === t} onClick={() => setSel(x.k)}><span>{x.l}</span><b className="num-display">{coma(m.enPantalla(x.k, m.ultima(x.k).value))}</b></button>)}</div>}
      {fotos ? <Comparador key={`${fotos.a.id}${fotos.b.id}`} a={fotos.a} b={fotos.b} /> : sola && <div className="pm-comparador sola"><img src={sola.dataUrl} alt={`Tu foto del ${larga(sola.date)}`} /><span className="izq">{corta(sola.date)}</span></div>}
      {m.fotos.length > 0 && <Privada />}
      <TodoLoAnotado m={m} {...props} />
      {abierto && <PasoAPaso m={m} onAddPhoto={props.onAddPhoto} onClose={() => setAbierto(false)} />}
    </section>
  );
}
function PasoAPaso({ m, onAddPhoto, onClose }) {
  useAndroidBack(onClose);
  const [paso, setPaso] = useState(0);
  const [camara, setCamara] = useState(false);
  const fantasma = m.fotos[m.fotos.length - 1];
  const k = ["weight", "waist"][paso];
  const u = k && m.ultima(k);
  return createPortal(
    <div className={`pm-fondo ${temaClaro() ? "light-mode" : ""}`} onClick={onClose}>
      <div className="pm-pasos" role="dialog" aria-modal="true" aria-label="Chequeo" onClick={(e) => e.stopPropagation()}>
        <div className="pm-pasos-arriba"><div role="img" aria-label={`Paso ${paso + 1} de 3`}>{[0, 1, 2].map((i) => <i key={i} className={i <= paso ? "lleno" : ""} />)}</div><button onClick={onClose} aria-label="Cerrar">✕</button></div>
        {k ? <><p className="pm-pregunta">{paso === 0 ? "¿Cuánto pesás hoy?" : "¿Cuánto mide tu cintura?"}</p><p className="pm-ayuda">{u ? `La vez pasada, ${m.conUnidad(k, u.value)}` : paso === 0 ? "A la mañana, antes de desayunar" : "A la altura del ombligo, sin meter panza"}</p>{m.anotar(k, () => setPaso(paso + 1))}<button className="enlace-suave" onClick={() => setPaso(paso + 1)}>Saltear</button></>
          : <><p className="pm-pregunta">Y una foto de frente</p><p className="pm-ayuda">Queda en este teléfono. No se sube a ningún lado.</p>{fantasma && <img className="pm-guia" src={fantasma.dataUrl} alt={`Tu foto del ${larga(fantasma.date)}`} />}<button className="boton-pildora" onClick={() => setCamara(true)}>Abrir la cámara</button><button className="enlace-suave" onClick={onClose}>Terminar sin foto</button></>}
      </div>
      {camara && <Camara fantasma={fantasma} onFoto={async (f) => { await onAddPhoto(f); onClose(); }} onClose={() => setCamara(false)} />}
    </div>, capaDeVentanas());
}

// B. LA FOTO: lo primero que se ve sos vos, antes y ahora.
function LaFoto(props) {
  const m = useMedidas(props);
  const [camara, setCamara] = useState(false), [anotando, setAnotando] = useState(null), [ver, setVer] = useState(null), [contra, setContra] = useState(null);
  const { fotos } = m, b = fotos[fotos.length - 1], a = fotos.length > 1 ? fotos.find((f) => f.id === contra && f !== b) || fotos[0] : null;
  const filas = TIPOS.map((t) => { const s = m.serie(t.k); const u = s[s.length - 1]; return u && { k: t.k, b: u, a: a ? enFecha(s, a.date) : s[0] }; }).filter(Boolean);
  return (
    <section className="tarjeta-tonal p-4 pm" aria-label="Medidas">
      {a ? <Comparador key={`${a.id}${b.id}`} a={a} b={b} /> : b ? <div className="pm-comparador sola"><img src={b.dataUrl} alt={`Tu foto del ${larga(b.date)}`} /><span className="izq">{corta(b.date)}</span></div> : (
        <button className="pm-primera" onClick={() => setCamara(true)}><Maniqui /><b>Sacá tu primera foto</b><span>La próxima se compara con ésta</span></button>
      )}
      {fotos.length > 0 && <div className="pm-tira">{fotos.map((f) => <button key={f.id} className={f === a || (f === b && !a) ? "activo" : ""} onClick={() => (f === b ? setVer(f) : setContra(f.id))} aria-label={f === b ? `Ver la foto del ${larga(f.date)}` : `Comparar con la del ${larga(f.date)}`}><img src={f.dataUrl} alt="" /><span>{corta(f.date)}</span></button>)}<button className="nueva" onClick={() => setCamara(true)} aria-label="Sacar una foto"><b>+</b><span>Hoy</span></button></div>}
      <Privada />
      {filas.length > 0 && <ul className="pm-tabla">{filas.map((f) => <Fila key={f.k} m={m} {...f} />)}</ul>}
      <div className="pm-chips" role="group" aria-label="Anotar"><span>Anotar</span>{TIPOS.map((t) => <button key={t.k} aria-expanded={anotando === t.k} className={anotando === t.k ? "activo" : ""} onClick={() => setAnotando(anotando === t.k ? null : t.k)}>{t.l}</button>)}</div>
      {anotando && m.anotar(anotando, () => setAnotando(null))}
      <TodoLoAnotado m={m} {...props} />
      {camara && <Camara fantasma={b} onFoto={props.onAddPhoto} onClose={() => setCamara(false)} />}
      {ver && createPortal(<VisorFoto foto={ver} onCerrar={() => setVer(null)} onBorrar={() => { props.onDeletePhoto?.(ver.id); setVer(null); }} />, capaDeVentanas())}
    </section>
  );
}
function Maniqui({ mujer = false }) {
  const pts = mujer ? MUJER_ANTERIOR_POLY_POINTS : ANTERIOR_POLY_POINTS;
  return <svg viewBox="0 0 100 200" aria-hidden="true" className="pm-maniqui">{ANTERIOR_POLY_ORDER.flatMap(([s]) => (pts[s] || []).map((p, i) => <polygon key={`${s}${i}`} points={p} />))}</svg>;
}

// C. LA SILUETA: cada medida en su lugar, como las toma el profe.
// [medida, alto de la cinta, desde, hasta, lado del cartel, alto del cartel]
const LUGARES = [["chest", 47, 28, 72, "der", 30], ["arm", 58, 15, 30, "izq", 30], ["waist", 82, 32, 68, "der", 126], ["leg", 116, 28, 48, "izq", 126]];
function LaSilueta(props) {
  const m = useMedidas(props);
  const [sel, setSel] = useState("weight"), [anotando, setAnotando] = useState(false), [camara, setCamara] = useState(false);
  const elegir = (k) => { setAnotando(k === sel ? !anotando : false); setSel(k); };
  const cartel = (k) => { const s = m.serie(k), u = s[s.length - 1]; const c = s.length > 1 ? Math.round((m.enPantalla(k, u.value) - m.enPantalla(k, s[0].value)) * 10) / 10 : null; return <><small>{TIPOS.find((t) => t.k === k).l}</small>{u ? <b className="num-display">{coma(m.enPantalla(k, u.value))}<i> {m.unidadDe(k)}</i></b> : <b className="vacia">Anotar</b>}{c != null && <em>{c === 0 ? "=" : signo(c)}</em>}</>; };
  const abrir = (k) => { elegir(k); if (!m.ultima(k)) setAnotando(true); };
  const serie = m.serie(sel), foto = m.fotos[m.fotos.length - 1];
  return (
    <section className="tarjeta-tonal p-4 pm" aria-label="Medidas">
      <div className="pm-silueta">
        <Maniqui mujer={props.sexo === "F"} />
        <svg viewBox="0 0 100 200" className="pm-cintas" aria-hidden="true">{LUGARES.map(([k, y, x1, x2, l, yc]) => <g key={k} className={`${sel === k ? "activa" : ""} ${m.ultima(k) ? "" : "vacia"}`}><path className="cinta" d={`M${x1},${y}Q${(x1 + x2) / 2},${y + 4} ${x2},${y}`} /><path className="guia" d={l === "der" ? `M${x2},${y}L96,${yc}H102` : `M${x1},${y}L4,${yc}H-2`} /></g>)}</svg>
        {LUGARES.map(([k, , , , l, yc]) => <button key={k} className={`pm-cartel ${l} ${sel === k ? "activo" : ""}`} style={{ top: `${yc / 2}%` }} aria-pressed={sel === k} onClick={() => abrir(k)}>{cartel(k)}</button>)}
      </div>
      <button className={`pm-cartel pm-balanza ${sel === "weight" ? "activo" : ""}`} aria-pressed={sel === "weight"} onClick={() => abrir("weight")}>{cartel("weight")}</button>
      <div className="pm-detalle">
        <p><b>{TIPOS.find((t) => t.k === sel).l}</b>{serie.length > 1 && <span>{corta(serie[0].date)} al {corta(serie[serie.length - 1].date)}</span>}{serie.length === 1 && <span>{larga(serie[0].date)}</span>}<button className="boton-tonal" onClick={() => setAnotando(!anotando)}>{anotando ? "Cerrar" : "Anotar"}</button></p>
        {anotando ? m.anotar(sel, () => setAnotando(false)) : serie.length > 1 && <Lineita m={m} k={sel} serie={serie} />}
      </div>
      <div className="pm-foto-fila">{foto && <img src={foto.dataUrl} alt={`Tu foto del ${larga(foto.date)}`} />}<Privada /><button className="boton-tonal" onClick={() => setCamara(true)}>Foto</button></div>
      <TodoLoAnotado m={m} {...props} />
      {camara && <Camara fantasma={foto} onFoto={props.onAddPhoto} onClose={() => setCamara(false)} />}
    </section>
  );
}
// La serie de una medida, en el tiempo, con el primer valor y el último.
function Lineita({ m, k, serie }) {
  const ref = useRef(null), w = useAncho(ref), H = 74;
  const v = serie.map((x) => m.enPantalla(k, x.value)), lo = Math.min(...v), hi = Math.max(...v), total = Math.max(1, diasEntre(serie[0].date, serie[serie.length - 1].date));
  const p = serie.map((s, i) => [28 + (diasEntre(serie[0].date, s.date) / total) * (w - 56), 26 + (1 - (v[i] - lo) / (hi - lo || 1)) * 34]);
  return <div ref={ref}>{w > 0 && <svg width={w} height={H} role="img" aria-label={`De ${coma(v[0])} a ${coma(v[v.length - 1])}`}><polyline className="pm-linea" points={p.map((q) => q.join()).join(" ")} />{p.map((q, i) => <circle key={i} className={i === p.length - 1 ? "ultimo" : ""} cx={q[0]} cy={q[1]} r={i === p.length - 1 ? 5 : 3} />)}{[0, p.length - 1].map((i) => <text key={i} x={p[i][0]} y={p[i][1] - 10} textAnchor="middle">{coma(v[i])}</text>)}</svg>}</div>;
}
