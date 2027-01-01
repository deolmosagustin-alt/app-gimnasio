/* EL RANGO DE UN MÚSCULO (31/12, pedido: "la parte de abajo, cuando cliqueás un
   músculo, que sea mejor… el concepto del cinturón estaba bueno, pero no me
   terminó gustando cómo se ejecutó", y "que los rangos aparezcan un poco más").
   Sigue la idea de ir subiendo de a un paso, ahora con las insignias de verdad:
   las que ganaste, la tuya y las que vienen, con tres marcas por rango. Abajo, la
   serie exacta que te sube, como hacen las apps de rangos (Ascent y Gym Rank lo
   muestran en cada ejercicio: symmetry.club/en/comparisons/best-ranked-gym-apps). */
import { faltaParaSubir, masCerca } from "./rangos.js";

const NIVELES = ["Bronce", "Plata", "Oro", "Esmeralda", "Diamante", "Maestro"];

function Serie({ s, unidad, coma }) {
  return <span className="rg-serie"><b className="num-display">{s.reps} × {coma(s.peso)}</b> {unidad}</span>;
}

// La escalera: seis insignias y, debajo de cada una, sus tres niveles.
export function EscaleraRangos({ nivel, Insignia }) {
  const n = Math.max(0, Math.min(17, nivel)), g = Math.floor(n / 3);
  return (
    <ol className="rg-escalera" aria-label={`Nivel ${n + 1} de 18`}>
      {NIVELES.map((t, i) => (
        <li key={t} className={i < g ? "paso" : i === g ? "actual" : ""} aria-hidden="true">
          <Insignia tier={t} sub={null} size={i === g ? 66 : 46} />
          <span className="rg-marcas">{[0, 1, 2].map((k) => <i key={k} className={i * 3 + k <= n ? "va" : ""} />)}</span>
        </li>
      ))}
    </ol>
  );
}

export function DetalleRango({ info, siguiente, Insignia, medida, percentil, onEjercicios, caja }) {
  const { unidad, coma, aPantalla } = medida, falta = faltaParaSubir(info, medida.de(info));
  const marca = info.bestKg ? { reps: info.bestReps, peso: aPantalla(info.bestKg) } : null;
  if (!info.hasData) return (
    <section ref={caja} className="rg rg-sin" aria-label={info.label}>
      <p className="rg-musculo">{info.label}</p>
      <p className="rg-texto">Todavía no tiene marcas. Anotá una serie que lo trabaje y estrena su rango.</p>
      <button onClick={onEjercicios} className="boton-tonal w-full">Ver ejercicios</button>
    </section>
  );
  return (
    <section ref={caja} className="rg" style={{ "--rango-c": info.color }} aria-label={`${info.label}: ${info.tier} ${info.sub}`}>
      <div className="rg-cabeza">
        <span className="rg-insignia"><Insignia tier={info.tier} sub={null} color={info.color} size={116} /></span>
        <div className="min-w-0">
          <p className="rg-musculo">{info.label}</p>
          <p className="rg-rango tinta-rango">{info.tier} {info.sub}</p>
          {marca
            ? <p className="rg-texto"><Serie s={marca} unidad={unidad} coma={coma} /><br />{info.bestExerciseName}{info.bestLoadFactor > 1 ? ", con dos mancuernas" : ""}</p>
            : <p className="rg-texto">Estimado por ejercicios parecidos.</p>}
        </div>
      </div>
      <EscaleraRangos nivel={info.levelIdx} Insignia={Insignia} />
      {falta && siguiente ? (
        <div className="rg-falta" style={{ "--sigue-c": siguiente.color }}>
          <p className="rg-falta-titulo"><span>Para <b>{siguiente.tier} {siguiente.sub}</b></span><span className="num-display">{Math.round(falta.llevas * 100)} %</span></p>
          <div className="rg-barra" aria-hidden="true"><i style={{ "--va": Math.max(0.03, falta.llevas) }} /></div>
          {(falta.conPeso || falta.conReps) && <div className="rg-opciones">
            {falta.conPeso && <p><small>Con más peso</small><Serie s={falta.conPeso} unidad={unidad} coma={coma} /></p>}
            {falta.conReps && <p><small>Con más reps</small><Serie s={falta.conReps} unidad={unidad} coma={coma} /></p>}
          </div>}
        </div>
      ) : <p className="rg-texto">Es el rango más alto. No hay nada arriba.</p>}
      {percentil != null && <p className="rg-nota">Más fuerte que el {percentil} % de la gente con tu perfil (estimado).</p>}
    </section>
  );
}

