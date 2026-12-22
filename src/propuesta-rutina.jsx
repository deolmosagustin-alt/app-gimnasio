/* PROPUESTA DE RUTINA (22/12, rama previa-rutina; no va a main así).
   Pedido: "hay que simplificar, hacerlo lo más utilizable posible la parte de
   rutina". Tres direcciones sobre la misma pestaña, con un selector que sólo
   existe en desarrollo y en la vista previa. Las tres comparten lo común:
     · la placa del día se pliega a una franja mientras entrenás (la escena se
       ve antes de empezar; durante la sesión, la barra y el nombre);
     · lo de cada ejercicio que no es anotar la serie (aproximaciones, % del
       1RM, esfuerzo, nota, a un lado, técnica) va en un solo renglón de
       fichas al pie de la tarjeta, cerrado: se abre lo que tocás;
     · "A un lado" está en ese renglón en TODOS los ejercicios (antes sólo en
       los que esUnilateral reconocía), a un toque.
   Y cada una cambia la forma de anotar:
     · A, "Lo justo": la serie en el visor, una por vez, como hoy.
     · B, "La planilla": cada serie que falta trae su ✓ en el renglón, con lo
       de hoy ya escrito (como Hevy y Strong): se anota sin abrirla.
     · C, "El dock anota": abajo dice qué serie sigue y con qué, y su ✓ la
       guarda sin abrir la tarjeta ni volver a scrollear.
   La que elija se pasa a App.jsx sin el selector y este archivo se va. */
import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, ChevronDown, Flame, Percent, Activity, StickyNote, ArrowLeftRight, SquarePlay, Trophy } from "lucide-react";

export const CLAVE_PROPUESTA_RUTINA = "modusfit_propuesta_rutina";
const EVENTO = "modusfit-propuesta-rutina";
// Sólo en desarrollo y en la vista previa de Vercel (la dirección de una rama
// lleva "git-<rama>"): en la versión publicada el selector no existe y todo
// queda como hoy.
export const HAY_PROPUESTAS = (() => {
  if (import.meta.env.DEV) return true;
  try { return /-git-(previa|vista-previa)/.test(window.location.hostname); } catch { return false; }
})();
const leer = () => {
  if (!HAY_PROPUESTAS) return "";
  try {
    const q = new URLSearchParams(window.location.search).get("propuesta");
    if (q != null) { if (q) localStorage.setItem(CLAVE_PROPUESTA_RUTINA, q); else localStorage.removeItem(CLAVE_PROPUESTA_RUTINA); }
    const v = localStorage.getItem(CLAVE_PROPUESTA_RUTINA) || "";
    return ["a", "b", "c"].includes(v) ? v : "";
  } catch { return ""; }
};
let ACTUAL = leer();
const oyentes = new Set();
const suscribir = (f) => { oyentes.add(f); return () => oyentes.delete(f); };
export function usePropuestaRutina() {
  return useSyncExternalStore(suscribir, () => ACTUAL, () => "");
}
export const propuestaRutina = () => ACTUAL;
const poner = (v) => {
  try { if (v) localStorage.setItem(CLAVE_PROPUESTA_RUTINA, v); else localStorage.removeItem(CLAVE_PROPUESTA_RUTINA); } catch { /* */ }
  ACTUAL = v; oyentes.forEach((f) => f()); window.dispatchEvent(new Event(EVENTO));
};
// Lo que trae cada dirección.
export const RASGOS = {
  "": {},
  a: { herramientas: true, placaPlegada: true },
  b: { herramientas: true, placaPlegada: true, planilla: true },
  c: { herramientas: true, placaPlegada: true, dockAnota: true },
};
export const rasgos = (v) => RASGOS[v] || {};

const NOMBRES = { "": "Como está hoy", a: "Lo justo", b: "La planilla", c: "El dock anota" };
export function SelectorPropuestaRutina() {
  const v = usePropuestaRutina();
  if (!HAY_PROPUESTAS) return null;
  return (
    <div className="rp-selector" role="tablist" aria-label="Propuesta de Rutina">
      {[["", "Hoy"], ["a", "A"], ["b", "B"], ["c", "C"]].map(([k, l]) => (
        <button key={k || "hoy"} role="tab" aria-selected={v === k} onClick={() => poner(k)} className={v === k ? "activo" : ""} title={NOMBRES[k]}>{l}</button>
      ))}
      <span className="rp-selector-nombre">{NOMBRES[v]}</span>
    </div>
  );
}

