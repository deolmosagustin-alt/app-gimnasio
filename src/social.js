// Acceso a Firestore para la feature social (amigos + entrenador/alumno) —
// sin JSX, mismo criterio que utils.js: funciones chicas y con una sola
// responsabilidad. Todo lo que toca `db` vive acá; App.jsx solo llama a
// estas funciones y dibuja el resultado.
//
// Modelo de datos (ver también firestore.rules, que es la autoridad final
// de qué se permite — esto es solo el cliente):
//   users/{uid}/public/basic  → { username, name, avatarData } — visible
//     para cualquier usuario autenticado (hace falta para mostrarlo en una
//     búsqueda o en una solicitud pendiente, ANTES de ser amigos).
//   users/{uid}/public/full   → rutina activa + historial + medidas —
//     visible solo para amigos aceptados o el entrenador/alumno vinculado.
//   usernames/{usernameLower} → { uid } — unicidad + búsqueda por @handle.
//   friendships/{friendshipId(a,b)} → { users:[a,b], status, requestedBy }.
//   trainerLinks/{trainerUid}_{studentUid} → { trainerUid, studentUid, status, requestedBy }.
//   routineProposals/{autoId} → propuesta de rutina de un entrenador a un alumno.
//   bloqueos/{de}_{a} → a quién bloqueaste (sólo lo ves vos).
//   reportes_social/{de}_{sobre}_{motivo}_{dia} → sólo se crean.
//   retos/{toUid}_{fromUid}_{exerciseId}_{lunes} → que un amigo supere tu mejor serie en la semana.

import { doc, getDoc, runTransaction, setDoc, updateDoc, deleteDoc, collection, collectionGroup, addDoc, query, where, orderBy, limit, getDocs, serverTimestamp } from "firebase/firestore";
import { db, auth } from "./firebase";
import { esPerfilPrivado, perfilPublicoBasico, perfilPublicoFull } from "./privacidad.js";
import { edadDe } from "./utils";
import { regaloDeCodigo, regaloVigente } from "./suscripcion.js";

// Social de muestra, sólo en desarrollo (ver social-demo.js): con la marca
// en el localStorage, estas funciones contestan con amigos de prueba en vez
// de ir a Firestore. En la versión publicada import.meta.env.DEV es false y
// estas ramas desaparecen, con su import() incluido.
const demoSocialMarcado = () => typeof localStorage !== "undefined" && localStorage.getItem("modusfit_demo_social") === "1";

// ============================== BLOQUEOS ==============================
// (23/12; lo pide Google Play a las apps con contenido de usuarios:
// support.google.com/googleplay/android-developer/answer/9876937. Como en
// Strava, corta el vínculo en los dos sentidos, no se avisa y se deshace desde
// la privacidad.) Lo que impide que el otro te escriba o te lea son las reglas;
// acá se saca a los bloqueados de TODAS las listas, así ninguna pantalla ni
// aviso tiene que acordarse. Queda una copia en el teléfono: si no se puede
// leer (sin señal), nadie bloqueado reaparece.
export const EVENTO_BLOQUEOS = "modusfit-bloqueos";
const claveBloqueos = (uid) => `modusfit_bloqueados_${uid}`;
const BLOQUEOS = new Map(); // uid → { t, lista, pidiendo }
const VIDA_BLOQUEOS_MS = 90 * 1000;
const enElTelefono = (uid) => { try { const l = JSON.parse(localStorage.getItem(claveBloqueos(uid)) || "[]"); return Array.isArray(l) ? l.filter((x) => typeof x?.uid === "string") : []; } catch { return []; } };
function guardarBloqueos(uid, lista) {
  BLOQUEOS.set(uid, { t: Date.now(), lista });
  try { localStorage.setItem(claveBloqueos(uid), JSON.stringify(lista)); } catch { /* sin almacenamiento: queda en memoria */ }
  return lista;
}
export async function listBloqueados(uid) {
  if (!uid) return [];
  if (import.meta.env.DEV && demoSocialMarcado()) return enElTelefono(uid);
  const hay = BLOQUEOS.get(uid);
  if (hay?.pidiendo) return hay.pidiendo;
  if (hay && Date.now() - hay.t < VIDA_BLOQUEOS_MS) return hay.lista;
  const pidiendo = getDocs(query(collection(db, "bloqueos"), where("de", "==", uid)))
    .then((s) => (BLOQUEOS.get(uid)?.pidiendo === pidiendo ? guardarBloqueos(uid, s.docs.map((d) => ({ uid: d.data().a, nombre: String(d.data().nombre || "").slice(0, 80) }))) : listBloqueados(uid)))
    .catch(() => { if (BLOQUEOS.get(uid)?.pidiendo === pidiendo) BLOQUEOS.delete(uid); return enElTelefono(uid); });
  BLOQUEOS.set(uid, { t: 0, lista: enElTelefono(uid), pidiendo });
  return pidiendo;
}
async function sinBloqueados(uid, lista, elOtro) {
  const fuera = new Set((await listBloqueados(uid)).map((b) => b.uid));
  return fuera.size ? lista.filter((x) => !fuera.has(elOtro(x))) : lista;
}

