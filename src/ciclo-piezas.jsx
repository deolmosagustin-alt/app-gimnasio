/* PROPUESTAS DEL CICLO, LA FATIGA (23/12, vista previa, sin publicar). Pedido:
   "algún concepto que esté más relacionado a la fatiga". Una pieza por semana y
   siempre el mismo objeto: lo que cambia es lo cansado que está. En la
   adaptación recién arranca; en la descarga, se recupera. Sale de la semana del
   ciclo (`k`, de 0 a 1), no de una medición: por eso no hay porcentajes.
     muneco: el de facetas de la app, de frío a caliente, con la cabeza cada vez
       más caída (el mapa de calor de Fitbod). Descarga: frío y derecho.
     shaker: se vacía, como la reserva de la Body Battery de Garmin. Descarga:
       lleno otra vez.
     banda: colgada de la pared y enganchada al piso, cada semana más estirada,
       más fina y más tensa. Descarga: suelta.
   La barra que se dobla se dibujó y se descartó: en este tamaño parecía una
   lámpara.
   Sin descarga no hay fatiga que contar: el mismo objeto muestra los días que
   fuiste contra lo planeado (la raya).
   Antes se probaron, y no van: piedras de Atlas, sacos, mancuernas y vallas.
   Toda la fila es un solo SVG: las proporciones no cambian con el ancho. */
import { useId } from "react";
const ANCHO = 326, ALTO = 122, PISO = 121;
const FRIO = "#79aeb9", GRIS = "#9a9ca2";
const CALOR = ["#a3a7ad", "#c4a978", "#d99a45", "#d56f3d", "#cc4140"];
const mezcla = (c, k, con = "#85878d") => `color-mix(in oklab, ${c} ${k}%, ${con})`;
const calor = (k) => {
  const p = Math.max(0, Math.min(1, k)) * (CALOR.length - 1), i = Math.min(CALOR.length - 2, Math.floor(p));
  return `color-mix(in oklab, ${CALOR[i + 1]} ${Math.round((p - i) * 100)}%, ${CALOR[i]})`;
};
const tenido = (c, viva) => (viva ? c : mezcla(c, 68, "#6f7177"));

const Tiza = ({ x, y, n, cumplida }) => {
  const pasos = Array.from({ length: Math.min(n, 7) }, (_, i) => i), ancho = (pasos.length - 1) * 3.2;
  return <g stroke={cumplida ? "color-mix(in oklab, var(--tono) 46%, #f4f3ee)" : "var(--tiza)"} strokeWidth="1.5" strokeLinecap="round" className={cumplida ? "tiza-cumplida" : ""}>
    {pasos.map((i) => <path key={i} d={`M${x - ancho / 2 + i * 3.2 - 0.4} ${y - 9}l.8 9`} />)}
  </g>;
};
const Futura = ({ d }) => <path d={d} fill="none" stroke="var(--tiza-suave)" strokeWidth="1.4" strokeDasharray="4 3" strokeLinejoin="round" />;
const Sombra = ({ x, w }) => <ellipse cx={x} cy={PISO} rx={w / 2 + 2} ry="2.6" fill="#000" opacity=".38" />;
/* La base de goma con el número de la semana: la misma en las tres. */
const Base = ({ x, n, estado, w = 27 }) => {
  const viva = estado === "actual", t = PISO - 13, d = `M${x - w / 2 + 2} ${t}H${x + w / 2 - 2}L${x + w / 2} ${PISO}H${x - w / 2}Z`;
  return <g>{estado === "futura" ? <Futura d={d} /> : <><Sombra x={x} w={w} /><path d={d} fill={viva ? "#eceae4" : "#33363c"} /><path d={`M${x - w / 2 + 2.4} ${t + 0.7}H${x + w / 2 - 2.4}`} stroke="rgba(255,255,255,.4)" strokeWidth="1" /></>}
    {n !== "" && <text x={x} y={PISO - 2.6} textAnchor="middle" className="pieza-numero" style={{ fontSize: 11.5, fill: estado === "futura" ? "var(--tiza)" : viva ? "#1b1c20" : "#dcdad4" }}>{n}</text>}
  </g>;
};
const TOPE = PISO - 13;