// Sin ningún músculo elegido: los que están por subir, con la serie que falta.
export function CercaDeSubir({ ranks, tiers, Insignia, medida, onElegir, titulo = "Cerca de subir" }) {
  const lista = masCerca(ranks);
  if (!lista.length) return <p className="rango-ayuda">Tocá un músculo para ver tu rango.</p>;
  return (
    <section className="rg-cerca" aria-label={titulo}>
      <h3>{titulo}</h3>
      {lista.map(({ key, r }) => {
        const s = tiers[r.levelIdx + 1], f = faltaParaSubir(r, medida.de(r)), serie = f?.conPeso || f?.conReps;
        return (
          <button key={key} onClick={() => onElegir(key)} style={{ "--rango-c": r.color }}>
            <Insignia tier={r.tier} sub={null} color={r.color} size={54} />
            <span className="rg-cerca-texto"><b>{r.label}</b>{serie && <small>{serie.reps} × {medida.coma(serie.peso)} {medida.unidad} y pasás a {s.tier} {s.sub}</small>}</span>
            <svg viewBox="0 0 36 36" className="rg-anillo" aria-hidden="true"><circle cx="18" cy="18" r="15" /><circle cx="18" cy="18" r="15" pathLength="100" strokeDasharray={`${Math.round((f?.llevas || 0) * 100)} 100`} /></svg>
          </button>
        );
      })}
    </section>
  );
}

// En Perfil: tus tres mejores músculos. Tocarlos lleva a Progreso.
export function MejoresRangos({ ranks, Insignia, onVer }) {
  const tres = Object.values(ranks || {}).filter((r) => r?.hasData).sort((a, b) => b.levelIdx - a.levelIdx || b.best1RM / b.nextThreshold - a.best1RM / a.nextThreshold).slice(0, 3);
  if (!tres.length) return null;
  return (
    <button className="rg-mejores" onClick={onVer} aria-label={`Tus mejores músculos: ${tres.map((r) => `${r.label}, ${r.tier} ${r.sub}`).join("; ")}. Ver todos en Progreso`}>
      {tres.map((r) => (
        <span key={r.label} style={{ "--rango-c": r.color }}>
          <Insignia tier={r.tier} sub={null} color={r.color} size={84} />
          <b className="tinta-rango">{r.tier} {r.sub}</b>
          <small>{r.label}</small>
        </span>
      ))}
    </button>
  );
}

