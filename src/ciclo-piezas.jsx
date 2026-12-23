/* PROPUESTAS DEL CICLO (23/12, vista previa, sin publicar): en lugar de los
   cajones, otro objeto del gimnasio. Una pieza por semana, que sube con el
   ciclo; la adaptación y la descarga se leen por la forma.
     sacos: sacos de arena strongman, del mismo diámetro y cada uno más alto
       (como la línea de Rogue, de 200 a 400 lb). Adaptación: a medio llenar.
       Descarga: acostado.
     mancuernas: hexagonales de goma, paradas; más pesadas, más largas (24 a
       44 cm, tabla de Torque). Adaptación: una liviana de vinilo, redonda.
       Descarga: acostada.
     piedras: la serie de Atlas, cada piedra más grande sobre un pedestal más
       alto. Adaptación: una pelota medicinal en un pedestal bajo. Descarga: la
       piedra, abajo, en el piso.
   Las vallas de salto se dibujaron y se descartaron: puros caños finos.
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
    const L = w + 3, l = x - L / 2, q = x + L / 2, alto = Math.min(23, w * 0.54), y = PISO - alto;
    const d = `M${l + 5} ${PISO}Q${l - 1} ${PISO - 1} ${l} ${PISO - alto * 0.42}Q${l + 0.5} ${y + 3} ${l + 8} ${y + 1.5}Q${x - 3} ${y + 2.6} ${x + 3} ${y + 1.4}Q${q - 8} ${y - 1} ${q - 3} ${y + 4}Q${q + 1.5} ${PISO - alto * 0.4} ${q - 1} ${PISO - 2}Q${q - 3} ${PISO} ${q - 6} ${PISO}Z`;
    if (estado === "futura") return <Futura d={d} />;
    return <g><Sombra x={x} w={L} />
      <path d={d} fill={tela} /><path d={d} fill="url(#cp-rollo)" />
      <path d={`M${q - 9} ${y + 1}q-4 ${alto / 2} 0 ${alto - 1.4}`} fill="none" stroke="rgba(0,0,0,.42)" strokeWidth="1.3" />
      <path d={`M${q - 11} ${y + 1.4}q-4 ${alto / 2} 0 ${alto - 2}`} fill="none" stroke="rgba(255,255,255,.4)" strokeWidth=".8" strokeDasharray="2 1.6" />
      <path d={`M${q - 9.500} ${y + alto * 0.36}q3 1 5.500 0M${q - 10} ${y + alto * 0.64}q3 1.200 6 .4M${l + 3} ${y + alto * 0.5}q4 2 7 1M${l + 5} ${PISO - 4}q5 -.4 8 -2`} fill="none" stroke="rgba(0,0,0,.26)" strokeWidth="1.2" strokeLinecap="round" />
      <path d={`M${x - 9} ${y + 1.6}q6 -6 12 0`} fill="none" stroke="#1b1c20" strokeWidth="2.4" strokeLinecap="round" />
    </g>;
  }
  if (forma === "adaptacion") {
    // Medio lleno: la arena abajo, ancha; la tela vacía de arriba, caída.
    const m = PISO - h * 0.52;
    const d = `M${a + 4} ${PISO}Q${a - 2.5} ${PISO - 7} ${a} ${m + 2}Q${a + 2} ${m - 5} ${a + w * 0.2} ${m - 8}Q${a + w * 0.24} ${t + 7} ${a + w * 0.3} ${t + 2}Q${a + w * 0.6} ${t - 4} ${a + w * 0.86} ${t + 7}Q${b + 2} ${t + 14} ${b - 1} ${t + 19}Q${b - w * 0.12} ${t + 15} ${a + w * 0.76} ${m - 6}Q${b} ${m - 3} ${b} ${m + 3}Q${b + 2.5} ${PISO - 7} ${b - 4} ${PISO}Z`;
    if (estado === "futura") return <Futura d={d} />;
    return <g><Sombra x={x} w={w} />
      <path d={d} fill={tela} /><path d={d} fill="url(#cp-tela)" />
      <path d={`M${a + 3} ${m + 1}Q${x} ${m + 7} ${b - 3} ${m + 1}`} fill="none" stroke="rgba(0,0,0,.34)" strokeWidth="1.3" />
      <path d={`M${a + w * 0.36} ${t + 5}Q${a + w * 0.33} ${m - 8} ${a + w * 0.4} ${m}M${a + w * 0.54} ${t + 3}Q${a + w * 0.5} ${m - 9} ${a + w * 0.56} ${m + 1}M${a + w * 0.72} ${t + 6}Q${a + w * 0.63} ${m - 8} ${a + w * 0.68} ${m}`} fill="none" stroke="rgba(0,0,0,.26)" strokeWidth="1.3" strokeLinecap="round" />
      <path d={`M${a + 4} ${PISO - 4}Q${x} ${PISO} ${b - 4} ${PISO - 4}`} fill="none" stroke="rgba(0,0,0,.26)" strokeWidth="1" />
    </g>;
  }
  // Lleno: hombros redondos, la panza abajo y la tapa cosida que se hunde un poco.
  const m = PISO - h * 0.5;
  const d = `M${a + 6} ${PISO}Q${a - 1.5} ${PISO - 1} ${a - 1.4} ${PISO - 11}Q${a - 1} ${PISO - h * 0.3} ${a + 1.6} ${m}Q${a + 0.2} ${t + 15} ${a + 1.6} ${t + 9}Q${a + 3} ${t + 1.5} ${a + 11} ${t + 0.6}Q${x - 2} ${t + 1.6} ${x + 3} ${t + 0.2}Q${b - 4} ${t - 0.6} ${b - 1.6} ${t + 8}Q${b} ${t + 16} ${b - 1.2} ${m + 2}Q${b + 1.2} ${PISO - h * 0.28} ${b + 1.4} ${PISO - 11}Q${b + 1.4} ${PISO - 1} ${b - 6} ${PISO}Z`;
  const costura = t + 10.5, ny = t + Math.max(23, h * 0.42), pw = Math.min(19, w * 0.56);
  if (estado === "futura") return <g><Futura d={d} /><Numero x={x} y={ny + 5} n={n} estado={estado} /></g>;
  return <g><Sombra x={x} w={w} />
    <path d={d} fill={tela} /><path d={d} fill="url(#cp-tela)" />
    <path d={`M${a + 1.6} ${costura - 1}Q${x} ${costura + 6} ${b - 1.6} ${costura - 1}`} fill="none" stroke="rgba(0,0,0,.4)" strokeWidth="1.3" />
    <path d={`M${a + 2} ${costura + 1.2}Q${x} ${costura + 8.4} ${b - 2} ${costura + 1.2}`} fill="none" stroke="rgba(255,255,255,.4)" strokeWidth=".8" strokeDasharray="2 1.6" />
    {/* La tela fruncida contra la costura, arriba y abajo. */}
    <path d={`M${x - w * 0.27} ${costura + 0.6}q1.6 -3.4 .4 -7M${x - w * 0.09} ${costura + 2.2}q1 -4 -.6 -7.6M${x + w * 0.11} ${costura + 2.2}q-.8 -4 .8 -7.4M${x + w * 0.29} ${costura + 0.4}q-1.4 -3 -.2 -6`} fill="none" stroke="rgba(0,0,0,.25)" strokeWidth="1.1" strokeLinecap="round" />
    <path d={`M${a + 1} ${PISO - 13}q${w * 0.1} 5 ${w * 0.26} 6M${b - 1} ${PISO - 14}q${-w * 0.1} 6 ${-w * 0.3} 7.4`} fill="none" stroke="rgba(0,0,0,.24)" strokeWidth="1.3" strokeLinecap="round" />
    {h > 66 && <path d={`M${a + 2.6} ${m + 7}q${w * 0.14} 1.4 ${w * 0.24} 5M${b - 2} ${m + 3}q${-w * 0.12} 1.4 ${-w * 0.2} 5`} fill="none" stroke="rgba(0,0,0,.2)" strokeWidth="1.2" strokeLinecap="round" />}
    <rect x={x - pw / 2} y={ny - 6.5} width={pw} height="15" rx="1.6" fill={viva ? "#f4f3ee" : "#c6c9cf"} />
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

