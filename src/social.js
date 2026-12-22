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
//   retos/{toUid}_{fromUid}_{exerciseId}_{lunes} → que un amigo supere tu mejor serie en la semana.

import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, collectionGroup, addDoc, query, where, orderBy, limit, getDocs } from "firebase/firestore";
import { db, auth } from "./firebase";
import { edadDe } from "./utils";

// Social de muestra, sólo en desarrollo (ver social-demo.js): con la marca
// en el localStorage, estas funciones contestan con amigos de prueba en vez
// de ir a Firestore. En la versión publicada import.meta.env.DEV es false y
// estas ramas desaparecen, con su import() incluido.
const demoSocialMarcado = () => typeof localStorage !== "undefined" && localStorage.getItem("modusfit_demo_social") === "1";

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
    return (await import("./social-demo.js")).buscarPorNombre(palabras).filter((x) => coincide(x.basic.name));
  }
  const resultados = new Map();
  // Quien escribe el @usuario de alguien (por costumbre o porque se lo
  // pasaron) también lo encuentra.
  const porUsuario = await lookupUserByUsername(limpio);
  if (porUsuario && porUsuario.uid !== myUid) {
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
      const uids = snap.docs.filter((d) => d.id !== myUid && coincide(d.data().name)).map((d) => d.id).slice(0, 15);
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
function profileToPublicBasic(profile, topRank) {
  return {
    username: profile.username || null,
    name: profile.name || null,
    avatarData: profile.avatarData || null,
    topRank: topRank || null,
    updatedAt: new Date().toISOString(),
  };
}

// `activeRoutineSnapshot` ya viene resuelto (resolveRoutineDef) desde
// App.jsx — acá no se recalcula para no duplicar esa lógica.
// Pedido: "que en el perfil vos puedas decidir si mostrar tus marcas y/o
// rutina a amigos, pero que por default esté en que sí" — los dos flags
// son opt-OUT (!== false, no === true): un perfil viejo que nunca tocó
// esta opción sigue compartiendo exactamente igual que compartía antes de
// que este toggle existiera, sin que a nadie se le apague solo.
function profileToPublicFull(profile, activeRoutineSnapshot) {
  const s = profile.settings || {};
  const shareStats = s.shareStatsWithFriends !== false;
  const shareRoutine = s.shareRoutineWithFriends !== false;
  return {
    activeRoutineSnapshot: shareRoutine ? (activeRoutineSnapshot || null) : null,
    // "Marcas" acá es logs/trainingSessions/measurements/cycleStart/
    // sexo/edad juntos: sin logs igual se podría calcular un rango vacío
    // con sexo+edad sueltos, así que se ocultan todos juntos o ninguno.
    logs: shareStats ? (profile.logs || {}) : {},
    trainingSessions: shareStats ? (profile.trainingSessions || []) : [],
    // La sesión abierta (cuándo llegó y qué día hace): con eso tus amigos te
    // ven en la planilla de asistencia apenas tocás "Iniciar sesión", no
    // recién al finalizar (pedido del 03/11).
    enCurso: shareStats && profile.activeSession?.startedAt ? { startedAt: profile.activeSession.startedAt, dayKey: profile.activeSession.dayKey || null } : null,
    measurements: shareStats ? (profile.measurements || {}) : {},
    cycleStart: shareStats ? (profile.cycleStart || null) : null,
    sex: shareStats ? (profile.sex || null) : null,
    // Sólo la edad: el cumpleaños no sale del teléfono.
    age: shareStats ? (edadDe(profile) || null) : null,
    // Solo lo necesario para recalcular PRs/racha/rango del lado del que
    // mira — no el objeto `settings` completo (evita filtrar cosas
    // irrelevantes como horario de recordatorios o ajustes de la IA).
    settings: {
      bodyWeightKg: shareStats ? (s.bodyWeightKg || 0) : 0,
      trainWeeks: s.trainWeeks,
      deloadWeeks: s.deloadWeeks,
      deloadEnabled: s.deloadEnabled,
    },
    updatedAt: new Date().toISOString(),
  };
}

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
  const firma = JSON.stringify(resto);
  if (ULTIMO_ESPEJO.get(clave) === firma) return;
  await setDoc(ref, { ...JSON.parse(firma), updatedAt });
  ULTIMO_ESPEJO.set(clave, firma);
}

