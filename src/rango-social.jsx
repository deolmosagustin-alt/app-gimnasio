/* EL RANGO, CUANDO PASA ALGO Y ENTRE AMIGOS (31/12, pedido: "sacá la insignia de
   la rutina, siento que satura, y dale más protagonismo en otro lado: cuando hacés
   un récord y cambiás de rango, que te salte"; "que en Social aparezca un poco
   más" y "en ranking, un podio").
   - Rango nuevo (de Plata a Oro): toda la pantalla, una vez, y lo cerrás vos.
   - Un nivel más dentro del mismo rango (Oro I a Oro II): una placa arriba que se
     va sola. Pasa más seguido, así que no te corta el entrenamiento. */
import { useEffect } from "react";
import { haptic } from "./utils";

export function RangoNuevo({ from, to, musculo, Insignia, onClose }) {
  const grande = from.tier !== to.tier;
  useEffect(() => {
    // Vibra cuando la insignia nueva cae, no cuando se abre.
    const v = setTimeout(() => haptic(grande ? [45, 60, 90] : 30), grande ? 620 : 120);
    const t = grande ? 0 : setTimeout(onClose, 4200);
    return () => { clearTimeout(v); clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una vez por rango nuevo
  }, []);
  if (!grande) return (
    <button className="nivel-nuevo" onClick={onClose} style={{ "--rango-c": to.color }} role="status">
      <span className="nivel-insignia"><Insignia tier={to.tier} sub={null} color={to.color} size={74} /></span>
      <span><small>{musculo} sube a</small><b>{to.tier} {to.sub}</b></span>
    </button>
  );
  return (
    <div className="subida modal-overlay" role="dialog" aria-modal="true" aria-label={`Rango nuevo: ${to.tier} ${to.sub} en ${musculo}`} style={{ "--rango-c": to.color }} onClick={onClose}>
      <div className="subida-escena" aria-hidden="true">
        <span className="subida-luz" />
        <svg className="subida-rayos" viewBox="-100 -100 200 200">{Array.from({ length: 14 }, (_, i) => <path key={i} d={`M-3.4 -46 L0 -${i % 2 ? 88 : 98} L3.4 -46Z`} transform={`rotate(${(i * 360) / 14})`} />)}</svg>
        <span className="subida-vieja"><Insignia tier={from.tier} sub={null} color={from.color} size={150} /></span>
        <span className="subida-nueva"><Insignia tier={to.tier} sub={null} color={to.color} size={250} /></span>
      </div>
      <div className="subida-texto">
        <p className="subida-musculo">{musculo}</p>
        <p className="subida-rango">{to.tier} {to.sub}</p>
        <p className="subida-antes">Eras {from.tier} {from.sub}</p>
      </div>
      <button onClick={onClose} className="boton-pildora">Seguir entrenando</button>
    </div>
  );
}

const MEDALLAS = ["#FFD23F", "#DCE3E8", "#CD7F32"];
export function PodioRangos({ lista, Insignia, onVer }) {
  const tres = lista.slice(0, 3);
  return (
    <ol className={`pr ${tres.length < 3 ? "de-dos" : ""}`} aria-label="El podio de tu grupo">
      {(tres.length < 3 ? [0, 1] : [1, 0, 2]).map((i) => {
        const e = tres[i], r = e.topRank, nombre = e.isMe ? "Vos" : String(e.name || "Usuario").trim().split(/\s+/)[0];
        return (
          <li key={e.uid || "yo"} className={`pr-${i + 1} ${e.isMe ? "yo" : ""}`} style={{ "--rango-c": r.color, "--medalla": MEDALLAS[i] }}>
            <button onClick={onVer ? () => onVer(e.uid, e.isMe) : undefined} aria-label={`${i + 1}º, ${nombre}: ${r.tier} ${r.sub}`}>
              <span className="pr-insignia" aria-hidden="true">
                <Insignia tier={r.tier} sub={null} color={r.color} size={i ? 104 : 142} />
                <span className="pr-cara">{e.avatarData ? <img src={e.avatarData} alt="" /> : String(e.name || nombre).charAt(0).toUpperCase()}</span>
              </span>
              <b className="pr-nombre">{nombre}</b>
              <span className="pr-rango">{r.tier} {r.sub}</span>
              <span className="pr-cajon" aria-hidden="true"><i>{i + 1}</i></span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export const CSS_RANGO_SOCIAL = `
.subida { position: fixed; inset: 0; z-index: 200; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px 24px calc(28px + env(safe-area-inset-bottom)); text-align: center; overflow: hidden;
  background: radial-gradient(120% 62% at 50% 38%, color-mix(in oklab, var(--rango-c) 30%, #101014), #09090c 70%); animation: subidaFondo .25s ease-out backwards; }
.subida-escena { position: relative; display: grid; place-items: center; width: min(320px, 84vw); aspect-ratio: 1; }
.subida-escena > * { grid-area: 1 / 1; }
.subida-luz { width: 100%; height: 100%; border-radius: 50%; background: radial-gradient(circle, color-mix(in oklab, var(--rango-c) 62%, white) 0, color-mix(in oklab, var(--rango-c) 50%, transparent) 30%, transparent 68%); animation: subidaLuz .9s cubic-bezier(.2,.8,.2,1) .55s backwards; opacity: .62; }
.subida-rayos { width: 118%; height: 118%; fill: color-mix(in oklab, var(--rango-c) 62%, white); opacity: .5; animation: subidaRayos 1.1s cubic-bezier(.2,.8,.2,1) .58s backwards; }
.subida-vieja { animation: subidaVieja .6s cubic-bezier(.5,0,.8,.4) forwards; }
.subida-nueva { animation: subidaNueva .55s cubic-bezier(.3,1.5,.5,1) .5s backwards; }
.subida-texto { animation: subidaTexto .45s cubic-bezier(.2,.8,.2,1) .85s backwards; }
.subida-musculo { font-size: 16px; font-weight: 650; color: #d6d7db; }
.subida-rango { margin: 2px 0 4px; white-space: nowrap; font-size: min(58px, 14.5vw); font-weight: 880; font-stretch: 76%; line-height: 1; letter-spacing: -.01em; color: color-mix(in oklab, var(--rango-c) 62%, white); }
.subida-antes { font-size: 14px; color: #a3a5ab; }
.subida .boton-pildora { width: min(320px, 100%); margin-top: 26px; min-height: 52px; background: color-mix(in oklab, var(--rango-c) 62%, white); color: #16171a; animation: subidaTexto .45s cubic-bezier(.2,.8,.2,1) .95s backwards; }
@keyframes subidaFondo { from { opacity: 0; } }
@keyframes subidaLuz { from { opacity: 0; transform: scale(.3); } 35% { opacity: 1; } }
@keyframes subidaRayos { from { opacity: 0; transform: scale(.35) rotate(-24deg); } 40% { opacity: .9; } }
@keyframes subidaVieja { 0% { opacity: 0; transform: scale(.8); } 30%, 62% { opacity: 1; transform: none; } 100% { opacity: 0; transform: scale(.45); } }
@keyframes subidaNueva { from { opacity: 0; transform: scale(2.1); } 45% { opacity: 1; } }
@keyframes subidaTexto { from { opacity: 0; transform: translateY(18px); } }
.nivel-nuevo { position: fixed; z-index: 200; top: calc(12px + env(safe-area-inset-top)); left: 50%; margin-left: max(-46vw, -190px); width: min(92vw, 380px); display: flex; align-items: center; gap: 14px; min-height: 84px; padding: 8px 20px 8px 12px; border-radius: 26px; text-align: left;
  color: #f2f3f5; background: linear-gradient(100deg, color-mix(in oklab, var(--rango-c) 40%, #17181b), #17181b 72%); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--rango-c) 45%, transparent), 0 18px 40px -14px rgba(0,0,0,.8); animation: nivelEntra .5s cubic-bezier(.3,1.35,.5,1) backwards, nivelSale .28s ease-in 3.9s forwards; }
.nivel-nuevo > span:last-child { display: grid; }
.nivel-nuevo small { font-size: 14px; color: #cfd1d6; }
.nivel-nuevo b { font-size: 28px; font-weight: 840; font-stretch: 80%; line-height: 1.05; color: color-mix(in oklab, var(--rango-c) 62%, white); }
.nivel-insignia { flex: none; margin: -8px; animation: subidaNueva .5s cubic-bezier(.3,1.5,.5,1) .18s backwards; }
@keyframes nivelEntra { from { opacity: 0; transform: translateY(-120%); } }
@keyframes nivelSale { to { opacity: 0; transform: translateY(-40%); } }
.pr { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: end; gap: 6px; margin: 0; padding: 14px 10px 0; list-style: none; border-radius: 22px; overflow: hidden; background: radial-gradient(70% 62% at 50% 24%, rgba(255,255,255,.09), transparent), var(--panel-sunken); box-shadow: inset 0 0 0 1px var(--hairline); }
.pr.de-dos { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.pr button { display: flex; flex-direction: column; align-items: center; width: 100%; min-width: 0; text-align: center; }
.pr-insignia { position: relative; display: grid; place-items: center; margin-bottom: 2px; }
.pr-insignia > div { margin: -12px -20px -8px; }
.pr-cara { position: absolute; right: 50%; bottom: -4px; margin-right: -46px; width: 32px; height: 32px; overflow: hidden; display: grid; place-items: center; border-radius: 50%; font-size: 14px; font-weight: 780; color: var(--text-strong); background: var(--surface-3); box-shadow: 0 0 0 2.5px var(--medalla); }
.pr-1 .pr-cara { width: 38px; height: 38px; margin-right: -58px; }
.pr-cara img { width: 100%; height: 100%; object-fit: cover; }
.pr-nombre { margin-top: 8px; max-width: 100%; font-size: 14px; font-weight: 730; line-height: 1.15; color: var(--text-strong); overflow-wrap: anywhere; }
.pr .yo .pr-nombre { color: color-mix(in oklab, var(--tono) 70%, white); }
.light-mode .pr .yo .pr-nombre { color: color-mix(in oklab, var(--tono) 72%, black); }
.pr-rango { font-size: min(13px, 3.6vw); font-weight: 720; font-stretch: 86%; white-space: nowrap; color: color-mix(in oklab, var(--rango-c) 78%, #f0f0f0); }
.light-mode .pr-rango { color: color-mix(in oklab, var(--rango-c) 58%, black); }
.pr-cajon { display: grid; place-items: start center; width: 100%; margin-top: 9px; padding-top: 12px; border-radius: 9px 9px 0 0; background: linear-gradient(180deg, color-mix(in oklab, var(--medalla) 42%, #45474d) 0 5px, color-mix(in oklab, var(--medalla) 13%, #2b2d31) 5px, #202225); box-shadow: inset 0 1px 0 rgba(255,255,255,.2); transform-origin: 50% 100%; animation: prSube .5s var(--sale) backwards; }
.light-mode .pr-cajon { background: linear-gradient(180deg, color-mix(in oklab, var(--medalla) 60%, #d3d5d9) 0 5px, color-mix(in oklab, var(--medalla) 16%, #dcdee2) 5px, #cfd2d6); }
.pr-cajon i { font-style: normal; font-size: 32px; font-weight: 860; font-stretch: 76%; line-height: 1; color: color-mix(in oklab, var(--medalla) 72%, #c9ccd2); }
.light-mode .pr-cajon i { color: color-mix(in oklab, var(--medalla) 45%, #33353a); }
.pr-1 .pr-cajon { height: 104px; } .pr-2 .pr-cajon { height: 72px; animation-delay: .07s; } .pr-3 .pr-cajon { height: 52px; animation-delay: .14s; }
.pr-insignia { animation: prCae .5s cubic-bezier(.3,1.4,.5,1) .28s backwards; } .pr-2 .pr-insignia { animation-delay: .18s; } .pr-3 .pr-insignia { animation-delay: .1s; }
@keyframes prSube { from { transform: scaleY(.15); } }
@keyframes prCae { from { opacity: 0; transform: translateY(-26px) scale(.8); } }
.pr-sigue { text-align: center; font-size: 14px; font-weight: 600; color: var(--text-muted); }
.amigo-insignia { flex: none; display: grid; margin: -8px -4px; }
.carrera-avatar-caja { position: relative; display: grid; }
.carrera-avatar-caja > div { position: absolute !important; right: -13px; bottom: -11px; }
.calco-rango > div { margin: -9px -4px -9px -8px; }
@media (prefers-reduced-motion: reduce) { .subida, .subida *, .pr *, .nivel-insignia { animation-duration: .01ms !important; animation-delay: 0s !important; } .nivel-nuevo { animation: none; } }
`;