// Primero el bloqueo, en una transacción (sin señal falla en vez de quedarse
// esperando); si no se pudo, lanza y no se tocó nada. Con el bloqueo puesto
// las reglas ya frenan todo: lo que sigue ordena lo que quedó.
export async function bloquear(uid, otroUid, nombre = "") {
  const quien = { uid: otroUid, nombre: String(nombre || "").slice(0, 80) }, antes = await listBloqueados(uid);
  if (!(import.meta.env.DEV && demoSocialMarcado())) {
    await runTransaction(db, async (t) => {
      const ref = doc(db, "bloqueos", `${uid}_${otroUid}`);
      if (!(await t.get(ref)).exists()) t.set(ref, { de: uid, a: otroUid, nombre: quien.nombre, creadoEn: serverTimestamp() });
    });
    CACHE_FULL.delete(`${uid}:${otroUid}`);
    await Promise.race([cortarCon(uid, otroUid), new Promise((ok) => { setTimeout(ok, 8000); })]);
  }
  guardarBloqueos(uid, [...antes.filter((b) => b.uid !== otroUid), quien]);
}
export async function desbloquear(uid, otroUid) {
  const antes = await listBloqueados(uid);
  if (!(import.meta.env.DEV && demoSocialMarcado())) {
    await runTransaction(db, async (t) => { const ref = doc(db, "bloqueos", `${uid}_${otroUid}`); if ((await t.get(ref)).exists()) t.delete(ref); });
  }
  guardarBloqueos(uid, antes.filter((b) => b.uid !== otroUid));
}
// La amistad, el vínculo de entrenador en los dos sentidos, los retos entre los
// dos y las propuestas pendientes (la que te mandó se rechaza: borrarla no le toca a uno).
async function cortarCon(uid, otroUid) {
  const buscar = (col, ...f) => getDocs(query(collection(db, col), ...f.map(([c, v]) => where(c, "==", v)))).then((s) => s.docs).catch(() => []);
  const borrar = (ref) => deleteDoc(ref).catch(() => {});
  const [suyos, mios, meMando, leMande] = await Promise.all([
    buscar("retos", ["toUid", uid], ["fromUid", otroUid]), buscar("retos", ["fromUid", uid], ["toUid", otroUid]),
    buscar("routineProposals", ["studentUid", uid], ["status", "pending"]), buscar("routineProposals", ["trainerUid", uid]),
  ]);
  await Promise.all([
    borrar(doc(db, "friendships", friendshipId(uid, otroUid))),
    borrar(doc(db, "trainerLinks", trainerLinkId(uid, otroUid))), borrar(doc(db, "trainerLinks", trainerLinkId(otroUid, uid))),
    ...[...suyos, ...mios].map((d) => borrar(d.ref)),
    ...meMando.filter((d) => d.data().trainerUid === otroUid).map((d) => respondToRoutineProposal(d.id, false).catch(() => {})),
    ...leMande.filter((d) => d.data().studentUid === otroUid && d.data().status === "pending").map((d) => borrar(d.ref)),
  ]);
}

// ============================== REPORTES ==============================
// Uno por persona, motivo y día. Devuelve "mandado" o "ya"; si no se puede,
// lanza (la pantalla ofrece el mail a soporte). El motivo va con su código,
// que es el que aceptan las reglas.
export async function reportar(uid, { sobre, nombre = "", origen, motivo, detalle = "", propuesta = null }) {
  const h = new Date(), dia = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
  const id = `${uid}_${sobre}_${motivo}_${dia}`, clave = "modusfit_reportes_social";
  let hechos = [];
  try { hechos = JSON.parse(localStorage.getItem(clave) || "[]") || []; } catch { /* sin almacenamiento */ }
  if (hechos.includes(id)) return "ya";
  if (!(import.meta.env.DEV && demoSocialMarcado())) {
    // Las reglas no dejan leerlos, así que no va en una transacción: sin señal, corta a los 8 s.
    if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error("SIN_SENAL");
    await Promise.race([
      setDoc(doc(db, "reportes_social", id), { de: uid, sobre, nombre: String(nombre || "").slice(0, 80), origen, motivo, detalle: String(detalle || "").trim().slice(0, 500), propuesta, dia, creadoEn: serverTimestamp() }),
      new Promise((_, no) => { setTimeout(() => no(new Error("SIN_SENAL")), 8000); }),
    ]);
  }
  try { localStorage.setItem(clave, JSON.stringify([...hechos, id].slice(-100))); } catch { /* sin almacenamiento */ }
  return "mandado";
}

// ============================== USERNAME (@handle) ==============================

// BUG FIX (encontrado auditando): el campo de búsqueda muestra el
// placeholder "@usuario de tu amigo" y en todos lados se lista el @usuario
// con el ícono de arroba delante — muy natural que alguien escriba el "@"
// al buscar. Sin sacarlo acá, buscar "@juan" para el usuario real "juan"
// nunca lo encontraba (el documento en Firestore vive en minúsculas SIN
// arroba). Se saca cualquier cantidad de "@" iniciales (por si acaso
// alguien escribe "@@juan" por error de tipeo).
export function normalizeUsername(raw) {
  return String(raw || "").trim().toLowerCase().replace(/^@+/, "");
}

// 3 a 20 caracteres, solo minúsculas/números/guión bajo — mismo patrón que
// valida firestore.rules del lado del servidor.
export function isValidUsername(raw) {
  return /^[a-z0-9_]{3,20}$/.test(normalizeUsername(raw));
}

export async function checkUsernameAvailable(rawUsername) {
  const usernameLower = normalizeUsername(rawUsername);
  if (!isValidUsername(usernameLower)) return false;
  const snap = await getDoc(doc(db, "usernames", usernameLower));
  return !snap.exists();
}

// Reclama un @handle nuevo (falla si ya existe — la regla de Firestore solo
// permite "create", nunca pisar uno ajeno ni el propio ya existente).
export async function claimUsername(uid, rawUsername) {
  const usernameLower = normalizeUsername(rawUsername);
  if (!isValidUsername(usernameLower)) throw new Error("INVALID_USERNAME");
  await setDoc(doc(db, "usernames", usernameLower), { uid });
  return usernameLower;
}

// Best-effort: si falla (ej. ya se había borrado), no bloquea el flujo que
// la llama — el username viejo queda "huérfano" en el peor caso, lo mismo
// que ya pasa hoy con el perfil local al borrar una cuenta.
export async function releaseUsername(usernameLower) {
  if (!usernameLower) return;
  try { await deleteDoc(doc(db, "usernames", usernameLower)); } catch { /* ignorado a propósito */ }
}