/* ---------- El muñeco ---------- */
// Se calientan antes los músculos grandes; las manos y las rodillas, al final.
const ANTES = { quadriceps: .1, chest: .08, abs: .02, "front-deltoids": .05, biceps: 0, calves: -.04, obliques: -.06, neck: -.1, triceps: -.04, forearm: -.12, abductors: -.12, knees: -.22, head: -.2 };
function Muneco({ x, paso, k, estado, n, forma, parte, color, cuerpo }) {
  const id = useId(), alto = altoMuneco(paso), e = alto / 200, viva = estado === "actual", y = TOPE - alto + 1;
  const fresco = forma === "descarga", cae = parte == null && !fresco && estado !== "futura" ? k : 0;
  const tinta = (slug) => {
    if (estado === "futura") return "var(--tiza-suave)";
    if (parte != null) return `url(#${id})`;
    if (fresco) return tenido(slug === "head" || slug === "knees" ? "#93bcc5" : FRIO, viva);
    return tenido(calor(k * 1.02 + (ANTES[slug] || 0) * (0.25 + k)), viva);
  };
  const cabeza = `rotate(${cae * 16} 50 24) translate(0 ${cae * 8})`;
  return <g><Base x={x} n={n} estado={estado} />
    {viva && <><defs><radialGradient id={`${id}-luz`}><stop offset="0" stopColor={parte != null ? color : fresco ? FRIO : calor(k)} stopOpacity=".28" /><stop offset="1" stopColor={parte != null ? color : fresco ? FRIO : calor(k)} stopOpacity="0" /></radialGradient></defs>
      <ellipse cx={x} cy={y + alto * 0.42} rx={alto * 0.4} ry={alto * 0.6} fill={`url(#${id}-luz)`} /></>}
    <g transform={`translate(${x - 50 * e} ${y}) scale(${e})`} opacity={estado === "futura" ? 0.5 : 1}>
      {parte != null && <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="0"><stop offset={parte} stopColor={tenido(color, viva)} /><stop offset={parte} stopColor="#565b63" /></linearGradient></defs>}
      {Object.entries(cuerpo).flatMap(([slug, piezas]) => piezas.map((pts, i) => <polygon key={`${slug}${i}`} points={pts} fill={tinta(slug)} transform={cae && slug === "head" ? cabeza : undefined} />))}
    </g>
  </g>;
}
const altoMuneco = (paso) => Math.min(90, paso * 1.92);

/* ---------- El shaker ---------- */
function Shaker({ x, paso, k, estado, n, forma, parte, color }) {
  const w = Math.min(32, paso - 9), viva = estado === "actual", a = x - w / 2, b = x + w / 2, pie = 3.2, y0 = TOPE - 68, y1 = TOPE - 0.5, tapa = y0 - 9;
  const nivel = parte != null ? parte : forma === "descarga" ? 1 : 0.94 - k * 0.84;
  const vaso = `M${a} ${y0}H${b}L${b - pie} ${y1 - 3}Q${b - pie - 0.3} ${y1} ${b - pie - 3} ${y1}H${a + pie + 3}Q${a + pie + 0.3} ${y1} ${a + pie} ${y1 - 3}Z`;
  const cierre = `M${a - 1.6} ${y0 + 2}V${tapa + 3}Q${a - 1.6} ${tapa} ${a + 1.4} ${tapa}H${b - 1.4}Q${b + 1.6} ${tapa} ${b + 1.6} ${tapa + 3}V${y0 + 2}Z`;
  const pico = `M${a + 3} ${tapa}V${tapa - 5}Q${a + 3} ${tapa - 7} ${a + 5} ${tapa - 7}H${a + 11}Q${a + 13} ${tapa - 7} ${a + 13} ${tapa - 5}V${tapa}Z`;
  if (estado === "futura") return <g><Base x={x} n={n} estado={estado} /><Futura d={vaso + cierre + pico} /></g>;
  const yn = y1 - 2 - (y1 - y0 - 6) * Math.min(1, nivel), q = pie * (yn - y0) / (y1 - y0), la = a + 1.8 + q, lb = b - 1.8 - q;
  const liquido = tenido(parte != null ? color : forma === "descarga" ? FRIO : calor(k), viva);
  return <g><Base x={x} n={n} estado={estado} />
    <path d={vaso} fill="rgba(214,222,230,.2)" />
    <path d={`M${la} ${yn}H${lb}L${b - pie - 1.6} ${y1 - 3.4}Q${b - pie - 2} ${y1 - 1.6} ${b - pie - 4} ${y1 - 1.6}H${a + pie + 4}Q${a + pie + 2} ${y1 - 1.6} ${a + pie + 1.6} ${y1 - 3.4}Z`} fill={liquido} />
    <ellipse cx={x} cy={yn} rx={(lb - la) / 2} ry="1.8" fill={mezcla(liquido, 70, "#fff")} />
    <path d={vaso} fill="url(#cp-vaso)" /><path d={vaso} fill="none" stroke="rgba(235,240,245,.5)" strokeWidth="1" />
    <path d={[0, 1, 2, 3, 4].map((i) => `M${b - 3.6 - i * 0.55} ${y0 + 10 + i * 11}h${i % 2 ? -4 : -7}`).join("")} stroke="rgba(255,255,255,.62)" strokeWidth="1.1" />
    <path d={pico} fill={viva ? "#4a4d55" : "#34363c"} /><path d={cierre} fill={viva ? "#3a3d44" : "#2a2c31"} />
    <path d={`M${a} ${tapa + 1.6}H${b}`} stroke="rgba(255,255,255,.26)" strokeWidth="1" /><path d={`M${a + 2} ${y0}V${tapa + 4}M${a + 6} ${y0}V${tapa + 4}M${b - 6} ${y0}V${tapa + 4}M${b - 2} ${y0}V${tapa + 4}`} stroke="rgba(0,0,0,.3)" strokeWidth="1" />
  </g>;
}

