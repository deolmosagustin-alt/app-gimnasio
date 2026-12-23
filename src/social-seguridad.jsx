/* REPORTAR, BLOQUEAR Y LAS NORMAS DE SOCIAL (23/12; lo pide Google Play a las
   apps con contenido de usuarios: aceptar las normas antes de publicar, y
   reportar y bloquear como dos acciones separadas y con su nombre,
   support.google.com/googleplay/android-developer/answer/9876937 y /12923286).
   Como en Strava: los tres puntos en el perfil, sin avisarle al otro, y se
   desbloquea desde la privacidad. Lo que de verdad frena al bloqueado son las
   reglas de Firestore; la lógica, en social.js. */
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Ban, Check, ChevronRight, Flag, MessageCircle, MoreHorizontal, Smile, X } from "lucide-react";
import { API_ORIGIN, MAIL_SOPORTE, capaDeVentanas, useAndroidBack } from "./App.jsx";
import { bloquear, desbloquear, EVENTO_BLOQUEOS, listBloqueados, reportar } from "./social";
import { haptic, temaClaro } from "./utils";

const avisar = (detail) => window.dispatchEvent(new CustomEvent(EVENTO_BLOQUEOS, { detail }));
const nombrePila = (n) => String(n || "esta persona").trim().split(/\s+/)[0] || "esta persona";

function Ventana({ rotulo, onClose, children }) {
  useAndroidBack(onClose);
  return createPortal(
    // El toque no sigue de largo: por React, una ventana es hija de la fila que la abrió.
    <div className={`${temaClaro() ? "light-mode" : ""} fixed inset-0 z-[150] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 modal-bg-in modal-overlay`} onClick={(e) => { e.stopPropagation(); onClose(); }}>
      <div className="marca-modal persona-modal modal-pop-in" role="dialog" aria-modal="true" aria-label={rotulo} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>,
    capaDeVentanas()
  );
}

// Los códigos son los que aceptan las reglas (reportes_social).
const MOTIVOS = [
  ["ofensivo", "Nombre o foto ofensivos"],
  ["acoso", "Acoso o insultos"],
  ["suplantacion", "Se hace pasar por otra persona"],
  ["spam", "Spam o engaño"],
  ["rutina", "Rutina o mensaje inapropiado"],
  ["otro", "Otra cosa"],
];