// Cambiar de @handle es "reclamar el nuevo, después soltar el viejo" (no un
// update in-place) — si el nuevo ya está tomado, esto tira ANTES de tocar
// el viejo, así nunca te quedás sin ninguno.
export async function changeUsername(uid, oldUsernameLower, newRawUsername) {
  const newLower = await claimUsername(uid, newRawUsername);
  if (oldUsernameLower && oldUsernameLower !== newLower) await releaseUsername(oldUsernameLower);
  return newLower;
}

// null = "no existe" O "no se pudo buscar" (sin red, reglas de Firestore
// sin desplegar todavía, etc.) — mismo criterio "null = no disponible" que
// getPublicBasic/getPublicFull, para que el que llama nunca se quede
// esperando una respuesta que no va a llegar.
export async function lookupUserByUsername(rawUsername) {
  const usernameLower = normalizeUsername(rawUsername);
  if (!usernameLower) return null;
  try {
    const snap = await getDoc(doc(db, "usernames", usernameLower));
    return snap.exists() ? { uid: snap.data().uid, username: usernameLower } : null;
  } catch { return null; }
}

// ============================== BUSCAR POR NOMBRE ==============================
// Pedido del 04/11: "olvidarnos del arroba, que si te busco por el nombre que
// tenés en el casillero ya te encuentre". El perfil público guarda el
// principio de cada palabra del nombre ("ma", "mar", … "martina", "pa",
// "paz") y la búsqueda pide la palabra más larga que escribiste; el resto se
// filtra acá. El @usuario sigue existiendo por dentro (es el del QR y el
// link para sumarte), pero se crea solo y no se ve.
export function sinTildes(texto) {
  return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
export function tokensDeNombre(nombre) {
  const palabras = sinTildes(nombre).split(/[^a-z0-9ñ]+/).filter(Boolean).slice(0, 5);
  const tokens = new Set();
  palabras.forEach((w) => { for (let n = 2; n <= Math.min(w.length, 15); n++) tokens.add(w.slice(0, n)); });
  return [...tokens].slice(0, 60);
}

export async function buscarPorNombre(texto, myUid) {
  const limpio = sinTildes(texto).replace(/^@+/, "");
  const palabras = limpio.split(/[^a-z0-9ñ_]+/).filter(Boolean);
  if (!palabras.length || limpio.length < 2) return [];
  const coincide = (nombre) => {
    const suyas = sinTildes(nombre).split(/[^a-z0-9ñ]+/).filter(Boolean);
    return palabras.every((w) => suyas.some((s) => s.startsWith(w)));
  };
  if (import.meta.env.DEV && demoSocialMarcado()) {
    return (await import("./social-demo.js")).buscarPorNombre(palabras).filter((x) => coincide(x.basic.name) && !enElTelefono(myUid).some((b) => b.uid === x.uid));
  }
  const fuera = new Set((await listBloqueados(myUid)).map((b) => b.uid));
  const resultados = new Map();
  // Quien escribe el @usuario de alguien (por costumbre o porque se lo
  // pasaron) también lo encuentra.
  const porUsuario = await lookupUserByUsername(limpio);
  if (porUsuario && porUsuario.uid !== myUid && !fuera.has(porUsuario.uid)) {
    const basic = await getPublicBasic(porUsuario.uid);
    if (basic) resultados.set(porUsuario.uid, { uid: porUsuario.uid, basic });
  }
  const clave = [...palabras].sort((a, b) => b.length - a.length)[0].slice(0, 15);
  if (clave.length >= 2) {
    try {
      // La colección "buscador" (una ficha por persona: nombre y el
      // principio de cada palabra); después, el perfil público de los que
      // coinciden, para la foto y el rango.
      const snap = await getDocs(query(collection(db, "buscador"), where("busqueda", "array-contains", clave), limit(25)));
      const uids = snap.docs.filter((d) => d.id !== myUid && !fuera.has(d.id) && coincide(d.data().name)).map((d) => d.id).slice(0, 15);
      const basics = await Promise.all(uids.map((u) => getPublicBasic(u)));
      uids.forEach((u, k) => { if (basics[k] && !resultados.has(u)) resultados.set(u, { uid: u, basic: basics[k] }); });
    } catch (err) {
      console.warn("[social] No se pudo buscar por nombre:", err?.message || err);
    }
  }
  return [...resultados.values()].slice(0, 15);
}

// El @usuario de adentro, automático: el nombre sin tildes y cuatro números.
export async function crearUsuarioAutomatico(uid, nombre) {
  if (import.meta.env.DEV && demoSocialMarcado()) return null;
  const base = (sinTildes(nombre).replace(/[^a-z0-9]+/g, "").slice(0, 12) || "socio").padEnd(3, "0");
  for (let intento = 0; intento < 4; intento++) {
    const usuario = `${base}_${Math.floor(1000 + Math.random() * 9000)}`;
    try { return await claimUsername(uid, usuario); } catch { /* ocupado: otro número */ }
  }
  return null;
}

// ============================== PERFIL PÚBLICO ==============================

// `topRank` ya viene calculado (getBest1RMForMuscleGroup/getMuscleRank
// viven en App.jsx, junto con el catálogo de músculos) — se guarda acá
// para que la lista de amigos pueda mostrar un badge de rango sin tener
// que leer el perfil COMPLETO (public/full, con todo el historial) de
// cada persona sólo para pintar una fila.
// Qué va en cada documento según lo que elegiste en Privacidad:
// perfilPublicoBasico y perfilPublicoFull, en privacidad.js (con pruebas).

// Espejo del perfil "compartible" — se llama desde syncProfileToCloud, y es
// un no-op si el usuario nunca eligió un @handle (la enorme mayoría), para
// no triplicar escrituras/almacenamiento de gente que no usa lo social.
// Igual que syncProfileToCloud: falla en silencio (solo warning en
// consola) — un fallo acá nunca debe tirar abajo el sync principal.
// Lo último que se escribió de cada espejo (sin la hora): el básico (nombre,
// foto, rango) casi nunca cambia y se escribía con cada serie.
const ULTIMO_ESPEJO = new Map();
async function escribirSiCambio(clave, ref, datos) {
  const { updatedAt, ...resto } = datos;
  // Sin fecha (updatedAt null) es otra cosa que con fecha: hay que reescribirlo.
  const firma = JSON.stringify([resto, updatedAt === null]);
  if (ULTIMO_ESPEJO.get(clave) === firma) return;
  await setDoc(ref, JSON.parse(JSON.stringify(datos)));
  ULTIMO_ESPEJO.set(clave, firma);
}
// Otro dispositivo escribió la nube: el espejo puede ser el suyo, se reescribe.
export function olvidarEspejo(uid) { ["basic", "full", "buscador"].forEach((d) => ULTIMO_ESPEJO.delete(`${uid}/${d}`)); }

// Devuelve si quedó todo como lo elegiste. Cada documento por su lado: que
// falle la ficha no puede dejar publicado lo que ocultaste.
export async function syncPublicProfile(uid, profile, activeRoutineSnapshot, topRank) {
  if (!profile?.username) return true;
  const pasos = [
    () => escribirSiCambio(`${uid}/full`, doc(db, "users", uid, "public", "full"), perfilPublicoFull(profile, activeRoutineSnapshot, { edad: edadDe(profile) })),
    // La ficha del buscador (04/11): sólo el nombre y el principio de cada
    // palabra, en una colección propia que se puede consultar. Con el perfil
    // privado no está.
    async () => {
      if (!esPerfilPrivado(profile.settings)) return escribirSiCambio(`${uid}/buscador`, doc(db, "buscador", uid), { name: String(profile.name || "").slice(0, 80), busqueda: tokensDeNombre(profile.name), updatedAt: new Date().toISOString() });
      if (ULTIMO_ESPEJO.get(`${uid}/buscador`) === "fuera") return undefined;
      await deleteDoc(doc(db, "buscador", uid));
      ULTIMO_ESPEJO.set(`${uid}/buscador`, "fuera");
      return undefined;
    },
    () => escribirSiCambio(`${uid}/basic`, doc(db, "users", uid, "public", "basic"), perfilPublicoBasico(profile, topRank)),
  ];
  let bien = true;
  for (const paso of pasos) {
    try { await paso(); } catch (err) {
      bien = false;
      console.warn("[social] No se pudo sincronizar el perfil público:", err?.message || err);
    }
  }
  return bien;
}

// Al ocultar tus marcas se sacan los retos que mandaste: llevan tus kilos.
// Todos, también los de semanas pasadas; si no se puede, lanza.
export async function sacarMisRetos(uid) {
  if (import.meta.env.DEV && demoSocialMarcado()) return;
  const mios = await getDocs(query(collection(db, "retos"), where("fromUid", "==", uid)));
  await Promise.all(mios.docs.map((d) => deleteDoc(d.ref)));
}

export async function getPublicBasic(uid) {
  if (import.meta.env.DEV && demoSocialMarcado()) return (await import("./social-demo.js")).getPublicBasic(uid);
  try {
    const snap = await getDoc(doc(db, "users", uid, "public", "basic"));
    return snap.exists() ? basicoSeguro(snap.data()) : null;
  } catch { return null; }
}

// La ficha chica de otra persona (nombre, foto, rango) la escribe SU app y
// la ve cualquiera que la busque: se rearma antes de usarla (12/11, revisión
// de seguridad). Sin esto, una foto podía ser la dirección de un servidor
// ajeno (que se enteraba de quién la miraba y desde dónde), y un nombre que
// no fuera texto rompía la lista de quien lo encontraba. La foto es siempre
// una imagen empaquetada (data:), que es lo único que guarda la app.
export function basicoSeguro(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) return null;
  const texto = (v, largo) => (typeof v === "string" && v.trim() ? v.slice(0, largo) : null);
  const foto = typeof d.avatarData === "string" && d.avatarData.length <= 600000
    && /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(d.avatarData) ? d.avatarData : null;
  const r = d.topRank && typeof d.topRank === "object" ? d.topRank : null;
  const nivel = r && Number.isInteger(r.levelIdx) && r.levelIdx >= 0 && r.levelIdx <= 17 ? r.levelIdx : null;
  const color = r && typeof r.color === "string" && /^#[0-9a-fA-F]{3,8}$/.test(r.color) ? r.color : null;
  return {
    username: typeof d.username === "string" && /^[A-Za-z0-9_]{3,20}$/.test(d.username) ? d.username : null,
    name: texto(d.name, 80),
    avatarData: foto,
    topRank: nivel == null ? null : { tier: texto(r.tier, 30), sub: texto(String(r.sub ?? ""), 10), color, levelIdx: nivel },
    updatedAt: texto(d.updatedAt, 40),
  };
}

