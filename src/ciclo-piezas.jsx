/* PROPUESTAS DEL CICLO (23/12, vista previa, sin publicar): en lugar de los
   cajones, otro objeto del gimnasio. Una pieza por semana, que sube con el
   ciclo; la adaptación y la descarga se leen por la forma.
     sacos: sacos de arena strongman, del mismo diámetro y cada uno más alto
       (como la línea de Rogue, de 200 a 400 lb). Adaptación: a medio llenar.
       Descarga: acostado.
     mancuernas: hexagonales de goma, paradas; más pesadas, más largas (24 a
       44 cm, tabla de Torque). Adaptación: una liviana de vinilo, redonda.
       Descarga: acostada.
     vallas: los mismos postes y la vara más alta cada semana. Adaptación: la
       mini valla. Descarga: la vara en el piso.
   Toda la fila es un solo SVG: las proporciones no cambian con el ancho. */
const ANCHO = 326, ALTO = 122, PISO = 121;
const COLORES = ["#D9D8D0", "#3E9A66", "#D9B33C", "#4A78D6", "#D2494E"];
const mezcla = (c, k, con = "#85878d") => `color-mix(in oklab, ${c} ${k}%, ${con})`;

const Tiza = ({ x, y, n, cumplida }) => {
  const pasos = Array.from({ length: Math.min(n, 7) }, (_, i) => i), ancho = (pasos.length - 1) * 3.2;
  return <g stroke={cumplida ? "color-mix(in oklab, var(--tono) 46%, #f4f3ee)" : "var(--tiza)"} strokeWidth="1.5" strokeLinecap="round" className={cumplida ? "tiza-cumplida" : ""}>
    {pasos.map((i) => <path key={i} d={`M${x - ancho / 2 + i * 3.2 - 0.4} ${y - 9}l.8 9`} />)}
  </g>;
};
const Numero = ({ x, y, n, estado, tam = 12, tinta = "#26272c" }) => (
  <text x={x} y={y} textAnchor="middle" className="pieza-numero" style={{ fontSize: tam, fill: estado === "futura" ? "var(--tiza)" : tinta }}>{n}</text>
);
const Futura = ({ d }) => <path d={d} fill="none" stroke="var(--tiza-suave)" strokeWidth="1.4" strokeDasharray="4 3" strokeLinejoin="round" />;
const Sombra = ({ x, w }) => <ellipse cx={x} cy={PISO} rx={w / 2 + 2} ry="2.6" fill="#000" opacity=".38" />;

