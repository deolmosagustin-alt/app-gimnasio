/**
 * api/ia.js — función serverless de Vercel
 *
 * Maneja dos acciones:
 *  - { action: "chat", systemPrompt, history }            → chat del Entrenador IA
 *  - { action: "detect", text, images }                    → importar rutina con IA
 *    `images` es opcional: array de { mimeType, data } (base64, sin el
 *    prefijo "data:...;base64,") — fotos de la rutina, hasta 8. Gemini las
 *    lee directo (multimodal), así que funciona con texto, fotos, o ambos
 *    a la vez (por ejemplo, varias fotos que juntas son la rutina completa).
 *

 * ROBUSTEZ (fix del "la IA no contesta"): antes había UN solo modelo
 * hardcodeado (gemini-flash-latest). Google rota esos alias sin aviso y
 * las cuotas gratuitas se agotan por modelo — cuando pasaba cualquiera de
 * las dos, la IA moría entera con un "Error en el servidor" genérico.
 * Ahora se prueba una CADENA de modelos en orden: si uno devuelve 404
 * (ya no existe), 429 (cuota agotada) o 503 (sobrecargado), se pasa al
 * siguiente. El que funciona queda cacheado mientras la función esté
 * caliente, así las siguientes llamadas van directo. Y los errores que
 * llegan al usuario ahora explican QUÉ pasó de verdad.
 */

import { paisDe, iaDelPais } from "./_region.js";
import { aligerar, tokensDe, TOPE_GROQ } from "./_liviano.js";

// BUG FIX DE FONDO (causa real de que esto se rompiera de nuevo): la
// cadena anterior tenía nombres de modelo HARDCODEADOS a mano (incluidos
// varios inventados/adivinados sin confirmar que existieran de verdad,
// tipo "gemini-3.5-flash"/"gemini-3.6-flash") — Google va retirando y
// renombrando modelos con el tiempo, así que cualquier lista fija a mano
// se pudre tarde o temprano, sin importar qué tan actualizada esté hoy.
// La solución de fondo es dejar de adivinar nombres: "gemini-flash-latest"
// es un alias ROTATIVO que Google mantiene apuntando siempre al modelo
// flash estable vigente (no debería dar 404 nunca), y si aun así falla,
// discoverModels() le pregunta a la propia API de Google qué modelos
// existen HOY para esta cuenta (GET /v1beta/models) en vez de que nosotros
// tengamos que mantener la lista al día a mano.
const PRIMARY_MODEL = "gemini-flash-latest";

// Segundo escalón FIJO de la cadena, y la palanca más grande que tenemos
// para que la cuota gratuita aguante: en Gemini el cupo diario (RPD) es
// POR MODELO, no por clave. Flash gratis da 250 pedidos/día para TODA la
// app; flash-lite tiene su propio cupo aparte, cuatro veces más grande
// (1.000/día). O sea que cuando Flash dice "cuota agotada" todavía queda
// más del 80% de la capacidad diaria sin tocar, en otro modelo.
// Antes eso igual se terminaba encontrando, pero por el camino largo:
// había que agotar la cadena entera y recién ahí pagar la consulta de
// discoverModels() para enterarse de que -lite existía. Ponerlo fijo acá
// hace que el 429 de Flash degrade al instante, sin ese viaje de más.
const LITE_MODEL = "gemini-flash-lite-latest";

// Tercer escalón, para cuando hay mucha gente (pedido: "preparada para la
// masificación"): los modelos Gemma de la misma API. Tienen su propio cupo
// gratis, aparte del de Flash y Flash-Lite, así que cuando esos dos se agotan
// (o Google los tiene caídos) la IA sigue contestando en vez de decir "límite
// de uso por hoy". Responden algo peor y más lento, por eso van últimos y no
// quedan como preferidos. Los nombres salen de la API (discoverModels), no se
// adivinan. Gemma no acepta instrucciones de sistema ni el campo de
// razonamiento: el pedido se adapta en paraGemma().
const esGemma = (model) => /^gemma-/i.test(model);
// Medido contra Google el 02/11/2026 con la cuota gratis: Gemma 4 26B arma una
// rutina desde el cuestionario (1.000 caracteres de pedido) en unos 48 s, pero
// con el chat (18.000 caracteres sólo de instrucciones, más los datos) supera
// su cupo de palabras por minuto o no termina dentro de los 60 s de Vercel.
// Así que el respaldo es sólo para pedidos cortos; el chat sin cupo avisa al
// instante, como antes, en vez de hacer esperar un minuto para fallar igual.
const GEMMA_MAX_TEXTO = 6000;
function largoDeTexto(body) {
  const partes = [...(body.systemInstruction?.parts || []), ...(body.contents || []).flatMap((c) => c.parts || [])];
  return partes.reduce((n, p) => n + (typeof p.text === "string" ? p.text.length : p.inlineData ? 1000 : 0), 0);
}

// Se recuerda el último modelo que funcionó (mientras el lambda viva) para
// arrancar por ese y no pagar reintentos en cada llamada.
let preferredModel = null;

// MODELOS EN PAUSA (18/12/2026, medido: con Flash sin cupo o colgado, la
// primera palabra de Kettle tardaba de 13 a 25 s). Cada mensaje volvía a
// probar Flash primero y lo esperaba hasta 12 s antes de pasar a Flash-Lite.
// Ahora, si un modelo dijo "sin cupo" (429) o no mandó nada a tiempo, queda en
// pausa unos minutos y la cadena arranca por el siguiente; pasada la pausa se
// lo vuelve a probar (así, cuando Google renueva el cupo, se vuelve a Flash).
const enPausa = new Map(); // modelo → hasta cuándo (ms)
// CUÁNTO TARDA CADA PARTE (22/12, "respuestas rápidas"): cada respuesta trae
// `tiempos`: si la función arrancó de cero, cuánto llevó cada modelo que se
// probó, cuándo salió la primera letra y los tokens (los que razonó y los que
// salieron del caché). Son sólo números: nada de lo que se preguntó.
let arrancoDeCero = true;
// Cómo pedirle a cada modelo que no razone de más, en orden; pasado el último,
// el pedido va sin el campo.
const MODOS_DE_PENSAR = [{ thinkingBudget: 0 }, { thinkingLevel: "low" }];
const PENSAR_DE = new Map();
const PAUSA_SIN_CUPO_MS = 10 * 60 * 1000;
const PAUSA_COLGADO_MS = 3 * 60 * 1000;
const pausado = (m) => (enPausa.get(m) || 0) > Date.now();

// LA CADENA RÁPIDA DEL CHAT (22/12/2026, "respuestas rápidas"). Medido ese día:
// Flash gratis casi nunca contesta (503, 429 o colgado) y, cuando también
// Flash-Lite estaba caído, se esperaban 8 s a cada modelo descubierto: 34 s
// hasta la primera palabra. Para el chat se empieza por el que contesta
// (Flash-Lite), después uno con cupo propio que contestó bien, y recién ahí
// Flash; el primero tiene 6 s para la primera letra, los demás 4, y entre todos
// 20: después, Groq. Las fotos y la importación siguen con la cadena de antes.
const RESPALDO_MODEL = "gemini-3-flash-preview"; // si Google lo retira, da 404 en 60 ms y sigue
const RAPIDA = { primera: 6000, otras: 4000, entreTodos: 20000 };
// El nivel más bajo primero (ai.google.dev/gemini-api/docs/thinking): Flash-Lite
// no acepta el presupuesto en cero y con "low" a veces razonaba de más.
const PENSAR_RAPIDO = [{ thinkingLevel: "minimal" }, { thinkingBudget: 0 }, { thinkingLevel: "low" }];
const PENSAR_RAPIDO_DE = new Map();