// Lo que llega del perfil público de otra persona se revisa antes de
// dárselo a la app (perfilPublicoSeguro en App.jsx, que lo registra al
// cargar): lo escribe la app de esa persona, y con la forma equivocada
// rompía Social a todos sus amigos.
let revisarPerfilPublico = (datos) => datos;
export function alLeerPerfilPublico(fn) { revisarPerfilPublico = fn; }

// Cada vez que se abría Social se bajaba de nuevo el perfil completo de cada
// amigo (con todo su historial): con diez amigos, diez lecturas y unos megas
// de datos móviles por visita. Ahora queda unos minutos en memoria (por
// cuenta, así no se mezcla si otra persona entra en el mismo teléfono).
const CACHE_FULL = new Map(); // "<tu uid>:<su uid>" → { t, datos }
const VIDA_FULL_MS = 90 * 1000;

// null = "no se pudo leer" (sin vínculo aceptado, o el otro nunca eligió
// @handle) — el llamador lo muestra como "esta persona no comparte su
// perfil" en vez de reventar. Un null no se guarda: si te aceptan, se ve al
// toque.
export async function getPublicFull(uid) {
  if (import.meta.env.DEV && demoSocialMarcado()) return revisarPerfilPublico(await (await import("./social-demo.js")).getPublicFull(uid));
  const clave = `${auth.currentUser?.uid || "-"}:${uid}`;
  const guardado = CACHE_FULL.get(clave);
  if (guardado && Date.now() - guardado.t < VIDA_FULL_MS) return guardado.datos;
  try {
    const snap = await getDoc(doc(db, "users", uid, "public", "full"));
    const datos = snap.exists() ? revisarPerfilPublico(snap.data()) : null;
    if (datos) CACHE_FULL.set(clave, { t: Date.now(), datos });
    else CACHE_FULL.delete(clave);
    return datos;
  } catch (e) {
    // Sin permiso (ya no son amigos, te bloqueó): se olvida lo guardado. Sin
    // señal vale lo último que se leyó: antes el grupo entero desaparecía de
    // la carrera y la planilla en el primer corte del gimnasio (31/12).
    if (e?.code === "permission-denied") { CACHE_FULL.delete(clave); return null; }
    return guardado?.datos ?? null;
  }
}

