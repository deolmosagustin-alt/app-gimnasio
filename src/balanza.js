// LA BALANZA, A ELECCIÓN (28/12, pedido: "que cliquees en vez de empuje y tenga
// otras opciones: un músculo, tren superior o tren inferior… que sea
// intuitivo"). Sin React, con pruebas (balanza.test.js).
//
// Siempre se comparan cosas del mismo tipo: una zona va contra su opuesta y un
// músculo contra otro. Al elegir un lado, el otro se acomoda solo con su par
// natural; si ya elegiste los dos a mano, se respeta.
export const ZONAS = {
  empuje: { t: "Empuje", par: "traccion" },
  traccion: { t: "Tracción", par: "empuje" },
  superior: { t: "Tren superior", par: "inferior" },
  inferior: { t: "Tren inferior", par: "superior" },
};
export const MUSCULOS = {
  Pecho: "Espalda", Espalda: "Pecho", Hombros: "Espalda", "Bíceps": "Tríceps", "Tríceps": "Bíceps",
  "Cuádriceps": "Femorales", Femorales: "Cuádriceps", "Glúteos": "Cuádriceps", Pantorrillas: "Cuádriceps",
};
export const DE_FABRICA = { izq: "empuje", der: "traccion", aMano: null };
export const nombreDe = (k) => ZONAS[k]?.t || k;
const existe = (k) => Object.hasOwn(ZONAS, k) || Object.hasOwn(MUSCULOS, k);
const esZona = (k) => Object.hasOwn(ZONAS, k);

// Lo guardado en el teléfono, o lo de fábrica si no sirve.
export function leerBalanza(x) {
  if (!x || !existe(x.izq) || !existe(x.der) || x.izq === x.der || esZona(x.izq) !== esZona(x.der)) return DE_FABRICA;
  if (esZona(x.izq) && ZONAS[x.izq].par !== x.der) return DE_FABRICA;
  return { izq: x.izq, der: x.der, aMano: x.aMano === "izq" || x.aMano === "der" ? x.aMano : null };
}

// Poner `k` en un lado. `aMano` recuerda cuál fue el último que elegiste.
export function ponerEnLado(b, lado, k) {
  const otro = lado === "izq" ? "der" : "izq";
  if (!existe(k) || b[lado] === k) return b;
  // Lo que ya está enfrente: se dan vuelta.
  if (b[otro] === k) return { ...b, [lado]: k, [otro]: b[lado], aMano: lado };
  const respeta = !esZona(k) && !esZona(b[otro]) && b.aMano === otro;
  return { [lado]: k, [otro]: respeta ? b[otro] : esZona(k) ? ZONAS[k].par : MUSCULOS[k], aMano: lado };
}

// Cuántos discos dibuja cada lado (a lo sumo seis), en la misma escala.
export function discosDe(a, b, porMusculo) {
  const cada = Math.max(porMusculo ? 2.5 : 4, Math.max(a, b) / 6);
  return [a, b].map((n) => (n > 0 ? Math.max(1, Math.round(n / cada)) : 0));
}

// Hacia dónde se inclina: "" (nada cargado), "parejo", "izq" o "der".
export function inclinacion(a, b) {
  if (!(a + b > 0)) return "";
  const d = (a - b) / (a + b);
  return Math.abs(d) < 0.12 ? "parejo" : d > 0 ? "izq" : "der";
}