/* ---------- La banda ---------- */
const CLAVO = 22;
function Banda({ x, paso, k, estado, n, forma, parte, color }) {
  const viva = estado === "actual", max = Math.min(11, paso * 0.27), abajo = TOPE - 5;
  const suelta = forma === "descarga", f = parte != null ? parte : k;
  const largo = parte != null ? 26 + Math.min(1, f) * 52 : 36 + f * 42, r = suelta ? max : max * (1 - f * 0.66), g = suelta ? 5.4 : 5.4 - f * 2.5, y1 = CLAVO + largo;
  const tinta = tenido(parte != null ? color : suelta ? FRIO : calor(f), viva);
  // Floja se abre y se tuerce; tensa, son dos líneas casi juntas.
  const flojo = suelta ? 5 : Math.max(0, 0.3 - f) * 9;
  const lazo = suelta
    ? `M${x} ${CLAVO - 2}C${x - max * 1.5} ${CLAVO + 8} ${x - max * 0.5} ${CLAVO + 24} ${x - max * 1.05} ${CLAVO + 38}C${x - max * 1.4} ${CLAVO + 53} ${x + max * 0.9} ${CLAVO + 55} ${x + max * 1.05} ${CLAVO + 39}C${x + max * 1.2} ${CLAVO + 24} ${x + max * 0.3} ${CLAVO + 14} ${x} ${CLAVO - 2}Z`
    : `M${x - 3.4} ${CLAVO}Q${x} ${CLAVO - 4} ${x + 3.4} ${CLAVO}C${x + r + flojo} ${CLAVO + largo * 0.3} ${x + r + flojo} ${CLAVO + largo * 0.7} ${x + 2.4} ${y1}Q${x} ${y1 + 2.4} ${x - 2.4} ${y1}C${x - r - flojo} ${CLAVO + largo * 0.7} ${x - r - flojo} ${CLAVO + largo * 0.3} ${x - 3.4} ${CLAVO}Z`;
  const argolla = `M${x - 4} ${TOPE}a4 4.500 0 1 1 8 0`;
  if (estado === "futura") return <g><Base x={x} n={n} estado={estado} /><Futura d={lazo} />{!suelta && <Futura d={`M${x} ${y1 + 2}V${abajo}`} />}</g>;
  const cuantos = Math.max(1, Math.round((abajo - y1 - 1) / 5));
  const eslabones = suelta ? [] : Array.from({ length: cuantos }, (_, i) => y1 + 2 + (i + 0.5) * ((abajo - y1 - 1) / cuantos));
  return <g><Base x={x} n={n} estado={estado} />
    <path d={argolla} fill="none" stroke="#a9adb5" strokeWidth="2" />
    {["#26282d", null].map((borde) => eslabones.map((y, i) => <ellipse key={`${borde}${y}`} cx={x} cy={y} rx={i % 2 ? 0.9 : 2.1} ry="3.1" fill="none" stroke={borde || (i % 2 ? "#c9ccd2" : "#9599a1")} strokeWidth={borde ? 2.8 : 1.4} />))}
    <path d={lazo} transform="translate(2 2)" fill="none" stroke="rgba(0,0,0,.34)" strokeWidth={g} strokeLinejoin="round" />
    <path d={lazo} fill="none" stroke={mezcla(tinta, 62, "#000")} strokeWidth={g + 0.8} strokeLinejoin="round" />
    <path d={lazo} fill="none" stroke={tinta} strokeWidth={g - 0.8} strokeLinejoin="round" />
    <path d={lazo} fill="none" stroke="rgba(255,255,255,.34)" strokeWidth={Math.max(0.7, g * 0.2)} strokeLinejoin="round" />
    <circle cx={x} cy={CLAVO - 1} r="5" fill="#22242a" /><circle cx={x - 0.8} cy={CLAVO - 1.8} r="3.2" fill="#8f939b" /><circle cx={x - 1.4} cy={CLAVO - 2.6} r="1.2" fill="#e6e8ec" />
  </g>;
}