// ============================== RANKING GLOBAL ==============================
// Top N de TODOS los perfiles públicos de la app (cualquiera con @usuario
// elegido, sin importar si sos amigo/entrenador de esa persona) — a
// diferencia de todo lo de arriba, esto lee de VARIOS usuarios a la vez con
// una collectionGroup query sobre "basic" (el mismo documento que ya es
// legible por cualquier usuario autenticado, ver firestore.rules — no hizo
// falta ninguna regla nueva, sólo agregar `topRank.levelIdx` como campo
// numérico ordenable en profileToPublicBasic).
// OJO — REQUIERE un índice de Firestore que no se puede crear desde acá: la
// PRIMERA vez que corra esta consulta en producción, Firestore va a tirar
// un error con un LINK para crear el índice (Firestore → Índices →
// "compuesto", Collection ID "basic", scope "Collection group", campo
// "topRank.levelIdx" descendente) — hay que crearlo una sola vez desde la
// consola de Firebase, no hay forma de evitarlo ni de hacerlo por código.
export async function listGlobalLeaderboard(topN = 50) {
  try {
    const q = query(collectionGroup(db, "basic"), orderBy("topRank.levelIdx", "desc"), limit(topN));
    const snap = await getDocs(q);
    // El uid real es el segmento anterior a "public" en la ruta del
    // documento (users/{uid}/public/basic) — la collectionGroup query no
    // lo trae como campo propio, hay que sacarlo del path.
    return snap.docs.map((d) => ({ uid: d.ref.parent.parent.id, ...d.data() })).filter((r) => r.topRank);
  } catch (err) {
    console.warn("[social] No se pudo leer el ranking global (¿falta crear el índice en Firestore?):", err?.message || err);
    return null;
  }
}

// ============================== TELÉFONO (sugerir amigos de tus contactos) ==============================
// Índice opcional y separado de "usernames" (ese es obligatorio para
// cualquier cosa social; esto es un plus que cada quien activa a mano
// desde Perfil). La clave del documento ya viene hasheada desde el cliente
// (hashPhoneKey, en utils.js) — Firestore nunca ve el teléfono real, sólo
// una huella determinística de sus últimos 9 dígitos.
// A diferencia de "usernames", acá no hace falta unicidad estricta:
// dos números reales distintos podrían, en un caso muy raro, terminar en
// la misma huella — si pasa, gana quien la escribió último (no es un
// problema de seguridad, en el peor caso se pierde una sugerencia).

export async function setDiscoverablePhone(uid, phoneHash) {
  if (!phoneHash) return;
  try { await setDoc(doc(db, "phoneIndex", phoneHash), { uid }); }
  catch (err) { console.warn("[social] No se pudo activar el descubrimiento por teléfono:", err?.message || err); }
}

export async function clearDiscoverablePhone(phoneHash) {
  if (!phoneHash) return;
  try { await deleteDoc(doc(db, "phoneIndex", phoneHash)); }
  catch { /* ignorado a propósito, mismo criterio que releaseUsername */ }
}

// Se quitó findUidsByPhoneHashes: buscaba usuarios por el hash de su
// teléfono para "sugerir amigos de mis contactos", función que ya no existe
// en la app. Quedaba como código muerto y, peor, obligaba a dejar la
// colección phoneIndex enumerable en firestore.rules (ver la nota ahí).

// "Hacerme privado": suelta el @usuario y borra el espejo público, SIN
// tocar amistades/vínculos existentes (a diferencia de cleanupSocialData,
// pensada para cuando se elimina el perfil entero) — la persona sigue
// siendo tu amigo/alumno, solo deja de compartir datos nuevos hasta que
// vuelva a elegir un @usuario.
export async function unpublishProfile(uid, usernameLower) {
  ULTIMO_ESPEJO.delete(`${uid}/basic`); ULTIMO_ESPEJO.delete(`${uid}/full`); ULTIMO_ESPEJO.delete(`${uid}/buscador`);
  try {
    if (usernameLower) await releaseUsername(usernameLower);
    await deleteDoc(doc(db, "buscador", uid)).catch(() => {});
    await deleteDoc(doc(db, "users", uid, "public", "basic"));
    await deleteDoc(doc(db, "users", uid, "public", "full"));
  } catch (err) {
    console.warn("[social] No se pudo dejar de ser buscable del todo:", err?.message || err);
  }
}

// ============================== AMISTADES ==============================

// ID determinístico (par ordenado alfabéticamente) — así los dos lados de
// la amistad llegan al mismo documento sin tener que consultar nada, y
// nunca puede haber dos amistades distintas entre el mismo par. DEBE
// reflejar exactamente la misma función en firestore.rules.
export function friendshipId(a, b) { return a < b ? `${a}_${b}` : `${b}_${a}`; }