/* LAS HERRAMIENTAS DEL EJERCICIO: un renglón de fichas al pie de la tarjeta.
   Cerradas no ocupan más que un renglón; la que tocás se abre arriba de la
   fila (la mayoría vive adentro de la serie en foco) y se cierra al tocarla
   otra vez. "A un lado" no abre nada: se prende y se apaga con un toque. */
export function HerramientasEjercicio({ items, abierta, onAbrir }) {
  if (!items.length) return null;
  const ICONOS = { aprox: Flame, "1rm": Percent, rpe: Activity, nota: StickyNote, lado: ArrowLeftRight, tecnica: SquarePlay };
  return (
    <div className="rp-herramientas" role="group" aria-label="Más de este ejercicio">
      {items.map((it) => {
        const Icono = ICONOS[it.id] || ChevronDown;
        const on = it.prendida ?? abierta === it.id;
        const props = { key: it.id, className: `rp-ficha ${on ? "on" : ""}`, "aria-pressed": it.href ? undefined : on };
        return it.href
          ? <a {...props} href={it.href} target="_blank" rel="noreferrer"><Icono size={14} aria-hidden="true" /><span>{it.texto}</span></a>
          : <button {...props} onClick={() => (it.onClick ? it.onClick() : onAbrir(abierta === it.id ? null : it.id))}><Icono size={14} aria-hidden="true" /><span>{it.texto}</span></button>;
      })}
    </div>
  );
}

/* LA PRÓXIMA SERIE (dirección C). Cada serie en foco de la sesión se anota
   acá con su orden; el dock muestra la del ejercicio que estás haciendo (el
   último donde guardaste algo, si le quedan series) o, si no, la primera que
   falta. Su ✓ le pide a esa serie que se guarde, como si tocaras el suyo. */
const PROXIMAS = new Map();
let ULTIMO_EJ = null;
let VERSION = 0;
const oyentesProx = new Set();
const avisar = () => { VERSION += 1; oyentesProx.forEach((f) => f()); };
export function publicarProxima(clave, datos) {
  const antes = PROXIMAS.get(clave);
  if (antes && ["reps", "kg", "serie", "orden", "total", "lado", "u", "record", "nombre"].every((k) => antes[k] === datos[k])) return;
  PROXIMAS.set(clave, datos); avisar();
}
export function retirarProxima(clave) { if (PROXIMAS.delete(clave)) avisar(); }
let ULTIMO_ORDEN = -1;
export function marcarEjercicioActual(clave) { const o = PROXIMAS.get(clave)?.orden; if (ULTIMO_EJ !== clave) { ULTIMO_EJ = clave; if (o != null) ULTIMO_ORDEN = o; avisar(); } }
export const EVENTO_ANOTAR = "modusfit-anotar-proxima";
export function useProxima() {
  useSyncExternalStore((f) => { oyentesProx.add(f); return () => oyentesProx.delete(f); }, () => VERSION, () => 0);
  if (ULTIMO_EJ && PROXIMAS.has(ULTIMO_EJ)) return { clave: ULTIMO_EJ, ...PROXIMAS.get(ULTIMO_EJ) };
  // Terminado el que hacías, el que sigue es el próximo que falta DESPUÉS de
  // ese (como completoG en RoutineView, 27/11), y si no queda ninguno, el
  // primero que falta de arriba.
  let despues = null, primero = null;
  for (const [clave, d] of PROXIMAS) {
    if (!primero || d.orden < primero.orden) primero = { clave, ...d };
    if (d.orden > ULTIMO_ORDEN && (!despues || d.orden < despues.orden)) despues = { clave, ...d };
  }
  return despues || primero;
}
export function ProximaEnDock({ proxima }) {
  // Tras un toque, el ✓ queda quieto 900 ms: un doble toque no guarda dos series.
  const [hecho, setHecho] = useState(false);
  useEffect(() => { if (!hecho) return undefined; const t = setTimeout(() => setHecho(false), 900); return () => clearTimeout(t); }, [hecho]);
  if (!proxima) return null;
  const completa = !!proxima.reps && proxima.kg !== "" && proxima.kg != null;
  const valor = completa ? `${proxima.reps} × ${String(proxima.kg).replace(".", ",")}` : "Completala";
  return (
    <div className="rp-proxima" style={{ "--c": proxima.color }}>
      <button className="rp-proxima-texto" onClick={() => proxima.onIr?.()} aria-label={`Ir a ${proxima.nombre}, serie ${proxima.serie} de ${proxima.total}`}>
        <span className="rp-proxima-nombre">{proxima.nombre}</span>
        <span className="rp-proxima-valor"><b className="num-display">{valor}</b> {completa && <small>{proxima.u}</small>}<i>· {proxima.serie} de {proxima.total}{proxima.lado ? ` · ${proxima.lado}` : ""}</i></span>
        {proxima.record && <span className="rp-proxima-record"><Trophy size={11} aria-hidden="true" />{proxima.record}</span>}
      </button>
      <span className="sr-only" role="status">{`Sigue ${proxima.nombre}, serie ${proxima.serie} de ${proxima.total}`}</span>
      {/* Sin reps o kilos, el ✓ abre la serie en vez de guardar a ciegas. */}
      <button disabled={hecho} className={`rp-proxima-check ${hecho ? "hecho" : ""} ${completa ? "" : "abrir"}`} aria-label={completa ? `Guardar ${proxima.nombre}, serie ${proxima.serie}: ${valor} ${proxima.u || ""}${proxima.lado ? `, lado ${proxima.lado}` : ""}` : `Abrir ${proxima.nombre} para completar la serie`}
        onClick={() => { if (!completa) { proxima.onIr?.(); return; } setHecho(true); window.dispatchEvent(new CustomEvent(EVENTO_ANOTAR, { detail: proxima.clave })); }}>
        {completa ? <Check size={22} strokeWidth={2.8} /> : <ChevronDown size={22} />}
      </button>
    </div>
  );
}

