/* Los estilos de la propuesta del 22/12 (sólo en la rama previa-progreso). */
export const CSS_PROPUESTA = `
.pv-selector { display: grid; gap: 8px; padding: 12px; border-radius: 18px; border: 1.5px dashed var(--hairline-fuerte); }
.pv-titulo { font-size: 13px; font-weight: 700; color: var(--text-strong); }
.pv-que { font-size: 13px; color: var(--text-muted); min-height: 2.6em; line-height: 1.3; }
.pv-opciones { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.pv-opciones button { min-height: 44px; padding: 6px 10px; border-radius: 12px; font-size: 14px; font-weight: 600; color: var(--text-muted); background: var(--surface-2); }
.pv-opciones.chicas { grid-template-columns: repeat(3, 1fr); }
.pv-opciones.chicas button { font-size: 12px; padding: 4px; }
.pv-opciones button.activo { background: var(--accion-fondo); color: var(--accion-tinta); }
.pv-vacio { font-size: 14px; color: var(--text-muted); padding: 14px 4px; }

/* EVOLUCIÓN (22/12) */
.ev { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
.ev-escena { --ev: color-mix(in oklab, var(--c, var(--tono)) 82%, #8a8c92); display: grid; grid-template-columns: minmax(0, 1fr); border-radius: 22px; background: var(--panel-sunken); box-shadow: inset 0 1px 2px rgba(0, 0, 0, .25); overflow: hidden; contain: layout paint style; }
.light-mode .ev-escena { box-shadow: inset 0 1px 2px rgba(20, 24, 34, .06); }
.ev-cabeza { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 2px 12px; padding: 16px 18px 0; }
.ev-numero { display: flex; align-items: baseline; gap: 6px; color: var(--text-strong); }
.ev-numero b { font-size: 54px; line-height: 1; }
.ev-numero small { font-size: 15px; color: var(--text-muted); }
.ev-cambio { margin-left: auto; display: grid; justify-items: end; color: var(--text-muted); white-space: nowrap; }
.ev-cambio b { font-size: 16px; line-height: 1.3; }
.ev-cambio span { font-size: 12px; }
.ev-cambio.sube b { color: #4ade80; }
.light-mode .ev-cambio.sube b { color: #15803d; }
.ev-detalle { width: 100%; min-height: 1.4em; font-size: 13px; line-height: 1.4; color: var(--text-muted); }
.ev-escena > .ev-detalle { padding: 18px; }
.ev-plano { position: relative; touch-action: pan-y; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; min-height: 14px; }
.ev-plano svg { display: block; outline: none; cursor: crosshair; }
.ev-plano svg:focus-visible { outline: 2px solid var(--hairline-fuerte); outline-offset: -4px; border-radius: 14px; }
.ev-linea { fill: none; stroke: var(--ev); stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; animation: evTraza .9s cubic-bezier(.3, .7, .2, 1) backwards; }
@keyframes evTraza { from { stroke-dasharray: 1; stroke-dashoffset: 1; } to { stroke-dasharray: 1; stroke-dashoffset: 0; } }
.ev-plano text { font-size: 12px; font-weight: 650; fill: var(--text-muted); }
.ev-plano .ev-pietexto { font-size: 11px; font-weight: 500; fill: var(--text-faint); }
.ev-inicio circle { fill: var(--ev); }
.ev-record circle, .ev-ultimo.record { fill: var(--record); }
.ev-record text { fill: var(--record); }
.ev-ultimo { fill: var(--ev); stroke: var(--panel-sunken); stroke-width: 3; }
.ev-dedo, .ev-barra { position: absolute; left: 0; top: 0; pointer-events: none; will-change: transform; }
.ev-dedo::after { content: ""; position: absolute; left: -8px; top: -8px; width: 16px; height: 16px; border-radius: 999px; background: var(--text-strong); border: 3px solid var(--surface-1); }
.ev-dedo.record::after { background: var(--record); }
.ev-dedo i { position: absolute; left: -.5px; top: 0; width: 1px; background: var(--text-faint); }
.ev-barra { height: 7px; border-radius: 7px; background: var(--ev); }
.ev-barra b { position: absolute; left: 50%; bottom: 12px; transform: translateX(-50%); font-size: 12px; font-weight: 800; color: var(--text-strong); }
.ev-sesion { fill: var(--text-faint); opacity: .55; }
.ev-tramo line { stroke: color-mix(in oklab, var(--text-faint) 70%, transparent); stroke-width: 7; stroke-linecap: round; }
.ev-fechas { display: flex; justify-content: space-between; padding: 6px 18px 14px; font-size: 12px; color: var(--text-faint); }
.ev-periodo { display: flex; justify-content: space-around; padding: 0 8px 6px; border-top: 1px solid var(--hairline); }
.ev-periodo button { flex: 1; min-height: 44px; font-size: 13px; font-weight: 600; color: var(--text-muted); white-space: nowrap; }
.ev-periodo button[aria-selected="true"] { color: var(--text-strong); font-weight: 800; box-shadow: inset 0 2px 0 var(--ev); }
.ev .segmentado.chico button { min-height: 44px; }
.ev-linea.fina { stroke-width: 2; }
.ev-clave { padding: 0 18px 12px; margin-top: -8px; font-size: 12px; color: var(--text-muted); }
.ev-nota { padding: 0 18px 16px; font-size: 13px; color: var(--text-muted); }
.ev-pie { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0 14px; font-size: 13px; color: var(--text-muted); }
@media (max-width: 360px) { .ev-cabeza { gap: 2px 6px; padding: 14px 14px 0 18px; } .ev-numero { gap: 4px; } .ev-numero b { font-size: 42px; } .ev-cambio b { font-size: 14px; } }
@media (prefers-reduced-motion: reduce) { .ev-linea { animation: none; } }
/* EL MES (22/12) */
.mes { padding: 14px 10px 12px; border-radius: 22px; background: var(--panel-sunken); box-shadow: inset 0 1px 2px rgba(0, 0, 0, .25); touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.light-mode .mes { box-shadow: inset 0 1px 2px rgba(20, 24, 34, .06); }
.mes-cabeza { display: flex; align-items: center; padding: 0 0 8px 8px; }
.mes-cabeza p { flex: 1; min-width: 0; font-size: 22px; font-weight: 800; line-height: 1.15; color: var(--text-strong); }
.mes-cabeza p span { display: block; white-space: nowrap; font-size: 13px; font-weight: 500; color: var(--text-muted); }
.mes-cabeza button { width: 44px; height: 44px; display: grid; place-items: center; color: var(--text-strong); }
.mes-cabeza button:disabled { opacity: .25; }
.mes-grilla { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); animation: mesEntra var(--dur-chico) var(--sale); }
@keyframes mesEntra { from { opacity: 0; } }
.mes-letra { padding: 4px 0 6px; text-align: center; font-size: 12px; font-weight: 600; color: var(--text-faint); }
.mes-semana { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; }
.mes-dia { position: relative; min-width: 0; display: flex; flex-direction: column; align-items: center; color: var(--text-muted); }
.mes-dia.futuro { opacity: .5; }
.mes-dia b { font-weight: 500; }
button.mes-dia:active { transform: scale(.95); }
button.mes-dia:focus-visible { outline: 2px solid var(--tono); outline-offset: -2px; border-radius: 10px; }
.mes-copa { color: var(--record); flex-shrink: 0; }
.mes-colores { display: flex; flex-wrap: wrap; gap: 2px 14px; padding: 12px 8px 0; font-size: 13px; font-weight: 700; }
.mes-colores span { color: color-mix(in oklab, var(--dia) 72%, white); }
.light-mode .mes-colores span { color: color-mix(in oklab, var(--dia) 72%, black); }
.mes .mes-colores .falta { font-weight: 500; color: var(--text-muted); }
/* A. Con nombre */
.mes-a .mes-semana { border-top: 1px solid var(--hairline); }
.mes-a .mes-dia { min-height: 62px; padding: 6px 1px; gap: 5px; }
.mes-a b { display: flex; align-items: center; gap: 2px; font-size: 15px; line-height: 1.2; }
.mes-a .fue b { font-weight: 800; color: var(--text-strong); }
.mes-a .hoy b { padding: 0 7px; margin: -2px 0; border-radius: 7px; line-height: 22px; background: var(--text-strong); color: var(--surface-1); font-weight: 800; }
.mes-nombres { width: 100%; display: grid; gap: 2px; }
.mes-a em { overflow: hidden; padding: 0 1px; border-radius: 5px; text-align: center; white-space: nowrap; font-style: normal; font-size: calc(11px * 1); font-weight: 700; font-stretch: 75%; line-height: 17px; color: color-mix(in oklab, var(--dia) 55%, white); background: color-mix(in oklab, var(--dia) 24%, transparent); }
.mes-a em i { display: inline-block; font-style: normal; transform-origin: center; }
.light-mode .mes-a em { color: color-mix(in oklab, var(--dia) 55%, black); background: color-mix(in oklab, var(--dia) 18%, transparent); }
.mes-a .falta em, .light-mode .mes-a .falta em { color: var(--text-muted); background: none; box-shadow: inset 0 0 0 1px var(--hairline-fuerte); font-weight: 500; }
/* B. Columnas */
.mes-b .mes-semana { padding-top: 8px; }
.mes-b .mes-dia { min-height: 66px; gap: 4px; }
.mes-columna { flex: 1; width: 100%; min-height: 44px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 2px; }
.mes-b .mes-semana { background: linear-gradient(var(--hairline), var(--hairline)) 0 calc(100% - 19px) / 100% 1px no-repeat; }
.mes-columna i { width: 58%; border-radius: 4px 4px 0 0; }
.mes-b .fue i { background: color-mix(in oklab, var(--dia) 66%, #8a8c92); }
.mes-b .dos i { background: linear-gradient(90deg, color-mix(in oklab, var(--dia) 66%, #8a8c92) calc(50% - 1px), transparent 0 calc(50% + 1px), color-mix(in oklab, var(--dia2) 66%, #8a8c92) 0); }
.mes-b .falta i { height: 40%; border: 1.5px dashed var(--text-faint); border-bottom: 0; opacity: .7; }
.mes-b b { font-size: 13px; line-height: 16px; }
.mes-b .fue b { font-weight: 800; color: var(--text-strong); }
.mes-b .hoy b { padding: 0 7px; border-radius: 6px; background: var(--text-strong); color: var(--surface-1); font-weight: 800; }
/* C. Números */
.mes-c .mes-dia { min-height: 52px; justify-content: center; }
.mes-c b { font-size: 16px; line-height: 1; }
.mes-c .fue b { font-size: 33px; font-weight: 850; color: color-mix(in oklab, var(--dia) 74%, white); }
.light-mode .mes-c .fue b { color: color-mix(in oklab, var(--dia) 78%, black); }
.mes-c .dos b { background: linear-gradient(90deg, color-mix(in oklab, var(--dia) 74%, white) 50%, color-mix(in oklab, var(--dia2) 74%, white) 50%); background-clip: text; -webkit-background-clip: text; color: transparent !important; }
.light-mode .mes-c .dos b { background: linear-gradient(90deg, color-mix(in oklab, var(--dia) 78%, black) 50%, color-mix(in oklab, var(--dia2) 78%, black) 50%); background-clip: text; -webkit-background-clip: text; }
.mes-c .falta b, .mes-c .mes-colores .falta { text-decoration: underline dashed 1.5px; text-underline-offset: 5px; text-decoration-color: var(--text-faint); }
.mes-c .hoy::after { content: ""; position: absolute; bottom: 3px; width: 20px; height: 3px; border-radius: 3px; background: var(--text-strong); }
.mes-c .mes-copa { position: absolute; top: 2px; right: 3px; }
@media (max-width: 360px) { .mes { padding-inline: 6px; } .mes-a .hoy b, .mes-b .hoy b { padding: 0 4px; } .mes-c .fue b { font-size: calc(28px * 1); } .mes-dia .mes-copa { width: 10px; } }
@media (prefers-reduced-motion: reduce) { .mes-grilla { animation: none; } }
`;