const PIEZAS = { muneco: Muneco, shaker: Shaker, banda: Banda };
// Dónde van las rayitas de tiza y dónde queda la raya de lo planeado.
const ARRIBA = { muneco: (p) => TOPE - altoMuneco(p) - 3, shaker: () => TOPE - 87, banda: () => CLAVO - 9 };
const RAYA = { muneco: (p) => TOPE - altoMuneco(p) + 1, shaker: () => TOPE - 65, banda: () => CLAVO + 79 };

function Lienzo({ children, animar }) {
  return <div className="cajones-pizarra en-chapa ciclo-piezas" aria-hidden="true">
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className={animar ? "sube" : ""}>
      <defs>
        <linearGradient id="cp-vaso"><stop offset="0" stopColor="#000" stopOpacity=".3" /><stop offset=".2" stopColor="#fff" stopOpacity=".34" /><stop offset=".36" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".34" /></linearGradient>
      </defs>
      {children}
    </svg>
  </div>;
}
export function PiezasCiclo({ objeto, semanas, trainWeeks, meta, animar, cuerpo }) {
  const Pieza = PIEZAS[objeto], paso = ANCHO / semanas.length;
  return <Lienzo animar={animar}>{semanas.map((s, i) => {
    const forma = s.tipo === "adaptacion" || s.tipo === "descarga" ? s.tipo : "", x = paso * (i + 0.5);
    // Lo acumulado al terminar cada semana; la adaptación apenas suma.
    const k = forma === "adaptacion" ? 0.04 : trainWeeks > 1 ? 0.14 + 0.86 * Math.min(i, trainWeeks - 1) / (trainWeeks - 1) : 1;
    return <g key={s.n}><Pieza x={x} paso={paso} k={k} estado={s.estado} n={s.n} forma={forma} cuerpo={cuerpo} />
      {s.estado !== "futura" && s.sesiones > 0 && <Tiza x={x} y={ARRIBA[objeto](paso)} n={s.sesiones} cumplida={!!meta && !forma && s.sesiones >= meta} />}</g>;
  })}</Lienzo>;
}
export function PiezasSemanas({ objeto, semanas, meta, animar, cuerpo }) {
  const Pieza = PIEZAS[objeto], paso = ANCHO / semanas.length, y = RAYA[objeto](paso);
  const tope = Math.max(1, meta || 0, ...(meta ? [] : semanas.map((s) => s.sesiones)));
  return <Lienzo animar={animar}>
    {!!meta && <path d={`M0 ${y}H${ANCHO}`} stroke="var(--tiza-suave)" strokeWidth="1.4" strokeDasharray="5 4" />}
    {semanas.map((s, i) => <Pieza key={i} x={paso * (i + 0.5)} paso={paso} k={0} parte={Math.min(1, s.sesiones / tope)} estado={s.estado} color={s.cumplida || s.estado === "actual" ? "var(--tono)" : GRIS} n={s.estado === "futura" ? "" : s.sesiones} forma="" cuerpo={cuerpo} />)}
  </Lienzo>;
}
export const CSS_CICLO_PIEZAS = `
.ciclo-piezas svg { display: block; width: 100%; height: auto; overflow: visible; }
.ciclo-piezas .pieza-numero { font-weight: 800; font-stretch: 78%; font-family: inherit; }
.light-mode .ciclo-piezas .tiza-cumplida { stroke: var(--tono); }
`;