export const CSS_PROPUESTA_RUTINA = `
.rp-selector { position: relative; z-index: 3; display: flex; align-items: center; gap: 4px; width: max-content; max-width: 100%; margin: 0 auto; padding: 4px; border-radius: 999px; background: var(--surface-3); box-shadow: var(--placa-canto), 0 6px 18px rgba(0,0,0,.25); }
.rp-selector button { min-width: 40px; height: 32px; padding: 0 10px; border-radius: 999px; font-size: 13px; font-weight: 700; color: var(--text-muted); }
.rp-selector button::after { content: ""; position: absolute; inset: -6px -2px; }
.rp-selector button { position: relative; }
.rp-selector button.activo { background: var(--accion-fondo); color: var(--accion-tinta); }
.rp-selector-nombre { padding: 0 10px 0 4px; font-size: 12px; font-weight: 600; color: var(--text-faint); white-space: nowrap; }

/* Las fichas del pie de la tarjeta. */
.rp-herramientas { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0 0; padding: 0; }
.rp-herramientas::-webkit-scrollbar { display: none; }
.rp-ficha { flex: none; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 12px; border-radius: 999px; font-size: 13px; font-weight: 600; color: var(--text-muted); background: var(--panel-sunken); box-shadow: inset 0 0 0 1px var(--hairline); position: relative; }
.rp-ficha .lucide { color: var(--text-faint); }
.rp-ficha.on { background: color-mix(in oklab, var(--c, var(--tono)) 18%, var(--surface-2)); color: var(--text-strong); }
.rp-ficha.on .lucide { color: color-mix(in oklab, var(--c, var(--tono)) 72%, white); }
.light-mode .rp-ficha.on .lucide { color: color-mix(in oklab, var(--c, var(--tono)) 70%, black); }
.rp-ficha:active { transform: scale(.95); }
.rp-herr-abierta { margin-top: 10px; }

/* Lo que se va a las fichas, fuera de la vista mientras no lo abras. */
.rp-con-herr .aproximaciones-abrir,
.rp-con-herr .ejercicio-tecnica { display: none; }

/* La placa del día, plegada durante la sesión: el nombre y la barra en una
   franja; la cinta, el cinturón y el collarín esperan a la próxima vez. */
.rp-placa-plegada .dia-hero .escena-placa { padding-top: 14px !important; padding-bottom: 4px !important; min-height: 0 !important; }
.rp-placa-plegada .dia-hero .cinturon-pared,
.rp-placa-plegada .dia-hero .collarin-suelto,
.rp-placa-plegada .dia-hero .tarima-cinta,
.rp-placa-plegada .dia-hero .dia-chip,
.rp-placa-plegada .dia-hero .nota-descarga { display: none !important; }
.rp-placa-plegada .dia-hero .barra-protagonista-titulo { font-size: clamp(28px, 9vw, 40px) !important; }
.rp-placa-plegada .dia-hero .escena-placa { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 4px; align-items: center; padding-right: 64px !important; }
.rp-placa-plegada .dia-hero .escena-placa > * { grid-column: 1 / -1; }
.rp-placa-plegada .dia-hero .escena-placa > .dia-titulo { grid-column: 1; margin: 0; }
.rp-placa-plegada .dia-hero .escena-placa > .cinta-con-sello { grid-column: 2; justify-self: start; margin: 0; }
.rp-placa-plegada .dia-hero .sello-semana { transform: scale(.62); transform-origin: left center; }
.rp-placa-plegada .dia-hero .escena-barra { margin: 4px -84px 0 -20px !important; padding-bottom: 16px !important; }
.rp-placa-plegada .dia-hero .dia-reset { top: 10px; }

/* B, la planilla: el renglón de una serie que falta, con lo de hoy escrito y
   su ✓. */
.rp-planilla-fila { display: flex; align-items: center; gap: 6px; padding-right: 6px !important; }
.rp-planilla-fila .rp-planilla-tocar { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; min-height: 52px; text-align: left; }
.rp-planilla-valor { display: inline-flex; align-items: baseline; gap: 3px; }
.rp-planilla-valor b { font-size: 1.25rem; font-weight: 650; font-stretch: 84%; color: var(--text-strong); line-height: 1; }
.rp-planilla-valor i { font-style: normal; font-size: 0.8125rem; color: var(--text-faint); margin: 0 2px; }
.rp-planilla-valor small { font-size: 0.75rem; font-weight: 500; color: var(--text-muted); }
.rp-planilla-antes { margin-left: auto; min-width: 0; display: inline-flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; column-gap: 8px; row-gap: 2px; font-size: 0.8125rem; color: var(--text-faint); white-space: nowrap; }
.rp-planilla-antes .lucide { margin-right: 3px; }
.rp-planilla-record { display: inline-flex; align-items: center; color: var(--record, #d9b45a); }
.rp-planilla-check { flex: none; width: 44px; height: 44px; border-radius: 999px; display: grid; place-items: center; color: var(--text-muted); background: var(--surface-3); }
.rp-planilla-check:active { transform: scale(.92); background: var(--accion-fondo); color: var(--accion-tinta); }

/* C, el dock que anota. */
.rp-proxima { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
.dock-una-fila .rp-proxima { padding-left: 14px; }
.session-bar-dock .dock-tarjeta:has(.rp-proxima) { width: auto !important; margin-left: 0 !important; border-radius: 28px !important; }
.dock-una-fila:has(> .rp-proxima) > .boton-finalizar { position: relative; width: 44px; height: 44px; padding: 0; justify-content: center; gap: 0; margin: 0 8px 0 4px; }
.dock-una-fila:has(> .rp-proxima) > .boton-finalizar span { display: none; }
.dock-una-fila .rp-proxima { padding-top: 6px; padding-bottom: 6px; }
.rp-proxima-fila { padding: 8px 10px 6px 14px; border-bottom: 1px solid var(--hairline); }
.rp-proxima-texto { flex: 1; min-width: 0; display: grid; gap: 1px; text-align: left; min-height: 44px; align-content: center; }
.rp-proxima-nombre { font-size: 13px; font-weight: 600; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rp-proxima-valor { display: flex; align-items: baseline; gap: 4px; white-space: nowrap; min-width: 0; }
.rp-proxima-valor b { font-size: 22px; font-weight: 700; color: var(--text-strong); line-height: 1; }
.rp-proxima-valor small { font-size: 12px; color: var(--text-muted); }
.rp-proxima-valor i { font-style: normal; font-size: 12px; color: var(--text-faint); overflow: hidden; text-overflow: ellipsis; }
.rp-proxima-check { flex: none; width: 48px; height: 48px; border-radius: 999px; display: grid; place-items: center; background: color-mix(in oklab, var(--c, var(--tono)) 72%, white); color: #0c0d10; transition: transform var(--dur-toque, 100ms); }
.rp-proxima-check:active { transform: scale(.92); }
.rp-proxima-check.hecho { background: #34d399; }
.rp-proxima-check.abrir { background: var(--surface-3); color: var(--text-strong); }
.rp-proxima-record { display: inline-flex; align-items: center; gap: 3px; font-size: 12px; color: var(--record, #d9b45a); }
`;