export const CSS_RANGO = `
.rg { display: grid; gap: 16px; padding: 18px 16px 16px; border-radius: 22px; background: var(--surface-2); box-shadow: inset 0 0 0 1px var(--hairline); }
.rg-sin { gap: 10px; }
.rg-cabeza { display: flex; align-items: center; gap: 14px; }
.rg-insignia { position: relative; display: grid; place-items: center; flex: none; width: 92px; height: 92px; animation: rgEntra .42s var(--sale) backwards; }
.rg-insignia::before { content: ""; position: absolute; inset: -14px; border-radius: 50%; background: radial-gradient(circle, color-mix(in oklab, var(--rango-c) 34%, transparent), transparent 66%); }
/* Los dibujos traen aire alrededor: van más grandes que su lugar. */
.rg-insignia > *, .rg-escalera li > div, .rg-cerca button > div { flex: none; margin: -12px; position: relative; }
.rg-escalera li > div { margin: -8px -12px; } .rg-escalera .actual > div { margin: -12px -18px; } .rg-cerca button > div { margin: -8px; }
.rg-mejores span > div { margin: -12px -14px -10px; }
.rg-musculo { font-size: 14px; font-weight: 650; color: var(--text-muted); }
.rg-rango { font-size: 30px; font-weight: 820; font-stretch: 82%; line-height: 1.05; letter-spacing: -.01em; }
.rg-rango.tinta-rango { color: color-mix(in oklab, var(--rango-c) 78%, #f0f0f0); }
.light-mode .rg-rango.tinta-rango { color: color-mix(in oklab, var(--rango-c) 58%, black); }
.rg-texto { margin-top: 5px; font-size: 13px; line-height: 1.4; color: var(--text-muted); text-wrap: pretty; }
.rg-serie { white-space: nowrap; }
.rg-serie b { font-size: 16px; font-weight: 760; color: var(--text-strong); }
.rg-escalera { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); align-items: end; margin: 0; padding: 12px 6px 11px; list-style: none; border-radius: 18px; background: var(--panel-sunken); }
.rg-escalera li { display: grid; justify-items: center; align-content: end; gap: 7px; opacity: .3; }
.rg-escalera .paso { opacity: .8; }
.rg-escalera .actual { opacity: 1; }
.rg-marcas { display: flex; gap: 3px; }
.rg-marcas i { width: 9px; height: 4px; border-radius: 2px; background: var(--hairline-fuerte); }
.rg-marcas .va { background: var(--text-muted); }
.actual .rg-marcas .va { background: var(--rango-c); }
.rg-falta { display: grid; gap: 9px; }
.rg-falta-titulo { display: flex; justify-content: space-between; align-items: baseline; font-size: 14px; font-weight: 600; color: var(--text-muted); }
.rg-falta-titulo b { font-weight: 760; color: color-mix(in oklab, var(--sigue-c) 78%, #f0f0f0); }
.light-mode .rg-falta-titulo b { color: color-mix(in oklab, var(--sigue-c) 58%, black); }
.rg-falta-titulo .num-display { font-size: 15px; font-weight: 720; color: var(--text-strong); }
.rg-barra { height: 9px; border-radius: 9px; overflow: hidden; background: var(--panel-sunken); }
.rg-barra i { display: block; height: 100%; border-radius: 9px; transform-origin: 0 50%; transform: translateX(calc((var(--va) - 1) * 100%)); background: color-mix(in oklab, var(--sigue-c) 76%, #8a8c92); animation: rgLlena .7s var(--sale) .12s backwards; }
.rg-opciones { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 3px; }
.rg-opciones p { flex: 1 1 42%; min-width: max-content; display: grid; gap: 1px; padding: 10px 12px; border-radius: 14px; background: var(--surface-3); font-size: 13px; color: var(--text-muted); }
.rg-opciones small { font-size: 12px; }
.rg-opciones .rg-serie b { font-size: 20px; }
.rg-nota { font-size: 12px; color: var(--text-faint); }
.rg-cerca { display: grid; gap: 2px; }
.rg-cerca h3 { margin: 2px 2px 4px; font-size: 14px; font-weight: 700; color: var(--text-strong); }
.rg-cerca button { display: flex; align-items: center; gap: 12px; min-height: 58px; padding: 8px 6px; text-align: left; border-radius: 16px; }
.rg-cerca button + button { box-shadow: 0 -1px 0 var(--hairline); border-radius: 0; }
.rg-cerca button:active { background: var(--surface-2); }
.rg-cerca-texto { flex: 1; min-width: 0; display: grid; gap: 1px; }
.rg-cerca-texto b { font-size: 15px; font-weight: 680; color: var(--text-strong); }
.rg-cerca-texto small { font-size: 13px; line-height: 1.3; color: var(--text-muted); text-wrap: pretty; }
.rg-anillo { flex: none; width: 30px; height: 30px; transform: rotate(-90deg); fill: none; stroke-width: 4; stroke: var(--hairline-fuerte); }
.rg-anillo circle + circle { stroke: color-mix(in oklab, var(--rango-c) 76%, #8a8c92); stroke-linecap: round; }
.rg-mejores { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; width: 100%; padding: 16px 8px 14px; border-radius: 22px; background: var(--surface-1); box-shadow: var(--placa-canto); }
.rg-mejores span { display: grid; justify-items: center; gap: 2px; min-width: 0; }
.rg-mejores b { margin-top: 6px; font-size: min(14px, 3.9vw); font-weight: 760; font-stretch: 88%; line-height: 1.15; text-align: center; }
.rg-mejores small { font-size: min(12px, 3.8vw); line-height: 1.2; color: var(--text-muted); text-align: center; text-wrap: balance; }
.ejercicio-sub > .ejercicio-rango { display: inline-flex; margin: -8px -4px -8px -6px; }
@keyframes rgEntra { from { opacity: 0; transform: scale(.7); } }
@keyframes rgLlena { from { transform: translateX(-100%); } }
@media (prefers-reduced-motion: reduce) { .rg-insignia, .rg-barra i { animation: none; } }
`;
