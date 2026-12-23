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

/* EVOLUCIÓN (22/12, segunda tanda) */
.ev-escena { --ev: color-mix(in oklab, var(--c, var(--tono)) 82%, #8a8c92); position: relative; border-radius: 22px; background: var(--panel-sunken); box-shadow: inset 0 1px 2px rgba(0, 0, 0, .25); overflow: hidden; contain: layout paint style; }
.light-mode .ev-escena { box-shadow: inset 0 1px 2px rgba(20, 24, 34, .06); }
.ev-vacio { padding: 26px 18px; font-size: 14px; color: var(--text-muted); }
.ev-lectura { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 10px; padding: 16px 18px 0; }
.ev-numero { display: flex; align-items: baseline; gap: 5px; color: var(--text-strong); }
.ev-numero b { font-size: 50px; line-height: 1; }
.ev-numero small { font-size: 15px; color: var(--text-muted); }
.ev-cambio { font-size: 16px; font-weight: 700; color: var(--text-muted); white-space: nowrap; }
.ev-cambio.sube { color: #4ade80; }
.light-mode .ev-cambio.sube { color: #15803d; }
.ev-cambio.oro { color: var(--record); }
.ev-detalle { width: 100%; height: 36px; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 13px; line-height: 1.25; color: var(--text-muted); }
.ev-detalle span { min-width: 0; } .ev-detalle button { flex-shrink: 0; }
.ev-detalle button { position: relative; font-weight: 600; color: var(--text-muted); }
.ev-detalle button::after { content: ""; position: absolute; inset: -8px -10px; }
.ev-metrica { display: inline-flex; align-items: center; gap: 5px; }
.ev-plano { position: relative; touch-action: pan-y; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }
.ev-plano svg { display: block; outline: none; cursor: crosshair; }
.ev-plano svg:focus-visible { outline: 2px solid var(--hairline-fuerte); outline-offset: -4px; border-radius: 14px; }
.ev-plano text { font-size: 12px; font-weight: 600; fill: var(--text-faint); }
.ev-plano .ev-oro { fill: var(--record); font-weight: 750; font-size: 13px; }
.ev-linea { fill: none; stroke: var(--ev); stroke-linejoin: round; stroke-linecap: round; animation: evTraza .9s cubic-bezier(.3, .7, .2, 1) backwards; }
@keyframes evTraza { from { stroke-dasharray: 1; stroke-dashoffset: 1; } to { stroke-dasharray: 1; stroke-dashoffset: 0; } }
.ev-g1 { stop-color: var(--ev); stop-opacity: .5; } .ev-g2 { stop-color: var(--ev); stop-opacity: .04; }
.ev-dorado { fill: var(--record); stroke: var(--panel-sunken); stroke-width: 2.5; }
.ev-raya { stroke: var(--hairline); }
.ev-hilo { stroke: var(--text-faint); stroke-width: 1.5; }
.ev-sesion { fill: var(--ev); stroke: var(--panel-sunken); stroke-width: 1.5; }
.ev-plano .chico { stroke: none; }
.ev-hueco { fill: color-mix(in oklab, var(--record) 9%, transparent); }
.ev-viejo { stroke: var(--text-faint); stroke-width: 2; opacity: .75; animation: none; }
.ev-allado { position: absolute; top: 0; right: 14px; width: 104px; pointer-events: none; transition: transform var(--dur-toque) linear; }
.ev-allado .ev-numero b { font-size: 42px; } .ev-numero.largo b { font-size: 36px; } .ev-allado .largo b { font-size: 30px; }
.ev-techo { stroke: var(--record); stroke-width: 2; }
.ev-dedo { position: absolute; left: 0; top: 0; pointer-events: none; will-change: transform; }
.ev-dedo::after { content: ""; position: absolute; left: -8px; top: -8px; width: 16px; height: 16px; border-radius: 999px; background: var(--ev); border: 3px solid var(--panel-sunken); }
.ev-dedo.tocado::after { left: -10px; top: -10px; width: 20px; height: 20px; background: var(--text-strong); }
.ev-dedo.oro::after { background: var(--record); }
.ev-dedo.hueco::after { background: var(--panel-sunken); border-color: var(--text-strong); }
.ev-fechas { display: flex; align-items: center; justify-content: space-between; min-height: 44px; padding: 0 18px; font-size: 12px; color: var(--text-faint); }
.ev-periodo { display: flex; }
.ev-periodo button { min-width: 44px; min-height: 44px; padding: 0 8px; font-size: 13px; font-weight: 600; color: var(--text-muted); white-space: nowrap; }
.ev-periodo button[aria-selected="true"] { font-weight: 800; color: var(--text-strong); }
.ev-b .ev-lectura { flex-direction: column; justify-content: center; }
.ev-b .ev-detalle { justify-content: center; gap: 16px; }
.ev-c .ev-lectura { padding-top: 4px; } .ev-c .ev-plano { margin-top: 10px; }
@media (max-width: 360px) { .ev-numero b { font-size: 42px; } .ev-periodo button { padding: 0 4px; font-size: 12px; } .ev-fechas { padding: 0 12px; } }
@media (prefers-reduced-motion: reduce) { .ev-linea { animation: none; } .ev-allado { transition: none; } }

/* EL MES (22/12, segunda tanda) */
.mes { padding: 14px 14px 16px; border-radius: 22px; background: var(--panel-sunken); box-shadow: inset 0 1px 2px rgba(0, 0, 0, .25); touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.light-mode .mes { box-shadow: inset 0 1px 2px rgba(20, 24, 34, .06); }
.mes-cabeza { display: flex; align-items: center; justify-content: space-between; }
.mes-cabeza p { flex: 1; text-align: center; white-space: nowrap; font-size: 16px; font-weight: 800; color: var(--text-strong); }
.mes-cabeza button { width: 44px; height: 44px; } .mes-cabeza button:disabled { opacity: .3; }
.mes-letras, .mes-grilla { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
.mes-letras { padding: 10px 0 8px; text-align: center; font-size: 12px; font-weight: 600; color: var(--text-faint); }
.mes-grilla { animation: mesEntra var(--dur-chico) var(--sale); }
@keyframes mesEntra { from { opacity: 0; } }
.mes-dia { --lleno: color-mix(in oklab, var(--dia) 62%, #8a8c92); --lleno2: color-mix(in oklab, var(--dia2) 62%, #8a8c92); position: relative; min-width: 0; height: 44px; display: grid; place-items: center; font-size: 15px; color: var(--text-faint); }
.light-mode .mes-dia { --lleno: color-mix(in oklab, var(--dia) 72%, #a7a9ae); --lleno2: color-mix(in oklab, var(--dia2) 72%, #a7a9ae); }
.mes-dia b { font-weight: 500; } .mes-dia.fue b { font-weight: 800; }
.mes-dia.futuro { opacity: .45; }
button.mes-dia:active { transform: scale(.93); }
button.mes-dia:focus-visible { outline: 2px solid var(--text-strong); outline-offset: 2px; }
.mes-colores { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 16px; padding-top: 14px; font-size: 13px; font-weight: 600; color: var(--text-muted); }
.mes-colores span { display: inline-flex; align-items: center; gap: 7px; }
.mes .mes-colores .mes-dia { width: 18px; height: 18px; border-radius: 5px; }
/* A. Llenos */
.mes-a .mes-dia { border-radius: 12px; background: var(--surface-2); }
.mes-a .fue { background: var(--lleno); color: #0f1012; } .mes-a .fue b { font-size: 17px; }
.mes-a .dos { background: linear-gradient(135deg, var(--lleno) 50%, var(--lleno2) 50%); }
.mes-a .hoy { box-shadow: 0 0 0 2px var(--panel-sunken), 0 0 0 4px var(--text-strong); color: var(--text-strong); } .mes-a .fue.hoy { color: #0f1012; }
.light-mode .mes-a .mes-dia:not(.fue), .light-mode .mes-c .mes-dia:not(.fue) { background: rgba(20, 24, 34, .06); } .light-mode .mes-c .fue { background: rgba(20, 24, 34, .14); }
/* B. Contorno */
.mes-b .mes-dia { border-radius: 14px; }
.mes-b .fue { color: var(--text-strong); background: color-mix(in oklab, var(--dia) 14%, transparent); box-shadow: inset 0 0 0 2px var(--lleno); }
.mes-b .dos { box-shadow: none; border: 2px solid transparent; background: linear-gradient(var(--panel-sunken), var(--panel-sunken)) padding-box, linear-gradient(90deg, var(--lleno) 50%, var(--lleno2) 50%) border-box; }
.mes-b .hoy b { display: grid; place-items: center; min-width: 30px; height: 26px; border-radius: 8px; background: var(--text-strong); color: var(--surface-1); font-weight: 800; }
/* C. Franja */
.mes-c .mes-dia { border-radius: 9px; overflow: hidden; background: color-mix(in oklab, var(--surface-2) 60%, transparent); }
.mes-c .fue { background: var(--surface-3); color: var(--text-strong); }
.mes-c .fue b { translate: 0 -3px; font-size: 16px; }
.mes-c .fue::after { content: ""; position: absolute; inset: auto 0 0; height: 9px; background: linear-gradient(90deg, var(--lleno) 50%, var(--lleno2) 50%); }
.mes-c .hoy { color: var(--text-strong); box-shadow: inset 0 0 0 1.5px var(--text-strong); } .mes-c .hoy b { font-weight: 800; }
.mes-c .mes-colores .fue::after { height: 7px; }
/* D. Sin huecos */
.mes-d .mes-grilla { gap: 1px; overflow: hidden; border-radius: 16px; background: var(--hairline-fuerte); box-shadow: 0 0 0 1px var(--hairline-fuerte); }
.mes-d .mes-letras { gap: 1px; }
.mes-d .mes-grilla > * { background: var(--panel-sunken); }
.mes-d .mes-grilla > .futuro { opacity: 1; } .mes-d .futuro b { opacity: .45; }
.mes-d .mes-grilla > .mes-dia { place-items: start; padding: 6px 0 0 7px; font-size: 13px; }
.mes-d .mes-grilla > .fue { color: #0f1012; background: color-mix(in oklab, var(--dia) 60%, white); }
.light-mode .mes-d .mes-grilla > .fue:not(.dos) { background: color-mix(in oklab, var(--dia) 55%, white); }
.mes-d .mes-grilla > .dos { background: linear-gradient(180deg, color-mix(in oklab, var(--dia) 60%, white) 50%, color-mix(in oklab, var(--dia2) 60%, white) 50%); }
.mes-d .hoy::after { content: ""; position: absolute; right: 0; bottom: 0; border: 9px solid var(--text-strong); border-left-color: transparent; border-top-color: transparent; }
.mes-d .fue.hoy::after { border-right-color: #0f1012; border-bottom-color: #0f1012; } .mes-d .hoy b { font-weight: 800; }
.mes-d .mes-grilla > .hoy:not(.fue) { color: var(--text-strong); }
.mes-d .mes-colores .fue { border-radius: 3px; background: color-mix(in oklab, var(--dia) 60%, white); }
@media (max-width: 360px) { .mes { padding-inline: 8px; } .mes-letras, .mes-grilla { gap: 3px; } .mes-dia { height: 44px; } .ev-allado { right: 8px; width: 92px; } .ev-allado .ev-numero b { font-size: 34px; } .ev-allado .largo b { font-size: 26px; } }
@media (prefers-reduced-motion: reduce) { .mes-grilla { animation: none; } }
`;
