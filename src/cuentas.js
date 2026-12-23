// DE QUIÉN ES CADA CUENTA (23/12, repaso de calidad, puntos 2 y 3): en un
// teléfono de varias personas, una cuenta de Google es de un solo perfil, y
// dos historiales no se juntan sin que la persona lo confirme (no se separan
// después). Sin React ni Firebase, con pruebas en cuentas.test.js.

// El perfil del teléfono que ya usa esa cuenta (también uno quitado de la
// lista). `salvo` es el que está pidiendo vincularse.
export function perfilDeLaCuenta(perfiles, uid, salvo = null) {
  if (!uid) return null;
  return Object.keys(perfiles || {}).find((n) => n !== salvo && perfiles[n]?.googleUid === uid) || null;
}

// "Continuar con Google": qué hacer. `entrar` es el camino de siempre, sin
// pasos de más; `preguntar`, cuando la cuenta es nueva y hay un solo perfil
// sin Google: puede ser de otra persona.
export function comoEntrar(perfiles, uid, nube) {
  const nombre = perfilDeLaCuenta(perfiles, uid);
  if (nombre) return { paso: "entrar", nombre };
  if (nube) return { paso: "de-la-nube" };
  const libres = Object.keys(perfiles || {}).filter((n) => !perfiles[n]?.googleUid && !perfiles[n]?.archived);
  return libres.length === 1 ? { paso: "preguntar", nombre: libres[0] } : { paso: "nuevo" };
}

// Qué hay guardado en una copia de la nube, para decir de quién es: el nombre,
// cuántos días entrenó y el último. null si no hay copia.
export function resumenDeCopia(nube) {
  if (!nube) return null;
  const fechas = new Set();
  const sumar = (f) => { if (typeof f === "string" && /^\d{4}-\d{2}-\d{2}/.test(f)) fechas.add(f.slice(0, 10)); };
  (Array.isArray(nube.trainingSessions) ? nube.trainingSessions : []).forEach((s) => sumar(s?.date));
  Object.values(nube.logs || {}).forEach((v) => { if (Array.isArray(v)) v.forEach((e) => sumar(e?.date)); });
  const ultimo = [...fechas].sort().pop() || null;
  return { nombre: typeof nube.name === "string" && nube.name.trim() ? nube.name.trim().slice(0, 60) : null, dias: fechas.size, ultimo };
}

// Lo que se dice cuando Google no confirmó antes de borrar la cuenta. En los
// tres casos todavía no se borró nada.
export function errorAlConfirmar(e) {
  const codigo = String(e?.code || ""), texto = String(e?.message || "");
  if (/user-mismatch/.test(codigo)) return "Esa es otra cuenta. Elegí la de este perfil. No borramos nada.";
  if (/popup-closed|cancelled-popup|user-cancelled/.test(codigo) || /cancel/i.test(`${codigo} ${texto}`)) return "Sin confirmar con Google no se borra nada. Tu perfil sigue acá.";
  return "No pudimos confirmar con Google. Probá con señal. No borramos nada.";
}

// Lo que se dice cuando no se pudo contestar una propuesta del entrenador.
export function errorAlResponder(e) {
  return /permission-denied/.test(String(e?.code || ""))
    ? "No se pudo responder. Pedile a tu entrenador que te la mande de nuevo."
    : "No se pudo responder. Probá con señal.";
}