function PersonaModal({ uid, miUid, nombre, origen, propuesta, onClose }) {
  const [paso, setPaso] = useState("menu"); // menu | reportar | mandado | bloquear
  const [motivo, setMotivo] = useState(null);
  const [detalle, setDetalle] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(false);
  const [repetido, setRepetido] = useState(false);
  const grupo = useId();
  const pila = nombrePila(nombre);
  const ir = (p) => { setError(false); setPaso(p); };
  const mandar = async () => {
    setOcupado(true); setError(false);
    try { setRepetido((await reportar(miUid, { sobre: uid, nombre, origen, motivo, detalle, propuesta })) === "ya"); haptic(10); setPaso("mandado"); }
    catch (err) { console.warn("[social] No se pudo mandar el reporte:", err?.code || err?.message || err); setError(true); }
    setOcupado(false);
  };
  const porMail = () => {
    const cuerpo = `Quiero reportar a ${nombre || "una persona"} (${uid}).\n\nMotivo: ${MOTIVOS.find(([k]) => k === motivo)?.[1]}\n${detalle}`;
    try { window.open(`mailto:${MAIL_SOPORTE}?subject=${encodeURIComponent("Reporte de Social")}&body=${encodeURIComponent(cuerpo)}`, "_system"); } catch { /* sin cliente de mail */ }
  };
  const confirmar = async () => {
    setOcupado(true); setError(false);
    try { await bloquear(miUid, uid, nombre); haptic(15); onClose(); avisar({ uid, nombre: pila }); }
    catch (err) { console.warn("[social] No se pudo bloquear:", err?.code || err?.message || err); setError(true); setOcupado(false); }
  };
  return (
    <Ventana rotulo={paso === "reportar" ? `Reportar a ${pila}` : paso === "bloquear" ? `Bloquear a ${pila}` : nombre || "Opciones"} onClose={onClose}>
      {paso === "menu" && (
        <>
          <p className="marca-modal-titulo persona-nombre">{nombre || "Esta persona"}</p>
          <div className="persona-opciones">
            <button onClick={() => ir("reportar")}><Flag size={18} aria-hidden="true" /><span>Reportar</span><ChevronRight size={16} aria-hidden="true" /></button>
            <button onClick={() => ir("bloquear")} className="peligro"><Ban size={18} aria-hidden="true" /><span>Bloquear</span><ChevronRight size={16} aria-hidden="true" /></button>
          </div>
          <button onClick={onClose} className="boton-tonal w-full">Cancelar</button>
        </>
      )}
      {paso === "reportar" && (
        <>
          <div>
            <p className="marca-modal-titulo">¿Qué pasa con {pila}?</p>
            <p className="marca-modal-bajada">Lo revisamos nosotros. No se entera.</p>
          </div>
          <div className="persona-motivos" role="radiogroup" aria-label="Motivo">
            {MOTIVOS.map(([k, texto]) => (
              <label key={k} className={motivo === k ? "elegido" : ""}>
                <input type="radio" name={grupo} checked={motivo === k} onChange={() => setMotivo(k)} />
                <span>{texto}</span>{motivo === k && <Check size={17} aria-hidden="true" />}
              </label>
            ))}
          </div>
          <textarea value={detalle} onChange={(e) => setDetalle(e.target.value)} maxLength={500} rows={2} placeholder="Contanos más (opcional)" aria-label="Contanos más" className="persona-detalle" />
          {error && <p className="persona-error" role="alert">No se pudo mandar. <button onClick={porMail}>Mandarlo por mail</button></p>}
          <div className="persona-botones">
            <button onClick={() => ir("menu")} className="boton-tonal">Volver</button>
            <button onClick={mandar} disabled={!motivo || ocupado} className="boton-pildora">{ocupado ? "Mandando…" : "Reportar"}</button>
          </div>
        </>
      )}
      {paso === "mandado" && (
        <>
          <div role="status">
            <p className="marca-modal-titulo">{repetido ? "Ya lo reportaste hoy" : "Reporte mandado"}</p>
            <p className="marca-modal-bajada">Lo vamos a revisar. Si no querés verlo más, bloquealo.</p>
          </div>
          <div className="persona-botones">
            <button onClick={() => ir("bloquear")} className="boton-tonal">Bloquear</button>
            <button onClick={onClose} className="boton-pildora">Listo</button>
          </div>
        </>
      )}
      {paso === "bloquear" && (
        <>
          <div>
            <p className="marca-modal-titulo">¿Bloquear a {pila}?</p>
            <p className="marca-modal-bajada">Se corta todo lo que tengan en Social: no te encuentra ni te puede mandar nada. No se entera. Lo deshacés en Privacidad.</p>
          </div>
          {error && <p className="persona-error" role="alert">No se pudo bloquear. Revisá la conexión y probá de nuevo.</p>}
          <div className="persona-botones">
            <button onClick={onClose} className="boton-tonal">Cancelar</button>
            <button onClick={confirmar} disabled={ocupado} className="boton-pildora" style={{ "--c": "#F43F5E" }}>{ocupado ? "Bloqueando…" : "Bloquear"}</button>
          </div>
        </>
      )}
    </Ventana>
  );
}

// Los tres puntos de una persona. `enlace`: con palabras, al pie de una propuesta.
export function MenuPersona({ uid, miUid, nombre = "", origen, propuesta = null, enlace = false }) {
  const [abierto, setAbierto] = useState(false);
  if (!uid || !miUid || uid === miUid) return null;
  return (
    <>
      {enlace
        ? <button onClick={() => setAbierto(true)} className="enlace-suave w-full"><Flag size={14} /> Reportar o bloquear</button>
        : <button onClick={(e) => { e.stopPropagation(); setAbierto(true); }} aria-label={`Reportar o bloquear a ${nombre || "esta persona"}`} aria-haspopup="dialog" className="persona-mas"><MoreHorizontal size={18} /></button>}
      {abierto && <PersonaModal uid={uid} miUid={miUid} nombre={nombre} origen={origen} propuesta={propuesta} onClose={() => setAbierto(false)} />}
    </>
  );
}

