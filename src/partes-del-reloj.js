// Las cifras de un reloj, de izquierda a derecha, cada una con una clave que
// cuenta desde la derecha: así, al pasar de 10:00 a 9:59, las unidades siguen
// siendo las mismas y ruedan.
export function partesDelReloj(segundos) {
  const s = Math.max(0, Math.floor(segundos || 0));
  const h = Math.floor(s / 3600), min = Math.floor(s / 60) % 60, dos = (n) => String(n).padStart(2, "0");
  const texto = h > 0 ? `${h}:${dos(min)}:${dos(s % 60)}` : `${min}:${dos(s % 60)}`;
  return [...texto].map((c, i) => ({ c, clave: texto.length - i }));
}
