// El aviso de que subiste de rango y las cuentas del podio (ver rango-social.jsx).
import { useEffect, useState } from "react";

export const EVENTO_RANGO = "modusfit-rango-nuevo";
export const avisarRango = (detalle) => window.dispatchEvent(new CustomEvent(EVENTO_RANGO, { detail: detalle }));

export function useRangoNuevo() {
  const [s, setS] = useState(null);
  useEffect(() => {
    const ver = (e) => setS({ ...e.detail, n: e.timeStamp });
    window.addEventListener(EVENTO_RANGO, ver);
    return () => window.removeEventListener(EVENTO_RANGO, ver);
  }, []);
  return [s, () => setS(null)];
}

// A quién alcanzás y qué tan lejos está (en niveles, de los dieciocho).
export function aQuienAlcanzas(lista) {
  const yo = lista.find((e) => e.isMe);
  if (!yo || lista.length < 2) return null;
  const arriba = lista.filter((e) => !e.isMe && e.topRank.levelIdx > yo.topRank.levelIdx).sort((a, b) => a.topRank.levelIdx - b.topRank.levelIdx)[0];
  if (!arriba) return "Nadie del grupo te gana en rango.";
  const n = arriba.topRank.levelIdx - yo.topRank.levelIdx;
  return `Estás a ${n} ${n === 1 ? "nivel" : "niveles"} de ${String(arriba.name || "tu amigo").trim().split(/\s+/)[0]}.`;
}