// A quién bloqueaste, en Privacidad. Sin nadie, no sale.
export function Bloqueados({ uid }) {
  const [lista, setLista] = useState([]);
  const [estado, setEstado] = useState(null); // null | { uid } en curso | { texto }
  useEffect(() => { let vivo = true; listBloqueados(uid).then((l) => { if (vivo) setLista(l); }); return () => { vivo = false; }; }, [uid]);
  const quitar = async (b) => {
    setEstado({ uid: b.uid });
    try {
      await desbloquear(uid, b.uid); haptic(10);
      setLista((l) => l.filter((x) => x.uid !== b.uid));
      setEstado({ texto: `Desbloqueaste a ${nombrePila(b.nombre)}. Si querés, volvé a agregarlo.` }); avisar({});
    } catch { setEstado({ texto: "No se pudo desbloquear. Revisá la conexión y probá de nuevo." }); }
  };
  if (!lista.length && !estado?.texto) return null;
  return (
    <section aria-label="Bloqueados">
      {lista.length > 0 && <p className="marca-rotulo">Bloqueados</p>}
      {lista.length > 0 && (
        <ul className="persona-bloqueados">
          {lista.map((b) => <li key={b.uid}><span>{b.nombre || "Sin nombre"}</span><button onClick={() => quitar(b)} disabled={estado?.uid === b.uid} aria-label={`Desbloquear a ${b.nombre || "esta persona"}`} className="boton-tonal">Desbloquear</button></li>)}
        </ul>
      )}
      {estado?.texto && <p className="marca-modal-bajada" role="status">{estado.texto}</p>}
    </section>
  );
}

// LAS NORMAS, antes de publicar nada (cuándo se piden, en social-normas.js).
export function NormasSocial({ onAceptar, boton = "Aceptar y entrar" }) {
  const [terminos, setTerminos] = useState(false);
  return (
    <section className="normas" aria-labelledby="normas-titulo">
      <h3 id="normas-titulo">Antes de entrar</h3>
      <ul>
        <li><Smile size={18} aria-hidden="true" /><span>Usá tu nombre y una foto que no ofenda. Los ve quien te busque.</span></li>
        <li><MessageCircle size={18} aria-hidden="true" /><span>Sin insultos, acoso, spam ni engaños.</span></li>
        <li><Flag size={18} aria-hidden="true" /><span>Si alguien no cumple, reportalo o bloquealo desde los tres puntos de su perfil.</span></li>
      </ul>
      <p>Quien no cumple se queda sin Social. Al aceptar, aceptás también los <button onClick={() => setTerminos(true)}>términos</button>.</p>
      <button onClick={onAceptar} className="boton-pildora w-full">{boton}</button>
      {terminos && <Terminos onClose={() => setTerminos(false)} />}
    </section>
  );
}
// En un panel: un window.open a la misma dirección reemplaza la app en el WebView.
function Terminos({ onClose }) {
  useAndroidBack(onClose);
  return createPortal(
    <div className={`${temaClaro() ? "light-mode" : ""} fixed inset-0 z-[200] flex flex-col modal-overlay`} style={{ background: "var(--app-bg)", paddingTop: "env(safe-area-inset-top,0px)" }}>
      <div className="flex items-center justify-between px-4 py-3 shrink-0" style={{ boxShadow: "0 1px 0 var(--hairline)" }}>
        <span className="text-[15px] font-bold" style={{ color: "var(--text-strong)" }}>Términos y condiciones</span>
        <button onClick={onClose} aria-label="Cerrar" className="boton-redondo"><X size={16} /></button>
      </div>
      <iframe src={`${API_ORIGIN}/terminos.html`} title="Términos y condiciones" className="flex-1 w-full border-0" style={{ background: "var(--app-bg)" }} />
    </div>,
    capaDeVentanas()
  );
}