/* ---------- Piedras de Atlas ---------- */
const bola = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
function Piedra({ x, y, r, opaca }) {
  const poros = [[-.45, -.2, .07], [.1, -.55, .05], [.38, .1, .08], [-.12, .3, .06], [.05, -.08, .045], [-.55, .28, .05], [.5, -.35, .05], [.2, .58, .06]];
  return <g><path d={bola(x, y, r)} fill={opaca ? "#85868a" : "#b4b3ae"} /><path d={bola(x, y, r)} fill="url(#cp-bola)" />
    {poros.map(([u, v, k]) => <circle key={u} cx={x + u * r} cy={y + v * r} r={k * r} fill="rgba(0,0,0,.24)" />)}</g>;
}
function Pedestal({ x, w: tope, h, estado, color, n, forma }) {
  const w = Math.min(tope, 40), viva = estado === "actual", chapa = viva ? color : mezcla(color, 50);
  // La piedra crece con la semana, como en la serie de Atlas; el pedestal, también.
  const r = forma === "descarga" ? Math.min(13.5, w * 0.36) : forma === "adaptacion" ? Math.min(10.5, w * 0.3) : Math.min(w * 0.44, 9 + h * 0.085);
  if (forma === "descarga") {
    if (estado === "futura") return <Futura d={bola(x, PISO - r, r)} />;
    return <g><Sombra x={x} w={r * 1.7} /><Piedra x={x} y={PISO - r} r={r} opaca={!viva} /></g>;
  }
  const ped = Math.max(9, h - r * 1.86), t = PISO - ped, a = x - w / 2, b = x + w / 2, cy = t - r * 0.88;
  const caja = `M${a} ${t}H${b}V${t + 5}H${b - 2.5}V${PISO}H${a + 2.5}V${t + 5}H${a}Z`, ny = t + 5 + (ped - 5) / 2 + 4.6, cabe = ped > 19;
  if (estado === "futura") return <g><Futura d={caja + bola(x, cy, r)} />{cabe && <Numero x={x} y={ny} n={n} estado={estado} />}</g>;
  return <g><Sombra x={x} w={w} />
    <rect x={a + 2.5} y={t + 3} width={w - 5} height={ped - 3} fill={chapa} /><rect x={a + 2.5} y={t + 3} width={w - 5} height={ped - 3} fill="url(#cp-cil)" opacity=".7" />
    <rect x={a + 2.5} y={t + 5} width={w - 5} height="2.6" fill="rgba(0,0,0,.32)" />
    <rect x={a} y={t} width={w} height="5" rx="1.2" fill="#24262b" /><path d={`M${a + 1} ${t + 0.8}H${b - 1}`} stroke="rgba(255,255,255,.35)" strokeWidth="1" />
    <ellipse cx={x} cy={t + 0.4} rx={r * 0.62} ry="1.5" fill="rgba(0,0,0,.6)" />
    {forma === "adaptacion"
      ? <g><path d={bola(x, cy, r)} fill={viva ? "#3a3d44" : "#34363c"} />
          <path d={`M${x - r * 0.97} ${cy - r * 0.2}Q${x} ${cy + r * 0.24} ${x + r * 0.97} ${cy - r * 0.2}V${cy + r * 0.24}Q${x} ${cy + r * 0.72} ${x - r * 0.97} ${cy + r * 0.24}Z`} fill={viva ? "#ecebe4" : "#aeb0b5"} />
          <path d={bola(x, cy, r)} fill="url(#cp-bola)" /></g>
      : <Piedra x={x} y={cy} r={r} opaca={!viva} />}
    {cabe && !forma && <Numero x={x} y={ny} n={n} tinta={["#D9D8D0", "#D9B33C", "#9a9ca2"].includes(color) ? "#1b1c20" : "#fff"} />}
  </g>;
}

