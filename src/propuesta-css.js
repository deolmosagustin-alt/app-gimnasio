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

.ph { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
.ph .boton-redondo { width: 44px; height: 44px; }
.ph .boton-redondo:disabled { opacity: .3; }
.ph-periodo { display: flex; align-items: center; justify-content: space-between; font-size: 14px; font-weight: 600; color: var(--text-muted); }
.ph-titular { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; }
.ph-titular b { font-size: 46px; line-height: 1; color: var(--text-strong); white-space: nowrap; }
.ph-titular b small { font-size: 24px; color: var(--text-muted); }
.ph-titular b.ph-frase { font-size: 26px; font-weight: 800; line-height: 1.1; white-space: normal; }
.ph-titular span { font-size: 14px; color: var(--text-muted); }
.ph-camino svg { display: block; touch-action: pan-y; }
.ph-raya { stroke: var(--hairline); stroke-width: 1; }
.ph-eje { font-size: 11px; fill: var(--text-faint); }
.ph-semana { font-size: 13px; font-weight: 700; fill: var(--text-faint); }
.ph-semana.corta { fill: var(--text-strong); }
.ph-plan-area { fill: var(--panel-sunken); }
.ph-plan { fill: none; stroke: var(--text-faint); stroke-width: 1.5; stroke-dasharray: 3 3; }
.ph-linea { fill: none; stroke: var(--tono); stroke-width: 2.5; stroke-linejoin: round; }
.ph-punto { fill: color-mix(in oklab, var(--dia) 75%, #8a8c92); stroke: var(--surface-1); stroke-width: 2; }
.ph-punto.elegido { stroke: var(--text-strong); }
.ph-leyenda { display: flex; gap: 16px; font-size: 12px; color: var(--text-muted); margin-top: -6px; }
.ph-leyenda span { display: inline-flex; align-items: center; gap: 6px; }
.ph-leyenda i { width: 18px; border-top: 2.5px solid var(--tono); }
.ph-leyenda i.plan { border-top: 1.5px dashed var(--text-faint); }
.ph-ficha { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 14px; text-align: left; border-radius: 18px; background: var(--surface-2); box-shadow: var(--placa-canto); color: var(--text-muted); }
.ph-ficha > i, .ph-dia-cabeza > i { align-self: stretch; width: 4px; flex-shrink: 0; border-radius: 2px; background: color-mix(in oklab, var(--dia) 75%, #8a8c92); }
.ph-ficha > svg { flex-shrink: 0; }
.ph-ficha-texto { flex: 1; min-width: 0; display: grid; gap: 1px; font-size: 13px; }
.ph-ficha-texto b { font-size: 17px; font-weight: 800; color: var(--text-strong); }
.ph-ficha-texto em { font-style: normal; font-weight: 700; color: var(--record); margin-left: 8px; white-space: nowrap; }
.ph-sigue { font-size: 14px; color: var(--text-muted); }
.ph-sigue b { color: var(--text-strong); }
.ph-carriles { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
.ph-carril p { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 4px; font-size: 13px; color: var(--text-muted); }
.ph-carril p b { font-size: 15px; font-weight: 700; color: var(--text-strong); }
.ph-pista { height: 44px; border-radius: 10px; overflow: hidden; background: var(--panel-sunken); box-shadow: inset 0 0 0 1px var(--hairline); touch-action: pan-y; cursor: pointer; }
.ph-pista svg { display: block; }
.ph-marca { fill: color-mix(in oklab, var(--dia) 62%, #8a8c92); }
.ph-marca.elegida { fill: color-mix(in oklab, var(--dia) 72%, white); stroke: var(--text-strong); stroke-width: 1.5; }
.light-mode .ph-marca.elegida { fill: var(--dia); }
.ph-carril-eje { display: grid; grid-template-columns: repeat(6, 1fr); font-size: 11px; color: var(--text-faint); margin-top: -6px; }
.ph-regla-caja { position: relative; border-radius: 20px; background: var(--panel-sunken); box-shadow: inset 0 0 0 1px var(--hairline); padding: 10px 0 0; overflow: hidden; }
.ph-regla-fecha { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 10px; text-align: center; }
.ph-regla-fecha p { font-size: 16px; font-weight: 800; color: var(--text-strong); line-height: 1.2; }
.ph-regla-fecha p span { display: block; font-size: 13px; font-weight: 500; color: var(--text-muted); }
.ph-regla { display: flex; align-items: flex-end; height: 134px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding: 0 calc(50% - 22px); overscroll-behavior-x: contain; -webkit-mask-image: linear-gradient(90deg, transparent, #000 14% 86%, transparent); mask-image: linear-gradient(90deg, transparent, #000 14% 86%, transparent); }
.ph-regla::-webkit-scrollbar { display: none; }
.ph-regla:focus-visible { outline: 2px solid var(--tono); outline-offset: -3px; }
.ph-tick { position: relative; width: 44px; flex: 0 0 44px; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; padding-bottom: 8px; scroll-snap-align: center; cursor: pointer; }
.ph-tick i { width: 3px; height: 10px; border-radius: 3px; background: var(--hairline-fuerte); }
.ph-tick.lunes i:not(.fue) { height: 16px; }
.ph-tick i.fue { width: 18px; border-radius: 5px; background: color-mix(in oklab, var(--dia) 62%, #8a8c92); }
.ph-tick.falta i:not(.fue) { width: 18px; height: 40px; border-radius: 5px; background: none; border: 1.5px dashed var(--text-faint); }
.ph-tick.activo i.fue { background: color-mix(in oklab, var(--dia) 78%, white); }
.light-mode .ph-tick.activo i.fue { background: var(--dia); }
.ph-tick b { min-width: 26px; padding: 2px 4px; border-radius: 999px; text-align: center; font-size: 13px; font-weight: 600; color: var(--text-muted); }
.ph-tick.activo b { background: var(--accion-fondo); color: var(--accion-tinta); font-weight: 800; }
.ph-tick small { font-size: 11px; color: var(--text-faint); margin-bottom: -5px; }
.ph-tick em { position: absolute; top: 8px; left: 8px; font-size: 11px; font-style: normal; font-weight: 600; color: var(--text-faint); }
.ph-dia { border-radius: 18px; background: var(--surface-2); box-shadow: var(--placa-canto); overflow: hidden; }
.ph-dia-cabeza { display: flex; align-items: center; gap: 12px; padding: 12px 14px; }
.ph-dia-cabeza div { flex: 1; min-width: 0; font-size: 13px; color: var(--text-muted); }
.ph-dia-cabeza div b { display: block; font-size: 18px; font-weight: 800; color: var(--text-strong); }
.ph-dia-cabeza div span { display: block; }
@media (max-width: 360px) { .ph-dia-cabeza { flex-wrap: wrap; } .ph-dia-cabeza div { flex-basis: 70%; } .ph-dia-cabeza .boton-tonal { width: 100%; } }
.ph-dia li { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; padding: 8px 14px; font-size: 14px; font-weight: 600; color: var(--text-strong); box-shadow: inset 0 1px 0 var(--hairline); }
.ph-dia li small { display: block; font-size: 12px; font-weight: 500; color: var(--text-faint); }
.ph-dia li b { font-size: 17px; white-space: nowrap; }
.ph-dia li b small { display: inline; color: var(--text-muted); }
.ph-dia li b.record { color: var(--record); }

.pm { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
.pm-privada { font-size: 12px; line-height: 1.35; color: var(--text-muted); }
.pm-cabeza { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.pm-cabeza p { font-size: 20px; font-weight: 800; color: var(--text-strong); line-height: 1.2; }
.pm-cabeza p span { display: block; font-size: 13px; font-weight: 500; color: var(--text-muted); }
.pm-toca { display: grid; justify-items: start; gap: 4px; }
.pm-toca p { font-size: 24px; font-weight: 800; color: var(--text-strong); }
.pm-toca span { font-size: 14px; color: var(--text-muted); }
.pm-toca .boton-pildora { width: 100%; margin-top: 10px; min-height: 50px; }
.pm-tabla { border-radius: 18px; background: var(--surface-2); box-shadow: var(--placa-canto); overflow: hidden; }
.pm-tabla li { display: grid; grid-template-columns: minmax(min-content, 1fr) auto auto minmax(2.6em, auto); gap: 0 8px; align-items: baseline; padding: 11px 14px; font-size: 14px; font-weight: 600; color: var(--text-strong); }
.pm-tabla li + li { box-shadow: inset 0 1px 0 var(--hairline); }
.pm-cuando { grid-column: 1 / -1; font-size: 12px; font-weight: 500; color: var(--text-faint); }
.pm-tabla b { font-size: 20px; white-space: nowrap; }
.pm-tabla b small { font-size: 12px; font-weight: 500; color: var(--text-muted); }
.pm-antes { font-size: 15px; font-weight: 500; color: var(--text-faint); }
.pm-cambio { font-size: 13px; font-weight: 700; color: var(--text-muted); text-align: right; white-space: nowrap; }
.pm-comparador > span { position: absolute; bottom: 10px; left: 10px; font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: rgba(0, 0, 0, .62); color: #fff; pointer-events: none; }
.pm-comparador > span.der { left: auto; right: 10px; }
.pm-chips > span { width: 100%; font-size: 13px; font-weight: 600; color: var(--text-muted); }
.pm-contra, .pm-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.pm-contra button, .pm-chips button { min-height: 44px; padding: 0 14px; border-radius: 999px; font-size: 13px; font-weight: 600; color: var(--text-muted); background: var(--surface-2); }
.pm-contra button.activo, .pm-chips button.activo { background: var(--accion-fondo); color: var(--accion-tinta); }
.pm .chequeo-anotar, .pm-pasos .chequeo-anotar { margin: 0; }
.pm-comparador { position: relative; aspect-ratio: 3 / 4; border-radius: 22px; overflow: hidden; background: var(--panel-sunken); }
.pm-comparador img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.pm-comparador img.antes { clip-path: inset(0 calc(100% - var(--p)) 0 0); }
.pm-comparador > i { position: absolute; top: 0; bottom: 0; left: var(--p); width: 2px; margin-left: -1px; background: #fff; pointer-events: none; }
.pm-comparador > i::after { content: "‹ ›"; position: absolute; top: 50%; left: 50%; width: 44px; height: 44px; margin: -22px; border-radius: 999px; display: grid; place-items: center; background: #fff; color: #17181b; font-size: 17px; font-weight: 800; }
.pm-comparador input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: ew-resize; touch-action: pan-y; }
.pm-comparador:focus-within { outline: 2px solid var(--tono); outline-offset: 2px; }
.pm-tira { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 2px; }
.pm-tira button { flex: 0 0 58px; display: grid; gap: 4px; justify-items: center; font-size: 12px; color: var(--text-muted); }
.pm-tira img, .pm-tira .nueva b { width: 58px; height: 76px; border-radius: 12px; object-fit: cover; }
.pm-tira .activo img { box-shadow: 0 0 0 2px var(--tono); }
.pm-tira .nueva b { display: grid; place-items: center; font-size: 24px; font-weight: 500; background: var(--accion-fondo); color: var(--accion-tinta); }
.pm-primera { display: grid; justify-items: center; align-content: center; gap: 4px; aspect-ratio: 3 / 4; border-radius: 22px; background: var(--panel-sunken); box-shadow: inset 0 0 0 1px var(--hairline); font-size: 13px; color: var(--text-muted); }
.pm-primera .pm-maniqui { height: 250px; opacity: .55; margin-bottom: 14px; }
.pm-primera b { padding: 12px 22px; border-radius: 999px; font-size: 15px; background: var(--accion-fondo); color: var(--accion-tinta); }
.pm-maniqui polygon { fill: var(--hairline-fuerte); }
.pm-silueta { position: relative; width: min(100%, 420px); height: 420px; margin: 0 auto; }
.pm-silueta svg { position: absolute; inset: 0; margin: 0 auto; height: 100%; width: 190px; overflow: visible; }
.pm-cintas .cinta { fill: none; stroke: var(--tono); stroke-width: 2.2; stroke-linecap: round; opacity: .6; }
.pm-cintas .guia { fill: none; stroke: var(--hairline-fuerte); stroke-width: .5; }
.pm-cintas .activa .cinta { opacity: 1; stroke-width: 3; }
.pm-cintas .vacia .cinta { stroke: var(--text-faint); stroke-dasharray: 2 3; }
.pm-cartel { display: grid; gap: 0; min-height: 44px; text-align: left; padding: 6px 8px; border-radius: 12px; }
.pm-silueta .pm-cartel { position: absolute; transform: translateY(-50%); min-width: 70px; }
@media (max-width: 360px) { .pm-silueta { height: 340px; } .pm-silueta svg { width: 160px; } }
.pm-cartel.izq { left: 0; } .pm-cartel.der { right: 0; }
.pm-cartel small { font-size: 12px; color: var(--text-muted); }
.pm-cartel b { font-size: 21px; line-height: 1.1; color: var(--text-strong); white-space: nowrap; }
.pm-cartel b i { font-size: 12px; font-style: normal; font-weight: 500; color: var(--text-muted); }
.pm-cartel b.vacia { font-size: 14px; color: var(--tono); }
.pm-cartel em { font-size: 13px; font-style: normal; font-weight: 700; color: var(--text-muted); }
.pm-silueta .pm-cartel.activo { background: var(--surface-3); }
.pm-balanza { display: flex; align-items: baseline; justify-content: center; gap: 10px; padding: 12px; border-radius: 16px; background: var(--surface-2); box-shadow: var(--placa-canto); }
.pm-balanza.activo { background: var(--surface-3); }
.pm-detalle { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
.pm-detalle p { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 10px; font-size: 13px; color: var(--text-muted); }
.pm-detalle p b { font-size: 16px; color: var(--text-strong); }
.pm-detalle p button { margin-left: auto; }
.pm-linea { fill: none; stroke: var(--tono); stroke-width: 2; }
.pm-detalle circle { fill: var(--tono); }
.pm-detalle circle.ultimo { stroke: var(--surface-1); stroke-width: 2; }
.pm-detalle text { font-size: 13px; font-weight: 700; fill: var(--text-strong); }
.pm-foto-fila { display: flex; align-items: center; gap: 12px; }
.pm-foto-fila img { width: 44px; height: 58px; object-fit: cover; border-radius: 10px; }
.pm-foto-fila p { flex: 1; min-width: 0; }
.pm-fondo { position: fixed; inset: 0; z-index: 150; background: rgba(0, 0, 0, .72); display: flex; align-items: flex-end; justify-content: center; }
.pm-pasos { width: min(560px, 100%); max-height: 94dvh; overflow-y: auto; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 12px; padding: 16px 16px max(20px, env(safe-area-inset-bottom)); border-radius: 26px 26px 0 0; background: var(--surface-1); text-align: center; }
.pm-pasos > * { width: 100%; }
.pm-pasos .enlace-suave { justify-content: center; }
.pm-pasos-arriba { display: flex; align-items: center; gap: 12px; }
.pm-pasos-arriba div { flex: 1; display: flex; gap: 6px; }
.pm-pasos-arriba i { flex: 1; height: 4px; border-radius: 4px; background: var(--surface-3); }
.pm-pasos-arriba i.lleno { background: var(--tono); }
.pm-pasos-arriba button { width: 44px; height: 44px; color: var(--text-muted); }
.pm-pregunta { font-size: 24px; font-weight: 800; color: var(--text-strong); line-height: 1.15; }
.pm-ayuda { font-size: 14px; color: var(--text-muted); margin-top: -6px; }
.pm-pasos .pm-guia { width: 150px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 16px; }
.pm-pasos .boton-pildora { min-height: 50px; }
.pm-camara { position: fixed; inset: 0; z-index: 170; background: #0b0c0e; color: #fff; display: flex; flex-direction: column; gap: 14px; padding: max(12px, env(safe-area-inset-top)) 12px max(18px, env(safe-area-inset-bottom)); }
.pm-camara-arriba { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; }
.pm-camara-arriba button { width: 44px; height: 44px; font-size: 16px; }
.pm-visor { position: relative; width: min(100%, calc((100dvh - 270px) * .75)); aspect-ratio: 3 / 4; flex-shrink: 0; margin: 0 auto; border-radius: 22px; overflow: hidden; background: #1b1d21; }
.pm-visor video, .pm-visor img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.pm-visor video.espejo { transform: scaleX(-1); }
.pm-visor > p { position: absolute; left: 20px; right: 20px; top: 40%; text-align: center; font-size: 15px; }
.pm-visor > b { position: absolute; inset: 0; display: grid; place-items: center; font-size: 140px; text-shadow: 0 2px 24px rgba(0, 0, 0, .6); }
.pm-opacidad { display: flex; align-items: center; gap: 14px; padding: 0 8px; font-size: 13px; min-height: 44px; white-space: nowrap; }
.pm-opacidad input { flex: 1; min-width: 0; height: 44px; accent-color: #fff; }
.pm-camara-abajo { margin-top: auto; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; justify-items: center; font-size: 14px; font-weight: 600; }
.pm-galeria, .pm-girar { min-height: 44px; display: flex; align-items: center; cursor: pointer; }
.pm-disparo { width: 74px; height: 74px; border-radius: 999px; border: 4px solid #fff; padding: 4px; }
.pm-disparo span { width: 100%; height: 100%; display: grid; place-items: center; border-radius: 999px; background: #fff; color: #17181b; font-size: 15px; font-weight: 800; }
.pm-disparo:disabled { opacity: .35; }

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
.ev-aro { fill: var(--panel-sunken); stroke: var(--text-faint); stroke-width: 1.5; }
.ev-semana { stroke: var(--text-faint); stroke-width: 4; stroke-linecap: round; opacity: .55; }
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
.ev-nota { padding: 0 18px 16px; font-size: 13px; color: var(--text-muted); }
.ev-pie { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0 14px; font-size: 13px; color: var(--text-muted); }
@media (max-width: 360px) { .ev-cabeza { gap: 2px 6px; padding: 14px 14px 0 18px; } .ev-numero { gap: 4px; } .ev-numero b { font-size: 42px; } .ev-cambio b { font-size: 14px; } .pm-elegir { gap: 0; } }
@media (prefers-reduced-motion: reduce) { .ev-linea { animation: none; } }
.pm-elegir { display: grid; grid-template-columns: repeat(auto-fit, minmax(52px, 1fr)); gap: 6px; }
.pm-elegir button { display: grid; gap: 1px; justify-items: center; min-height: 56px; padding: 8px 4px; border-radius: 16px; font-size: 12px; color: var(--text-muted); }
.pm-elegir b { font-size: 19px; line-height: 1.1; color: var(--text-muted); }
.pm-elegir button[aria-selected="true"] { background: var(--surface-3); }
.pm-elegir button[aria-selected="true"] b { color: var(--text-strong); }
`;