export const CSS_SEGURIDAD = `
.persona-mas { flex: none; width: 44px; height: 44px; margin-right: -8px; border-radius: 999px; display: grid; place-items: center; color: var(--text-muted); transition: background-color .15s ease; }
.persona-mas:active { background: var(--velo); }
.casillero-arriba .persona-mas { margin-right: 0; }
.persona-nombre { overflow-wrap: anywhere; }
.persona-opciones, .persona-motivos, .persona-bloqueados { border-radius: 18px; background: var(--surface-2); overflow: hidden; }
.persona-opciones > * + *, .persona-motivos > * + *, .persona-bloqueados > * + * { border-top: 1px solid var(--hairline); }
.persona-opciones button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; padding: 0 14px; font-size: 15px; font-weight: 600; text-align: left; color: var(--text-strong); }
.persona-opciones button:active { background: var(--velo); }
.persona-opciones span { flex: 1; }
.persona-opciones svg { flex: none; color: var(--text-muted); }
.persona-opciones .peligro, .persona-opciones .peligro svg:first-child { color: #f07a7a; }
.light-mode .persona-opciones .peligro, .light-mode .persona-opciones .peligro svg:first-child { color: #c43d3d; }
.persona-motivos label { position: relative; display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 8px 14px; font-size: 14px; line-height: 1.25; font-weight: 550; color: var(--text-strong); cursor: pointer; }
.persona-motivos label.elegido { background: color-mix(in oklab, var(--tono) 13%, transparent); }
.persona-motivos label:focus-within { box-shadow: inset 0 0 0 2px var(--tono); }
.persona-motivos input { position: absolute; opacity: 0; width: 100%; height: 100%; inset: 0; margin: 0; cursor: pointer; }
.persona-motivos span { flex: 1; min-width: 0; }
.persona-motivos svg { flex: none; }
.persona-detalle { width: 100%; padding: 10px 14px; border-radius: 16px; font-size: 16px; line-height: 1.35; resize: none; color: var(--text-strong); background: var(--panel-sunken); box-shadow: inset 0 0 0 1px var(--hairline); outline: none; }
.persona-detalle:focus { box-shadow: inset 0 0 0 1.5px color-mix(in oklab, var(--tono) 70%, white); }
.persona-botones { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.persona-botones button { min-height: 48px; padding-inline: 10px; }
.persona-botones button:disabled { opacity: .45; }
.persona-error { font-size: 13px; line-height: 1.4; color: var(--text-strong); }
.persona-error button, .normas p button { text-decoration: underline; text-underline-offset: 3px; font-weight: 650; color: var(--text-strong); }
.persona-error button { min-height: 44px; }
.persona-bloqueados li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 10px; min-height: 56px; padding: 6px 8px 6px 14px; font-size: 14px; font-weight: 600; color: var(--text-strong); }
.persona-bloqueados span { flex: 1 1 9em; min-width: 0; overflow-wrap: anywhere; }
.persona-bloqueados button { min-height: 44px; padding-inline: 14px; }
.normas { display: grid; gap: 16px; padding: 20px 18px 18px; border-radius: 28px; background: var(--surface-1); box-shadow: var(--placa-canto); }
.normas h3 { font-size: 16px; font-weight: 750; color: var(--text-strong); }
.normas ul { display: grid; gap: 14px; }
.normas li { display: flex; gap: 12px; font-size: 14px; line-height: 1.4; color: var(--text-strong); }
.normas li svg { flex: none; margin-top: 1px; color: var(--text-muted); }
.normas p { font-size: 13px; line-height: 1.45; color: var(--text-muted); }
.normas p button { position: relative; }
.normas p button::after { content: ""; position: absolute; inset: -14px -8px; }
.modal-rutina-cuerpo .normas { padding: 4px 0 0; border-radius: 0; background: none; box-shadow: none; }
.bloqueo-hecho { display: flex; align-items: center; gap: 8px; padding: 0 4px; font-size: 13px; color: var(--text-muted); }
`;
