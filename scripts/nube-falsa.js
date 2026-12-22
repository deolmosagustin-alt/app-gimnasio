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
export const addDoc = async (c, d) => { const path = `${c.path}/${Math.random().toString(36).slice(2)}`; await nube("set", path, d); return { id: path.split("/").pop(), path }; };
export const query = (c) => c;
export const where = () => null, orderBy = () => null, limit = () => null;
export const getDocs = async () => ({ docs: [], forEach() {}, empty: true, size: 0 });
export const serverTimestamp = () => new Date().toISOString();
export const increment = (n) => n;
export const enableIndexedDbPersistence = async () => {};

const sesion = () => (localStorage.getItem("prueba_sin_sesion") ? null : { uid: "u1", displayName: "Prueba", email: "prueba@ejemplo.test" });
const AUTH = { get currentUser() { return sesion(); } };
export const getAuth = () => AUTH;
export class GoogleAuthProvider { static credential() { return {}; } setCustomParameters() {} }
export const onAuthStateChanged = (_a, f) => { const t = setTimeout(() => f(sesion()), 50); return () => clearTimeout(t); };
export const signOut = async () => {};
export const deleteUser = async () => { await nube("cuenta-borrada", "auth/u1"); };
export const signInWithPopup = async () => ({ user: sesion() });
export const signInWithCredential = signInWithPopup;