// Lista de modelos vigentes, descubierta en vivo contra la API de Google
// (no hardcodeada) — cacheada en memoria mientras el lambda esté caliente
// para no pagar esta consulta extra en cada mensaje del chat.
let discoveredModelsCache = null; // { models: string[], gemma: string[], fetchedAt: number }
const MODEL_LIST_CACHE_MS = 30 * 60 * 1000;

// BUG FIX (encontrado auditando): a diferencia de callModel(), este fetch
// no tenía NINGÚN timeout — si el endpoint de modelos de Google se cuelga
// (justo el escenario más probable cuando esto se termina llamando: una
// caída/degradación amplia de Gemini), podía consumir todo lo que quedaba
// del presupuesto de tiempo de callGemini e incluso exceder el límite duro
// de Vercel (maxDuration=60s), produciendo exactamente el corte de
// conexión crudo que todo el sistema de presupuesto de tiempo fue pensado
// para evitar.
async function discoverModels(apiKey, timeoutMs = 8000, { gemma = false } = {}) {
  const deLaLista = (c) => (gemma ? c.gemma : c.models) || [];
  if (discoveredModelsCache && Date.now() - discoveredModelsCache.fetchedAt < MODEL_LIST_CACHE_MS) {
    return deLaLista(discoveredModelsCache);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}&pageSize=1000`, { signal: controller.signal });
    if (!res.ok) return discoveredModelsCache ? deLaLista(discoveredModelsCache) : [];
    const data = await res.json();
    const todos = (data?.models || [])
      // Sólo modelos que de verdad soportan generar texto/chat — la
      // cuenta también puede tener modelos de embeddings, imagen, audio,
      // etc. que no sirven para esto y sólo desperdiciarían un intento.
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
      .map((m) => String(m.name || "").replace(/^models\//, ""))
      .filter((n) => n && !/embed|vision|tts|image|aqa/i.test(n));
    const names = todos.filter((n) => /flash/i.test(n));
    // Orden de preferencia: variantes "normales" antes que "-lite" (más
    // capaces), y estables antes que "-exp"/"-preview" (menos garantía de
    // que sigan disponibles mañana) — dentro de cada grupo se respeta el
    // orden en que Google las devolvió (suele ser el más nuevo primero).
    const rank = (n) => (/-lite/i.test(n) ? 2 : 0) + (/-(exp|preview)/i.test(n) ? 1 : 0);
    names.sort((a, b) => rank(a) - rank(b));
    // Gemma: la versión más nueva primero y, dentro de ella, el de mezcla de
    // expertos ("-a4b": activa 4B por palabra) antes que el denso, porque con
    // el contexto entero del chat el denso de 31B no termina dentro de los 60 s
    // de Vercel (medido el 02/11/2026). Los chicos para teléfonos (e2b, e4b,
    // 1b) no sirven para este pedido.
    const version = (n) => parseFloat((n.match(/^gemma-(\d+(?:\.\d+)?)/i) || [])[1]) || 0;
    const tamano = (n) => parseFloat((n.match(/-(\d+(?:\.\d+)?)b\b/i) || [])[1]) || 0;
    const expertos = (n) => (/-a\d+(?:\.\d+)?b\b/i.test(n) ? 1 : 0);
    const gemmas = todos
      .filter((n) => esGemma(n) && /-it\b|-it$/i.test(n) && tamano(n) >= 12)
      .sort((a, b) => version(b) - version(a) || expertos(b) - expertos(a) || tamano(b) - tamano(a))
      .slice(0, 2);
    discoveredModelsCache = { models: names, gemma: gemmas, fetchedAt: Date.now() };
    return deLaLista(discoveredModelsCache);
  } catch (err) {
    console.error("[ia] No se pudo consultar la lista de modelos vigentes:", err?.message || err);
    return discoveredModelsCache ? deLaLista(discoveredModelsCache) : [];
  } finally {
    clearTimeout(timer);
  }
}

// Gemma 3 no conoce systemInstruction (devuelve 400): las instrucciones van
// al principio del primer mensaje de la persona, que es como las espera el
// modelo. El campo de razonamiento se deja: a un Gemma que no lo conoce se le
// reintenta sin él, como a cualquier modelo (ver sinPensar en callGemini).
function paraGemma(body) {
  const { systemInstruction, ...resto } = body;
  const sistema = (systemInstruction?.parts || []).map((p) => p?.text || "").join("\n").trim();
  const contents = (resto.contents || []).map((c) => ({ ...c, parts: [...(c.parts || [])] }));
  if (sistema) {
    const primero = contents.find((c) => c.role !== "model");
    if (primero) primero.parts.unshift({ text: `${sistema}\n\n---\n\n` });
    else contents.unshift({ role: "user", parts: [{ text: sistema }] });
  }
  return { ...resto, contents };
}

// Rate limit básico por IP: sin esto, cualquiera que conozca la URL puede
// pegarle directo al endpoint (sin pasar por la app) y agotar la cuota
// gratuita de Gemini. No es a prueba de balas (cada instancia serverless
// tiene su propio Map en memoria, y se pierde si la función se enfría),
// pero frena el abuso más obvio de una misma IP mientras el lambda esté
// caliente, que es el caso común.
// BUG FIX: 20 pedidos/10min se agotaba con una sesión de chat activa
// normal (cada mensaje es un pedido) o al importar una rutina con varias
// fotos (cada reintento/regeneración suma) — un uso legítimo terminaba
// bloqueado por su propio límite, mostrando "la IA no responde" sin que
// tuviera nada que ver con Gemini. Subido a un valor más generoso; sigue
// frenando el abuso obvio de una IP desconocida pegándole directo a la
// URL sin pasar por la app.
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 60;
const requestLog = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const timestamps = (requestLog.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) {
    requestLog.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  requestLog.set(ip, timestamps);
  // BUG FIX (encontrado auditando): sin esto, cada IP que alguna vez pegó
  // acá quedaba como una entrada del Map PARA SIEMPRE (incluso vacía tras
  // el filter de arriba) — una fuga de memoria lenta pero indefinida
  // mientras la instancia serverless siga caliente. Se limpia el Map cada
  // tanto para no acumular IPs viejas sin actividad reciente.
  if (requestLog.size > 5000) {
    for (const [key, ts] of requestLog) {
      if (!ts.some((t) => now - t < RATE_LIMIT_WINDOW_MS)) requestLog.delete(key);
    }
  }
  return false;
}

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd) return fwd.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

// BUG FIX (reporte: "la IA falla a veces, además es algo lenta"). El
// problema medido: para saber si un modelo se había COLGADO, al primer
// intento se le daba un techo de 12s. Pero con el lambda caliente la
// cadena arranca con el modelo que ya funcionó (preferredModel), que
// además suele ser el mismo que PRIMARY_MODEL — o sea, la cadena tenía UN
// solo elemento y ese único intento quedaba capado a 12s. Cualquier
// respuesta legítima de más de 12s (el chat con el contexto entero, una
// rutina completa, un plan de 8 semanas) se abortaba a mitad, se pagaban
// hasta 8s más de discoverModels() y recién ahí se empezaba de nuevo con
// otro modelo. Eso es a la vez la lentitud ("tarda el doble") y la falla
// ("se agotó el tiempo probando modelos").
//
// La raíz era no poder distinguir "colgado" de "tardando". Con
// streamGenerateContent sí se puede: un modelo vivo manda el primer chunk
// en uno o dos segundos y después sigue. Así que el reloj corto pasa a
// medir sólo el PRIMER BYTE, y una vez que empezó a llegar texto se le
// deja todo el presupuesto que quede. Un modelo colgado se detecta igual
// de rápido que antes; uno que simplemente tarda ya no se mata.
//
// Devuelve { ok, data } | { ok:false, status, detail }. `data` tiene la
// misma forma que traía generateContent, así que el resto del archivo y
// el cliente no se enteran del cambio.
async function callModelStreaming(model, body, apiKey, { ttfbMs, totalMs, alTexto = null }) {
  const t0 = Date.now();
  let msPrimera = null, uso = null, version = null;
  const controller = new AbortController();
  let recibioAlgo = false;
  let motivoCorte = null;
  // Red de seguridad: abortar el AbortController DEBERÍA cortar también la
  // lectura del cuerpo, pero si por lo que sea no se propaga (un proxy que
  // deja el socket abierto sin mandar nada, un runtime que no encadena la
  // señal al stream), el `await reader.read()` de abajo se queda esperando
  // para siempre y la función vive hasta que Vercel la mata a los 60s —
  // justo el corte de conexión crudo, sin mensaje, que todo el presupuesto
  // de tiempo existe para evitar. Cada lectura corre contra este reloj.
  let dispararCorte;
  const corte = new Promise((_, rej) => { dispararCorte = rej; });
  corte.catch(() => {}); // sin esto, cortar tras haber terminado bien deja un rechazo sin manejar
  const abortar = (motivo) => {
    motivoCorte = motivo;
    controller.abort();
    dispararCorte(new Error(motivo));
  };
  const ttfbTimer = setTimeout(() => { if (!recibioAlgo) abortar("sin respuesta"); }, ttfbMs);
  const totalTimer = setTimeout(() => abortar("tiempo total"), totalMs);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${apiKey}`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: controller.signal }
    );
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      return { ok: false, status: res.status, detail };
    }
    if (!res.body) return { ok: false, status: 0, detail: "respuesta sin cuerpo" };

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let texto = "";
    let finishReason = null;
    const groundingChunks = [];
    for (;;) {
      const { done, value } = await Promise.race([reader.read(), corte]);
      // El último evento puede venir sin salto de línea al final.
      if (done && !buffer) break;
      if (!done) { recibioAlgo = true; clearTimeout(ttfbTimer); }
      buffer += done ? "\n" : decoder.decode(value, { stream: true });
      // SSE: eventos separados por línea en blanco, cada uno con "data: {...}"
      let nl;
      while ((nl = buffer.indexOf("\n")) !== -1) {
        const linea = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!linea.startsWith("data:")) continue;
        const crudo = linea.slice(5).trim();
        if (!crudo || crudo === "[DONE]") continue;
        let json;
        try { json = JSON.parse(crudo); } catch { continue; }
        const cand = json?.candidates?.[0];
        if (json?.usageMetadata) uso = json.usageMetadata;
        if (json?.modelVersion) version = json.modelVersion;
        // BUG FIX (encontrado en la misma auditoría): acá y en el handler se
        // leía SÓLO parts[0].text. Gemini parte las respuestas largas en
        // varios `parts`, así que una respuesta larga llegaba cortada al
        // primer fragmento y se veía como "la IA contestó a medias".
        // Las partes con thought: true son el razonamiento del modelo (Gemma 4
        // lo manda aunque no se le pida): no son la respuesta.
        (cand?.content?.parts || []).forEach((p) => { if (typeof p.text === "string" && !p.thought) { if (msPrimera == null && p.text) msPrimera = Date.now() - t0; texto += p.text; if (alTexto && p.text) alTexto(p.text); } });
        if (cand?.finishReason) finishReason = cand.finishReason;
        (cand?.groundingMetadata?.groundingChunks || []).forEach((c) => groundingChunks.push(c));
      }
      if (done) break;
    }
    // Se cortó la conexión a mitad (análisis 2.7): Gemini siempre cierra con
    // finishReason. Darla por buena dejaba a Kettle contestando a medias y sin
    // el bloque de la acción; así prueba con el modelo siguiente.
    if (texto && !finishReason) return { ok: false, status: 500, detail: "respuesta cortada a mitad" };
    return {
      ok: true,
      tiempos: { version, primera: msPrimera, total: Date.now() - t0, tokens: { pedido: uso?.promptTokenCount, cache: uso?.cachedContentTokenCount || 0, razono: uso?.thoughtsTokenCount || 0, respuesta: uso?.candidatesTokenCount } },
      data: { candidates: [{ content: { parts: [{ text: texto }] }, finishReason, groundingMetadata: { groundingChunks } }] },
    };
  } catch (err) {
    const e = new Error(motivoCorte ? `abortado (${motivoCorte})` : String(err?.message || err));
    e.sinRespuesta = motivoCorte === "sin respuesta";
    throw e;
  } finally {
    clearTimeout(ttfbTimer);
    clearTimeout(totalTimer);
  }
}

