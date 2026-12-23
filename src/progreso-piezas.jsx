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
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapPin, Ruler, Sun, X } from "lucide-react";
import { KG_TO_LBS, kgToDisplay, displayToKg, temaClaro, todayStr } from "./utils";
import { numeroEsAR } from "./formato.js";
import { resumenDeCiclo } from "./entrenamiento.js";
import { escalaAbanico, chequeosDeMedidas, estadoDelChequeo, ultimoDelChequeo, parDeChequeos, medidaValida, fotosEnOrden } from "./progreso.js";
import { capaDeVentanas, useAndroidBack } from "./App.jsx";

const coma = (n, d = 1) => (n == null || !isFinite(n) ? "–" : numeroEsAR(n, d, 0));
const signo = (n, d = 1) => (n > 0 ? `+${coma(n, d)}` : n < 0 ? `−${coma(Math.abs(n), d)}` : "0");
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const corta = (iso) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;
// Con el año sólo si no es éste.
const larga = (iso) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1]}${iso.slice(0, 4) === todayStr().slice(0, 4) ? "" : ` de ${iso.slice(0, 4)}`}`;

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
export function CicloAbanico({ logs, fechas, unidad = "kg", nombreDe, sinCiclo = false }) {
  const datos = useMemo(() => resumenDeCiclo(logs, fechas.desde, fechas.hasta), [logs, fechas]);
  const filas = datos.filas.map((f) => ({ ...f, nombre: nombreDe(f.id) })).filter((f) => f.nombre);
  const lineas = filas.filter((f) => f.cambio != null).sort((a, b) => b.cambio - a.cambio);
  const nuevos = filas.filter((f) => f.nuevo);
  const records = lineas.filter((f) => f.esRecord).length;
  const [sel, setSel] = useState(null);
  const elegida = lineas.find((f) => f.id === sel) || lineas[0];
  const u = unidad === "lbs" ? "lb" : "kg";
  const marca = (m, corporal, conUnidad = true) => (corporal ? `${m.reps} reps` : `${m.reps} × ${coma(kgToDisplay(m.kg, unidad))}${conUnidad ? ` ${u}` : ""}`);

  if (!filas.length) return <p className="abanico-vacio">Todavía no hay series anotadas en {sinCiclo ? "estas semanas" : "este ciclo"}.</p>;
  // El primer ciclo no tiene con qué compararse: sus marcas, y nada más.
  if (!lineas.length) {
    return (
      <div className="abanico">
        <div className="abanico-titular"><b className="num-display">{nuevos.length}</b><span>{nuevos.length === 1 ? "primera marca" : "primeras marcas"}<small>{sinCiclo ? "Más adelante" : "El próximo ciclo"} vas a ver cuánto subiste</small></span></div>
        <ul className="abanico-lista">
          {nuevos.map((f) => <li key={f.id} className="abanico-fila"><span className="abanico-nombre">{f.nombre}</span><span className="abanico-marca num-display">{marca(f.ahora, f.corporal)}</span></li>)}
        </ul>
      </div>
    );
  }
  return (
    <div className="abanico">
      <div className="abanico-titular">
        <b className="num-display">{records}</b>
        <span>{records === 1 ? "récord" : "récords"}<small>de {lineas.length} {lineas.length === 1 ? "ejercicio" : "ejercicios"}</small></span>
      </div>
      <Abanico lineas={lineas} elegida={elegida} onElegir={setSel} sinCiclo={sinCiclo} />
      <div className={`abanico-foco ${elegida.esRecord ? "record" : ""}`} aria-live="polite">
        <p className="abanico-foco-nombre">{elegida.nombre}</p>
        <p className="abanico-foco-marca num-display"><span>{marca(elegida.antes, elegida.corporal, false)}</span> <span><span aria-hidden="true">→ </span><span className="sr-only">a </span>{marca(elegida.ahora, elegida.corporal, false)}{!elegida.corporal && <small> {u}</small>}</span></p>
        <Cambio valor={elegida.cambio} />
      </div>
      <ul className="abanico-lista" aria-label="Ejercicios">
        {lineas.map((f) => (
          <li key={f.id}>
            <button aria-pressed={f === elegida} onClick={() => setSel(f.id)} className={`abanico-fila ${f === elegida ? "activa" : ""}`}>
              <span className="abanico-nombre">{f.nombre}{f.esRecord && <span className="sr-only">, récord</span>}</span>
              <Cambio valor={f.cambio} />
            </button>
          </li>
        ))}
        {nuevos.map((f) => (
          <li key={f.id} className="abanico-fila"><span className="abanico-nombre">{f.nombre}</span><span className="abanico-cambio">nuevo</span></li>
        ))}
      </ul>
    </div>
  );
}

function Cambio({ valor }) {
  return <span className={`abanico-cambio ${valor > 0 ? "sube" : ""}`}>{signo(valor)} %</span>;
}

// El dibujo: todas las líneas salen del mismo punto (tu marca de antes) y
// terminan en su cambio. Lo que se escapa de la escala (ver escalaAbanico)
// queda en el borde, con una flecha. La elegida se dibuja otra vez, encima.
function Abanico({ lineas, elegida, onElegir, sinCiclo = false }) {
  const ref = useRef(null);
  const w = useAncho(ref);
  const esc = escalaAbanico(lineas.map((f) => f.cambio));
  const H = 210, arriba = 12, abajo = 24, derecha = 44;
  const x0 = 8, x1 = Math.max(120, w - derecha);
  const y = (v) => arriba + (1 - (v - esc.lo) / (esc.hi - esc.lo)) * (H - arriba - abajo);
  const curva = (v) => `M${x0},${y(0)} C${x0 + (x1 - x0) * 0.42},${y(0)} ${x0 + (x1 - x0) * 0.58},${y(v)} ${x1},${y(v)}`;
  const linea = (f, clase, r) => {
    const v = Math.max(esc.lo, Math.min(esc.hi, f.cambio));
    return (
      <g key={`${clase}-${f.id}`} className={`abanico-linea ${clase}`} onClick={() => onElegir(f.id)}>
        <path d={curva(v)} className="abanico-toque" />
        <path d={curva(v)} pathLength="1" className="abanico-trazo" />
        {v === f.cambio ? <circle cx={x1} cy={y(v)} r={r} className="abanico-punta" />
          : <path d={`M${x1 - 1},${y(v) - 4}l6,4l-6,4z`} className="abanico-punta" />}
      </g>
    );
  };
  return (
    <div ref={ref} className="abanico-grafica">
      {w > 0 && (
        <svg width={w} height={H} aria-hidden="true">
          {esc.marcas.map((t) => (
            <g key={t}>
              <line x1={x0} x2={x1} y1={y(t)} y2={y(t)} className={t === 0 ? "abanico-cero" : "abanico-raya"} />
              <text x={x1 + 8} y={y(t) + 4} className="abanico-eje">{signo(t)} %</text>
            </g>
          ))}
          {lineas.map((f) => linea(f, f.cambio > 0 ? "sube" : "baja", 2.6))}
          {linea(elegida, elegida.esRecord ? "record" : "elegida", 4.5)}
          <circle cx={x0} cy={y(0)} r="4" className="abanico-origen" />
          <text x={x0} y={H - 5} className="abanico-eje">antes</text>
          <text x={x1} y={H - 5} textAnchor="end" className="abanico-eje">{sinCiclo ? "ahora" : "este ciclo"}</text>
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

export function MedidasChequeo({ measurements = {}, photos = [], unidad = "kg", onAddMeasurement, onDeleteMeasurement, onAddPhoto, onDeletePhoto }) {
  const hoy = todayStr();
  const enLibras = unidad === "lbs";
  const unidadDe = (k) => (k !== "weight" ? "cm" : enLibras ? "lb" : "kg");
  // El peso se guarda en kg. Acá las libras van de a 0,1 (kgToDisplay las
  // lleva al cuarto, que es para discos: el + de a 0,1 no movía nada).
  const enPantalla = (k, v) => Math.round(v * (k === "weight" && enLibras ? KG_TO_LBS : 1) * 10) / 10;
  const aGuardar = (k, v) => (k === "weight" ? displayToKg(v, unidad) : v);
  const conUnidad = (k, v) => `${coma(enPantalla(k, v))} ${unidadDe(k)}`;
  const chequeos = useMemo(() => chequeosDeMedidas(measurements, photos), [measurements, photos]);
  const { proximo, faltan, avance, actual } = estadoDelChequeo(chequeos, hoy);
  const anotadas = (k) => (measurements[k] || []).filter((x) => x?.date && Number.isFinite(x.value));
  const [abierto, setAbierto] = useState(null);
  const [mas, setMas] = useState(false);
  const [foto, setFoto] = useState(null);
  const [editando, setEditando] = useState(null);
  const [borrar, setBorrar] = useState(null);
  const [errorFoto, setErrorFoto] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  // Antes de cada foto sale el aviso (AvisoFoto). Los dos selectores viven acá,
  // siempre montados: si se fueran con el aviso, la foto no llegaría.
  const [pidiendo, setPidiendo] = useState(false);
  const [comparando, setComparando] = useState(false);
  const inputCamara = useRef(null), inputGaleria = useRef(null), botonFoto = useRef(null), botonComparar = useRef(null);
  const enOrden = fotosEnOrden(photos, hoy);
  const fotoActual = ultimoDelChequeo(photos, actual);
  const elegirFoto = async (file) => {
    if (!file) return;
    setPidiendo(false);
    setSubiendo(true); setErrorFoto(false);
    try { await onAddPhoto?.(file); } catch { setErrorFoto(true); } finally { setSubiendo(false); }
  };
  const anotar = (k) => {
    const ultima = anotadas(k).reduce((m, x) => (!m || x.date > m.date ? x : m), null);
    return <Anotar key={k} tipo={k} unidad={unidadDe(k)} valida={(v) => medidaValida(k, aGuardar(k, v))} inicial={enPantalla(k, ultima?.value ?? DE_FABRICA[k])}
      onGuardar={(v) => { onAddMeasurement?.(k, aGuardar(k, v)); setAbierto(null); setMas(false); }} />;
  };
  const extras = TIPOS.slice(2);
  // La comparación: cada medida con las fechas en que la anotaste de verdad.
  const filas = TIPOS.map((t) => ({ ...t, par: parDeChequeos(anotadas(t.k), chequeos) })).filter((f) => f.par);
  const fotos = parDeChequeos(photos, chequeos);
  const fechasDe = (par) => `${corta(par.a.date)} → ${corta(par.b.date)}`;
  const titulo = filas.length ? fechasDe(filas[0].par) : fotos ? fechasDe(fotos) : null;

  return (
    <section className="tarjeta-tonal chequeo p-4" aria-label="Chequeo de medidas">
      <div className="chequeo-cabeza">
        <div className="chequeo-anillo" style={{ "--f": avance }} aria-hidden="true">
          <b className="num-display">{faltan}</b><small>{faltan === 1 ? "día" : "días"}</small>
        </div>
        <div className="min-w-0">
          <p className="chequeo-rotulo">{chequeos.length ? "Próximo chequeo" : "Tu primer chequeo"}</p>
          <p className="chequeo-fecha">{!chequeos.length ? "Hoy" : faltan === 0 ? "Te toca hoy" : <>{larga(proximo)}<span className="sr-only">, en {faltan} {faltan === 1 ? "día" : "días"}</span></>}</p>
          <p className="chequeo-sub">Cada 4 semanas: peso, cintura y una foto</p>
        </div>
      </div>

      <ul className="chequeo-pasos">
        {TIPOS.slice(0, 2).map((p, i) => {
          const suya = anotadas(p.k);
          const ultima = suya.reduce((m, x) => (!m || x.date > m.date ? x : m), null);
          const hecho = !!ultimoDelChequeo(suya, actual);
          return (
            <li key={p.k}>
              <button className={`chequeo-paso ${hecho ? "hecho" : ""}`} aria-expanded={abierto === p.k} onClick={() => setAbierto(abierto === p.k ? null : p.k)}>
                <span className="chequeo-paso-n" aria-hidden="true">{hecho ? <Tilde /> : i + 1}</span>
                <span className="chequeo-paso-nombre">{p.l}{hecho && <span className="sr-only">, anotado en este chequeo</span>}</span>
                {ultima && <span className="chequeo-paso-valor num-display">{conUnidad(p.k, ultima.value)}</span>}
              </button>
              {abierto === p.k && anotar(p.k)}
            </li>
          );
        })}
        <li>
          <button ref={botonFoto} className={`chequeo-paso ${fotoActual ? "hecho" : ""}`} aria-haspopup="dialog" onClick={() => setPidiendo(true)} disabled={subiendo}>
            <span className="chequeo-paso-n" aria-hidden="true">{fotoActual ? <Tilde /> : 3}</span>
            <span className="chequeo-paso-nombre">{subiendo ? "Guardando la foto…" : "Foto de frente"}{fotoActual && <span className="sr-only">, agregada en este chequeo</span>}<span className="chequeo-privada">Sólo en tu teléfono. No se sube a ningún lado.</span></span>
            {fotoActual && <img src={fotoActual.dataUrl} alt="" className="chequeo-miniatura" />}
          </button>
          {[[inputCamara, "environment"], [inputGaleria, undefined]].map(([ref, captura]) => (
            <input key={captura || "galeria"} ref={ref} type="file" accept="image/*" capture={captura} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { elegirFoto(e.target.files?.[0]); e.target.value = ""; }} />
          ))}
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
              {extras.some((t) => t.k === abierto) && anotar(abierto)}
            </div>
          )}
        </li>
      </ul>

      {(titulo || enOrden.length > 1) && (
        <div className="chequeo-comparar">
          {titulo && <p className="chequeo-titulo">{titulo}</p>}
          {fotos && (
            <div className="chequeo-fotos">
              {[fotos.a, fotos.b].map((f) => <button key={f.id} onClick={() => setFoto(f)} aria-label={`Ver la foto del ${larga(f.date)}`}><img src={f.dataUrl} alt="" /><span>{corta(f.date)}</span></button>)}
            </div>
          )}
          {enOrden.length > 1 && <button ref={botonComparar} className="boton-tonal chequeo-deslizar" aria-haspopup="dialog" onClick={() => setComparando(true)}><Deslizar /> Antes y ahora</button>}
          {filas.length > 0 && (
            <ul className="chequeo-tabla">
              {filas.map(({ k, l, par }) => {
                const a = enPantalla(k, par.a.value), b = enPantalla(k, par.b.value);
                return (
                  <li key={k}>
                    <span className="chequeo-tabla-nombre">{l}{fechasDe(par) !== titulo && <small>{fechasDe(par)}</small>}</span>
                    <span className="num-display chequeo-tabla-antes">{coma(a)}</span>
                    <span className="num-display">{coma(b)}</span>
                    <span className="chequeo-cambio">{a === b ? "=" : `${signo(b - a)} ${unidadDe(k)}`}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Todo lo anotado, chequeo por chequeo: cada medida y su foto
          (nada de lo que se veía en la vista vieja queda sin acceso). */}
      {chequeos.length > 0 && (
        <details className="chequeo-historia">
          <summary>Todos los chequeos <span>{chequeos.length}</span></summary>
          <ul className="chequeo-lista">
            {chequeos.map((c, n) => {
              const valores = TIPOS.flatMap((t) => anotadas(t.k).filter((x) => c.fechas.includes(x.date)).map((x) => ({ ...t, ...x }))).sort((x, y) => (x.date < y.date ? -1 : 1));
              const fs = photos.filter((p) => c.fechas.includes(p.date));
              const editar = editando === n;
              // Lo último de cada medida en este chequeo, en un renglón.
              const resumen = TIPOS.map((t) => [t, ultimoDelChequeo(anotadas(t.k), c)]).filter(([, x]) => x).map(([t, x]) => `${t.l} ${conUnidad(t.k, x.value)}`).join(" · ");
              return (
                <li key={n}>
                  <div className="chequeo-lista-cabeza">
                    <span className="chequeo-tabla-nombre">{larga(c.desde)}</span>
                    {valores.length > 0 && <button className="enlace-suave" aria-expanded={editar} aria-label={`${editar ? "Listo con" : "Editar"} el chequeo del ${larga(c.desde)}`} onClick={() => { setEditando(editar ? null : n); setBorrar(null); }}>{editar ? "Listo" : "Editar"}</button>}
                  </div>
                  {!editar && resumen && <p className="chequeo-lista-valores">{resumen}</p>}
                  {editar && (
                    <ul className="chequeo-editar">
                      {valores.map((x) => {
                        const clave = `${x.k}|${x.date}`;
                        return (
                          <li key={clave}>
                            <span>{x.l} · {corta(x.date)}</span>
                            <b className="num-display">{conUnidad(x.k, x.value)}</b>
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
            }).reverse()}
          </ul>
        </details>
      )}
      {pidiendo && createPortal(<AvisoFoto anterior={enOrden[enOrden.length - 1]} onSacar={() => inputCamara.current?.click()} onGaleria={() => inputGaleria.current?.click()} onCerrar={() => { setPidiendo(false); botonFoto.current?.focus(); }} />, capaDeVentanas())}
      {comparando && createPortal(<CompararFotos fotos={enOrden} onCerrar={() => { setComparando(false); botonComparar.current?.focus(); }} />, capaDeVentanas())}
      {foto && createPortal(<VisorFoto foto={foto} onCerrar={() => setFoto(null)} onBorrar={() => { onDeletePhoto?.(foto.id); setFoto(null); }} />, capaDeVentanas())}
    </section>
  );
}

function Tilde() {
  return <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.4l2.6 2.6L11 4.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

// El número con su − y su +, como el visor de la serie. Se puede escribir.
function Anotar({ tipo, unidad, inicial, onGuardar, valida }) {
  const { l, paso } = TIPOS.find((t) => t.k === tipo);
  const [texto, setTexto] = useState(() => coma(inicial));
  const valor = Math.round(parseFloat(texto.replace(",", ".")) * 10) / 10;
  const valido = valida(valor);
  const mover = (d) => setTexto(coma(Math.max(paso, Math.round(((valor || inicial) + d) * 10) / 10)));
  return (
    <div className="chequeo-anotar">
      <button className="boton-redondo" onClick={() => mover(-paso)} aria-label={`Menos ${coma(paso)}`}>−</button>
      <label className="chequeo-anotar-valor">
        <input inputMode="decimal" value={texto} onChange={(e) => { if (/^\d{0,3}([.,]\d?)?$/.test(e.target.value)) setTexto(e.target.value); }} aria-label={`${l} en ${unidad}`} className="num-display" />
        <small>{unidad}</small>
      </label>
      <button className="boton-redondo" onClick={() => mover(paso)} aria-label={`Más ${coma(paso)}`}>+</button>
      <button className="chequeo-ok" disabled={!valido} onClick={() => onGuardar(valor)} aria-label={valido ? "Guardar" : "Ese número no parece una medida"}><Tilde /></button>
    </div>
  );
}

// Una ventana: Escape y el botón atrás la cierran, y Tab no se sale.
function useVentana(onCerrar) {
  const caja = useRef(null), cerrar = useRef(onCerrar);
  useEffect(() => { cerrar.current = onCerrar; });
  useAndroidBack(onCerrar);
  useEffect(() => {
    caja.current?.focus();
    const f = (e) => {
      if (e.key === "Escape") cerrar.current();
      if (e.key !== "Tab" || !caja.current) return;
      const q = [...caja.current.querySelectorAll("button, input")].filter((x) => !x.disabled), i = q.indexOf(document.activeElement);
      if (!q.length) return;
      if (e.shiftKey ? i <= 0 : i === q.length - 1) { e.preventDefault(); q[e.shiftKey ? q.length - 1 : 0].focus(); }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
  return caja;
}

/* ANTES DE CADA FOTO (22/12, pedido: que recuerde sacarla siempre en el mismo
   lugar, a la misma distancia y con la misma luz). Sale siempre, sin "no volver
   a mostrar". Los botones abren la cámara o la galería en el mismo toque: con
   una espera en el medio, algunos navegadores lo bloquean. En la app de Android
   un selector sin `capture` abre sólo la galería, por eso son dos. */
const IGUAL = [[MapPin, "El mismo lugar"], [Ruler, "La cámara a la misma distancia"], [Sun, "La misma luz"]];
function AvisoFoto({ anterior, onSacar, onGaleria, onCerrar }) {
  const caja = useVentana(onCerrar);
  return (
    <div className={`foto-fondo ${temaClaro() ? "light-mode" : ""}`} onClick={onCerrar}>
      <div ref={caja} className="foto-aviso" role="dialog" aria-modal="true" aria-labelledby="foto-aviso-t" aria-describedby="foto-aviso-d" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <div className="foto-aviso-cabeza">
          <div>
            <h2 id="foto-aviso-t">{anterior ? "Repetila igual" : "Elegí bien el lugar"}</h2>
            <p id="foto-aviso-d">{anterior ? "Así se puede comparar con las otras." : "Va a ser el de todas tus fotos, para poder compararlas."}</p>
          </div>
          {anterior && <figure><img src={anterior.dataUrl} alt="Tu foto anterior" /><figcaption>{anterior.rotulo}</figcaption></figure>}
        </div>
        <ul>{IGUAL.map(([Icono, t]) => <li key={t}><Icono size={20} aria-hidden="true" />{t}</li>)}</ul>
        <button className="boton-pildora" onClick={onSacar}>Sacar la foto</button>
        <div className="foto-aviso-otros"><button className="boton-tonal" onClick={onGaleria}>Elegir una</button><button className="boton-tonal neutro" onClick={onCerrar}>Volver</button></div>
        <p className="foto-aviso-privada">Queda sólo en tu teléfono. No se sube a ningún lado.</p>
      </div>
    </div>
  );
}

/* ANTES Y AHORA (22/12, "como opción extra"): dos fotos encimadas y una línea
   que se corre con el dedo. Abajo, qué dos fechas; siempre la más vieja a la
   izquierda. */
function CompararFotos({ fotos, onCerrar }) {
  const caja = useVentana(onCerrar);
  const [par, setPar] = useState([0, fotos.length - 1]);
  const [p, setP] = useState(50);
  const [forma, setForma] = useState(3 / 4);
  const [a, b] = par.map((i) => fotos[i]);
  // Con muchas fechas, la elegida queda a la vista.
  useEffect(() => { caja.current?.querySelectorAll('[aria-checked="true"]').forEach((x) => { x.parentElement.scrollLeft = x.offsetLeft - x.parentElement.offsetLeft - 40; }); }, [par, caja]);
  if (!a || !b) return null;
  const elegir = (lado, i) => setPar(lado ? [Math.min(par[0], i - 1), i] : [i, Math.max(par[1], i + 1)]);
  return (
    <div ref={caja} className="comparar" role="dialog" aria-modal="true" aria-label="Antes y ahora" tabIndex={-1}>
      <div className="comparar-arriba"><h2>Antes y ahora</h2><button onClick={onCerrar} aria-label="Cerrar"><X size={22} aria-hidden="true" /></button></div>
      <div className="comparar-lugar">
        <div className="comparar-fotos" style={{ "--p": `${p}%`, "--forma": forma }}>
          <img src={b.dataUrl} alt={`Tu foto del ${larga(b.date)}`} draggable={false} onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w && h) setForma(Math.min(1, Math.max(9 / 16, w / h))); }} />
          <img src={a.dataUrl} alt={`Tu foto del ${larga(a.date)}`} draggable={false} className="antes" />
          <i aria-hidden="true"><Deslizar /></i>
          <input type="range" min="0" max="100" value={p} onChange={(e) => setP(Number(e.target.value))} aria-label="Cuánto se ve de la foto de antes" aria-valuetext={`${p} %`} />
        </div>
      </div>
      <div className="comparar-fechas">
        {["Antes", "Ahora"].map((l, lado) => (
          <div key={l}><span>{l}</span>
            <div role="radiogroup" aria-label={l}>{fotos.map((f, i) => ((lado ? i === 0 : i === fotos.length - 1) ? null : <button key={f.id} role="radio" aria-checked={par[lado] === i} onClick={() => elegir(lado, i)}>{f.rotulo}</button>))}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
function Deslizar() {
  return <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 5.5L2.8 10L7 14.5M13 5.5L17.2 10L13 14.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function VisorFoto({ foto, onCerrar, onBorrar }) {
  useAndroidBack(onCerrar);
  useEffect(() => { const f = (e) => e.key === "Escape" && onCerrar(); window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onCerrar]);
  const [seguro, setSeguro] = useState(false);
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
.abanico-linea .abanico-trazo { animation: abanicoAbre var(--dur-momento) var(--sale) both; stroke-dasharray: 1; }
@keyframes abanicoAbre { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
.abanico-foco { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 12px; align-items: center; padding: 12px 14px; border-radius: 18px; background: var(--panel-sunken); box-shadow: inset 0 0 0 1px var(--hairline); }
.abanico-foco-nombre { grid-column: 1 / -1; font-size: 13px; color: var(--text-muted); }
.abanico-foco-marca { min-width: 0; font-size: 22px; color: var(--text-strong); line-height: 1.15; }
.abanico-foco-marca > span { white-space: nowrap; }
.abanico-foco-marca small { font-size: 13px; color: var(--text-muted); }
.abanico-cambio { font-size: 13px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: var(--surface-2); color: var(--text-muted); white-space: nowrap; }
.abanico-cambio.sube { color: #4ade80; background: color-mix(in oklab, #4ade80 13%, transparent); }
.light-mode .abanico-cambio.sube { color: #15803d; background: color-mix(in oklab, #16a34a 12%, transparent); }
.abanico-foco.record .abanico-cambio { color: var(--record); background: color-mix(in oklab, var(--record) 15%, transparent); }
.abanico-lista { border-radius: 18px; background: var(--surface-2); box-shadow: var(--placa-canto); overflow: hidden; }
.abanico-lista li + li { box-shadow: inset 0 1px 0 var(--hairline); }
.abanico-fila { width: 100%; display: flex; align-items: center; gap: 10px; padding: 10px 14px; min-height: 48px; text-align: left; }
.abanico-fila.activa { background: color-mix(in oklab, var(--tono) 13%, transparent); }
.abanico-nombre { flex: 1; min-width: 0; font-size: 14px; font-weight: 600; color: var(--text-strong); }
.abanico-marca { font-size: 15px; color: var(--text-muted); white-space: nowrap; }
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
.chequeo-privada { display: block; font-size: 12px; font-weight: 500; line-height: 1.3; color: var(--text-faint); }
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
.chequeo-fotos span { position: absolute; left: 8px; bottom: 8px; font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: rgba(0, 0, 0, .6); color: #fff; }
.chequeo-tabla { border-radius: 18px; background: var(--surface-2); box-shadow: var(--placa-canto); overflow: hidden; }
.chequeo-tabla li { display: grid; grid-template-columns: minmax(0, 1.2fr) 1fr 1fr auto; gap: 8px; align-items: center; padding: 10px 14px; min-height: 46px; font-size: 15px; color: var(--text-strong); }
.chequeo-tabla li + li { box-shadow: inset 0 1px 0 var(--hairline); }
.chequeo-tabla-nombre { font-size: 14px; font-weight: 600; }
.chequeo-tabla-nombre small { display: block; font-size: 12px; font-weight: 500; color: var(--text-faint); }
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
.chequeo-visor { position: fixed; inset: 0; z-index: 160; background: rgba(0, 0, 0, .92); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom)); }
.chequeo-visor img { max-width: 100%; max-height: 72dvh; border-radius: 18px; object-fit: contain; }
.chequeo-visor-pie { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px; color: #fff; font-size: 14px; }
.chequeo-visor .boton-tonal { color: #fff; background: rgba(255, 255, 255, .14); }
.chequeo-deslizar { width: 100%; min-height: 44px; display: flex; align-items: center; justify-content: center; gap: 8px; }
/* EL AVISO DE LA FOTO */
.foto-fondo { position: fixed; inset: 0; z-index: 150; display: flex; align-items: flex-end; justify-content: center; background: rgba(0, 0, 0, .72); }
.foto-aviso { width: min(520px, 100%); max-height: 94dvh; overflow-y: auto; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; padding: 22px 18px max(18px, env(safe-area-inset-bottom)); border-radius: 26px 26px 0 0; background: var(--surface-1); color: var(--text-strong); outline: none; animation: fotoSube var(--dur-chico) var(--sale); }
@keyframes fotoSube { from { transform: translateY(24px); opacity: 0; } }
@media (min-width: 600px) { .foto-fondo { align-items: center; } .foto-aviso { border-radius: 26px; } }
.foto-aviso-cabeza { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }
.foto-aviso h2 { font-size: 24px; font-weight: 800; line-height: 1.15; }
.foto-aviso-cabeza p { margin-top: 4px; font-size: 15px; line-height: 1.35; color: var(--text-muted); }
.foto-aviso figure { flex: 0 0 72px; text-align: center; }
.foto-aviso figure img { width: 72px; height: 96px; object-fit: cover; border-radius: 12px; display: block; }
.foto-aviso figcaption { margin-top: 3px; font-size: 12px; color: var(--text-muted); }
.foto-aviso ul { border-radius: 18px; background: var(--surface-2); box-shadow: var(--placa-canto); }
.foto-aviso li { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 8px 14px; font-size: 15px; font-weight: 600; }
.foto-aviso li + li { box-shadow: inset 0 1px 0 var(--hairline); }
.foto-aviso li svg { flex-shrink: 0; color: var(--tono); }
.foto-aviso .boton-pildora { min-height: 50px; }
.foto-aviso-otros { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.foto-aviso-otros button { min-height: 44px; }
.foto-aviso-otros .neutro { background: none; color: var(--text-muted); }
.foto-aviso-privada { font-size: 12px; line-height: 1.35; text-align: center; color: var(--text-muted); }
/* ANTES Y AHORA */
.comparar { position: fixed; inset: 0; z-index: 160; display: flex; flex-direction: column; gap: 10px; padding: max(8px, env(safe-area-inset-top)) 16px max(14px, env(safe-area-inset-bottom)); background: #0b0c0e; color: #fff; outline: none; }
.comparar-arriba { display: flex; align-items: center; justify-content: space-between; }
.comparar-arriba h2 { font-size: 18px; font-weight: 800; }
.comparar-arriba button { width: 44px; height: 44px; margin-right: -10px; display: grid; place-items: center; }
.comparar-lugar { flex: 1; min-height: 0; display: grid; place-items: center; container-type: size; }
.comparar-fotos { position: relative; width: min(100cqw, 100cqh * var(--forma)); aspect-ratio: var(--forma); border-radius: 20px; overflow: hidden; background: #1b1d21; user-select: none; -webkit-user-select: none; }
.comparar-fotos img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.comparar-fotos img.antes { clip-path: inset(0 calc(100% - var(--p)) 0 0); }
.comparar-fotos > i { position: absolute; top: 0; bottom: 0; left: var(--p); width: 2px; margin-left: -1px; background: #fff; pointer-events: none; }
.comparar-fotos > i svg { position: absolute; top: 50%; left: 50%; width: 44px; height: 44px; margin: -22px; padding: 11px; border-radius: 999px; background: #fff; color: #17181b; }
.comparar-fotos input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: ew-resize; touch-action: none; }
.comparar-fotos:has(input:focus-visible) { outline: 2px solid #fff; outline-offset: 2px; }
.comparar-fechas { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
.comparar-fechas > div { display: flex; align-items: center; gap: 10px; }
.comparar-fechas > div > span { flex: 0 0 3.4em; font-size: 13px; color: rgba(255, 255, 255, .72); }
.comparar-fechas > div > div { flex: 1; min-width: 0; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; }
.comparar-fechas button { flex-shrink: 0; min-width: 54px; min-height: 44px; padding: 0 12px; border-radius: 999px; font-size: 14px; font-weight: 600; color: #fff; background: rgba(255, 255, 255, .1); }
.comparar-fechas button[aria-checked="true"] { background: #fff; color: #17181b; }
@media (prefers-reduced-motion: reduce) { .foto-aviso { animation: none; } }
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
.evo-lectura-dia { font-size: 13px; color: var(--text-muted); line-height: 1.4; min-height: 1.4em; }
.evo-lectura-dia.dos { min-height: 2.8em; }
.evo-rieles { display: grid; gap: 8px; }
`;