export async function sendFriendRequest(myUid, otherUid) {
  const id = friendshipId(myUid, otherUid);
  await setDoc(doc(db, "friendships", id), {
    users: [myUid, otherUid].sort(),
    status: "pending",
    requestedBy: myUid,
    createdAt: new Date().toISOString(),
    respondedAt: null,
  });
  return id;
}

// accept=true acepta la pendiente; accept=false rechaza (o cancela, si el
// que llama es quien la mandó) — en ambos casos, borrar el documento.
export async function respondToFriendRequest(myUid, otherUid, accept) {
  const id = friendshipId(myUid, otherUid);
  if (accept) await updateDoc(doc(db, "friendships", id), { status: "accepted", respondedAt: new Date().toISOString() });
  else await deleteDoc(doc(db, "friendships", id));
}

export async function removeFriend(myUid, otherUid) {
  await deleteDoc(doc(db, "friendships", friendshipId(myUid, otherUid)));
}

// BUG FIX (encontrado auditando): un perfil local sin cuenta de Google no
// tiene uid — `where(field, "==", undefined)` tira una excepción SÍNCRONA
// del SDK de Firestore al construir la consulta (no una promesa
// rechazada), así que sin este guard rompía TODO Promise.all que la
// incluyera (incluida esta misma función, llamada desde cleanupSocialData
// con un uid real, y las de más abajo desde SocialView con
// profile?.googleUid, que para un perfil local es undefined).
export async function listMyFriendships(uid) {
  if (!uid) return [];
  const elOtro = (f) => f.users.find((u) => u !== uid);
  if (import.meta.env.DEV && demoSocialMarcado()) return sinBloqueados(uid, await (await import("./social-demo.js")).listMyFriendships(uid), elOtro);
  const snap = await getDocs(query(collection(db, "friendships"), where("users", "array-contains", uid)));
  const todas = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const quedan = await sinBloqueados(uid, todas, elOtro);
  // Una que sobrevivió al bloqueo (se cortó la señal en el medio): se borra ahora.
  if (quedan.length < todas.length) todas.filter((f) => !quedan.includes(f)).forEach((f) => { deleteDoc(doc(db, "friendships", f.id)).catch(() => {}); });
  return quedan;
}

// ============================== ENTRENADOR / ALUMNO ==============================

export function trainerLinkId(trainerUid, studentUid) { return `${trainerUid}_${studentUid}`; }

// myRole: de qué lado se pone QUIEN MANDA la solicitud ("trainer" si yo
// digo "quiero ser tu entrenador", "student" si digo "quiero que seas mi
// entrenador") — el otro lado queda del lado contrario.
export async function sendTrainerLinkRequest(myUid, otherUid, myRole) {
  const trainerUid = myRole === "trainer" ? myUid : otherUid;
  const studentUid = myRole === "trainer" ? otherUid : myUid;
  const id = trainerLinkId(trainerUid, studentUid);
  await setDoc(doc(db, "trainerLinks", id), {
    trainerUid, studentUid, status: "pending", requestedBy: myUid,
    createdAt: new Date().toISOString(), respondedAt: null,
  });
  return id;
}

export async function respondToTrainerLink(trainerUid, studentUid, accept) {
  const id = trainerLinkId(trainerUid, studentUid);
  if (accept) await updateDoc(doc(db, "trainerLinks", id), { status: "accepted", respondedAt: new Date().toISOString() });
  else await deleteDoc(doc(db, "trainerLinks", id));
}

export async function removeTrainerLink(trainerUid, studentUid) {
  await deleteDoc(doc(db, "trainerLinks", trainerLinkId(trainerUid, studentUid)));
}

export async function listTrainerLinksAsTrainer(uid) {
  if (import.meta.env.DEV && demoSocialMarcado()) return [];
  if (!uid) return [];
  const snap = await getDocs(query(collection(db, "trainerLinks"), where("trainerUid", "==", uid)));
  return sinBloqueados(uid, snap.docs.map((d) => ({ id: d.id, ...d.data() })), (l) => l.studentUid);
}

export async function listTrainerLinksAsStudent(uid) {
  if (import.meta.env.DEV && demoSocialMarcado()) return [];
  if (!uid) return [];
  const snap = await getDocs(query(collection(db, "trainerLinks"), where("studentUid", "==", uid)));
  return sinBloqueados(uid, snap.docs.map((d) => ({ id: d.id, ...d.data() })), (l) => l.trainerUid);
}

// ============================== PROPUESTAS DE RUTINA ==============================
// El entrenador SIEMPRE crea la propuesta; el alumno solo acepta/rechaza.
// El entrenador nunca escribe directo en el perfil del alumno — ver
// firestore.rules (la regla de creación exige un trainerLinks aceptado).

export async function createRoutineProposal(trainerUid, studentUid, proposedRoutine, note = "") {
  const ref = await addDoc(collection(db, "routineProposals"), {
    trainerUid, studentUid,
    proposedRoutine: JSON.parse(JSON.stringify(proposedRoutine)),
    // En null y no ausente: la regla compara este campo al aceptar o rechazar,
    // y sin él rechazaba las dos cosas (23/12).
    progressionPlan: null,
    note,
    status: "pending",
    createdAt: new Date().toISOString(),
    respondedAt: null,
  });
  return ref.id;
}

// Propuesta de PROGRESIÓN (modo "rutina planificada", ver DEFAULT_SETTINGS
// en App.jsx): en vez de reemplazar la rutina entera, el entrenador carga
// la meta de cada semana (kg×reps) para UN ejercicio/serie puntual de la
// rutina activa del alumno. Mismo documento/colección que una propuesta de
// rutina completa (mismas reglas de Firestore, sin cambios) — se
// distingue por tener `proposedRoutine: null` y `progressionPlan` con los
// datos. `proposedRoutine` va explícito en null (no ausente) para que la
// regla de Firestore, que compara ese campo en el update de
// aceptar/rechazar, siga funcionando sin tocar firestore.rules.
export async function createProgressionProposal(trainerUid, studentUid, progressionPlan, note = "") {
  const ref = await addDoc(collection(db, "routineProposals"), {
    trainerUid, studentUid,
    proposedRoutine: null,
    progressionPlan: JSON.parse(JSON.stringify(progressionPlan)),
    note,
    status: "pending",
    createdAt: new Date().toISOString(),
    respondedAt: null,
  });
  return ref.id;
}

