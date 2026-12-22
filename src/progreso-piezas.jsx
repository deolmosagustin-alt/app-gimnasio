/* LAS PIEZAS NUEVAS DE PROGRESO (21/12, elegidas por el usuario de la
   propuesta https://claude.ai/artifact/85F3pzGfwik4RDTXBUoJ8o):
   - El resumen del ciclo es EL ABANICO: cada ejercicio sale de tu mejor marca
     de antes del ciclo y termina en cuánto cambió. Pedido: "vamos con esa…
     más limpio, tiene muchas letras".
   - Medidas es EL CHEQUEO: peso, cintura y una foto cada cuatro semanas, y la
     comparación con el chequeo anterior, en números y sin veredictos
     (decir "perdés grasa" con una cinta métrica sería un dato de salud que
     no tenemos).
   La lógica sin React vive en `progreso.js`, con pruebas. */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { kgToDisplay, displayToKg, todayStr } from "./utils";
import { resumenDeCiclo } from "./entrenamiento.js";
import { escalaAbanico, chequeosDeMedidas, estadoDelChequeo, valorDelChequeo, medidaValida } from "./progreso.js";

const coma = (n, d = 1) => (n == null || !isFinite(n) ? "–" : Number(n).toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: d }));
const signo = (n, d = 1) => (n > 0 ? `+${coma(n, d)}` : n < 0 ? `−${coma(Math.abs(n), d)}` : "0");
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const corta = (iso) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;
const larga = (iso) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1]}`;

function useAncho(ref) {
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

/* ============================================================================
   EL ABANICO
   ========================================================================== */
export function CicloAbanico({ logs, fechas, unidad = "kg", nombreDe }) {
  const datos = useMemo(() => resumenDeCiclo(logs, fechas.desde, fechas.hasta), [logs, fechas]);
  const filas = datos.filas.map((f) => ({ ...f, nombre: nombreDe(f.id) })).filter((f) => f.nombre);
  const lineas = filas.filter((f) => f.cambio != null).sort((a, b) => b.cambio - a.cambio);
  const nuevos = filas.filter((f) => f.nuevo);
  const records = lineas.filter((f) => f.esRecord).length;
  const [sel, setSel] = useState(null);
  const elegida = lineas.find((f) => f.id === sel) || lineas[0] || null;
  const u = unidad === "lbs" ? "lb" : "kg";
  const marca = (m, corporal) => (corporal ? `${m.reps} reps` : `${m.reps} × ${coma(kgToDisplay(m.kg, unidad))}`);

  if (!filas.length) return <p className="abanico-vacio">Todavía no hay series anotadas en este ciclo.</p>;
  // El primer ciclo no tiene con qué compararse: sus marcas, y nada más.
  if (!lineas.length) {
    return (
      <div className="abanico">
        <div className="abanico-titular"><b className="num-display">{nuevos.length}</b><span>primeras marcas<small>El próximo ciclo vas a ver cuánto subiste</small></span></div>
        <ul className="abanico-lista">
          {nuevos.map((f) => <li key={f.id}><span className="abanico-nombre">{f.nombre}</span><span className="abanico-marca num-display">{marca(f.ahora, f.corporal)}{f.corporal ? "" : ` ${u}`}</span></li>)}
        </ul>
      </div>
    );
  }
  return (
    <div className="abanico">
      <div className="abanico-titular">
        <b className="num-display">{records}</b>
        <span>{records === 1 ? "récord" : "récords"}<small>de {lineas.length} ejercicios</small></span>
      </div>
      <Abanico lineas={lineas} elegida={elegida} onElegir={setSel} />
      {elegida && (
        <div className={`abanico-foco ${elegida.esRecord ? "record" : ""}`} aria-live="polite">
          <p className="abanico-foco-nombre">{elegida.nombre}</p>
          <p className="abanico-foco-marca num-display">{marca(elegida.antes, elegida.corporal)}<span aria-hidden="true"> → </span><span className="sr-only"> a </span>{marca(elegida.ahora, elegida.corporal)}{!elegida.corporal && <small> {u}</small>}</p>
          <span className={`abanico-cambio ${elegida.cambio > 0 ? "sube" : ""}`}>{signo(elegida.cambio)} %</span>
        </div>
      )}
      <ul className="abanico-lista" aria-label="Ejercicios">
        {lineas.map((f) => (
          <li key={f.id}>
            <button aria-pressed={f.id === elegida?.id} onClick={() => setSel(f.id)} className={f.id === elegida?.id ? "activa" : ""}>
              <span className="abanico-nombre">{f.nombre}{f.esRecord && <span className="sr-only">, récord</span>}</span>
              <span className={`abanico-cambio ${f.cambio > 0 ? "sube" : ""}`}>{signo(f.cambio)} %</span>
            </button>
          </li>
        ))}
        {nuevos.map((f) => (
          <li key={f.id}><span className="abanico-fila-quieta"><span className="abanico-nombre">{f.nombre}</span><span className="abanico-cambio">nuevo</span></span></li>
        ))}
      </ul>
    </div>
  );
}

// El dibujo: todas las líneas salen del mismo punto (tu marca de antes) y
// terminan en su cambio. Un cambio muy grande (un ejercicio a peso corporal
// de 5 a 20 reps) no aplasta al resto: la escala va hasta el 90 % de los
// cambios y lo que pasa de ahí queda en el borde, con una flecha.
function Abanico({ lineas, elegida, onElegir }) {
  const ref = useRef(null);
  const w = useAncho(ref);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const esc = escalaAbanico(lineas.map((f) => f.cambio));
  const H = 210, arriba = 12, abajo = 24, derecha = 44;
  const x0 = 8, x1 = Math.max(120, w - derecha);
  const y = (v) => arriba + (1 - (v - esc.lo) / (esc.hi - esc.lo)) * (H - arriba - abajo);
  const curva = (v) => `M${x0},${y(0)} C${x0 + (x1 - x0) * 0.42},${y(0)} ${x0 + (x1 - x0) * 0.58},${y(v)} ${x1},${y(v)}`;
  const ordenadas = [...lineas].sort((a, b) => (a.id === elegida?.id) - (b.id === elegida?.id));
  return (
    <div ref={ref} className="abanico-grafica">
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label={`Cambio de cada ejercicio desde tu mejor marca de antes del ciclo: ${lineas.map((f) => `${f.nombre} ${signo(f.cambio)} %`).join(", ")}`}>
          <defs>
            <marker id={`${uid}-f`} viewBox="0 0 6 6" refX="3" refY="3" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0L6,3L0,6Z" className="abanico-flecha" /></marker>
          </defs>
          {esc.marcas.map((t) => (
            <g key={t}>
              <line x1={x0} x2={x1} y1={y(t)} y2={y(t)} className={t === 0 ? "abanico-cero" : "abanico-raya"} />
              <text x={x1 + 8} y={y(t) + 4} className="abanico-eje">{t > 0 ? `+${t}` : t === 0 ? "0" : `−${-t}`} %</text>
            </g>
          ))}
          {ordenadas.map((f) => {
            const v = Math.max(esc.lo, Math.min(esc.hi, f.cambio));
            const on = f.id === elegida?.id;
            const fuera = v !== f.cambio;
            const clase = on ? (f.esRecord ? "record" : "elegida") : f.cambio > 0 ? "sube" : "baja";
            return (
              <g key={f.id} className={`abanico-linea ${clase}`} onClick={() => onElegir(f.id)}>
                <path d={curva(v)} className="abanico-toque" />
                <path d={curva(v)} className="abanico-trazo" markerEnd={fuera ? `url(#${uid}-f)` : undefined} />
                {!fuera && <circle cx={x1} cy={y(v)} r={on ? 4.5 : 2.6} className="abanico-punta" />}
              </g>
            );
          })}
          <circle cx={x0} cy={y(0)} r="4" className="abanico-origen" />
          <text x={x0} y={H - 5} className="abanico-eje">antes</text>
          <text x={x1} y={H - 5} textAnchor="end" className="abanico-eje">este ciclo</text>
        </svg>
      )}
    </div>
  );
}