// Techo total de la cadena de reintentos, por debajo del maxDuration real
// de Vercel (60s, ver más abajo). Antes cada modelo se probaba con 50s
// fijos sin mirar cuánto tiempo ya se había gastado: si dos modelos
// seguidos tardaban ~30-40s cada uno en responder (red lenta, no un error
// limpio), la función entera pasaba los 60s y Vercel la mataba a la
// fuerza — el cliente recibía un corte de conexión crudo en vez de un
// error prolijo, que es probablemente el origen de varios "la IA no
// responde" sin explicación. Ahora cada intento sólo recibe el tiempo que
// REALMENTE queda antes del techo, y si no queda margen razonable para
// otro intento, se corta con un error claro en vez de arrancar un pedido
// que Vercel va a interrumpir a mitad de camino igual.
const TOTAL_TIME_BUDGET_MS = 55000;
const MIN_USEFUL_ATTEMPT_MS = 8000;

async function callGemini(body, { soloRespaldo = false, alTexto = null, alReiniciar = null, probar = null, rapida = false } = {}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const e = new Error("Falta GEMINI_API_KEY en las variables de entorno de Vercel.");
    e.userMessage = "La IA no está configurada en el servidor (falta la clave de API).";
    throw e;
  }

  // Cadena de intento: primero el que funcionó la última vez (si lo hay,
  // cacheado mientras el lambda esté caliente) y el alias rotativo de
  // Google — sólo si AMBOS fallan se paga la consulta extra de
  // discoverModels() para sumar el resto de los modelos vigentes reales,
  // en vez de pagar esa consulta de más en cada mensaje del chat.
  const chain = [];
  if (rapida) chain.push(LITE_MODEL, RESPALDO_MODEL);
  if (preferredModel && !chain.includes(preferredModel)) chain.push(preferredModel);
  if (!chain.includes(PRIMARY_MODEL)) chain.push(PRIMARY_MODEL);
  if (!chain.includes(LITE_MODEL)) chain.push(LITE_MODEL);
  // Los que están en pausa van al final (no se sacan: si todos lo están, se
  // prueban igual en orden).
  chain.sort((a, b) => Number(pausado(a)) - Number(pausado(b)));
  let discoveryTried = false;
  const deadline = Date.now() + TOTAL_TIME_BUDGET_MS;
  const topeRapido = Date.now() + RAPIDA.entreTodos;
  const MODOS = rapida ? PENSAR_RAPIDO : MODOS_DE_PENSAR, RECORDADOS = rapida ? PENSAR_RAPIDO_DE : PENSAR_DE;

  // BUG FIX (reporte: "cuando apretás el chatbot da error" / "la IA falla a
  // veces y es lenta"). "gemini-flash-latest" apunta hoy a un modelo de la
  // familia 2.5, que PIENSA antes de responder — y esos tokens de
  // razonamiento se generan ANTES del primer byte visible. O sea: cuanto más
  // difícil la pregunta, más tarda en aparecer la primera letra. Medido
  // contra producción con el contexto real del chat: una pregunta trivial
  // contesta en 2-5s, pero "¿qué tal vengo entrenando?" no emitía NADA en
  // más de 50s. El reloj de primer byte lo mataba una y otra vez y la
  // persona recibía "la IA está respondiendo lento".
  // Para un chat de gimnasio ese razonamiento extendido es latencia casi
  // pura: la respuesta buena sale igual sin él. Se pide thinkingBudget 0.
  // Si el modelo no conoce el campo devuelve 400, así que se reintenta una
  // vez SIN él antes de dar el modelo por perdido (ver sinPensar más abajo).
  // Desde el 22/12, antes de soltar el campo se prueba con el nivel "low": los
  // Flash nuevos razonan en "medium" de fábrica y algunos no aceptan apagarlo
  // (ai.google.dev/gemini-api/docs/thinking). Lo que acepta cada modelo se
  // recuerda mientras la función siga caliente (PENSAR_DE): antes cada mensaje
  // volvía a chocar contra el mismo 400.
  const modos = new Map(RECORDADOS);
  const conPensar = (modo) => (MODOS[modo]
    ? { ...body, generationConfig: { ...(body.generationConfig || {}), thinkingConfig: MODOS[modo] } }
    : body);

  // BUG FIX (diagnóstico): antes el mensaje final sólo miraba el status del
  // ÚLTIMO modelo probado — si los primeros intentos daban 429 (cuota
  // agotada) pero el ÚLTIMO de la cadena ya no existe más y da 404, el
  // usuario veía el mensaje genérico ("no disponible") en vez de enterarse
  // de que el problema real era la cuota. Ahora se recuerda si CUALQUIER
  // intento dio 429, sin importar cuál fue el último.
  let lastStatus = null, lastDetail, ranOutOfTime = false, sawQuotaExhausted = false;
  let gemmaTried = false;
  // Para probar el respaldo sin esperar a que se agote Flash: va directo a Gemma.
  if (soloRespaldo) {
    chain.length = 0;
    discoveryTried = gemmaTried = true;
    (await discoverModels(apiKey, 8000, { gemma: true })).forEach((m) => chain.push(m));
  }
  // Para medir un modelo o un nivel de razonamiento puntual (ver MODELOS_A_PROBAR).
  if (probar?.modelo) { chain.length = 0; chain.push(probar.modelo); discoveryTried = gemmaTried = true; }
  const intentos = [];
  let i = 0;
  while (i < chain.length) {
    const model = chain[i];
    const remaining = deadline - Date.now();
    // Sin tiempo útil para otro intento: cortar ACÁ con un error prolijo
    // en vez de arrancar un pedido que casi seguro Vercel va a interrumpir
    // a la fuerza antes de que responda (eso es lo que el cliente vería
    // como un corte de conexión crudo, sin mensaje).
    if (remaining < MIN_USEFUL_ATTEMPT_MS) { ranOutOfTime = true; break; }
    // El reloj corto mide sólo el PRIMER BYTE (ver callModelStreaming): un
    // modelo colgado se detecta igual de rápido que antes, pero uno que
    // simplemente está tardando ya no se mata a mitad de la respuesta.
    // Antes este techo de 12s se le aplicaba al intento 0 ENTERO y, con el
    // lambda caliente, el intento 0 es el único que hay (la cadena arranca
    // con el modelo que ya funcionó, que suele ser el mismo PRIMARY_MODEL):
    // toda respuesta legítima de más de 12s se abortaba y se empezaba de
    // nuevo. Eso era a la vez la lentitud y la falla que se reportaron.
    // Con thinkingBudget 0 la primera letra sale enseguida, así que 12s de
    // margen para el primer byte vuelve a ser un techo razonable. Si hubo que
    // caer al pedido CON razonamiento (el modelo no acepta el campo), se le
    // da mucho más aire: ahí el silencio inicial es normal, no un cuelgue.
    if (rapida && Date.now() > topeRapido - 1000) { ranOutOfTime = true; break; }
    const gemma = esGemma(model);
    const modo = modos.get(model) || 0;
    const sinPensar = modo < MODOS.length;
    const cuerpo = (gemma ? paraGemma : (b) => b)(probar?.pensar ? { ...body, generationConfig: { ...(body.generationConfig || {}), thinkingConfig: probar.pensar } } : conPensar(modo));
    // Con otro modelo detrás, 8 s sin la primera letra ya es un cuelgue: con el
    // pedido de Kettle (unos 20 KB) un Flash sano la manda en 1 a 3 s.
    const hayOtro = i < chain.length - 1;
    const ttfb = rapida ? Math.min(i ? RAPIDA.otras : RAPIDA.primera, topeRapido - Date.now()) : Math.min(gemma ? 20000 : sinPensar ? (hayOtro ? 8000 : 12000) : 40000, remaining);
    let res = null;
    // EL TEXTO EN VIVO (03/12): lo que llega se le pasa al teléfono a medida
    // que se escribe. Si este modelo se cae a mitad, se avisa para borrar lo
    // que ya se mostró antes de probar con el siguiente.
    let mando = false;
    const t1 = Date.now();
    const pasar = alTexto ? (t) => { mando = true; alTexto(t); } : null;
    try {
      res = await callModelStreaming(model, cuerpo, apiKey, { ttfbMs: ttfb, totalMs: remaining, alTexto: pasar });
    } catch (netErr) {
      lastStatus = 0; lastDetail = String(netErr?.message || netErr);
      if (netErr?.sinRespuesta) enPausa.set(model, Date.now() + PAUSA_COLGADO_MS);
      console.error(`[ia] ${model}: ${netErr?.sinRespuesta ? `no mandó nada en ${Math.round(ttfb / 1000)}s (colgado)` : "fallo de red/timeout"} →`, lastDetail);
    }
    intentos.push({ modelo: model, ms: Date.now() - t1, estado: res?.ok ? "ok" : res?.status || "colgado", ...(sinPensar && !probar?.pensar ? { modo } : {}) });
    if (mando && !res?.ok && alReiniciar) alReiniciar();
    if (res?.ok) {
      // -lite no se recuerda como preferido a propósito: no es una
      // preferencia, es una degradación por cuota agotada. Si lo
      // recordáramos, la cadena arrancaría por -lite mientras el lambda
      // siga caliente y seguiríamos contestando con el modelo chico
      // durante horas después de que el cupo de Flash se haya renovado.
      // El costo de no recordarlo es un 429 de Flash por mensaje mientras
      // dure la sequía — un viaje de ida y vuelta de milisegundos que
      // encima no consume cuota, porque es justamente el rechazo de cuota.
      if (model !== LITE_MODEL && !gemma) preferredModel = model;
      enPausa.delete(model);
      // Sólo si contestó: un 400 por otra cosa no dice nada de este campo.
      if (modo) RECORDADOS.set(model, modo);
      return { ...res.data, modelo: model, tiempos: { ...res.tiempos, intentos } };
    }
    // 400 con el campo de razonamiento puesto: este modelo no lo conoce. Se
    // reintenta YA con el mismo modelo y el pedido de siempre, sin gastar un
    // eslabón de la cadena ni el presupuesto de descubrimiento.
    if (res && res.status === 400 && sinPensar && !probar?.pensar) {
      modos.set(model, modo + 1);
      console.error(`[ia] ${model}: no acepta ${JSON.stringify(MODOS[modo])}, probando ${modo + 1 < MODOS.length ? "el siguiente" : "sin él"}`);
      continue;
    }
    let stopEntirely = false;
    if (res) {
      lastStatus = res.status;
      if (lastStatus === 429) { sawQuotaExhausted = true; enPausa.set(model, Date.now() + PAUSA_SIN_CUPO_MS); }
      if (lastStatus === 503) enPausa.set(model, Date.now() + PAUSA_COLGADO_MS);
      lastDetail = res.detail || "";
      console.error(`[ia] ${model} devolvió ${lastStatus}:`, lastDetail.slice(0, 300));
      // 404 = el alias ya no existe · 429 = cuota agotada de ESE modelo ·
      // 500/503 = sobrecarga puntual. En todos, vale la pena el siguiente.
      // 400/401/403: el problema no es del modelo (key inválida, pedido mal
      // formado) — no tiene sentido seguir probando modelos distintos.
      stopEntirely = ![404, 429, 500, 503].includes(lastStatus);
    }
    i++;
    if (stopEntirely) break;
    // Se acabó la cadena conocida sin éxito: antes de rendirnos, sumar los
    // modelos vigentes REALES descubiertos contra la propia API de Google
    // (una sola consulta por pedido, cacheada entre pedidos).
    if (i >= chain.length && !discoveryTried) {
      discoveryTried = true;
      // Se le da sólo el tiempo que REALMENTE queda del presupuesto total
      // (nunca más de 8s) — si ya no queda margen útil, directamente no se
      // intenta y el bucle corta abajo por "ranOutOfTime" con un error
      // prolijo, en vez de arriesgarse a un fetch sin cortar a tiempo.
      const remainingForDiscovery = deadline - Date.now();
      if (remainingForDiscovery > 2000) {
        const discovered = await discoverModels(apiKey, Math.min(8000, remainingForDiscovery));
        discovered.forEach((m) => { if (!chain.includes(m)) chain.push(m); });
      }
    }
    // Ni Flash ni Flash-Lite: si fue por cupo agotado o porque Google los
    // tiene caídos o colgados, el último escalón es Gemma (ver esGemma).
    if (i >= chain.length && discoveryTried && !gemmaTried && largoDeTexto(body) <= GEMMA_MAX_TEXTO && (sawQuotaExhausted || [0, 500, 503].includes(lastStatus))) {
      gemmaTried = true;
      const quedan = deadline - Date.now();
      if (quedan > 2000) {
        const gemmas = await discoverModels(apiKey, Math.min(8000, quedan), { gemma: true });
        gemmas.forEach((m) => { if (!chain.includes(m)) chain.push(m); });
      }
    }
  }

  const e = new Error(ranOutOfTime ? "Se agotó el tiempo disponible probando modelos" : `Todos los modelos fallaron (último: ${lastStatus})`);
  e.detalle = `${chain.join(", ")}: ${String(lastDetail || "").slice(0, 300)}`;
  e.seAcaboElTiempo = ranOutOfTime;
  if (ranOutOfTime) e.userMessage = "La IA está respondiendo lento ahora mismo. Probá de nuevo en un momento.";
  else if (sawQuotaExhausted) {
    // SIN CUPO PARA TODOS (03/11, el lanzamiento con la cuota gratis): se
    // avisa con su propio código y a qué hora vuelve, así la app no le
    // descuenta la consulta a la persona y le dice cuándo probar. La cuota
    // gratis de Gemini se renueva a la medianoche del Pacífico.
    e.sinCupoGlobal = true;
    e.vuelve = proximaMedianochePacifico();
    e.userMessage = "El Entrenador IA tuvo mucha gente hoy y se quedó sin consultas gratis. Vuelve mañana temprano; todo lo demás de la app anda igual.";
  }
  // Google devuelve 400 (no sólo 401/403) cuando la API key es inválida o
  // le falta habilitar la API de Gemini en el proyecto de Google Cloud —
  // antes esto cliaba directo al mensaje genérico, sin pistas de qué mirar.
  else if (lastStatus === 400 || lastStatus === 401 || lastStatus === 403) e.userMessage = "La clave de la IA no es válida, no tiene permisos, o el pedido está mal formado (revisá GEMINI_API_KEY en Vercel y que la API de Gemini esté habilitada en ese proyecto de Google Cloud).";
  else if (lastStatus === 0) e.userMessage = "No se pudo conectar con la IA (timeout). Probá de nuevo.";
  // Incluye el código real: antes era imposible saber, desde afuera, si el
  // problema era un modelo dado de baja (404), sobrecarga (503) u otra
  // cosa — con el código a la vista alcanza para buscarlo en los logs de
  // la función en Vercel sin tener que instrumentar nada de nuevo.
  else e.userMessage = `La IA no está disponible en este momento (código ${lastStatus}). Probá de nuevo en unos minutos.`;
  throw e;
}

