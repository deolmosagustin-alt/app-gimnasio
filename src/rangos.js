// Las cuentas del rango de un músculo, sin React (pruebas en rangos.test.js).

// Lo mismo con los mismos datos se calcula una sola vez (31/12): el rango lo
// miran Rutina, Progreso, Perfil y Social, y cada uno recorría todo el
// historial por su cuenta. `logs` nunca se modifica: cada cambio es otro objeto.
export function recordarPorLogs(f) {
  const memoria = new WeakMap();
  return (logs, ...resto) => {
    if (!logs || typeof logs !== "object") return f(logs, ...resto);
    let m = memoria.get(logs);
    if (!m) memoria.set(logs, (m = new Map()));
    const clave = JSON.stringify(resto);
    if (!m.has(clave)) m.set(clave, f(logs, ...resto));
    return m.get(clave);
  };
}

// Cuánto falta para el próximo nivel: cuánto llevás del tramo (0 a 1) y la serie
// que te lleva ahí, con más peso o con más reps. Los pesos van en la unidad que
// se muestra; `salto` es de a cuánto sube ese ejercicio.
export function faltaParaSubir(info, { peso, salto, aKg }) {
  if (!info?.hasData || info.nextThreshold == null) return null;
  const tramo = info.nextThreshold - info.threshold;
  const llevas = tramo > 0 ? Math.min(0.99, Math.max(0, (info.best1RM - info.threshold) / tramo)) : 0;
  if (!info.bestKg || !info.bestReps) return { llevas, conPeso: null, conReps: null };
  // El 1RM que hay que alcanzar en ESE ejercicio (Epley, como en toda la app).
  const rm = info.nextThreshold / (info.bestWeight || 1) / (info.bestLoadFactor || 1);
  const alcanza = (kg, reps) => kg * (1 + reps / 30) >= rm - 0.05;
  let p = peso, i = 0;
  while (!alcanza(aKg(p), info.bestReps) && i++ < 400) p = Math.round((p + salto) * 1000) / 1000;
  let r = info.bestReps;
  while (!alcanza(info.bestKg, r) && r < 60) r++;
  return {
    llevas,
    conPeso: i > 0 && i < 400 ? { reps: info.bestReps, peso: p } : null,
    // Más de 12 reps ya no dicen cuánta fuerza tenés: ahí va sólo la del peso.
    conReps: r > info.bestReps && r <= Math.max(12, info.bestReps + 2) ? { reps: r, peso } : null,
  };
}

// Los músculos que están más cerca de subir, el más cercano primero.
export function masCerca(ranks, cuantos = 3) {
  return Object.entries(ranks || {})
    .filter(([, r]) => r?.hasData && r.nextThreshold != null && r.bestKg)
    .map(([key, r]) => ({ key, r, sube: r.nextThreshold / r.best1RM }))
    .sort((a, b) => a.sube - b.sube)
    .slice(0, cuantos);
}
