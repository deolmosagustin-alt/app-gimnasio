// Firestore y Auth de mentira para probar-nube.mjs: los documentos viven en el
// proceso de la prueba (window.__nube), así dos navegadores comparten la nube.
const ruta = (...p) => p.filter((x) => typeof x === "string").join("/");
const nube = (op, path, datos) => {
  if (!navigator.onLine) return Promise.reject(new Error("client is offline"));
  return window.__nube(op, path, datos === undefined ? null : JSON.stringify(datos)).then((r) => (r ? JSON.parse(r) : null));
};
const foto = (path, d) => ({ id: path.split("/").pop(), ref: { path }, exists: () => !!d, data: () => d });
export const getFirestore = () => ({});
export const doc = (...p) => ({ path: p[0]?.path ? ruta(p[0].path, ...p.slice(1)) : ruta(...p) });
export const collection = (...p) => ({ path: p[0]?.path ? ruta(p[0].path, ...p.slice(1)) : ruta(...p) });
export const collectionGroup = collection;
export const getDoc = async (r) => foto(r.path, await nube("get", r.path));
export const getDocFromServer = getDoc;
export const setDoc = (r, d) => nube("set", r.path, d);
export const updateDoc = (r, d) => nube("update", r.path, d);
export const deleteDoc = (r) => nube("delete", r.path);
// Sin choques: lee y escribe derecho, que para una prueba alcanza.
export const runTransaction = async (_db, f) => {
  const pendientes = [];
  const r = await f({ get: getDoc, set: (d, x) => pendientes.push(() => setDoc(d, x)), update: (d, x) => pendientes.push(() => updateDoc(d, x)), delete: (d) => pendientes.push(() => deleteDoc(d)) });
  for (const p of pendientes) await p();
  return r;
};
export const addDoc = async (c, d) => { const path = `${c.path}/${Math.random().toString(36).slice(2)}`; await nube("set", path, d); return { id: path.split("/").pop(), path }; };
// Las consultas, con lo justo: igualdad y array-contains, en documentos de esa
// colección. Una prueba que no atiende "list" las recibe vacías.
export const query = (c, ...filtros) => ({ ...c, filtros: filtros.filter(Boolean) });
export const where = (campo, op, valor) => ({ campo, op, valor }), orderBy = () => null, limit = () => null;
export const getDocs = async (c) => {
  const lista = ((await nube("list", c.path)) || []).filter(([, d]) => (c.filtros || []).every((f) => (f.op === "==" ? d[f.campo] === f.valor : f.op === "array-contains" ? d[f.campo]?.includes(f.valor) : true)));
  const docs = lista.map(([path, d]) => foto(path, d));
  return { docs, forEach: (f) => docs.forEach(f), empty: !docs.length, size: docs.length };
};
export const serverTimestamp = () => new Date().toISOString();
export const increment = (n) => n;
export const enableIndexedDbPersistence = async () => {};

// La sesión de cada navegador, en su localStorage: `prueba_uid` (u1 si falta),
// `prueba_sin_sesion`, `prueba_elige` (qué cuenta toca en el selector de Google
// o "cancela") y `prueba_falla_borrar`.
const de = (k) => localStorage.getItem(k);
const sesion = () => { const uid = de("prueba_uid") || "u1"; return de("prueba_sin_sesion") ? null : { uid, displayName: uid === "u1" ? "Prueba" : `Cuenta ${uid}`, email: uid === "u1" ? "prueba@ejemplo.test" : `${uid}@ejemplo.test` }; };
const error = (code) => Object.assign(new Error(code), { code });
const AUTH = { get currentUser() { return sesion(); } };
export const getAuth = () => AUTH;
export class GoogleAuthProvider { static credential() { return {}; } setCustomParameters() {} }
const oyentes = new Set();
const avisar = () => oyentes.forEach((f) => f(sesion()));
export const onAuthStateChanged = (_a, f) => { oyentes.add(f); const t = setTimeout(() => f(sesion()), 50); return () => { clearTimeout(t); oyentes.delete(f); }; };
export const signOut = async () => { localStorage.setItem("prueba_sin_sesion", "1"); avisar(); };
export const deleteUser = async (u) => { if (de("prueba_falla_borrar")) throw error("auth/requires-recent-login"); await nube("cuenta-borrada", `auth/${u.uid}`); await signOut(); };
export const signInWithPopup = async () => {
  const elige = de("prueba_elige");
  if (elige === "cancela") throw error("auth/popup-closed-by-user");
  if (elige) localStorage.setItem("prueba_uid", elige);
  localStorage.removeItem("prueba_sin_sesion"); avisar();
  return { user: sesion() };
};
export const signInWithCredential = signInWithPopup;
export const reauthenticateWithPopup = async (u) => {
  await nube("google-de-nuevo", `auth/${u.uid}`);
  const elige = de("prueba_elige");
  if (elige === "cancela") throw error("auth/popup-closed-by-user");
  if (elige && elige !== u.uid) throw error("auth/user-mismatch");
  return { user: u };
};
export const reauthenticateWithCredential = reauthenticateWithPopup;
export const runTransaction = async (_db, f) => f({ get: getDoc, set: setDoc, update: updateDoc, delete: deleteDoc });