/* ---------- Sacos ---------- */
function Saco({ x, w, h, estado, color, n, forma }) {
  const a = x - w / 2, b = x + w / 2, t = PISO - h, viva = estado === "actual";
  const tela = viva ? color : mezcla(color, 50);
  if (forma === "descarga") {
    const alto = Math.min(24, w * 0.56), y = PISO - alto, r = alto / 2, c = b - r * 0.55;
    const d = `M${a + 5} ${y + 1}Q${x} ${y - 1.5} ${c} ${y}A${r * 0.55} ${r} 0 0 1 ${c} ${PISO}Q${x} ${PISO + 0.5} ${a + 5} ${PISO}Q${a - 1} ${PISO - r} ${a + 5} ${y + 1}Z`;
    if (estado === "futura") return <Futura d={d} />;
    return <g><Sombra x={x} w={w} />
      <path d={d} fill={tela} /><path d={d} fill="url(#cp-rollo)" />
      <path d={`M${a + 11} ${y + 1}Q${a + 6} ${y + r} ${a + 11} ${PISO}`} fill="none" stroke="rgba(0,0,0,.3)" strokeWidth="1.2" />
      <ellipse cx={c} cy={y + r} rx={r * 0.55} ry={r} fill={tela} /><ellipse cx={c} cy={y + r} rx={r * 0.55} ry={r} fill="rgba(0,0,0,.2)" />
      <ellipse cx={c} cy={y + r} rx={r * 0.37} ry={r * 0.72} fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="1" />
      <path d={`M${c} ${y + r * 0.6}v${r * 0.8}`} stroke="rgba(0,0,0,.5)" strokeWidth="1.4" />
    </g>;
  }
  if (forma === "adaptacion") {
    // Medio lleno: la arena abajo, ancha; la tela vacía de arriba, caída.
    const m = PISO - h * 0.52;
    const d = `M${a + 4} ${PISO}Q${a - 2.5} ${PISO - 7} ${a} ${m + 2}Q${a + 2} ${m - 5} ${a + w * 0.2} ${m - 8}Q${a + w * 0.24} ${t + 7} ${a + w * 0.3} ${t + 2}Q${a + w * 0.6} ${t - 4} ${a + w * 0.86} ${t + 7}Q${b + 2} ${t + 14} ${b - 1} ${t + 19}Q${b - w * 0.12} ${t + 15} ${a + w * 0.76} ${m - 6}Q${b} ${m - 3} ${b} ${m + 3}Q${b + 2.5} ${PISO - 7} ${b - 4} ${PISO}Z`;
    if (estado === "futura") return <Futura d={d} />;
    return <g><Sombra x={x} w={w} />
      <path d={d} fill={tela} /><path d={d} fill="url(#cp-cil)" />
      <path d={`M${a + 3} ${m + 1}Q${x} ${m + 7} ${b - 3} ${m + 1}`} fill="none" stroke="rgba(0,0,0,.34)" strokeWidth="1.3" />
      <path d={`M${a + w * 0.36} ${t + 5}Q${a + w * 0.33} ${m - 8} ${a + w * 0.4} ${m}M${a + w * 0.54} ${t + 3}Q${a + w * 0.5} ${m - 9} ${a + w * 0.56} ${m + 1}M${a + w * 0.72} ${t + 6}Q${a + w * 0.63} ${m - 8} ${a + w * 0.68} ${m}`} fill="none" stroke="rgba(0,0,0,.26)" strokeWidth="1.3" strokeLinecap="round" />
      <path d={`M${a + 4} ${PISO - 4}Q${x} ${PISO} ${b - 4} ${PISO - 4}`} fill="none" stroke="rgba(0,0,0,.26)" strokeWidth="1" />
    </g>;
  }
  const d = `M${a + 3} ${PISO}Q${a - 1.6} ${PISO - 5} ${a - 0.4} ${PISO - 12}Q${a + 1.2} ${PISO - h * 0.5} ${a + 0.4} ${t + 8}Q${a + 0.4} ${t + 1.5} ${a + 6} ${t + 1}Q${x} ${t - 2} ${b - 6} ${t + 1}Q${b - 0.4} ${t + 1.5} ${b - 0.4} ${t + 8}Q${b - 1.2} ${PISO - h * 0.5} ${b + 0.4} ${PISO - 12}Q${b + 1.6} ${PISO - 5} ${b - 3} ${PISO}Z`;
  const ny = t + Math.max(18, h * 0.36), pw = Math.min(19, w * 0.56);
  if (estado === "futura") return <g><Futura d={d} /><Numero x={x} y={ny + 5} n={n} estado={estado} /></g>;
  return <g><Sombra x={x} w={w} />
    <path d={d} fill={tela} /><path d={d} fill="url(#cp-cil)" />
    {/* La tapa cosida, el cierre y el panzón de abajo. */}
    <path d={`M${a + 0.6} ${t + 7}Q${x} ${t + 12.5} ${b - 0.6} ${t + 7}`} fill="none" stroke="rgba(0,0,0,.36)" strokeWidth="1.4" />
    <path d={`M${a + 0.6} ${t + 8.4}Q${x} ${t + 14} ${b - 0.6} ${t + 8.4}`} fill="none" stroke="rgba(255,255,255,.22)" strokeWidth=".8" />
    <path d={`M${x - w * 0.2} ${t + 4.2}Q${x} ${t + 5.6} ${x + w * 0.2} ${t + 4.2}`} fill="none" stroke="rgba(0,0,0,.42)" strokeWidth="1.8" strokeLinecap="round" />
    <path d={`M${a + 0.4} ${PISO - 7}Q${x} ${PISO - 2} ${b - 0.4} ${PISO - 7}`} fill="none" stroke="rgba(0,0,0,.3)" strokeWidth="1.2" />
    {h > 58 && <path d={`M${a + 3} ${PISO - h * 0.34}q${w * 0.16} 3 ${w * 0.3} 1M${b - 3} ${PISO - h * 0.25}q${-w * 0.14} 3 ${-w * 0.28} 1.4`} fill="none" stroke="rgba(0,0,0,.2)" strokeWidth="1.2" strokeLinecap="round" />}
    <rect x={x - pw / 2} y={ny - 6.5} width={pw} height="15" rx="2" fill={viva ? "#f4f3ee" : "#c6c9cf"} />
    <rect x={x - pw / 2 + 1.4} y={ny - 5.1} width={pw - 2.8} height="12.2" rx="1.2" fill="none" stroke="rgba(0,0,0,.32)" strokeWidth=".7" strokeDasharray="1.8 1.3" />
    <Numero x={x} y={ny + 5.2} n={n} />
  </g>;
}