export async function respondToRoutineProposal(proposalId, accept) {
  await updateDoc(doc(db, "routineProposals", proposalId), {
    status: accept ? "accepted" : "rejected",
    respondedAt: new Date().toISOString(),
  });
}

export async function listRoutineProposalsForStudent(studentUid) {
  if (import.meta.env.DEV && demoSocialMarcado()) return [];
  if (!studentUid) return [];
  const snap = await getDocs(query(collection(db, "routineProposals"), where("studentUid", "==", studentUid), where("status", "==", "pending")));
  return sinBloqueados(studentUid, snap.docs.map((d) => ({ id: d.id, ...d.data() })), (p) => p.trainerUid);
}

export async function listRoutineProposalsByTrainer(trainerUid) {
  if (import.meta.env.DEV && demoSocialMarcado()) return [];
  if (!trainerUid) return [];
  const snap = await getDocs(query(collection(db, "routineProposals"), where("trainerUid", "==", trainerUid)));
  return sinBloqueados(trainerUid, snap.docs.map((d) => ({ id: d.id, ...d.data() })), (p) => p.studentUid);
}

// ============================== KUDOS (aplausos rápidos) ==============================
// Pedido: "kudos/aplausos rápidos" en el recuadro de Social, estilo
// Strava — un gesto social liviano, uno por día por par de personas (ID
// determinístico, mismo criterio que friendshipId/trainerLinkId: evita
// tener que consultar nada para saber si ya existe). No hay un "listado de
// quién te aplaudió" todavía (quedaría para más adelante) — por ahora sólo
// hace falta saber "¿ya le aplaudí a esta persona hoy?" antes de mostrar
// el botón habilitado.
export function kudosId(toUid, fromUid, date) { return `${toUid}_${fromUid}_${date}`; }

export async function hasSentKudosToday(toUid, fromUid, date) {
  if (import.meta.env.DEV && demoSocialMarcado()) return false;
  try {
    const snap = await getDoc(doc(db, "kudos", kudosId(toUid, fromUid, date)));
    return snap.exists();
  } catch { return false; }
}

export async function sendKudos(toUid, fromUid, date) {
  if (import.meta.env.DEV && demoSocialMarcado()) return;
  await setDoc(doc(db, "kudos", kudosId(toUid, fromUid, date)), { toUid, fromUid, date, createdAt: new Date().toISOString() });
}

// BUG FIX (reporte: "cuando alguien me aplaude no me aparece nada"). Los
// aplausos eran de una sola vía: se escribían y nadie los leía nunca — el
// comentario de arriba de kudosId lo dice, "no hay un listado de quién te
// aplaudió todavía". Así que aplaudir no le llegaba a la otra persona de
// ninguna forma. Esto trae los que RECIBISTE desde una fecha (se usa la
// misma ventana de 2 días que para mandarlos, así se vacía sola sin
// necesitar marcar nada como leído).
// Las reglas ya permitían esta lectura (kudos: allow read si sos el toUid),
// así que no hace falta publicar reglas nuevas.
export async function listKudosReceived(uid, sinceDate) {
  if (!uid) return [];
  if (import.meta.env.DEV && demoSocialMarcado()) return sinBloqueados(uid, await (await import("./social-demo.js")).listKudosReceived(uid), (k) => k.fromUid);
  try {
    const snap = await getDocs(query(collection(db, "kudos"), where("toUid", "==", uid), where("date", ">=", sinceDate)));
    return await sinBloqueados(uid, snap.docs.map((d) => ({ id: d.id, ...d.data() })), (k) => k.fromUid);
  } catch (err) {
    console.warn("[social] No se pudieron leer los aplausos recibidos:", err?.message || err);
    return [];
  }
}

// ============================== RETOS ==============================
// Un reto: que un amigo supere tu mejor serie en un ejercicio antes del
// domingo. ID = "<toUid>_<fromUid>_<exerciseId>_<lunes>": uno por
// ejercicio, por par y por semana (el propio ID evita duplicados, como con
// los aplausos). Necesita la regla de retos de firestore.rules publicada:
// sin ella, mandarlo falla y la app lo avisa.
export function retoId(toUid, fromUid, exerciseId, semana) { return `${toUid}_${fromUid}_${exerciseId}_${semana}`; }

export async function sendReto(fromUid, toUid, reto) {
  if (import.meta.env.DEV && demoSocialMarcado()) return (await import("./social-demo.js")).sendReto(fromUid, toUid, reto);
  const { exerciseId, exerciseName, kg, reps, semana } = reto;
  await setDoc(doc(db, "retos", retoId(toUid, fromUid, exerciseId, semana)), {
    fromUid, toUid, exerciseId, exerciseName: String(exerciseName || "").slice(0, 80), kg: Number(kg) || 0, reps: Math.round(Number(reps)) || 1, semana, createdAt: new Date().toISOString(),
  });
}

async function listarRetos(campo, uid, semana) {
  if (!uid) return [];
  try {
    const snap = await getDocs(query(collection(db, "retos"), where(campo, "==", uid), where("semana", "==", semana)));
    return await sinBloqueados(uid, snap.docs.map((d) => ({ id: d.id, ...d.data() })), (r) => (r.fromUid === uid ? r.toUid : r.fromUid));
  } catch (err) {
    console.warn("[social] No se pudieron leer los retos:", err?.message || err);
    return [];
  }
}
export async function listRetosRecibidos(uid, semana) {
  if (import.meta.env.DEV && demoSocialMarcado()) return sinBloqueados(uid, await (await import("./social-demo.js")).listRetosRecibidos(uid, semana), (r) => r.fromUid);
  return listarRetos("toUid", uid, semana);
}
export async function listRetosEnviados(uid, semana) {
  if (import.meta.env.DEV && demoSocialMarcado()) return (await import("./social-demo.js")).listRetosEnviados(uid, semana);
  return listarRetos("fromUid", uid, semana);
}
export async function borrarReto(id) {
  if (import.meta.env.DEV && demoSocialMarcado()) return (await import("./social-demo.js")).borrarReto(id);
  await deleteDoc(doc(db, "retos", id));
}