const PIEZAS = { sacos: Saco, mancuernas: Mancuerna, piedras: Pedestal };
function Lienzo({ children, animar }) {
  return <div className="cajones-pizarra en-chapa ciclo-piezas" aria-hidden="true">
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className={animar ? "sube" : ""}>
      <defs>
        <linearGradient id="cp-cil"><stop offset="0" stopColor="#000" stopOpacity=".42" /><stop offset=".3" stopColor="#fff" stopOpacity=".2" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".46" /></linearGradient>
        <linearGradient id="cp-tela"><stop offset="0" stopColor="#000" stopOpacity=".34" /><stop offset=".34" stopColor="#fff" stopOpacity=".1" /><stop offset=".62" stopColor="#000" stopOpacity=".05" /><stop offset="1" stopColor="#000" stopOpacity=".46" /></linearGradient>
        <linearGradient id="cp-rollo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".1" /><stop offset=".25" stopColor="#fff" stopOpacity=".24" /><stop offset=".6" stopColor="#000" stopOpacity=".05" /><stop offset="1" stopColor="#000" stopOpacity=".5" /></linearGradient>
        <linearGradient id="cp-cromo"><stop offset="0" stopColor="#55585f" /><stop offset=".35" stopColor="#eef0f3" /><stop offset=".6" stopColor="#a4a8b0" /><stop offset="1" stopColor="#4b4e55" /></linearGradient>
        <linearGradient id="cp-cromoh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c8088" /><stop offset=".3" stopColor="#f0f2f5" /><stop offset="1" stopColor="#4b4e55" /></linearGradient>
        <radialGradient id="cp-bola" cx=".36" cy=".28" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".4" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".62" /></radialGradient>
      </defs>
      {children}
    </svg>
  </div>;
}
export function PiezasCiclo({ objeto, semanas, trainWeeks, meta, animar }) {
  const Pieza = PIEZAS[objeto], paso = ANCHO / semanas.length, w = Math.min(42, paso - 6);
  return <Lienzo animar={animar}>{semanas.map((s, i) => {
    const forma = s.tipo === "adaptacion" || s.tipo === "descarga" ? s.tipo : "", k = trainWeeks > 1 ? Math.min(i, trainWeeks - 1) / (trainWeeks - 1) : 1, x = paso * (i + 0.5);
    const h = forma === "adaptacion" ? (objeto === "piedras" ? 33 : 47) : 46 + k * 58;
    const alto = forma === "descarga" ? (objeto === "piedras" ? 28 : 25) : h;
    const color = forma === "descarga" ? "#7f95ad" : COLORES[Math.round(k * 4)];
    return <g key={s.n}><Pieza x={x} w={w} h={h} estado={s.estado} color={color} n={s.n} forma={forma} />
      {s.estado !== "futura" && s.sesiones > 0 && <Tiza x={x} y={PISO - alto - 5} n={s.sesiones} cumplida={!!meta && !forma && s.sesiones >= meta} />}</g>;
  })}</Lienzo>;
}
export function PiezasSemanas({ objeto, semanas, meta, animar }) {
  const Pieza = PIEZAS[objeto], paso = ANCHO / semanas.length, w = Math.min(42, paso - 6);
  const tope = Math.max(1, meta || 0, ...(meta ? [] : semanas.map((s) => s.sesiones))), raya = 100;
  return <Lienzo animar={animar}>
    {!!meta && <path d={`M0 ${PISO - raya}H${ANCHO}`} stroke="var(--tiza-suave)" strokeWidth="1.4" strokeDasharray="5 4" />}
    {semanas.map((s, i) => {
      const x = paso * (i + 0.5), parte = Math.min(1.08, s.sesiones / tope), h = Math.max(34, raya * parte);
      if (s.estado === "futura") return <Pieza key={i} x={x} w={w} h={34} estado="futura" n="" forma="" />;
      if (!s.sesiones) return <path key={i} d={`M${x - w / 2} ${PISO - 1}h${w}`} stroke="var(--tiza-suave)" strokeWidth="2" />;
      return <Pieza key={i} x={x} w={w} h={h} estado={s.estado} color={s.cumplida || s.estado === "actual" ? "var(--tono)" : "#9a9ca2"} n={s.sesiones} forma="" />;
    })}
  </Lienzo>;
}
export const CSS_CICLO_PIEZAS = `
.ciclo-piezas svg { display: block; width: 100%; height: auto; overflow: visible; }
.ciclo-piezas .pieza-numero { font-weight: 800; font-stretch: 78%; font-family: inherit; }
.light-mode .ciclo-piezas .tiza-cumplida { stroke: var(--tono); }
`;