export async function syncPublicProfile(uid, profile, activeRoutineSnapshot, topRank) {
  if (!profile?.username) return;
  try {
    const basic = JSON.parse(JSON.stringify(profileToPublicBasic(profile, topRank)));
    const full = JSON.parse(JSON.stringify(profileToPublicFull(profile, activeRoutineSnapshot)));
    await escribirSiCambio(`${uid}/basic`, doc(db, "users", uid, "public", "basic"), basic);
    await escribirSiCambio(`${uid}/full`, doc(db, "users", uid, "public", "full"), full);
    // La ficha del buscador (04/11): sólo el nombre y el principio de cada
    // palabra, en una colección propia que se puede consultar.
    await escribirSiCambio(`${uid}/buscador`, doc(db, "buscador", uid), { name: String(profile.name || "").slice(0, 80), busqueda: tokensDeNombre(profile.name), updatedAt: new Date().toISOString() });
  } catch (err) {
    console.warn("[social] No se pudo sincronizar el perfil público:", err?.message || err);
  }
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
    return datos;
  } catch { return null; }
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
  if (import.meta.env.DEV && demoSocialMarcado()) return (await import("./social-demo.js")).listMyFriendships(uid);
  const snap = await getDocs(query(collection(db, "friendships"), where("users", "array-contains", uid)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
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
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listTrainerLinksAsStudent(uid) {
  if (import.meta.env.DEV && demoSocialMarcado()) return [];
  if (!uid) return [];
  const snap = await getDocs(query(collection(db, "trainerLinks"), where("studentUid", "==", uid)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ============================== PROPUESTAS DE RUTINA ==============================
// El entrenador SIEMPRE crea la propuesta; el alumno solo acepta/rechaza.
// El entrenador nunca escribe directo en el perfil del alumno — ver
// firestore.rules (la regla de creación exige un trainerLinks aceptado).

export async function createRoutineProposal(trainerUid, studentUid, proposedRoutine, note = "") {
  const ref = await addDoc(collection(db, "routineProposals"), {
    trainerUid, studentUid,
    proposedRoutine: JSON.parse(JSON.stringify(proposedRoutine)),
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
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listRoutineProposalsByTrainer(trainerUid) {
  if (import.meta.env.DEV && demoSocialMarcado()) return [];
  if (!trainerUid) return [];
  const snap = await getDocs(query(collection(db, "routineProposals"), where("trainerUid", "==", trainerUid)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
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
  if (import.meta.env.DEV && demoSocialMarcado()) return (await import("./social-demo.js")).listKudosReceived(uid);
  try {
    const snap = await getDocs(query(collection(db, "kudos"), where("toUid", "==", uid), where("date", ">=", sinceDate)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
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
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn("[social] No se pudieron leer los retos:", err?.message || err);
    return [];
  }
}
export async function listRetosRecibidos(uid, semana) {
  if (import.meta.env.DEV && demoSocialMarcado()) return (await import("./social-demo.js")).listRetosRecibidos(uid, semana);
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
    const [asFriendA, asTrainer, asStudent, retosMios, retosParaMi] = await Promise.all([
      lista("las amistades", () => listMyFriendships(uid)),
      lista("tus alumnos", () => listTrainerLinksAsTrainer(uid)),
      lista("tu entrenador", () => listTrainerLinksAsStudent(uid)),
      getDocs(query(collection(db, "retos"), where("fromUid", "==", uid))).catch(() => null),
      getDocs(query(collection(db, "retos"), where("toUid", "==", uid))).catch(() => null),
    ]);
    await Promise.all([
      ...asFriendA.map((f) => deleteDoc(doc(db, "friendships", f.id)).catch(() => {})),
      ...asTrainer.map((l) => deleteDoc(doc(db, "trainerLinks", l.id)).catch(() => {})),
      ...asStudent.map((l) => deleteDoc(doc(db, "trainerLinks", l.id)).catch(() => {})),
      ...[retosMios, retosParaMi].flatMap((snap) => (snap?.docs || []).map((d) => deleteDoc(d.ref).catch(() => {}))),
    ]);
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
    const snap = await getDoc(ref);
    if (!snap.exists()) return { error: "no_existe" };
    const d = snap.data();
    if (d.usadoPor && d.usadoPor !== uid) return { error: "usado" };
    const usadoEn = d.usadoEn || new Date().toISOString();
    if (!d.usadoPor) await updateDoc(ref, { usadoPor: uid, usadoEn });
    const dias = Number.isFinite(d.dias) && d.dias > 0 ? d.dias : null;
    const desde = usadoEn.slice(0, 10);
    const hasta = dias ? new Date(new Date(`${desde}T12:00:00`).getTime() + dias * 86400000).toISOString().slice(0, 10) : null;
    return { regalo: { codigo, desde, hasta } };
  } catch (err) {
    console.warn("[codigos] No se pudo canjear:", err?.message || err);
    return { error: "red" };
  }
}