/* ---------- Mancuernas ---------- */
const cabezaHex = (a, b, y0, y1, k) => `M${a} ${y0 + k}L${a + k} ${y0}H${b - k}L${b} ${y0 + k}V${y1 - k}L${b - k} ${y1}H${a + k}L${a} ${y1 - k}Z`;
function CabezaHex({ a, b, y0, y1, k, goma }) {
  const w = b - a, p = a + w * 0.25, q = b - w * 0.25, d = cabezaHex(a, b, y0, y1, k);
  return <g><path d={d} fill={goma} />
    <path d={`M${a} ${y0 + k}L${a + k} ${y0}H${p + 1}L${p} ${y0 + k}V${y1 - k}L${p + 1} ${y1}H${a + k}L${a} ${y1 - k}Z`} fill="rgba(0,0,0,.34)" />
    <path d={`M${b} ${y0 + k}L${b - k} ${y0}H${q - 1}L${q} ${y0 + k}V${y1 - k}L${q - 1} ${y1}H${b - k}L${b} ${y1 - k}Z`} fill="rgba(0,0,0,.2)" />
    <path d={`M${p} ${y0 + k}L${p + 1} ${y0}H${q - 1}L${q} ${y0 + k}Z`} fill="rgba(255,255,255,.26)" />
    <path d={`M${p} ${y1 - k}L${p + 1} ${y1}H${q - 1}L${q} ${y1 - k}Z`} fill="rgba(0,0,0,.3)" />
    <path d={`M${p} ${y0 + k}V${y1 - k}M${q} ${y0 + k}V${y1 - k}`} stroke="rgba(255,255,255,.2)" strokeWidth=".8" />
  </g>;
}
function Mancuerna({ x, w: tope, h, estado, color, n, forma }) {
  const viva = estado === "actual", goma = viva ? color : mezcla(color, 34, "#5d6067");
  if (forma === "descarga") {
    const w = Math.min(tope + 3, 46), a = x - w / 2, b = x + w / 2, alto = Math.min(24, w * 0.56), y = PISO - alto, L = w * 0.33, k = 2.4, mx = y + alto / 2;
    const c1 = cabezaHex(a, a + L, y, PISO, k), c2 = cabezaHex(b - L, b, y, PISO, k), man = `M${a + L} ${mx - 3.6}Q${x} ${mx - 5.4} ${b - L} ${mx - 3.6}V${mx + 3.6}Q${x} ${mx + 5.4} ${a + L} ${mx + 3.6}Z`;
    if (estado === "futura") return <Futura d={c1 + c2 + man} />;
    const franjas = (p0, p1) => <g><rect x={p0 + 0.2} y={y + k} width={p1 - p0 - 0.4} height={alto * 0.22} fill="rgba(255,255,255,.2)" /><rect x={p0 + 0.2} y={y + alto * 0.74 - k / 2} width={p1 - p0 - 0.4} height={alto * 0.22} fill="rgba(0,0,0,.34)" /></g>;
    return <g><Sombra x={x} w={w} /><path d={man} fill="url(#cp-cromoh)" /><path d={c1 + c2} fill={goma} />{franjas(a, a + L)}{franjas(b - L, b)}</g>;
  }
  if (forma === "adaptacion") {
    // La liviana de vinilo: chica, de puntas redondas y mango del mismo color.
    const w = Math.min(tope * 0.6, 24), a = x - w / 2, b = x + w / 2, t = PISO - h, c = h * 0.33, r = w * 0.42, g = w * 0.2;
    const bola = (y0, y1) => `M${a + r} ${y0}H${b - r}Q${b} ${y0} ${b} ${y0 + (y1 - y0) / 2}Q${b} ${y1} ${b - r} ${y1}H${a + r}Q${a} ${y1} ${a} ${y0 + (y1 - y0) / 2}Q${a} ${y0} ${a + r} ${y0}Z`;
    const d = bola(t, t + c) + bola(PISO - c, PISO), man = `M${x - g} ${t + c - 1}H${x + g}V${PISO - c + 1}H${x - g}Z`;
    if (estado === "futura") return <Futura d={d + man} />;
    const vinilo = viva ? color : mezcla(color, 60);
    return <g><Sombra x={x} w={w} /><path d={man} fill={vinilo} /><path d={man} fill="rgba(0,0,0,.24)" /><path d={d} fill={vinilo} /><path d={d} fill="url(#cp-cil)" />
      <path d={`M${a + 5} ${t + 3}H${b - 8}M${a + 5} ${PISO - c + 3}H${b - 8}`} stroke="rgba(255,255,255,.5)" strokeWidth="1.5" strokeLinecap="round" /></g>;
  }
  const w = Math.min(tope, Math.max(24, h * 0.42)), a = x - w / 2, b = x + w / 2, t = PISO - h, c = h * 0.32, k = Math.min(4, w * 0.1), g = Math.max(3.4, w * 0.13);
  const d1 = cabezaHex(a, b, t, t + c, k), d2 = cabezaHex(a, b, PISO - c, PISO, k), my = (t + PISO) / 2;
  const man = `M${x - g} ${t + c}Q${x - g * 1.5} ${my} ${x - g} ${PISO - c}H${x + g}Q${x + g * 1.5} ${my} ${x + g} ${t + c}Z`, tam = Math.min(13, c * 0.72);
  if (estado === "futura") return <g><Futura d={d1 + d2 + man} /><Numero x={x} y={t + c / 2 + tam * 0.36} n={n} estado={estado} tam={tam} /></g>;
  return <g><Sombra x={x} w={w} />
    <path d={man} fill="url(#cp-cromo)" />
    <path d={Array.from({ length: Math.max(2, Math.floor((h - 2 * c) / 3)) }, (_, i) => `M${x - g * 1.1} ${t + c + 2.4 + i * 3}h${g * 2.2}`).join("")} stroke="rgba(0,0,0,.16)" strokeWidth=".8" />
    <CabezaHex a={a} b={b} y0={t} y1={t + c} k={k} goma={goma} /><CabezaHex a={a} b={b} y0={PISO - c} y1={PISO} k={k} goma={goma} />
    <Numero x={x} y={t + c / 2 + tam * 0.36} n={n} tam={tam} tinta={viva ? "#1b1c20" : "#eceae4"} />
  </g>;
}

