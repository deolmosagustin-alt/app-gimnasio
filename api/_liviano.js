// EL PEDIDO DE KETTLE, LIVIANO PARA GROQ (23/12/2026). Groq gratis acepta 8.000
// tokens por minuto y por modelo, contando la pregunta y la respuesta. Medido ese
// día contra producción: el pedido de siempre (22 KB, unos 8.200 tokens) se
// rechazaba entero ("413 Request too large"), así que Groq no servía ni para
// Europa ni de respaldo. Acá se le saca lo que esa pregunta no necesita: las
// acciones de otros temas y el detalle de los ejercicios que no nombra. Los
// números que quedan son los mismos, nunca se redondea ni se resume una cifra.

// Medido: las instrucciones rinden unos 3,3 caracteres por token y los datos 2,2.
export const tokensDe = (texto) => Math.ceil(String(texto || "").length / 3.1);
const tokensDeDatos = (texto) => Math.ceil(String(texto || "").length / 2.2);
export const TOPE_GROQ = 8000;
const TOPE_PEDIDO = 5600; // deja lugar para una rutina entera de respuesta

const llano = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// De qué habla el mensaje → qué acciones le sirven.
const TEMAS = [
  [/arma|crea|nueva rutina|rutina con esto/, ["crear_rutina"]],
  [/rutina|ejercicio|agreg|sum[ae]|quit|sac[ao]|cambi|pas[ae]|mov[ei]|muev|reemplaz|sustitu|superserie|dia |dias|orden|borr|elimin|duplic|renombr|activ/, ["activar_rutina", "gestionar_rutina", "editar_rutina_activa", "editar_dia", "sumar_hoy", "cambiar_dia_semana"]],
  [/confund|equivoc|corrig|correg|mal anotad|anot[eo] mal|esta mal|estaba mal|eran|era |no \d|borr|elimin|record|sesion|dur[oó]/, ["corregir_serie", "borrar_serie", "mover_serie", "corregir_record", "corregir_sesion"]],
  [/anot|registr|hice|olvid|carg/, ["registrar_marca", "corregir_serie"]],
  [/plan|ciclo|progres|metas?\b|semana que viene/, ["planificar_progresion", "planificar_semana", "gestionar_plan", "En la semana"]],
  [/calent|movilidad/, ["generar_calentamiento"]],
  [/empez|inici|termin|finaliz|restable|reinici/, ["iniciar_sesion", "restablecer_dia"]],
  [/descarga|cansad|fatig|agotad/, ["descarga_esta_semana"]],
  [/marc[ao].*semana|examen|viaj|vacacion/, ["marcar_semana"]],
  [/salto|sube de a|cada lado|unilateral|mancuerna|nota/, ["ajustar_ejercicio"]],
  [/suplement|creatina|proteina|cafeina|tom[eoa]/, ["suplemento"]],
  [/perfil|cumple|altura|mido|peso ahora|pes[eo]\b/, ["editar_perfil"]],
  [/medida|cintura|pecho mide|brazo mide|cm\b|pesaje|pes[eo]\b/, ["agregar_medida"]],
  [/ajust|configur|pone[lr]?|pon[eé]|prend|apag|activ|desactiv|modo|letra|libras|kilos|recordator|aviso|sonido|descanso|tema/, ["config"]],
  [/mostr|llev[ae]|abri|donde/, ["navegar"]],
];

function reglasPara(reglas, texto) {
  const quiere = new Set(["corregir_serie", "registrar_marca"]);
  let alguno = false;
  for (const [re, acciones] of TEMAS) if (re.test(texto)) { alguno = true; acciones.forEach((a) => quiere.add(a)); }
  const lineas = reglas.split("\n");
  return lineas.filter((l) => {
    const m = l.match(/^- ([a-z_]+): /) || l.match(/^- (En la semana)/);
    // Sólo las de la lista de acciones: las demás viñetas empiezan con mayúscula o comillas.
    if (!m) return true;
    return alguno ? quiere.has(m[1]) : false;
  }).join("\n");
}

// Un ejercicio que no se nombró, en un renglón: la última vez, la mejor y cómo viene.
const enUnRenglon = (e) => `${e.n}: ${[e.ult?.[0], e.mejor && `mejor ${e.mejor}`, e.tendencia, e.semanasSinRecord >= 3 && `${e.semanasSinRecord} semanas sin récord`, e.diasSinHacerlo > 14 && `hace ${e.diasSinHacerlo} días`].filter(Boolean).join("; ")}`;