// ============================== LIMPIEZA AL ELIMINAR PERFIL ==============================
// Best-effort: se llama desde handleDelete. Nunca debe bloquear ni tirar —
// si algo falla, queda basura huérfana (mismo criterio que ya usa el resto
// de la app para este tipo de limpieza).
export async function cleanupSocialData(uid, usernameLower, phoneHash = null) {
  ULTIMO_ESPEJO.delete(`${uid}/basic`); ULTIMO_ESPEJO.delete(`${uid}/full`); ULTIMO_ESPEJO.delete(`${uid}/buscador`);
  // Cada cosa por su lado, con un segundo intento: antes un solo error (un
  // corte al borrar la ficha pública) dejaba las amistades y los retos.
  const intentar = async (que, f) => {
    for (let i = 0; i < 2; i++) {
      try { return await f(); }
      catch (err) { if (i) console.warn(`[social] No se pudo borrar ${que}:`, err?.message || err); }
    }
    return null;
  };
  try {
    if (usernameLower) await intentar("el usuario", () => releaseUsername(usernameLower));
    await intentar("el buscador", () => deleteDoc(doc(db, "buscador", uid)));
    if (phoneHash) await intentar("el teléfono", () => clearDiscoverablePhone(phoneHash));
    await intentar("la ficha", () => deleteDoc(doc(db, "users", uid, "public", "basic")));
    await intentar("el perfil público", () => deleteDoc(doc(db, "users", uid, "public", "full")));
    const lista = async (que, f) => (await intentar(que, f)) || [];
    // Las propuestas que mandaste como entrenador y siguen pendientes (las
    // contestadas no las deja borrar la regla).
    const propuestas = await lista("las propuestas", () => getDocs(query(collection(db, "routineProposals"), where("trainerUid", "==", uid))).then((s) => s.docs));
    await Promise.all(propuestas.filter((d) => d.data().status === "pending").map((d) => deleteDoc(d.ref).catch(() => {})));
    // Directo de la nube, sin sacar a los bloqueados: acá se borra todo.
    const crudo = (col, campo, op = "==") => getDocs(query(collection(db, col), where(campo, op, uid))).then((s) => s.docs);
    const [asFriendA, asTrainer, asStudent, bloqueos, retosMios, retosParaMi] = await Promise.all([
      lista("las amistades", () => crudo("friendships", "users", "array-contains")),
      lista("tus alumnos", () => crudo("trainerLinks", "trainerUid")),
      lista("tu entrenador", () => crudo("trainerLinks", "studentUid")),
      lista("tus bloqueos", () => crudo("bloqueos", "de")),
      getDocs(query(collection(db, "retos"), where("fromUid", "==", uid))).catch(() => null),
      getDocs(query(collection(db, "retos"), where("toUid", "==", uid))).catch(() => null),
    ]);
    await Promise.all([
      ...bloqueos.map((d) => deleteDoc(d.ref).catch(() => {})),
      ...asFriendA.map((f) => deleteDoc(doc(db, "friendships", f.id)).catch(() => {})),
      ...asTrainer.map((l) => deleteDoc(doc(db, "trainerLinks", l.id)).catch(() => {})),
      ...asStudent.map((l) => deleteDoc(doc(db, "trainerLinks", l.id)).catch(() => {})),
      ...[retosMios, retosParaMi].flatMap((snap) => (snap?.docs || []).map((d) => deleteDoc(d.ref).catch(() => {}))),
    ]);
    BLOQUEOS.delete(uid);
    try { localStorage.removeItem(claveBloqueos(uid)); } catch { /* sin almacenamiento */ }
  } catch (err) {
    console.warn("[social] Limpieza al eliminar perfil incompleta:", err?.message || err);
  }
}

// ============================== CÓDIGOS DE REGALO ==============================
// Premium gratis para amigos y familia (05/11). Cada código es un documento
// `codigos/{CODIGO}` que crea el dueño de la app desde la consola (o Claude,
// con la sesión de Firebase); la app sólo puede leer uno puntual y canjearlo
// a su propio nombre si nadie lo usó (ver firestore.rules). `dias` null es
// para siempre.
export const normalizarCodigo = (texto) => String(texto || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^(MODUS)?(.{4})(.{4})$/, "MODUS-$2-$3");
export async function canjearCodigo(uid, texto) {
  const codigo = normalizarCodigo(texto);
  if (!/^MODUS-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(codigo)) return { error: "formato" };
  if (!uid) return { error: "sesion" };
  try {
    const ref = doc(db, "codigos", codigo);
    // En una transacción: sin señal falla (un updateDoc suelto se queda
    // esperando la red para siempre) y, si dos lo canjean a la vez, el segundo
    // lee que ya está usado.
    return await runTransaction(db, async (t) => {
      const snap = await t.get(ref);
      if (!snap.exists()) return { error: "no_existe" };
      const d = snap.data();
      if (d.usadoPor && d.usadoPor !== uid) return { error: "usado" };
      const usadoEn = d.usadoEn || new Date().toISOString();
      if (!d.usadoPor) t.update(ref, { usadoPor: uid, usadoEn });
      const regalo = regaloDeCodigo(codigo, { dias: d.dias, usadoEn });
      return regaloVigente(regalo) ? { regalo } : { error: "vencido" };
    });
  } catch (err) {
    console.warn("[codigos] No se pudo canjear:", err?.message || err);
    return { error: "red" };
  }
}
