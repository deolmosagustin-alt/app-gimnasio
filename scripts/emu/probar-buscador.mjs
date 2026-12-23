// Prueba de las reglas del buscador en el emulador (sin tocar producción).
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInAnonymously, signOut } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, doc, setDoc, getDoc, updateDoc, deleteDoc, getDocs, query, collection, where, limit, serverTimestamp, runTransaction } from "firebase/firestore";
const app = initializeApp({ projectId: "demo-gymapp", apiKey: "fake-key", authDomain: "localhost" });
const auth = getAuth(app); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
const db = getFirestore(app); connectFirestoreEmulator(db, "127.0.0.1", 8080);
let ok = 0, mal = 0;
const espera = async (nombre, fn, debeAndar) => {
  try { await fn(); if (debeAndar) { ok++; console.log("✓", nombre); } else { mal++; console.log("✗", nombre, "(debía rechazarse)"); } }
  catch (e) { if (!debeAndar) { ok++; console.log("✓", nombre, "rechazado"); } else { mal++; console.log("✗", nombre, e.code || e.message); } }
};
const HOY = new Date().toISOString().slice(0, 10);
const MANIANA = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const tokens = (n) => { const t = new Set(); n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z0-9ñ]+/).filter(Boolean).forEach((w) => { for (let k = 2; k <= Math.min(w.length, 15); k++) t.add(w.slice(0, k)); }); return [...t]; };
await espera("sin sesión no se lista", () => getDocs(query(collection(db, "buscador"), where("busqueda", "array-contains", "mar"), limit(25))), false);
const yo = (await signInAnonymously(auth)).user.uid;
await espera("escribo mi ficha", () => setDoc(doc(db, "buscador", yo), { name: "Martina Paz", busqueda: tokens("Martina Paz"), updatedAt: new Date().toISOString() }), true);
await espera("no escribo la de otro", () => setDoc(doc(db, "buscador", "otro"), { name: "X", busqueda: [], updatedAt: "" }), false);
await espera("no meto campos de más", () => setDoc(doc(db, "buscador", yo), { name: "Martina", busqueda: [], updatedAt: "", logs: {} }), false);
await signOut(auth);
await signInAnonymously(auth);
let encontrados = [];
await espera("otro me busca por 'mar' (límite 25)", async () => { const s = await getDocs(query(collection(db, "buscador"), where("busqueda", "array-contains", "mar"), limit(25))); encontrados = s.docs.map((d) => d.data().name); }, true);
console.log("  encontrados:", encontrados);
if (!encontrados.includes("Martina Paz")) { mal++; console.log("✗ no apareció Martina"); } else ok++;
await espera("sin límite no se lista", () => getDocs(query(collection(db, "buscador"), where("busqueda", "array-contains", "mar"))), false);
await espera("con límite 200 no se lista", () => getDocs(query(collection(db, "buscador"), limit(200))), false);
// LA FICHA PÚBLICA: sólo sus campos y con tope de tamaño.
{ const yoB = auth.currentUser.uid;
await espera("public/basic: escribo mi ficha", () => setDoc(doc(db, "users", yoB, "public", "basic"), { username: "martina1234", name: "Martina", avatarData: null, topRank: { levelIdx: 3 }, updatedAt: new Date().toISOString() }), true);
await espera("public/basic: no meto otro campo", () => setDoc(doc(db, "users", yoB, "public", "basic"), { name: "Martina", logs: {} }), false);
await espera("public/basic: no meto una foto enorme", () => setDoc(doc(db, "users", yoB, "public", "basic"), { name: "Martina", avatarData: "x".repeat(250000) }), false); }
// LOS CÓDIGOS DE REGALO: el dueño los crea (acá, como administrador del emulador).
const admin = (ruta, campos) => fetch(`http://127.0.0.1:8080/v1/projects/demo-gymapp/databases/(default)/documents/${ruta}`, { method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: campos }) });
await admin("codigos/MODUS-TEST-0001", { dias: { integerValue: "30" }, nota: { stringValue: "prueba" } });
await admin("codigos/MODUS-TEST-0002", { nota: { stringValue: "prueba" } });
await signOut(auth);
const canjeador = (await signInAnonymously(auth)).user.uid;
await espera("leo un código puntual", () => getDoc(doc(db, "codigos", "MODUS-TEST-0001")), true);
await espera("no listo los códigos", () => getDocs(query(collection(db, "codigos"), limit(5))), false);
await espera("no creo un código", () => setDoc(doc(db, "codigos", "MODUS-FAKE-0000"), { dias: 9999 }), false);
await espera("no lo canjeo a nombre de otro", () => updateDoc(doc(db, "codigos", "MODUS-TEST-0001"), { usadoPor: "otro", usadoEn: new Date().toISOString() }), false);
await espera("no le cambio los días", () => updateDoc(doc(db, "codigos", "MODUS-TEST-0001"), { usadoPor: canjeador, usadoEn: "x", dias: 9999 }), false);
await espera("lo canjeo a mi nombre", () => updateDoc(doc(db, "codigos", "MODUS-TEST-0001"), { usadoPor: canjeador, usadoEn: new Date().toISOString() }), true);
await espera("no lo canjeo dos veces", () => updateDoc(doc(db, "codigos", "MODUS-TEST-0001"), { usadoPor: canjeador, usadoEn: "otra" }), false);
await espera("no lo borro", () => deleteDoc(doc(db, "codigos", "MODUS-TEST-0002")), false);
// EL CONTADOR DE LA IA: sin sesión, crear en 1 y sumar de a uno.
await signOut(auth);
await espera("uso_ia: creo el del día en 1", () => setDoc(doc(db, "uso_ia", HOY), { personas: 1 }), true);
await espera("uso_ia: sumo uno", () => setDoc(doc(db, "uso_ia", HOY), { personas: 2 }), true);
await espera("uso_ia: no salto de a diez", () => setDoc(doc(db, "uso_ia", HOY), { personas: 12 }), false);
await espera("uso_ia: no lo bajo", () => setDoc(doc(db, "uso_ia", HOY), { personas: 1 }), false);
await espera("uso_ia: no meto otro campo", () => setDoc(doc(db, "uso_ia", HOY), { personas: 3, x: 1 }), false);
await espera("uso_ia: no creo uno que no es fecha", () => setDoc(doc(db, "uso_ia", "hola"), { personas: 1 }), false);
await espera("uso_ia: no creo en 50", () => setDoc(doc(db, "uso_ia", MANIANA), { personas: 50 }), false);
await espera("uso_ia: no creo uno de otro año", () => setDoc(doc(db, "uso_ia", "2025-01-15"), { personas: 1 }), false);
await espera("uso_ia: no creo el mes 00", () => setDoc(doc(db, "uso_ia", "2026-00-10"), { personas: 1 }), false);
await espera("uso_ia: lo leo", () => getDoc(doc(db, "uso_ia", HOY)), true);
await espera("uso_ia: no lo borro", () => deleteDoc(doc(db, "uso_ia", HOY)), false);
await signOut(auth);
await signInAnonymously(auth);
await espera("otro no usa uno ya canjeado", () => updateDoc(doc(db, "codigos", "MODUS-TEST-0001"), { usadoPor: auth.currentUser.uid, usadoEn: "x" }), false);
await espera("otro canjea uno libre", () => updateDoc(doc(db, "codigos", "MODUS-TEST-0002"), { usadoPor: auth.currentUser.uid, usadoEn: new Date().toISOString() }), true);
// 12/11: amistades, aplausos, entrenador y @usuario solo con sus campos.
const u = auth.currentUser.uid;
const par = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
const hoy = new Date().toISOString();
const texto = (x) => ({ stringValue: x });
await espera("no pido amistad con campos de más", () => setDoc(doc(db, "friendships", par(u, "zzz")), { users: [u, "zzz"].sort(), status: "pending", requestedBy: u, createdAt: hoy, respondedAt: null, basura: "x".repeat(5000) }), false);
await espera("pido amistad", () => setDoc(doc(db, "friendships", par(u, "zzz")), { users: [u, "zzz"].sort(), status: "pending", requestedBy: u, createdAt: hoy, respondedAt: null }), true);
await espera("no acepto mi propio pedido", () => updateDoc(doc(db, "friendships", par(u, "zzz")), { status: "accepted", respondedAt: hoy }), false);
await admin(`friendships/${par(u, "amigo1")}`, { users: { arrayValue: { values: [u, "amigo1"].sort().map(texto) } }, status: texto("pending"), requestedBy: texto("amigo1") });
await espera("no acepto metiendo campos", () => updateDoc(doc(db, "friendships", par(u, "amigo1")), { status: "accepted", respondedAt: hoy, basura: 1 }), false);
await espera("acepto a un amigo", () => updateDoc(doc(db, "friendships", par(u, "amigo1")), { status: "accepted", respondedAt: hoy }), true);
await espera("no aplaudo con campos de más", () => setDoc(doc(db, "kudos", `amigo1_${u}_2026-11-12`), { toUid: "amigo1", fromUid: u, date: "2026-11-12", createdAt: hoy, basura: "x" }), false);
await espera("aplaudo a un amigo", () => setDoc(doc(db, "kudos", `amigo1_${u}_2026-11-12`), { toUid: "amigo1", fromUid: u, date: "2026-11-12", createdAt: hoy }), true);
await espera("no pido entrenador con campos de más", () => setDoc(doc(db, "trainerLinks", `${u}_alumno1`), { trainerUid: u, studentUid: "alumno1", status: "pending", requestedBy: u, createdAt: hoy, respondedAt: null, basura: 1 }), false);
await espera("pido ser entrenador", () => setDoc(doc(db, "trainerLinks", `${u}_alumno1`), { trainerUid: u, studentUid: "alumno1", status: "pending", requestedBy: u, createdAt: hoy, respondedAt: null }), true);
await admin(`trainerLinks/profe1_${u}`, { trainerUid: texto("profe1"), studentUid: texto(u), status: texto("pending"), requestedBy: texto("profe1") });
await espera("no acepto al profe cambiando quién pidió", () => updateDoc(doc(db, "trainerLinks", `profe1_${u}`), { status: "accepted", requestedBy: u }), false);
await espera("acepto al profe", () => updateDoc(doc(db, "trainerLinks", `profe1_${u}`), { status: "accepted", respondedAt: hoy }), true);
// 23/12: las propuestas del entrenador. La regla compara proposedRoutine y
// progressionPlan: la app escribe siempre los dos (en null el que no va).
const propuesta = (id, campos) => admin(`routineProposals/${id}`, { trainerUid: texto("profe1"), studentUid: texto(u), note: texto(""), status: texto("pending"), createdAt: texto(hoy), respondedAt: { nullValue: null }, ...campos });
const RUTINA = { mapValue: { fields: { name: texto("Rutina") } } }, NULO = { nullValue: null };
const responder = (id, status, extra = {}) => updateDoc(doc(db, "routineProposals", id), { status, respondedAt: hoy, ...extra });
await propuesta("rutina-si", { proposedRoutine: RUTINA, progressionPlan: NULO });
await propuesta("rutina-no", { proposedRoutine: RUTINA, progressionPlan: NULO });
await propuesta("plan-si", { proposedRoutine: NULO, progressionPlan: RUTINA });
await espera("propuesta: no la acepto cambiando la rutina", () => responder("rutina-si", "accepted", { proposedRoutine: { name: "Otra" } }), false);
await espera("propuesta: acepto una rutina", () => responder("rutina-si", "accepted"), true);
await espera("propuesta: no la contesto dos veces", () => responder("rutina-si", "rejected"), false);
await espera("propuesta: rechazo una rutina", () => responder("rutina-no", "rejected"), true);
await propuesta("vieja-si", { proposedRoutine: RUTINA });
await propuesta("vieja-no", { proposedRoutine: RUTINA });
await espera("propuesta vieja, sin el campo: no le agrego un plan", () => responder("vieja-si", "accepted", { progressionPlan: { exerciseId: "a" } }), false);
await espera("propuesta vieja, sin el campo: la acepto", () => responder("vieja-si", "accepted"), true);
await espera("propuesta vieja, sin el campo: la rechazo", () => responder("vieja-no", "rejected"), true);
await espera("propuesta: acepto un plan", () => responder("plan-si", "accepted"), true);
await espera("no reservo un @usuario con campos de más", () => setDoc(doc(db, "usernames", "prueba_1234"), { uid: u, basura: "x" }), false);
await espera("reservo un @usuario", () => setDoc(doc(db, "usernames", "prueba_1234"), { uid: u }), true);
// 23/12: BLOQUEOS Y REPORTES. Ana bloquea a Beto; Caro mira de afuera. En una
// segunda app, cada quien con su sesión.
{
  const persona = async (n) => { const x = initializeApp({ projectId: "demo-gymapp", apiKey: "fake-key" }, n); const a2 = getAuth(x); connectAuthEmulator(a2, "http://127.0.0.1:9099", { disableWarnings: true }); const d = getFirestore(x); connectFirestoreEmulator(d, "127.0.0.1", 8080); return { d, uid: (await signInAnonymously(a2)).user.uid }; };
  const ana = await persona("ana"), beto = await persona("beto"), caro = await persona("caro");
  const lunes = (() => { const x = new Date(); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); })();
  const bloquear = (q, o, extra = {}) => setDoc(doc(q.d, "bloqueos", `${q.uid}_${o.uid}`), { de: q.uid, a: o.uid, nombre: "Beto", creadoEn: serverTimestamp(), ...extra });
  const amistad = (q, o) => setDoc(doc(q.d, "friendships", par(q.uid, o.uid)), { users: [q.uid, o.uid].sort(), status: "pending", requestedBy: q.uid, createdAt: hoy, respondedAt: null });
  const vinculo = (q, t, s) => setDoc(doc(q.d, "trainerLinks", `${t.uid}_${s.uid}`), { trainerUid: t.uid, studentUid: s.uid, status: "pending", requestedBy: q.uid, createdAt: hoy, respondedAt: null });
  const reto = (q, o) => setDoc(doc(q.d, "retos", `${o.uid}_${q.uid}_press_${lunes}`), { fromUid: q.uid, toUid: o.uid, exerciseId: "press", exerciseName: "Press", kg: 80, reps: 8, semana: lunes, createdAt: hoy });
  const aplauso = (q, o) => setDoc(doc(q.d, "kudos", `${o.uid}_${q.uid}_${HOY}`), { toUid: o.uid, fromUid: q.uid, date: HOY, createdAt: hoy });
  const proponer = (q, o, id) => setDoc(doc(q.d, "routineProposals", id), { trainerUid: q.uid, studentUid: o.uid, proposedRoutine: { name: "R" }, progressionPlan: null, note: "", status: "pending", createdAt: hoy, respondedAt: null });
  const ficha = (q, o) => getDoc(doc(q.d, "users", o.uid, "public", "basic")), completo = (q, o) => getDoc(doc(q.d, "users", o.uid, "public", "full"));
  for (const x of [ana, beto]) { await setDoc(doc(x.d, "users", x.uid, "public", "basic"), { name: "X" }); await setDoc(doc(x.d, "users", x.uid, "public", "full"), { logs: {} }); }
  // Amigos y entrenador aceptados de antes, con todo andando.
  await admin(`friendships/${par(ana.uid, beto.uid)}`, { users: { arrayValue: { values: [ana.uid, beto.uid].sort().map(texto) } }, status: texto("accepted"), requestedBy: texto(ana.uid) });
  await admin(`trainerLinks/${beto.uid}_${ana.uid}`, { trainerUid: texto(beto.uid), studentUid: texto(ana.uid), status: texto("accepted"), requestedBy: texto(beto.uid) });
  await espera("sin bloqueo: el amigo lee el perfil entero", () => completo(beto, ana), true);
  await espera("sin bloqueo: reto a un amigo", () => reto(beto, ana), true);
  await espera("sin bloqueo: el entrenador propone", () => proponer(beto, ana, "antes"), true);
  // El bloqueo.
  await espera("bloqueo: no en nombre de otro", () => setDoc(doc(beto.d, "bloqueos", `${ana.uid}_${beto.uid}`), { de: ana.uid, a: beto.uid, nombre: "", creadoEn: serverTimestamp() }), false);
  await espera("bloqueo: no a mí", () => bloquear(ana, ana), false);
  await espera("bloqueo: no con campos de más", () => bloquear(ana, beto, { x: 1 }), false);
  await espera("bloqueo: no con otra hora", () => bloquear(ana, beto, { creadoEn: new Date(0) }), false);
  await espera("bloqueo: no con un nombre enorme", () => bloquear(ana, beto, { nombre: "x".repeat(81) }), false);
  await espera("bloqueo: no con otro id", () => setDoc(doc(ana.d, "bloqueos", `${ana.uid}_otro`), { de: ana.uid, a: beto.uid, nombre: "", creadoEn: serverTimestamp() }), false);
  await espera("bloqueo: lo creo, en una transacción como la app", () => runTransaction(ana.d, async (t) => { const r = doc(ana.d, "bloqueos", `${ana.uid}_${beto.uid}`); const s = await t.get(r); if (!s.exists()) t.set(r, { de: ana.uid, a: beto.uid, nombre: "Beto", creadoEn: serverTimestamp() }); }), true);
  await espera("bloqueo: no lo edito", () => updateDoc(doc(ana.d, "bloqueos", `${ana.uid}_${beto.uid}`), { nombre: "Otro" }), false);
  await espera("bloqueo: listo los míos", async () => { const s = await getDocs(query(collection(ana.d, "bloqueos"), where("de", "==", ana.uid))); if (s.size !== 1) throw new Error(`salieron ${s.size}`); }, true);
  await espera("bloqueo: no listo todos", () => getDocs(collection(ana.d, "bloqueos")), false);
  await espera("bloqueo: el bloqueado no lo ve", () => getDoc(doc(beto.d, "bloqueos", `${ana.uid}_${beto.uid}`)), false);
  await espera("bloqueo: ni se entera preguntando por uno que no existe", () => getDoc(doc(beto.d, "bloqueos", `${caro.uid}_${beto.uid}`)), false);
  await espera("bloqueo: el bloqueado no busca los que le hicieron", () => getDocs(query(collection(beto.d, "bloqueos"), where("a", "==", beto.uid))), false);
  await espera("bloqueo: el bloqueado no lo borra", () => deleteDoc(doc(beto.d, "bloqueos", `${ana.uid}_${beto.uid}`)), false);
  // Con el vínculo todavía ahí (no llegó a borrarse): igual no pasa nada.
  await espera("bloqueado: no lee mi ficha", () => ficha(beto, ana), false);
  await espera("bloqueado: no lee mi perfil entero", () => completo(beto, ana), false);
  await espera("quien bloquea tampoco lee el del otro", () => completo(ana, beto), false);
  await espera("quien bloquea sí ve su ficha", () => ficha(ana, beto), true);
  await espera("los demás me siguen viendo", () => ficha(caro, ana), true);
  await espera("yo leo mi ficha", () => ficha(ana, ana), true);
  await espera("bloqueado: no me aplaude", () => aplauso(beto, ana), false);
  await espera("bloqueado: yo tampoco lo aplaudo", () => aplauso(ana, beto), false);
  await espera("bloqueado: ya no me reta", async () => { await deleteDoc(doc(beto.d, "retos", `${ana.uid}_${beto.uid}_press_${lunes}`)); await reto(beto, ana); }, false);
  await espera("bloqueado: no me propone una rutina", () => proponer(beto, ana, "despues"), false);
  await espera("bloqueado: no le acepto la que quedó", () => updateDoc(doc(ana.d, "routineProposals", "antes"), { status: "accepted", respondedAt: hoy }), false);
  await espera("bloqueado: sí la rechazo", () => updateDoc(doc(ana.d, "routineProposals", "antes"), { status: "rejected", respondedAt: hoy }), true);
  await espera("bloqueo: corto la amistad", () => deleteDoc(doc(ana.d, "friendships", par(ana.uid, beto.uid))), true);
  await espera("bloqueo: corto el vínculo", () => deleteDoc(doc(ana.d, "trainerLinks", `${beto.uid}_${ana.uid}`)), true);
  await espera("bloqueado: no me pide amistad", () => amistad(beto, ana), false);
  await espera("bloqueado: ni yo a él", () => amistad(ana, beto), false);
  await espera("bloqueado: no se ofrece de entrenador", () => vinculo(beto, beto, ana), false);
  await espera("bloqueado: no me pide que lo entrene", () => vinculo(beto, ana, beto), false);
  await admin(`friendships/${par(ana.uid, beto.uid)}`, { users: { arrayValue: { values: [ana.uid, beto.uid].sort().map(texto) } }, status: texto("pending"), requestedBy: texto(ana.uid) });
  await espera("bloqueado: no acepta una solicitud vieja", () => updateDoc(doc(beto.d, "friendships", par(ana.uid, beto.uid)), { status: "accepted", respondedAt: hoy }), false);
  await deleteDoc(doc(ana.d, "friendships", par(ana.uid, beto.uid)));
  await espera("un tercero sigue pudiendo pedirme amistad", () => amistad(caro, ana), true);
  await espera("desbloqueo", () => deleteDoc(doc(ana.d, "bloqueos", `${ana.uid}_${beto.uid}`)), true);
  await espera("desbloqueado: vuelve a ver mi ficha", () => ficha(beto, ana), true);
  await espera("desbloqueado: vuelve a pedirme amistad", () => amistad(beto, ana), true);
  // Los reportes.
  const reportar = (q, o, extra = {}, id = null) => { const x = { de: q.uid, sobre: o.uid, nombre: "Beto", origen: "perfil", motivo: "acoso", detalle: "", propuesta: null, dia: HOY, creadoEn: serverTimestamp(), ...extra }; return setDoc(doc(q.d, "reportes_social", id || `${x.de}_${x.sobre}_${x.motivo}_${x.dia}`), x); };
  await espera("reporte: lo creo", () => reportar(ana, beto), true);
  await espera("reporte: no el mismo dos veces en el día", () => reportar(ana, beto), false);
  await espera("reporte: otro motivo, sí", () => reportar(ana, beto, { motivo: "spam", detalle: "Vende cosas", origen: "propuesta", propuesta: "abc123" }), true);
  await espera("reporte: no en nombre de otro", () => reportar(beto, ana, { de: caro.uid }), false);
  await espera("reporte: no de mí", () => reportar(ana, ana), false);
  await espera("reporte: no con un motivo inventado", () => reportar(ana, beto, { motivo: "x" }), false);
  await espera("reporte: no con otro origen", () => reportar(ana, beto, { motivo: "otro", origen: "x" }), false);
  await espera("reporte: no con un texto enorme", () => reportar(ana, beto, { motivo: "otro", detalle: "x".repeat(501) }), false);
  await espera("reporte: no con otra fecha", () => reportar(ana, beto, { motivo: "otro", dia: "2025-01-15" }), false);
  await espera("reporte: no con otro id", () => reportar(ana, beto, { motivo: "otro" }, "loquesea"), false);
  await espera("reporte: no con campos de más", () => reportar(ana, beto, { motivo: "otro", x: 1 }), false);
  await espera("reporte: nadie lo lee", () => getDoc(doc(ana.d, "reportes_social", `${ana.uid}_${beto.uid}_acoso_${HOY}`)), false);
  await espera("reporte: ni los lista", () => getDocs(query(collection(ana.d, "reportes_social"), where("de", "==", ana.uid))), false);
  await espera("reporte: ni lo borra", () => deleteDoc(doc(ana.d, "reportes_social", `${ana.uid}_${beto.uid}_acoso_${HOY}`)), false);
}
console.log(`\n${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