/* ============================================================================
   EL CHEQUEO
   ========================================================================== */
const TIPOS = [
  { k: "weight", l: "Peso", paso: 0.1 },
  { k: "waist", l: "Cintura", paso: 0.5 },
  { k: "chest", l: "Pecho", paso: 0.5 },
  { k: "arm", l: "Brazo", paso: 0.5 },
  { k: "leg", l: "Pierna", paso: 0.5 },
];
const DE_FABRICA = { weight: 70, waist: 80, chest: 95, arm: 32, leg: 55 };

export function MedidasChequeo({ measurements = {}, photos = [], unidad = "kg", onAddMeasurement, onDeleteMeasurement, onAddPhoto, onDeletePhoto, capa = null }) {
  const hoy = todayStr();
  const u = unidad === "lbs" ? "lb" : "kg";
  const unidadDe = (k) => (k === "weight" ? u : "cm");
  // Lo que se muestra va en la unidad de quien mira; el peso se guarda en kg.
  const enPantalla = (k, v) => (v == null ? null : k === "weight" ? kgToDisplay(v, unidad) : v);
  const chequeos = useMemo(() => chequeosDeMedidas(measurements, photos), [measurements, photos]);
  const estado = estadoDelChequeo(chequeos, hoy);
  const actual = estado.actual; // el chequeo en curso (de los últimos 7 días), si hay
  const anterior = estado.anterior;
  const [abierto, setAbierto] = useState(null);
  const [mas, setMas] = useState(false);
  const [foto, setFoto] = useState(null);
  const [editando, setEditando] = useState(null);
  const [borrar, setBorrar] = useState(null);
  const [errorFoto, setErrorFoto] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const inputFoto = useRef(null);
  const ultimoDe = (k) => { const h = [...(measurements[k] || [])].sort((a, b) => (a.date < b.date ? 1 : -1)); return h[0] || null; };
  const hechoHoy = (k) => !!actual && valorDelChequeo(measurements, k, actual) != null;
  const fotosDelChequeo = (c) => (c ? photos.filter((p) => c.fechas.includes(p.date)).sort((a, b) => (a.date < b.date ? 1 : -1)) : []);
  const fotoDelChequeo = (c) => fotosDelChequeo(c)[0] || null;
  // Lo que se anota pasa por los topes en kg o cm.
  const valida = (k, v) => medidaValida(k, k === "weight" ? displayToKg(v, unidad) : v);
  const fotoActual = fotoDelChequeo(actual);
  const elegirFoto = async (file) => {
    if (!file) return;
    setSubiendo(true); setErrorFoto(false);
    try { await onAddPhoto?.(file); } catch { setErrorFoto(true); } finally { setSubiendo(false); }
  };
  const pasos = [
    { k: "weight", l: "Peso" },
    { k: "waist", l: "Cintura" },
  ];
  const extras = TIPOS.filter((t) => !["weight", "waist"].includes(t.k));
  const titulo = estado.faltan <= 0 ? (actual ? "Chequeo de hoy" : "Te toca hoy") : larga(estado.proximo);

  return (
    <section className="tarjeta-tonal chequeo p-4" aria-label="Chequeo de medidas">
      <div className="chequeo-cabeza">
        <span className="sr-only">{estado.faltan > 0 ? `Faltan ${estado.faltan} días para el próximo chequeo.` : ""}</span>
        <div className="chequeo-anillo" style={{ "--f": estado.avance }} aria-hidden="true">
          <b className="num-display">{Math.max(0, estado.faltan)}</b><small>{estado.faltan === 1 ? "día" : "días"}</small>
        </div>
        <div className="min-w-0">
          <p className="chequeo-rotulo">{chequeos.length ? "Próximo chequeo" : "Tu primer chequeo"}</p>
          <p className="chequeo-fecha">{chequeos.length ? titulo : "Hoy"}</p>
          <p className="chequeo-sub">Cada 4 semanas: peso, cintura y una foto</p>
        </div>
      </div>

      <ul className="chequeo-pasos">
        {pasos.map((p, i) => {
          const hecho = hechoHoy(p.k);
          const ult = ultimoDe(p.k);
          return (
            <li key={p.k}>
              <button className={`chequeo-paso ${hecho ? "hecho" : ""}`} aria-expanded={abierto === p.k} onClick={() => setAbierto(abierto === p.k ? null : p.k)}>
                <span className="chequeo-paso-n" aria-hidden="true">{hecho ? <Tilde /> : i + 1}</span>
                <span className="chequeo-paso-nombre">{p.l}{hecho && <span className="sr-only">, anotado en este chequeo</span>}</span>
                <span className="chequeo-paso-valor num-display">{ult ? `${coma(enPantalla(p.k, ult.value))} ${unidadDe(p.k)}` : ""}</span>
              </button>
              {abierto === p.k && <Anotar tipo={p.k} unidad={unidadDe(p.k)} decimales={p.k === "weight" && unidad === "lbs" ? 2 : 1} valida={(v) => valida(p.k, v)} inicial={enPantalla(p.k, ult?.value) ?? (p.k === "weight" ? kgToDisplay(DE_FABRICA.weight, unidad) : DE_FABRICA[p.k])} onGuardar={(v) => { onAddMeasurement?.(p.k, p.k === "weight" ? displayToKg(v, unidad) : v); setAbierto(null); }} />}
            </li>
          );
        })}
        <li>
          <button className={`chequeo-paso ${fotoActual ? "hecho" : ""}`} onClick={() => inputFoto.current?.click()} disabled={subiendo}>
            <span className="chequeo-paso-n" aria-hidden="true">{fotoActual ? <Tilde /> : 3}</span>
            <span className="chequeo-paso-nombre">{subiendo ? "Guardando la foto…" : "Foto de frente"}{fotoActual && <span className="sr-only">, agregada en este chequeo</span>}</span>
            {fotoActual && <img src={fotoActual.dataUrl} alt="" className="chequeo-miniatura" />}
          </button>
          <input ref={inputFoto} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { elegirFoto(e.target.files?.[0]); e.target.value = ""; }} />
          {errorFoto && <p className="chequeo-error">No se pudo guardar la foto. Probá con otra.</p>}
        </li>
        <li>
          <button className="chequeo-paso suave" aria-expanded={mas} onClick={() => setMas((x) => !x)}>
            <span className="chequeo-paso-n mas" aria-hidden="true">+</span>
            <span className="chequeo-paso-nombre">Otra medida</span>
          </button>
          {mas && (
            <div className="chequeo-extras">
              <div className="segmentado chico" role="tablist" aria-label="Qué medida">
                {extras.map((t) => <button key={t.k} role="tab" aria-selected={abierto === t.k} className={abierto === t.k ? "activo" : ""} onClick={() => setAbierto(t.k)}>{t.l}</button>)}
              </div>
              {extras.some((t) => t.k === abierto) && <Anotar key={abierto} tipo={abierto} unidad="cm" valida={(v) => valida(abierto, v)} inicial={ultimoDe(abierto)?.value ?? DE_FABRICA[abierto]} onGuardar={(v) => { onAddMeasurement?.(abierto, v); setAbierto(null); setMas(false); }} />}
            </div>
          )}
        </li>
      </ul>

      {anterior && (actual || estado.ultimo) && (() => {
        const ahora = actual || estado.ultimo;
        const filas = TIPOS.map((t) => ({ ...t, a: enPantalla(t.k, valorDelChequeo(measurements, t.k, anterior)), b: enPantalla(t.k, valorDelChequeo(measurements, t.k, ahora)) })).filter((f) => f.a != null && f.b != null);
        const fa = fotoDelChequeo(anterior), fb = fotoDelChequeo(ahora);
        if (!filas.length && !(fa && fb)) return null;
        return (
          <div className="chequeo-comparar">
            <p className="chequeo-titulo">{corta(anterior.desde)} → {corta(ahora.desde)}</p>
            {fa && fb && (
              <div className="chequeo-fotos">
                {[fa, fb].map((f) => <button key={f.id} onClick={() => setFoto(f)} aria-label={`Ver la foto del ${larga(f.date)}`}><img src={f.dataUrl} alt="" /><span>{corta(f.date)}</span></button>)}
              </div>
            )}
            {filas.length > 0 && (
              <ul className="chequeo-tabla">
                {filas.map((f) => (
                  <li key={f.k} aria-label={`${f.l}: de ${coma(f.a)} a ${coma(f.b)} ${unidadDe(f.k)}`}>
                    <span className="chequeo-tabla-nombre">{f.l}</span>
                    <span className="num-display chequeo-tabla-antes">{coma(f.a)}</span>
                    <span className="num-display">{coma(f.b)}</span>
                    <span className="chequeo-cambio">{Math.abs(f.b - f.a) < 0.05 ? "=" : `${signo(f.b - f.a)} ${unidadDe(f.k)}`}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })()}

      {/* Todo lo anotado, chequeo por chequeo: cada medida y su foto
          (nada de lo que se veía en la vista vieja queda sin acceso). */}
      {chequeos.length > 0 && (
        <details className="chequeo-historia">
          <summary>Todos los chequeos <span>{chequeos.length}</span></summary>
          <ul className="chequeo-lista">
            {[...chequeos].reverse().map((c) => {
              const valores = TIPOS.flatMap((t) => (measurements[t.k] || []).filter((x) => c.fechas.includes(x.date) && Number.isFinite(x.value)).map((x) => ({ ...t, date: x.date, v: enPantalla(t.k, x.value) }))).sort((x, y) => (x.date < y.date ? -1 : 1));
              const fs = fotosDelChequeo(c);
              const abiertoEste = editando === c.desde;
              return (
                <li key={c.desde}>
                  <div className="chequeo-lista-cabeza">
                    <span className="chequeo-tabla-nombre">{larga(c.desde)}</span>
                    {valores.length > 0 && <button className="enlace-suave" aria-expanded={abiertoEste} onClick={() => { setEditando(abiertoEste ? null : c.desde); setBorrar(null); }}>{abiertoEste ? "Listo" : "Editar"}</button>}
                  </div>
                  {!abiertoEste && valores.length > 0 && <p className="chequeo-lista-valores">{TIPOS.map((t) => { const x = [...valores].reverse().find((y) => y.k === t.k); return x ? `${t.l} ${coma(x.v)} ${unidadDe(t.k)}` : null; }).filter(Boolean).join(" · ")}</p>}
                  {abiertoEste && (
                    <ul className="chequeo-editar">
                      {valores.map((x) => {
                        const clave = `${x.k}|${x.date}`;
                        return (
                          <li key={clave}>
                            <span>{x.l} · {corta(x.date)}</span>
                            <b className="num-display">{coma(x.v)} {unidadDe(x.k)}</b>
                            <button className={`chequeo-borrar ${borrar === clave ? "seguro" : ""}`} onClick={() => { if (borrar === clave) { onDeleteMeasurement?.(x.k, x.date); setBorrar(null); } else setBorrar(clave); }} aria-label={borrar === clave ? `Confirmar: borrar ${x.l} del ${larga(x.date)}` : `Borrar ${x.l} del ${larga(x.date)}`}>{borrar === clave ? "¿Borrar?" : "✕"}</button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {fs.length > 0 && (
                    <div className="chequeo-lista-fotos">
                      {fs.map((f) => <button key={f.id} className="chequeo-lista-foto" onClick={() => setFoto(f)} aria-label={`Ver la foto del ${larga(f.date)}`}><img src={f.dataUrl} alt="" /></button>)}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </details>
      )}
      {foto && (() => { const v = <VisorFoto foto={foto} onCerrar={() => setFoto(null)} onBorrar={() => { onDeletePhoto?.(foto.id); setFoto(null); }} />; const destino = capa?.(); return destino ? createPortal(v, destino) : v; })()}
    </section>
  );
}

function Tilde() {
  return <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.4l2.6 2.6L11 4.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

// El número con su − y su +, como el visor de la serie. Se puede escribir.
function Anotar({ tipo, unidad, inicial, onGuardar, decimales = 1, valida = () => true }) {
  const paso = TIPOS.find((t) => t.k === tipo)?.paso || 0.5;
  const f = 10 ** decimales;
  const [texto, setTexto] = useState(() => coma(Math.round(inicial * f) / f, decimales));
  const valor = parseFloat(String(texto).replace(",", "."));
  const valido = isFinite(valor) && valor > 0 && valida(valor);
  const mover = (d) => { const base = isFinite(valor) && valor > 0 ? valor : inicial; setTexto(coma(Math.max(paso, Math.round((base + d) * f) / f), decimales)); };
  return (
    <div className="chequeo-anotar">
      <button className="boton-redondo" onClick={() => mover(-paso)} aria-label={`Menos ${coma(paso)}`}>−</button>
      <label className="chequeo-anotar-valor">
        <input inputMode="decimal" value={texto} onChange={(e) => { if (/^\d{0,3}([.,]\d{0,2})?$/.test(e.target.value)) setTexto(e.target.value); }} aria-label={`${TIPOS.find((t) => t.k === tipo)?.l} en ${unidad}`} className="num-display" />
        <small>{unidad}</small>
      </label>
      <button className="boton-redondo" onClick={() => mover(paso)} aria-label={`Más ${coma(paso)}`}>+</button>
      <button className="chequeo-ok" disabled={!valido} onClick={() => onGuardar(Math.round(valor * f) / f)} aria-label={valido ? "Guardar" : "Ese número no parece una medida"}><Tilde /></button>
    </div>
  );
}

function VisorFoto({ foto, onCerrar, onBorrar }) {
  const [seguro, setSeguro] = useState(false);
  useEffect(() => { const f = (e) => e.key === "Escape" && onCerrar(); window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onCerrar]);
  return (
    <div className="chequeo-visor" role="dialog" aria-modal="true" aria-label={`Foto del ${larga(foto.date)}`} onClick={onCerrar}>
      <img src={foto.dataUrl} alt={`Foto del ${larga(foto.date)}`} onClick={(e) => e.stopPropagation()} />
      <div className="chequeo-visor-pie" onClick={(e) => e.stopPropagation()}>
        <span>{larga(foto.date)}</span>
        <button className={`boton-tonal ${seguro ? "peligro" : ""}`} onClick={() => (seguro ? onBorrar() : setSeguro(true))}>{seguro ? "Tocá de nuevo para borrarla" : "Borrar"}</button>
        <button className="boton-pildora" onClick={onCerrar}>Listo</button>
      </div>
    </div>
  );
}

/* ============================================================================
   LOS ESTILOS (van dentro de ANIMATION_CSS, así la letra escala con Perfil)
   ========================================================================== */
export const CSS_PROGRESO = `
/* EL ABANICO (el resumen del ciclo, 21/12) */
.ciclo-hoja { width: min(560px, 100%); max-height: 94dvh; display: flex; flex-direction: column; }
.ciclo-hoja .modal-rutina-cuerpo { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; }
.abanico { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
.abanico-vacio { font-size: 14px; color: var(--text-muted); }
.abanico-titular { display: flex; align-items: center; gap: 12px; }
.abanico-titular b { font-size: 64px; line-height: .9; color: var(--record); }
.abanico-titular span { display: grid; font-size: 19px; font-weight: 800; color: var(--text-strong); line-height: 1.15; }
.abanico-titular small { font-size: 14px; font-weight: 500; color: var(--text-muted); }
.abanico-grafica { width: 100%; }
.abanico-grafica svg { display: block; overflow: visible; }
.abanico-raya { stroke: var(--hairline); stroke-width: 1; }
.abanico-cero { stroke: var(--hairline-fuerte); stroke-width: 1.5; }
.abanico-eje { font-size: 11px; fill: var(--text-faint); }
.abanico-origen { fill: var(--text-strong); }
.abanico-linea { cursor: pointer; }
.abanico-toque { fill: none; stroke: transparent; stroke-width: 16; }
.abanico-trazo { fill: none; stroke-width: 1.6; transition: stroke-width var(--dur-chico) var(--sale); }
.abanico-linea.sube .abanico-trazo { stroke: color-mix(in oklab, var(--tono) 42%, transparent); }
.abanico-linea.baja .abanico-trazo { stroke: var(--hairline-fuerte); }
.abanico-linea.elegida .abanico-trazo { stroke: var(--tono); stroke-width: 3; }
.abanico-linea.record .abanico-trazo { stroke: var(--record); stroke-width: 3; }
.abanico-linea.sube .abanico-punta { fill: color-mix(in oklab, var(--tono) 60%, transparent); }
.abanico-linea.baja .abanico-punta { fill: var(--text-faint); }
.abanico-linea.elegida .abanico-punta { fill: var(--tono); }
.abanico-linea.record .abanico-punta { fill: var(--record); }
.abanico-flecha { fill: var(--text-faint); }
.abanico-linea.elegida .abanico-flecha { fill: var(--tono); }
.abanico-linea .abanico-trazo { animation: abanicoAbre var(--dur-momento) var(--sale) both; stroke-dasharray: 400; }
@keyframes abanicoAbre { from { stroke-dashoffset: 400; } to { stroke-dashoffset: 0; } }
.abanico-foco { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; align-items: center; padding: 12px 14px; border-radius: 18px; background: var(--panel-sunken); box-shadow: inset 0 0 0 1px var(--hairline); }
.abanico-foco-nombre { grid-column: 1 / -1; font-size: 13px; color: var(--text-muted); }
.abanico-foco-marca { font-size: 22px; color: var(--text-strong); line-height: 1.1; white-space: nowrap; min-width: 0; }
.abanico-foco-marca small { font-size: 13px; color: var(--text-muted); }
.abanico-cambio { font-size: 13px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: var(--surface-2); color: var(--text-muted); white-space: nowrap; }
.abanico-cambio.sube { color: #4ade80; background: color-mix(in oklab, #4ade80 13%, transparent); }
.light-mode .abanico-cambio.sube { color: #15803d; background: color-mix(in oklab, #16a34a 12%, transparent); }
.abanico-foco.record .abanico-cambio { color: var(--record); background: color-mix(in oklab, var(--record) 15%, transparent); }
.abanico-lista { border-radius: 18px; background: var(--surface-2); box-shadow: var(--placa-canto); overflow: hidden; }
.abanico-lista li + li { box-shadow: inset 0 1px 0 var(--hairline); }
.abanico-lista button, .abanico-fila-quieta, .abanico-lista > li:not(:has(button, .abanico-fila-quieta)) { width: 100%; display: flex; align-items: center; gap: 10px; padding: 10px 14px; min-height: 48px; text-align: left; }
.abanico-lista button.activa { background: color-mix(in oklab, var(--tono) 13%, transparent); }
.abanico-nombre { flex: 1; min-width: 0; font-size: 14px; font-weight: 600; color: var(--text-strong); display: flex; align-items: center; gap: 7px; }
.abanico-marca { font-size: 15px; color: var(--text-muted); white-space: nowrap; }
.abanico-copa { width: 7px; height: 7px; border-radius: 2px; background: var(--record); transform: rotate(45deg); flex-shrink: 0; }
@media (prefers-reduced-motion: reduce) { .abanico-linea .abanico-trazo { animation: none; } }

/* EL CHEQUEO (Medidas, 21/12) */
.chequeo { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
.chequeo-cabeza { display: flex; align-items: center; gap: 16px; }
.chequeo-anillo { --f: 0; width: 76px; height: 76px; flex-shrink: 0; border-radius: 999px; display: grid; place-content: center; text-align: center; background: radial-gradient(closest-side, var(--surface-1) 79%, transparent 81% 100%), conic-gradient(var(--tono) calc(var(--f) * 360deg), var(--hairline) 0); }
.chequeo-anillo b { font-size: 26px; line-height: 1; color: var(--text-strong); }
.chequeo-anillo small { font-size: 11px; color: var(--text-muted); }
.chequeo-rotulo { font-size: 12px; font-weight: 700; color: var(--text-muted); }
.chequeo-fecha { font-size: 20px; font-weight: 800; color: var(--text-strong); line-height: 1.2; }
.chequeo-sub { font-size: 13px; color: var(--text-faint); }
.chequeo-pasos { border-radius: 18px; background: var(--surface-2); box-shadow: var(--placa-canto); overflow: hidden; }
.chequeo-pasos > li + li { box-shadow: inset 0 1px 0 var(--hairline); }
.chequeo-paso { width: 100%; display: flex; align-items: center; gap: 12px; padding: 10px 14px; min-height: 54px; text-align: left; }
.chequeo-paso-n { width: 28px; height: 28px; flex-shrink: 0; border-radius: 999px; display: grid; place-items: center; font-size: 13px; font-weight: 800; color: var(--text-muted); box-shadow: inset 0 0 0 1.5px var(--hairline-fuerte); }
.chequeo-paso.hecho .chequeo-paso-n { background: var(--accion-fondo); color: var(--accion-tinta); box-shadow: none; }
.chequeo-paso-n.mas { font-size: 17px; font-weight: 500; }
.chequeo-paso-nombre { flex: 1; min-width: 0; font-size: 15px; font-weight: 600; color: var(--text-strong); }
.chequeo-paso.suave .chequeo-paso-nombre { color: var(--text-muted); font-weight: 500; }
.chequeo-paso-valor { font-size: 15px; color: var(--text-muted); white-space: nowrap; }
.chequeo-miniatura { width: 34px; height: 34px; border-radius: 8px; object-fit: cover; }
.chequeo-error { font-size: 13px; color: var(--text-muted); padding: 0 14px 12px 54px; }
.chequeo-anotar { display: flex; align-items: center; gap: 8px; margin: 0 12px 12px; padding: 8px; border-radius: 16px; background: var(--panel-sunken); box-shadow: inset 0 0 0 1px var(--hairline); }
.chequeo-anotar-valor { flex: 1; min-width: 0; display: flex; align-items: baseline; justify-content: center; gap: 4px; }
.chequeo-anotar-valor input { width: 3.6em; min-width: 0; background: none; border: 0; text-align: right; font-size: 32px; color: var(--text-strong); outline: none; padding: 0; }
.chequeo-anotar-valor input:focus-visible { box-shadow: 0 2px 0 var(--tono); }
.chequeo-anotar-valor small { font-size: 13px; color: var(--text-muted); }
.chequeo-ok { width: 48px; height: 48px; flex-shrink: 0; border-radius: 999px; display: grid; place-items: center; background: var(--accion-fondo); color: var(--accion-tinta); transition: transform var(--dur-toque); }
.chequeo-ok:active { transform: scale(.92); }
.chequeo-ok:disabled { opacity: .4; }
.chequeo-ok svg { width: 20px; height: 20px; }
.chequeo-extras { display: grid; gap: 10px; padding: 0 12px 12px; }
.chequeo-extras .chequeo-anotar { margin: 0; }
.chequeo-comparar { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }
.chequeo-titulo { font-size: 15px; font-weight: 700; color: var(--text-strong); }
.chequeo-fotos { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.chequeo-fotos button { position: relative; border-radius: 16px; overflow: hidden; aspect-ratio: 3 / 4; background: var(--surface-2); }
.chequeo-fotos img { width: 100%; height: 100%; object-fit: cover; display: block; }
.chequeo-fotos span { position: absolute; left: 8px; bottom: 8px; font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: var(--velo); color: #fff; }
.chequeo-tabla { border-radius: 18px; background: var(--surface-2); box-shadow: var(--placa-canto); overflow: hidden; }
.chequeo-tabla li { display: grid; grid-template-columns: minmax(0, 1.2fr) 1fr 1fr auto; gap: 8px; align-items: center; padding: 10px 14px; min-height: 46px; font-size: 15px; color: var(--text-strong); }
.chequeo-tabla li + li { box-shadow: inset 0 1px 0 var(--hairline); }
.chequeo-tabla-nombre { font-size: 14px; font-weight: 600; }
.chequeo-tabla-antes { color: var(--text-muted); }
.chequeo-cambio { font-size: 13px; font-weight: 700; color: var(--text-muted); white-space: nowrap; justify-self: end; }
.chequeo-historia summary { list-style: none; cursor: pointer; display: flex; align-items: center; justify-content: space-between; min-height: 44px; font-size: 14px; font-weight: 600; color: var(--text-muted); }
.chequeo-historia summary::-webkit-details-marker { display: none; }
.chequeo-historia summary span { font-size: 13px; color: var(--text-faint); }
.chequeo-lista { border-radius: 18px; background: var(--surface-2); box-shadow: var(--placa-canto); overflow: hidden; }
.chequeo-lista > li { display: grid; gap: 2px; padding: 10px 14px; min-height: 48px; }
.chequeo-lista > li + li { box-shadow: inset 0 1px 0 var(--hairline); }
.chequeo-lista-cabeza { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.chequeo-lista-fotos { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
.chequeo-editar { display: grid; gap: 2px; margin-top: 4px; }
.chequeo-editar li { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 13px; color: var(--text-muted); }
.chequeo-editar li span { flex: 1; min-width: 0; }
.chequeo-editar b { font-size: 15px; color: var(--text-strong); }
.chequeo-borrar { min-width: 44px; height: 44px; padding: 0 10px; border-radius: 999px; font-size: 14px; font-weight: 700; color: var(--text-muted); }
.chequeo-borrar.seguro { background: color-mix(in oklab, #f87171 16%, transparent); color: #fca5a5; }
.light-mode .chequeo-borrar.seguro { color: #b91c1c; }
.chequeo-lista-foto { width: 44px; height: 44px; border-radius: 10px; overflow: hidden; flex-shrink: 0; }
.chequeo-lista-foto img { width: 100%; height: 100%; object-fit: cover; }
.chequeo-lista-valores { font-size: 13px; color: var(--text-muted); }
.chequeo-visor { position: fixed; inset: 0; z-index: 160; background: var(--velo-fuerte); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom)); }
.chequeo-visor img { max-width: 100%; max-height: 72dvh; border-radius: 18px; object-fit: contain; }
.chequeo-visor-pie { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px; color: var(--text-strong); font-size: 14px; }
@media (max-width: 360px) { .chequeo-tabla li { grid-template-columns: minmax(0, 1fr) auto auto auto; } .chequeo-anillo { width: 64px; height: 64px; } }

/* LA LECTURA (Evolución, 21/12): un número grande que sigue al dedo. */
.evo-lectura { display: grid; gap: 2px; margin-bottom: -6px; }
.evo-lectura-fila { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; }
.evo-lectura-valor { display: flex; align-items: baseline; gap: 5px; color: var(--text-strong); }
.evo-lectura-valor b { font-size: 46px; line-height: 1; }
.evo-lectura-valor small { font-size: 14px; color: var(--text-muted); }
.evo-lectura-cambio { font-size: 13px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: var(--surface-2); color: var(--text-muted); white-space: nowrap; }
.evo-lectura-cambio.sube { color: #4ade80; background: color-mix(in oklab, #4ade80 13%, transparent); }
.light-mode .evo-lectura-cambio.sube { color: #15803d; background: color-mix(in oklab, #16a34a 12%, transparent); }
.evo-lectura-cambio.record { color: var(--record); background: color-mix(in oklab, var(--record) 15%, transparent); }
.evo-lectura-dia { font-size: 13px; color: var(--text-muted); min-height: 1.4em; }
.evo-rieles { display: grid; gap: 8px; }
`;