/* ---------- Vallas ---------- */
const POSTE = 100;
function Valla({ x, w: tope, h, estado, color, n, forma }) {
  const w = Math.min(tope, 48), a = x - w / 2, b = x + w / 2, viva = estado === "actual", t = PISO - POSTE, tab = 14;
  const vara = viva ? color : mezcla(color, 56);
  if (forma === "adaptacion") {
    const alto = 25, d = `M${a + 1} ${PISO - 1.5}L${a + 7} ${PISO - alto}Q${a + 8} ${PISO - alto - 2} ${a + 11} ${PISO - alto - 2}H${b - 11}Q${b - 8} ${PISO - alto - 2} ${b - 7} ${PISO - alto}L${b - 1} ${PISO - 1.5}`;
    if (estado === "futura") return <Futura d={d} />;
    return <g><Sombra x={x} w={w} /><path d={d} fill="none" stroke="rgba(0,0,0,.45)" strokeWidth="6.4" strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={vara} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${a + 10} ${PISO - alto - 3.2}H${b - 10}`} stroke="rgba(255,255,255,.45)" strokeWidth="1.2" strokeLinecap="round" /></g>;
  }
  const enPiso = forma === "descarga", y = enPiso ? PISO - tab - 2 : PISO - h;
  const postes = `M${a + 2} ${PISO}V${t}H${a + 6}V${PISO}M${b - 6} ${PISO}V${t}H${b - 2}V${PISO}`, tabla = `M${a} ${y}H${b}V${y + tab}H${a}Z`;
  if (estado === "futura") return <g><Futura d={postes + tabla} />{!enPiso && <Numero x={x} y={y + 11} n={n} estado={estado} />}</g>;
  const agujeros = Array.from({ length: 9 }, (_, i) => t + 7 + i * 10);
  return <g><Sombra x={x} w={w} />
    {[a + 2, b - 6].map((p) => <g key={p}><rect x={p} y={t} width="4" height={POSTE - 2} rx="1" fill="url(#cp-cano)" /><rect x={p - 2.5} y={PISO - 3} width="9" height="3" rx="1.2" fill="#22242a" />
      {agujeros.map((q) => <circle key={q} cx={p + 2} cy={q} r=".9" fill="rgba(0,0,0,.55)" />)}</g>)}
    {h != null && <g transform={enPiso ? `rotate(-5 ${a} ${PISO})` : undefined}>
      <rect x={a} y={y + 1.6} width={w} height={tab} rx="2" fill="rgba(0,0,0,.35)" /><rect x={a} y={y} width={w} height={tab} rx="2" fill={vara} /><rect x={a} y={y} width={w} height={tab} rx="2" fill="url(#cp-tabla)" />
      {!enPiso && <><path d={`M${a + 2} ${y + tab}l4 ${-tab}M${b - 6} ${y + tab}l4 ${-tab}`} stroke="rgba(255,255,255,.5)" strokeWidth="2.2" /><Numero x={x} y={y + 11.3} n={n} tinta="#17181c" /></>}
    </g>}
  </g>;
}

const PIEZAS = { sacos: Saco, mancuernas: Mancuerna, vallas: Valla };
function Lienzo({ children, animar }) {
  return <div className="cajones-pizarra en-chapa ciclo-piezas" aria-hidden="true">
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className={animar ? "sube" : ""}>
      <defs>
        <linearGradient id="cp-cil"><stop offset="0" stopColor="#000" stopOpacity=".42" /><stop offset=".3" stopColor="#fff" stopOpacity=".2" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".46" /></linearGradient>
        <linearGradient id="cp-rollo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".1" /><stop offset=".25" stopColor="#fff" stopOpacity=".24" /><stop offset=".6" stopColor="#000" stopOpacity=".05" /><stop offset="1" stopColor="#000" stopOpacity=".5" /></linearGradient>
        <linearGradient id="cp-cromo"><stop offset="0" stopColor="#55585f" /><stop offset=".35" stopColor="#eef0f3" /><stop offset=".6" stopColor="#a4a8b0" /><stop offset="1" stopColor="#4b4e55" /></linearGradient>
        <linearGradient id="cp-cromoh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c8088" /><stop offset=".3" stopColor="#f0f2f5" /><stop offset="1" stopColor="#4b4e55" /></linearGradient>
        <linearGradient id="cp-cano"><stop offset="0" stopColor="#7d8189" /><stop offset=".4" stopColor="#d3d6db" /><stop offset="1" stopColor="#6a6d75" /></linearGradient>
        <linearGradient id="cp-tabla" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".3" /><stop offset=".3" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".24" /></linearGradient>
      </defs>
      {children}
    </svg>
  </div>;
}
export function PiezasCiclo({ objeto, semanas, trainWeeks, meta, animar }) {
  const Pieza = PIEZAS[objeto], paso = ANCHO / semanas.length, w = Math.min(objeto === "vallas" ? 46 : 42, paso - (objeto === "vallas" ? 5 : 6));
  return <Lienzo animar={animar}>{semanas.map((s, i) => {
    const forma = s.tipo === "adaptacion" || s.tipo === "descarga" ? s.tipo : "", k = trainWeeks > 1 ? Math.min(i, trainWeeks - 1) / (trainWeeks - 1) : 1, x = paso * (i + 0.5);
    const h = objeto === "vallas" ? 34 + k * 62 : forma === "adaptacion" ? 47 : 46 + k * 58;
    const alto = objeto === "vallas" ? (forma === "adaptacion" ? 30 : POSTE) : forma === "descarga" ? 25 : h;
    const color = forma === "descarga" ? "#7f95ad" : COLORES[Math.round(k * 4)];
    return <g key={s.n}><Pieza x={x} w={w} h={h} estado={s.estado} color={color} n={s.n} forma={forma} />
      {s.estado !== "futura" && s.sesiones > 0 && <Tiza x={x} y={PISO - alto - 5} n={s.sesiones} cumplida={!!meta && !forma && s.sesiones >= meta} />}</g>;
  })}</Lienzo>;
}
export function PiezasSemanas({ objeto, semanas, meta, animar }) {
  const Pieza = PIEZAS[objeto], paso = ANCHO / semanas.length, w = Math.min(objeto === "vallas" ? 46 : 42, paso - (objeto === "vallas" ? 5 : 6));
  const tope = Math.max(1, meta || 0, ...(meta ? [] : semanas.map((s) => s.sesiones))), raya = objeto === "vallas" ? POSTE - 4 : 100;
  return <Lienzo animar={animar}>
    {!!meta && <path d={`M0 ${PISO - raya}H${ANCHO}`} stroke="var(--tiza-suave)" strokeWidth="1.4" strokeDasharray="5 4" />}
    {semanas.map((s, i) => {
      const x = paso * (i + 0.5), parte = Math.min(1.08, s.sesiones / tope), h = Math.max(objeto === "vallas" ? 30 : 34, raya * parte);
      if (s.estado === "futura") return <Pieza key={i} x={x} w={w} h={objeto === "vallas" ? 30 : 34} estado="futura" n="" forma="" />;
      if (!s.sesiones) return objeto === "vallas" ? <Pieza key={i} x={x} w={w} h={null} estado="pasada" color="#9a9ca2" forma="" /> : <path key={i} d={`M${x - w / 2} ${PISO - 1}h${w}`} stroke="var(--tiza-suave)" strokeWidth="2" />;
      return <Pieza key={i} x={x} w={w} h={h} estado={s.estado} color={s.cumplida || s.estado === "actual" ? "var(--tono)" : "#9a9ca2"} n={s.sesiones} forma="" />;
    })}
  </Lienzo>;
}
export const CSS_CICLO_PIEZAS = `
.ciclo-piezas svg { display: block; width: 100%; height: auto; overflow: visible; }
.ciclo-piezas .pieza-numero { font-weight: 800; font-stretch: 78%; font-family: inherit; }
.light-mode .ciclo-piezas .tiza-cumplida { stroke: var(--tono); }
`;