function datosPara(datos, texto) {
  const d = { ...datos };
  const nombra = (n) => {
    const palabras = llano(n).split(/[^a-z0-9]+/).filter((p) => p.length > 3 && !/^(maquina|barra|mancuernas?|polea|agarre)$/.test(p));
    return palabras.some((p) => texto.includes(p));
  };
  if (d.analisis?.ejercicios) {
    const { ejercicios, musculos, ...resto } = d.analisis;
    const enteros = ejercicios.filter((e) => nombra(e.n)).slice(0, 4);
    d.analisis = {
      ...resto,
      ...(enteros.length ? { ejercicios: enteros } : {}),
      otrosEjercicios: ejercicios.filter((e) => !enteros.includes(e)).map(enUnRenglon),
      ...(musculos && /volumen|series|musculo|semana|vengo|cambi/.test(texto) ? { musculos } : {}),
    };
  }
  if (!/ajust|config|descanso|ciclo|descarga|aviso|modo|salto|libras|kilos/.test(texto)) delete d.ajustes;
  if (!/rutina/.test(texto)) delete d.otrasRutinas;
  if (d.resumenExtra) {
    const x = { ...d.resumenExtra };
    if (!/peso|medida|cintura|grasa|pecho|brazo|pierna|baj|vengo/.test(texto)) delete x.medidas;
    if (!/rango|nivel|debil|fuerte/.test(texto)) delete x.rangoPorMusculo;
    d.resumenExtra = x;
  }
  return d;
}

// Qué sacar, en orden, si todavía no entra.
const RECORTES = [
  (d) => { delete d.resumenExtra; },
  (d) => { delete d.analisis?.musculos; delete d.otrasRutinas; },
  (d) => { if (d.analisis?.otrosEjercicios) d.analisis.otrosEjercicios = d.analisis.otrosEjercicios.slice(0, 6); },
  (d) => { if (d.rutina?.dias) d.rutina = { nombre: d.rutina.nombre, dias: d.rutina.dias.map((x) => ({ dia: x.dia, ejercicios: (x.ejercicios || []).map((e) => `${e.nombre} ${e.series || ""}`.trim()) })) }; },
  (d) => { delete d.analisis?.otrosEjercicios; delete d.ajustes; },
  (d) => { delete d.analisis; },
  (d) => { delete d.rutina; delete d.planVsHecho; },
];

const textoDe = (c) => (c?.parts || []).map((p) => p?.text || "").join("\n");

// La charla: los últimos cuatro mensajes, y los de antes del último, cortos.
function charlaCorta(contents) {
  let ultimos = (contents || []).slice(-4);
  while (ultimos.length > 1 && ultimos[0].role === "model") ultimos = ultimos.slice(1);
  return ultimos.map((c, i) => (c.parts || []).some((p) => p.inlineData) ? c
    : { ...c, parts: [{ text: textoDe(c).slice(0, i === ultimos.length - 1 ? 5000 : 900) }] });
}

// Devuelve el mismo pedido, o uno que entra. Lo que no es el chat de Kettle (no
// trae "Datos: {…}") va como vino.
export function aligerar(body, tope = TOPE_PEDIDO) {
  const sistema = (body?.systemInstruction?.parts || []).map((p) => p?.text || "").join("\n");
  const corte = sistema.lastIndexOf("\nDatos: {");
  if (corte < 0) return body;
  let datos;
  try { datos = JSON.parse(sistema.slice(corte + 8)); } catch { return body; }
  const contents = charlaCorta(body.contents);
  // Lo que escribió la persona, sin los datos que le agrega la app.
  const texto = llano(contents.filter((c) => c.role !== "model").map((c) => textoDe(c).replace(/\n\n\(Datos? de la app[\s\S]*$/, "")).join(" . "));
  const reglas = reglasPara(sistema.slice(0, corte), texto);
  const d = datosPara(structuredClone(datos), texto);
  const charla = contents.reduce((n, c) => n + tokensDe(textoDe(c)), 0);
  const recordar = "RECORDÁ: hablale de vos (\"subí\", \"mantené\"), corto. Un cambio todavía no está hecho: lo confirma con el botón.";
  const total = () => tokensDe(reglas) + 40 + tokensDeDatos(JSON.stringify(d)) + charla;
  for (const recorte of RECORTES) { if (total() <= tope) break; recorte(d); }
  return { ...body, contents, systemInstruction: { parts: [{ text: `${reglas}\n${recordar}\nDatos: ${JSON.stringify(d)}` }] } };
}