// EL RESPALDO DE GROQ (26/11, pedido: "hay mejores alternativas para el
// chatbot gratis"; "sí, sumalo"; "pero no reemplaza a Gemini, ¿no?": no).
// Gemini sigue primero; sólo cuando no puede contestar (sin cupo gratis,
// caído o colgado) el pedido va a Groq, que tiene su propio cupo gratis, por
// modelo: 8.000 tokens por minuto y 200.000 por día
// (console.groq.com/docs/rate-limits, 23/12/2026). Groq no entrena con lo que
// se le manda. Sin GROQ_API_KEY en Vercel no hace nada. `probarGroq: true` va
// directo a Groq, para ver que ande.
//
// 23/12/2026: donde Gemini gratis no se puede usar (Europa; ver _region.js),
// Groq es la única IA, también para leer fotos (con Qwen, hasta 2 por vez: cada
// una son 2.048 tokens). Al chat se le saca lo que la pregunta no necesita
// (_liviano.js): entero pasaba los 8.000 tokens y Groq lo rechazaba siempre.
// Salió llama-3.3-70b, que Groq apagó el 16/08/2026.
const GROQ_MODELOS = (process.env.GROQ_MODELOS || "openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b")
  .split(",").map((m) => m.trim()).filter(Boolean);
const GROQ_FOTOS = (process.env.GROQ_MODELOS_FOTOS || "qwen/qwen3.8-27b").split(",").map((m) => m.trim()).filter(Boolean);
const GROQ_MAX_FOTOS = 2;
const esSoloTexto = (body) => !(body?.contents || []).some((c) => (c?.parts || []).some((p) => p?.inlineData));
function aMensajesDeGroq(body) {
  const mensajes = [];
  const sistema = (body?.systemInstruction?.parts || []).map((p) => p?.text || "").join("\n").trim();
  if (sistema) mensajes.push({ role: "system", content: sistema });
  (body?.contents || []).forEach((c) => {
    const texto = (c?.parts || []).map((p) => p?.text || "").join("\n").trim();
    const fotos = (c?.parts || []).filter((p) => p?.inlineData).map((p) => ({ type: "image_url", image_url: { url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}` } }));
    if (fotos.length) mensajes.push({ role: "user", content: [...(texto ? [{ type: "text", text: texto }] : []), ...fotos] });
    else if (texto) mensajes.push({ role: c?.role === "model" ? "assistant" : "user", content: texto });
  });
  return mensajes;
}
// Qwen puede razonar en voz alta: se le pide que no y, por las dudas, se saca.
const RAZONAR_GROQ = (model) => (/gpt-oss/.test(model) ? { reasoning_effort: "low" } : /qwen/.test(model) ? { reasoning_effort: "none" } : {});
const sinRazonamiento = (t) => t.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
async function callGroq(cuerpo, tiempoMs) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  const hasta = Date.now() + tiempoMs;
  const body = aligerar(cuerpo);
  const messages = aMensajesDeGroq(body);
  const fotos = (body.contents || []).reduce((n, c) => n + (c?.parts || []).filter((p) => p?.inlineData).length, 0);
  const pedido = messages.reduce((n, m) => n + tokensDe(typeof m.content === "string" ? m.content : m.content.find((x) => x.type === "text")?.text), 0) + fotos * 2048;
  // La respuesta también cuenta en los 8.000 por minuto.
  const respuesta = Math.max(1200, Math.min(4096, TOPE_GROQ - pedido - 300));
  const modelos = fotos ? GROQ_FOTOS : GROQ_MODELOS;
  let ultimo = "", esperaMs = null, muyLargo = false, sinCupo = 0;
  for (let i = 0; i < modelos.length; i++) {
    const model = modelos[i];
    const quedan = hasta - Date.now();
    if (quedan < 5000) break;
    const ctrl = new AbortController();
    // Con otro detrás no se le da todo el tiempo a uno colgado.
    const reloj = setTimeout(() => ctrl.abort(), i < modelos.length - 1 ? Math.min(quedan, 20000) : quedan);
    try {
      const pedir = (extra) => fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({ model, messages, temperature: 0.6, max_completion_tokens: respuesta, ...extra }),
        signal: ctrl.signal,
      });
      let r = await pedir(RAZONAR_GROQ(model));
      let detalle = r.ok ? "" : (await r.text()).slice(0, 300);
      if (r.status === 400 && /reasoning/i.test(detalle)) { r = await pedir({}); detalle = r.ok ? "" : (await r.text()).slice(0, 300); }
      if (r.ok) {
        const d = await r.json();
        const text = sinRazonamiento(d?.choices?.[0]?.message?.content || "");
        if (text) return { candidates: [{ content: { parts: [{ text }] }, finishReason: d.choices[0].finish_reason === "length" ? "MAX_TOKENS" : "STOP" }], modelo: `groq:${model}` };
        ultimo = `${model}: respuesta vacía`;
      } else {
        ultimo = `${model} ${r.status}: ${detalle}`;
        console.error("[ia] groq", ultimo);
        // 401/403: la clave no sirve; no tiene sentido probar otro modelo.
        if (r.status === 401 || r.status === 403) break;
        if (r.status === 413) muyLargo = true;
        if (r.status === 429) {
          sinCupo++;
          const s = Number(r.headers?.get?.("retry-after"));
          if (s > 0) esperaMs = Math.min(esperaMs ?? Infinity, s * 1000);
        }
      }
    } catch (err) {
      ultimo = `${model}: ${String(err?.message || err)}`;
      console.error("[ia] groq", ultimo);
    } finally { clearTimeout(reloj); }
  }
  const e = new Error(`Groq no pudo: ${ultimo}`);
  e.detalle = ultimo;
  // Lo que ve la persona cuando Groq es su única IA (si es el respaldo, manda el
  // aviso de Gemini). Un cupo que vuelve en minutos no es "volvé mañana".
  if (muyLargo) e.userMessage = "Es demasiado para leerlo de una vez. Probá con menos, por ejemplo un día por vez.";
  else if (sinCupo && !(esperaMs > 3 * 60 * 1000)) { e.sinCupoGlobal = true; e.enUnRato = true; e.userMessage = "La IA está con mucha gente. Probá de nuevo en un par de minutos."; }
  else if (sinCupo) { e.sinCupoGlobal = true; e.vuelve = new Date(Date.now() + esperaMs + 60000).toISOString(); e.userMessage = "La IA se quedó sin consultas gratis por ahora. Todo lo demás de la app anda igual."; }
  else e.userMessage = "La IA no está disponible en este momento. Probá de nuevo en unos minutos.";
  throw e;
}
// Gemini primero; si no pudo por cupo, caída o cuelgue, Groq con lo que
// queda de los 60 s de Vercel.
async function callIA(body, { soloRespaldo = false, soloGroq = false, alTexto = null, alReiniciar = null, probar = null, rapida = false } = {}) {
  const inicio = Date.now();
  if (soloGroq) {
    const r = await callGroq(body, 50000);
    if (!r) { const e = new Error("Falta GROQ_API_KEY"); e.userMessage = "La IA no está disponible en tu país por ahora. Todo lo demás de la app anda igual."; throw e; }
    return r;
  }
  try {
    return await callGemini(body, { soloRespaldo, alTexto, alReiniciar, probar, rapida });
  } catch (err) {
    const recuperable = err.sinCupoGlobal || err.seAcaboElTiempo || /fallaron \(último: (0|429|500|503)\)/.test(err.message || "");
    const quedan = 57000 - (Date.now() - inicio);
    if (!recuperable || !process.env.GROQ_API_KEY || !esSoloTexto(body) || quedan < 6000) throw err;
    try {
      if (alReiniciar) alReiniciar();
      return await callGroq(body, quedan);
    } catch (e2) {
      console.error("[ia] tampoco Groq:", e2?.detalle || e2);
      throw err;
    }
  }
}

// Lo único que se puede elegir desde afuera, para medir: uno de los dos modelos
// de siempre y un nivel de razonamiento.
const MODELOS_A_PROBAR = { flash: PRIMARY_MODEL, lite: LITE_MODEL };
const NIVELES = ["minimal", "low", "medium"];
function queProbar(p) {
  if (!p || typeof p !== "object") return null;
  const modelo = Object.hasOwn(MODELOS_A_PROBAR, p.modelo) ? MODELOS_A_PROBAR[p.modelo] : null;
  const pensar = p.pensar === "cero" ? { thinkingBudget: 0 } : NIVELES.includes(p.pensar) ? { thinkingLevel: p.pensar } : null;
  return modelo ? { modelo, pensar } : null;
}

// Vercel: permitir hasta 60s de ejecución (el máximo del plan Hobby).
// Sin esto, el default puede cortar la función antes de que Gemini
// termine una respuesta larga.
export const config = { maxDuration: 60 };

// La próxima medianoche de California (cuando Google renueva la cuota gratis
// de Gemini), como fecha ISO. Sin librerías: se toma la hora de allá con Intl
// y se suma lo que falta para las 24.
function proximaMedianochePacifico(ahora = new Date()) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(ahora).map((x) => [x.type, x.value]));
  const pasados = ((Number(partes.hour) % 24) * 3600 + Number(partes.minute) * 60 + Number(partes.second)) * 1000;
  return new Date(ahora.getTime() + (24 * 3600 * 1000 - pasados) + 60 * 1000).toISOString();
}

export default async function handler(req, res) {
  const deCero = arrancoDeCero, llego = Date.now();
  arrancoDeCero = false;
  if (req.method !== "POST") { res.status(405).json({ error: "Sólo se acepta POST." }); return; }

  if (isRateLimited(getClientIp(req))) {
    res.status(429).json({ error: "Demasiados pedidos. Esperá unos minutos y probá de nuevo." });
    return;
  }

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};

  // QUIÉN PUEDE USARLA (23/12/2026). La edad la calcula el teléfono y acá llega
  // sólo un sí: nunca la fecha. Sin ese sí no se llama a ninguna IA.
  if (body.adulto !== true) {
    res.status(403).json({ error: "Para usar la IA falta confirmar tu edad. Cerrá la app, volvé a abrirla y probá de nuevo.", faltaEdad: true }); return;
  }
  // Y el país decide cuál: donde Gemini gratis no se puede, todo va a Groq,
  // aunque el pedido traiga los parámetros de prueba (ver _region.js).
  const ia = iaDelPais(paisDe(req));
  if (ia === "ninguna") {
    res.status(403).json({ error: "La IA no está disponible en tu país. Todo lo demás de la app anda igual.", sinIA: true }); return;
  }
  const soloGroq = ia === "groq" || body.probarGroq === true;

  try {
    if (body.action === "chat") {
      const { systemPrompt, history } = body;
      if (typeof systemPrompt !== "string" || !Array.isArray(history)) {
        res.status(400).json({ error: "Faltan datos para procesar el pedido." }); return;
      }
      // BUG FIX: 60.000 caracteres (~15.000 tokens) era un límite propio
      // arbitrario, muy por debajo de lo que estos modelos realmente
      // soportan (ventana de contexto de 1M tokens en gemini-1.5/2.0/2.5-
      // flash). Con el análisis de entrenamiento + varias rutinas + el
      // historial de series de un perfil activo, el systemPrompt superaba
      // ese piso con facilidad — y en vez de simplemente tardar más, el
      // pedido se rechazaba de entrada con "El mensaje es demasiado largo",
      // que en el chat se veía como una respuesta rota. 400.000 caracteres
      // (~100.000 tokens) sigue siendo una fracción chica de la ventana real
      // y ya alcanza de sobra para cualquier perfil real; sigue actuando de
      // freno ante un abuso directo del endpoint (alguien mandando un texto
      // gigante a mano, sin pasar por la app).
      if (systemPrompt.length > 400000 || JSON.stringify(history).length > 100000) {
        res.status(400).json({ error: "El mensaje es demasiado largo." }); return;
      }
      // EN VIVO (03/12, reporte: "tarda mucho en responder"): con `enVivo`, la
      // respuesta sale como líneas JSON a medida que Gemini la escribe:
      // {"t":"texto","v":"..."} por cada pedazo, {"t":"borrar"} si un modelo se
      // cayó a mitad y se prueba otro, y al final {"t":"fin",...} con lo mismo
      // que la respuesta de siempre, o {"t":"error",...}. Antes el teléfono
      // esperaba la respuesta entera (en una rutina, 20 a 40 s) sin ver nada.
      const enVivo = body.enVivo === true;
      const escribir = (obj) => { try { res.write(`${JSON.stringify(obj)}
`); } catch { /* el teléfono cortó */ } };
      if (enVivo) {
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders?.();
      }
      let data;
      try {
        data = await callIA({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: history,
        }, {
          soloRespaldo: body.probarRespaldo === true, soloGroq, probar: queProbar(body.probar), rapida: enVivo && body.probar?.cadena !== "vieja",
          ...(enVivo ? { alTexto: (v) => escribir({ t: "texto", v }), alReiniciar: () => escribir({ t: "borrar" }) } : {}),
        });
      } catch (err) {
        if (!enVivo) throw err;
        console.error("Error en /api/ia (en vivo):", err);
        escribir({ t: "error", error: err.userMessage || "Error en el servidor.", ...(err.sinCupoGlobal ? { sinCupoGlobal: true, vuelve: err.vuelve, enUnRato: err.enUnRato } : {}) });
        res.end();
        return;
      }
      const candidate = data?.candidates?.[0];
      const tiempos = { deCero, servidor: Date.now() - llego, ...(data?.tiempos || {}) };
      // Se unen TODAS las partes: Gemini parte las respuestas largas en
      // varios `parts` y leer sólo el primero dejaba la respuesta cortada a
      // mitad de frase, que se veía como "la IA contesta cualquier cosa".
      const text = (candidate?.content?.parts || []).map((p) => p?.text || "").join("");
      // Respuesta vacía con un motivo declarado (filtro de seguridad, tope
      // de tokens, recitación): antes el cliente recibía un texto vacío sin
      // ninguna explicación y mostraba un error genérico o nada.
      if (!text.trim() && candidate?.finishReason && candidate.finishReason !== "STOP") {
        const motivos = {
          SAFETY: "La IA bloqueó su propia respuesta por sus filtros de seguridad. Probá reformular la pregunta.",
          RECITATION: "La IA cortó la respuesta para no reproducir contenido con derechos. Probá pedírselo de otra forma.",
          MAX_TOKENS: "La respuesta se pasó de largo y quedó cortada. Pedile algo más acotado.",
        };
        const error = motivos[candidate.finishReason] || `La IA cortó la respuesta (${candidate.finishReason}).`;
        if (enVivo) { escribir({ t: "error", error }); res.end(); return; }
        res.status(502).json({ error });
        return;
      }
      const chunks = candidate?.groundingMetadata?.groundingChunks || [];
      const seen = new Set();
      const sources = [];
      chunks.forEach((c) => {
        const uri = c?.web?.uri;
        if (!uri || seen.has(uri)) return;
        seen.add(uri);
        sources.push({ uri, title: c.web.title || uri });
      });
      // Se quedó sin lugar a mitad de la respuesta: el teléfono lo dice y, si lo
      // cortado es una propuesta, la pide de nuevo.
      const cortada = candidate?.finishReason === "MAX_TOKENS" ? { cortada: true } : {};
      if (enVivo) { escribir({ t: "fin", text, sources, modelo: data.modelo, tiempos, ...cortada }); res.end(); return; }
      res.status(200).json({ text, sources, modelo: data.modelo, tiempos, ...cortada });
      return;
    }

    if (body.action === "detect") {
      const { text, images } = body;
      const hasText = typeof text === "string" && text.trim().length > 0;
      const safeImages = Array.isArray(images)
        ? images.filter((img) => img && typeof img.data === "string" && typeof img.mimeType === "string").slice(0, 8)
        : [];
      if (!hasText && !safeImages.length) {
        res.status(400).json({ error: "Falta el texto o las fotos de la rutina." }); return;
      }
      // Con Groq como única IA, lo que entra en su cupo por minuto.
      if (ia === "groq" && safeImages.length > GROQ_MAX_FOTOS) {
        res.status(400).json({ error: `En tu país leemos hasta ${GROQ_MAX_FOTOS} fotos por vez. Sacá las que sobran, o pegá el texto de la rutina.` }); return;
      }
      if (ia === "groq" && hasText && text.length > 9000) {
        res.status(400).json({ error: "Es mucho texto para leerlo de una vez. Pegá un día o dos por vez." }); return;
      }
      // 100.000 caracteres (antes 25.000): con varios archivos combinados
      // (varias hojas de Excel, PDFs de varias páginas, varios .txt) el texto
      // junto supera fácil el límite viejo y se cortaba la rutina a la mitad.
      // Los modelos de la cadena aguantan de sobra este tamaño de contexto.
      // BUG FIX (encontrado auditando): el texto del usuario se pega tal
      // cual entre delimitadores """ más abajo — si ese texto trae su
      // propia secuencia """, podría "cerrar" el bloque antes de tiempo y
      // colar instrucciones propias que el modelo interprete como parte
      // del prompt original (impacto bajo: la app igual valida la forma
      // del JSON que devuelve después, pero es una capa de defensa barata).
      const truncated = hasText ? text.substring(0, 100000).replace(/"""/g, "'''") : "";
      const promptLines = [
        safeImages.length
          ? "Analizá la rutina de entrenamiento en las imágenes y/o el texto que te paso a continuación y extraé la rutina COMPLETA."
          : "Analizá el siguiente texto y extraé la rutina de entrenamiento completa.",
        // BUG FIX (pedido: "que se asegure de interpretarlo lo mejor
        // posible"): sin esto, ante una foto borrosa, manuscrita, mal
        // encuadrada o un texto desordenado, el modelo tendía a devolver
        // un array vacío o rechazar la respuesta en vez de arriesgar una
        // interpretación parcial — la app sólo podía mostrar "no pudimos
        // detectar nada" sin ningún punto de partida para corregir.
        "Hacé SIEMPRE tu mejor esfuerzo de interpretación, incluso si la foto está borrosa, mal encuadrada, es una letra manuscrita difícil, o el texto está desordenado o incompleto — nunca devuelvas un array vacío si hay AUNQUE SEA UN ejercicio reconocible. Interpretar de más (con dudas) es mejor que no interpretar nada.",
        "Devolvé ÚNICAMENTE un array JSON válido (sin texto adicional, sin markdown):",
        '[{"label": "Push", "exercises": [{"name": "Press Banca", "setsCount": 4, "repRange": "12", "reps": ["12", "10", "8", "6"]}, {"name": "Press Militar", "setsCount": 3, "repRange": "8-10"}]}]',
        "",
        "Reglas:",
        '- "label": nombre del día/sesión (Push, Pull, Legs, Día 1, Pecho, etc.)',
        '- "name": nombre completo del ejercicio en español. Si es TOTALMENTE ilegible o no se puede determinar de ninguna forma, dejalo como cadena vacía "" en vez de inventar un nombre sin relación con lo que ves — la app se lo va a preguntar directo a la persona.',
        '- "setsCount": cantidad de series (1-8)',
        '- "repRange": rango de reps (ej: "8-10", "6-8", "5", "20")',
        '- "3x8-10" o "3 series 8-10 reps" → setsCount=3, repRange="8-10"; "4 series de 10" → setsCount=4, repRange="10"',
        '- Si cada serie tiene sus repeticiones (una pirámide: "4x12/10/8/6", "12-10-8-6", "12, 10, 8"), agregá "reps" con una por serie (["12", "10", "8", "6"]), setsCount igual a cuántas son y repRange igual a la primera. Un rango normal ("8-10", dos números) no es una pirámide.',
        '- Si la hoja repite los mismos días para varias semanas (Semana 1, Semana 2…), devolvé cada día una sola vez, con las series y reps de la primera semana.',
        '- En una foto escrita a mano o en una pizarra, mirá bien los números: la "x" entre dos números separa las series de las repeticiones.',
        "- Incluí TODOS los ejercicios que puedas identificar, no omitas ninguno",
        '- Cardio (cinta, bici, elíptica): repRange = minutos (ej: "30")',
        // Antes se le pedía "completalo vos" con un valor típico cuando
        // faltaba esto — la app nunca se enteraba de que era un valor
        // inventado y no había forma de que la persona lo revisara. Ahora
        // se omite el campo directamente: el cliente detecta el hueco y
        // pregunta, en vez de guardar un número adivinado en silencio.
        '- Si a un ejercicio le falta CLARAMENTE la cantidad de series y/o el rango de reps (no está escrito, no se lee, y no podés inferirlo con confianza del contexto — ej. mismo tipo de ejercicio con el mismo esquema en otro día), OMITÍ por completo esa clave ("setsCount" y/o "repRange") del objeto en vez de inventar un número. No adivines "por las dudas": omitir es preferible a un dato falso.',
      ];
      if (safeImages.length > 1 || (safeImages.length && hasText)) {
        promptLines.push('- Puede que te pasen varias imágenes o fragmentos de texto por separado (por ejemplo, una foto por día de la rutina) — son partes de LA MISMA rutina: combiná todo en un solo array de días, no los proceses como rutinas independientes.');
      }
      if (hasText) { promptLines.push("", "Texto:", '"""', truncated, '"""'); }
      const parts = [{ text: promptLines.join("\n") }];
      safeImages.forEach((img) => { parts.push({ inlineData: { mimeType: img.mimeType, data: img.data } }); });
      const data = await callIA({ contents: [{ parts }] }, { soloRespaldo: body.probarRespaldo === true, soloGroq: ia === "groq" || (soloGroq && safeImages.length <= GROQ_MAX_FOTOS) });
      // Ídem: las rutinas largas vienen en varias partes (ver arriba).
      const rawText = (data?.candidates?.[0]?.content?.parts || []).map((p) => p?.text || "").join("");
      res.status(200).json({ text: rawText, modelo: data.modelo });
      return;
    }

    res.status(400).json({ error: "Acción no reconocida." });
  } catch (err) {
    console.error("Error en /api/ia:", err);
    if (err.sinCupoGlobal) { res.status(503).json({ error: err.userMessage, sinCupoGlobal: true, vuelve: err.vuelve, enUnRato: err.enUnRato }); return; }
    res.status(500).json({ error: err.userMessage || "Error en el servidor.", ...(body?.probarRespaldo === true || body?.probarGroq === true ? { detalle: err.detalle } : {}) });
  }
}
