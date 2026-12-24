// TODAS LAS FUNCIONES DE LA APP (22/12, pedido: "que te explique al detalle
// todas y cada una de las funciones para que no te pierdas nada"). Las lee la
// guía completa del "?". Cada una:
//   n: el nombre · c: completa "¿Cómo hago para…?" · d: el detalle
//   p: otras palabras con las que alguien la buscaría
//   sel: la pieza que ilumina "Mostrámelo" (con "css>>texto" busca por texto)
//   toca: lo que hay que abrir antes, en orden
//   cuando: por qué puede no haber nada que mostrar
//   prende: la función que lo prende, si viene apagado: ahí te lleva
// Si cambia una pieza o un texto de la app, revisá su renglón.
const EJ = ".ejercicio:not(.completo) > .ejercicio-cabecera";
const AB = ".ejercicio.abierto ";
const SEC = (k) => `[data-seccion="${k}"]`;
const SOC = (n) => `[aria-label="Secciones de Social"] button:nth-child(${n})`;
const ENTRENA = 'section[aria-label="Tu entrenamiento"] button>>';
const LAAPP = 'section[aria-label="La app"] button>>';
const EN_SESION = "Aparece mientras entrenás.";

export const GRUPOS = [
  { k: "rutina", n: "Rutina" }, { k: "progreso", n: "Progreso" }, { k: "social", n: "Social" },
  { k: "rutinas", n: "Rutinas" }, { k: "entrenador_ia", n: "Kettle" }, { k: "perfil", n: "Perfil" },
];

const F = (tab, id, n, c, d, p, sel, extra = {}) => ({ tab, id, n, c, d, p, sel, ...extra });
export const FUNCIONES = [
  F("rutina", "dia", "Elegir el día", "entrenar otro día de la rutina", "Arriba están los días de tu rutina. Viene elegido el que toca hoy; tocá otro y la pantalla pasa a ese día.", "cambiar dia push pull piernas", ".selector-dias"),
  F("rutina", "barra", "La barra del día", "ver cuánto me falta para terminar", "Cada serie que guardás suma un disco. Con la barra completa, terminaste el día.", "discos avance falta series progreso", ".dia-hero .barra-cargada"),
  F("rutina", "iniciar", "Iniciar la sesión", "empezar a entrenar", "Tocá Iniciar sesión al llegar. Queda tu hora de entrada y las series cuentan para tu semana, tu racha y el ticket.", "arrancar comenzar entrenamiento molinete", '[data-recorrido="iniciar"]', { cuando: "Ya tenés la sesión en marcha." }),
  F("rutina", "serie", "Anotar una serie", "anotar una serie", "Abrí el ejercicio: las reps y los kilos ya vienen escritos con lo que toca hoy. Ajustalos con − y +, o tocá el número para escribirlo, y guardá con el ✓.", "registrar cargar repeticiones peso kilos guardar", AB + ".foco-visor", { toca: EJ }),
  F("rutina", "corregir", "Corregir una serie", "corregir una serie que anoté mal", "Tocá el renglón de la serie ya hecha: se vuelve a abrir con lo que anotaste. Cambiá lo que haga falta y guardá otra vez. Si es de otro día, o la querés borrar, pedíselo a Kettle.", "borrar serie editar error equivoque cambiar", AB + ".serie-linea", { toca: EJ }),
  F("rutina", "marcas", "La vez pasada y tu récord", "ver lo que levanté la vez pasada", "Arriba de cada serie está lo de la última vez; tocalo y ves tu récord. Si el récord está mal, mantenelo apretado y lo corregís.", "ultima vez record marca copa reloj pr", AB + ".foco-refs", { toca: EJ, cuando: "Sale desde la segunda vez que hacés el ejercicio." }),
  F("rutina", "salto", "De a cuánto sube el peso", "cambiar de a cuánto sube el peso", "Entre el − y el + del peso está el salto de esa máquina, por ejemplo «de a 2,5». Tocalo y elegí otro, en kilos o en libras. También lo usan la progresión, el plan y la descarga.", "disco salto maquina incremento 2,5 5 7 libras", AB + ".foco-salto", { toca: EJ }),
  F("rutina", "unidad", "Kilos o libras", "pasar de kilos a libras", "Debajo del peso, tocá «kg»: toda la app pasa a libras, y al revés. También está en Perfil, en Apariencia.", "kg lb lbs unidad medida peso", AB + '.foco-campo-rotulo[aria-label^="Pasar a"]', { toca: EJ }),
  F("rutina", "lado", "Cada lado por separado", "anotar cada lado por separado", "Tocá «A un lado» al pie del ejercicio. El primer ✓ da vuelta el visor al otro lado y el segundo guarda los dos. La próxima, el que hizo menos suma una y el otro repite; el peso sube cuando los dos llegan al tope. Podés sumarle un descanso entre lados.", "unilateral izquierda derecha brazo pierna mancuerna bulgara", AB + ".fichas-ej", { toca: EJ }),
  F("rutina", "rm", "El peso por porcentaje", "cargar un porcentaje de mi 1RM", "En la ficha 1RM hay seis botones, del 60 al 90 %, con el peso que corresponde a cada uno. Tocá uno y queda escrito en la serie.", "1rm maximo porcentaje fuerza", AB + ".fichas-ej .ficha-ej>>1RM", { toca: EJ, cuando: "Está apagado. Se prende en Perfil, en Qué ves al registrar.", prende: "queves" }),
  F("rutina", "rpe", "Cuánto te costó", "anotar cuánto me costó la serie", "En la ficha Esfuerzo elegís del 1 al 10 qué tan cerca del fallo llegaste. Si anotás 9,5 o más, la próxima vez la serie se repite en vez de subir.", "rpe rir esfuerzo fallo", AB + ".fichas-ej .ficha-ej>>Esfuerzo", { toca: EJ, cuando: "Está apagado. Se prende en Perfil, en Qué ves al registrar.", prende: "queves" }),
  F("rutina", "nota", "Notas", "dejar una nota en una serie", "En la ficha Nota escribís lo que quieras recordar: el agarre, el banco, una molestia. Queda guardada con la serie.", "comentario apunte escribir", AB + ".fichas-ej .ficha-ej>>Nota", { toca: EJ, cuando: "Está apagado. Se prende en Perfil, en Qué ves al registrar.", prende: "queves" }),
  F("rutina", "tecnica", "Ver la técnica", "ver cómo se hace un ejercicio", "Técnica, al pie del ejercicio, busca videos de cómo se hace.", "video tecnica forma ejecucion youtube", AB + ".fichas-ej .ficha-ej>>Técnica", { toca: EJ, cuando: "Los ejercicios que agregás vos no la tienen." }),
  F("rutina", "aprox", "Aproximaciones", "saber con cuánto entrar en calor", "Antes de la primera serie, Aproximaciones te dice con qué pesos subir hasta el de hoy.", "calentar entrada calor series previas warmup", AB + ".aproximaciones-abrir", { toca: EJ, cuando: "Sale en los ejercicios con peso. Se prende en Perfil, en Qué ves al registrar.", prende: "queves" }),
  F("rutina", "calentamiento", "Calentamiento general", "calentar antes de empezar", "Arriba de los ejercicios hay una lista corta de movilidad para no arrancar en frío.", "movilidad estirar entrada en calor", ".dia-seccion button>>Calentamiento", { cuando: "Está apagado. Se prende en Perfil, en Qué ves al registrar.", prende: "queves" }),
  F("rutina", "cardio", "Cardio", "anotar minutos de cardio", "En la cinta o la bici anotás minutos en vez de reps y kilos. Vienen escritos los de la vez pasada o los de tu plan.", "correr cinta bici minutos caminar", null, { cuando: "Sale en los ejercicios de cardio de tu rutina." }),
  F("rutina", "campana", "La campana del récord", "saber si hice un récord", "Si superás lo mejor que habías hecho en esa serie, suena la campana. Los récords quedan en el ticket y en tu historial.", "record pr campana sonido", AB + ".foco-visor", { toca: EJ }),
  F("rutina", "progresion", "Cuándo subir el peso", "saber cuándo subir el peso", "La app te lleva como un entrenador: una rep más por vez y, al llegar al tope del rango, un salto de peso con las reps de vuelta abajo. Al lado del rango dice qué cambia hoy. Si pasaron tres semanas o más, «volvés»: un 10 % menos.", "progresion sobrecarga avanzar aumentar subir", AB + ".foco-visor", { toca: EJ }),
  F("rutina", "descanso", "El reloj del descanso", "usar el reloj del descanso", "Arranca solo al guardar una serie y corre abajo, siempre en el mismo lugar. Lo pausás, lo reiniciás y, si tocás el reloj, se ve grande para sumarle o restarle 15 segundos.", "timer cronometro descansar pausa tiempo", null, { cuando: "Arranca cuando guardás una serie." }),
  F("rutina", "finalizar", "Terminar y ver el ticket", "terminar el entrenamiento", "Tocá Finalizar, abajo. Sale el ticket con tus horarios, lo que levantaste, los récords y lo que quedó sin hacer. Lo podés compartir.", "finalizar cerrar ticket resumen sesion compartir", null, { cuando: EN_SESION }),
  F("rutina", "extra", "Un ejercicio sólo por hoy", "sumar un ejercicio sólo por hoy", "Al final de la lista, «Sumar un ejercicio sólo hoy» lo agrega a esta sesión sin tocar tu rutina. Mañana ya no está.", "agregar temporal extra otro ejercicio", ".extra-de-hoy"),
  F("rutina", "resetear", "Empezar el día de nuevo", "borrar lo que anoté hoy", "La flecha en círculo, arriba a la derecha del día, borra lo que anotaste en esa sesión para empezarla de cero.", "resetear reiniciar borrar deshacer", ".dia-reset"),
  F("rutina", "sello", "La semana de descarga", "hacer la semana de descarga", "Cada tantas semanas hacés la mitad de las series, con menos reps y casi el mismo peso, para recuperarte. Tocá el sello para hacerla ya o para saltearla y empezar el próximo ciclo: antes te pregunta.", "descarga deload liviana saltear recuperar sello", ".sello-semana", { cuando: "Está apagado. Se prende en Perfil, en Tu ciclo.", prende: "ajusteciclo" }),
  F("rutina", "adaptacion", "La vuelta de la descarga", "volver después de la descarga", "La primera semana hacés tres cuartos de las series, con tus pesos de siempre y sin sumar. Se apaga en Perfil, en Tu ciclo.", "adaptacion volver rampa", null, { cuando: "Sale la semana siguiente a una descarga." }),
  F("rutina", "plan", "Tu plan", "planificar cuánto levantar cada semana", "Al final de Rutina está la hoja del plan. Con Planificar ponés la meta de cada semana del ciclo, a mano o con la IA. Si no llegás a una meta, la repetís; si faltaste, no se saltea.", "metas progresion planificar ia semanas ciclo pausar", 'section[aria-label="Tu plan"]'),

  F("progreso", "ciclo", "Tu ciclo", "ver en qué semana del ciclo estoy", "Un cajón por semana, cada uno más alto. El de color entero es el de esta semana y el rayado es la descarga. Arriba de cada uno, las veces que fuiste.", "cajones semana mesociclo", ".cajones-pizarra"),
  F("progreso", "marcasciclo", "Lo que mejoraste en el ciclo", "ver cuánto mejoré en el ciclo", "«Mis marcas del ciclo» abre un abanico: cada línea es un ejercicio y termina en cuánto cambió contra antes de empezar.", "resumen abanico comparar mejora", ".escalera-enlace>>marcas"),
  F("progreso", "midescarga", "Ver la descarga antes", "ver cómo va a ser mi descarga", "«Mi descarga» muestra tu semana liviana con los pesos ya calculados. Si la necesitás ahora, desde ahí la adelantás.", "deload adelantar vista previa", ".escalera-enlace>>descarga", { cuando: "Está apagado. Se prende en Perfil, en Tu ciclo.", prende: "ajusteciclo" }),
  F("progreso", "rango", "Tu rango por músculo", "saber qué nivel tengo en cada músculo", "El muñeco pinta cada músculo con su rango, de Bronce a Maestro, según tus marcas. Tocá uno para ver tu mejor serie y cuánto falta para el siguiente.", "nivel bronce plata oro diamante maestro muñeco cuerpo", ".figura-cuerpo", { toca: SEC("rank") }),
  F("progreso", "contexto", "El rango según tu cuerpo", "que el rango tenga en cuenta mi peso y mi edad", "Con «Según tu contexto», el rango se ajusta a tu peso, tu sexo y tu edad en vez de usar sólo los kilos.", "edad peso sexo relativo general", '[aria-label="Cómo se calcula tu rango"]', { toca: SEC("rank") }),
  F("progreso", "analisis", "Tu punto débil", "saber qué músculo tengo más flojo", "Análisis compara tus músculos y te dice cuáles van más atrás.", "debil atrasado comparar analisis desbalance", "button>>Análisis", { toca: SEC("rank") }),
  F("progreso", "escala", "Qué significa cada rango", "saber qué significa cada rango", "Escala de rangos los muestra todos en orden, con lo que pide cada uno.", "escala niveles tabla", "button>>Escala de rangos", { toca: SEC("rank") }),
  F("progreso", "compartirrango", "Compartir tus rangos", "compartir mis rangos", "El botón de compartir arma una imagen con tu muñeco y tu rango general, lista para una historia.", "imagen instagram historia publicar", '[aria-label="Compartir tus rangos"]', { toca: SEC("rank") }),
  F("progreso", "historial", "Tu historial", "ver qué días entrené", "El calendario pinta cada día que fuiste con el color de lo que hiciste. Tocá un día y abrís su hoja, con cada serie y el ticket.", "calendario dias asistencia cuaderno ticket", ".mes", { toca: SEC("historial") }),
  F("progreso", "compartirhist", "Compartir tu historial", "compartir una semana o un mes de entrenamiento", "Crear imagen arma una placa del día, la semana, el mes o el año con tus números.", "imagen publicar historia mes año", "button>>Crear imagen", { toca: SEC("historial") }),
  F("progreso", "evolucion", "La evolución de un ejercicio", "ver si estoy mejorando en un ejercicio", "Elegí el ejercicio y tocá un punto de la gráfica: arriba leés qué hiciste ese día. El punto dorado es tu récord. Tocando el nombre de la medida cambiás entre 1RM, peso y volumen.", "grafica progreso curva volumen 1rm", ".ev-escena", { toca: SEC("chart"), cuando: "Sale cuando ese ejercicio tiene series guardadas." }),
  F("progreso", "semana", "Marcar una semana", "marcar una semana distinta en la gráfica", "Si una semana fue rara, un viaje o parciales, tocá un punto de esa semana y después «Marcar». Así, más adelante, entendés la caída.", "viaje banda motivo etiqueta", ".ev-escena", { toca: SEC("chart"), cuando: "Sale cuando el ejercicio tiene una gráfica." }),
  F("progreso", "chequeo", "El chequeo de medidas", "anotar mi peso y mis medidas", "Cada 4 semanas: peso, cintura y una foto. El anillo dice cuántos días faltan y abajo se compara con el chequeo anterior. También hay pecho, brazo y pierna.", "medidas cintura cuerpo balanza corporal foto", ".chequeo-cabeza", { toca: SEC("medidas") }),
  F("progreso", "foto", "Fotos de progreso", "guardar una foto de mi progreso", "En Medidas, «Foto de frente» la guarda sólo en tu teléfono. En Todos los chequeos las ves y las borrás.", "foto antes despues cuerpo", ".chequeo-paso>>Foto", { toca: SEC("medidas") }),
  F("progreso", "borrardia", "Borrar un día", "borrar un día del historial", "«Borrar un día», al pie de Progreso, te lleva al historial para elegir cuál.", "eliminar sesion borrar", "button>>Borrar un día"),

  F("progreso", "resetotal", "Borrar todo el entrenamiento", "empezar de cero", "«Resetear todo», al pie de Progreso, borra tus marcas y te pide confirmar. No se puede deshacer.", "resetear eliminar todo cero", "button>>Resetear todo"),

  F("social", "casillero", "Tu casillero", "ver cómo me ven mis amigos", "La puerta de arriba es tu casillero, con tu rango y tus aplausos. Tocala y se abre como la ven ellos.", "perfil locker calcomanias", ".casillero-chico"),
  F("social", "qr", "Tu código QR", "mostrar mi código para que me agreguen", "El botón del código, en tu casillero, muestra tu QR. Tu amigo lo lee con la cámara del teléfono y te suma.", "qr agregar codigo camara", '[aria-label="Mostrar mi código QR"]'),
  F("social", "carrera", "La semana del grupo", "ver quién fue más veces esta semana", "Cada uno en su carril: una línea por sesión. Tocá a un amigo para ver su perfil.", "carrera competencia trineo cesped", ".carrera"),
  F("social", "aplaudir", "Aplaudir a un amigo", "felicitar a un amigo", "En Actividad está la planilla de quién entrenó hoy y ayer. El aplauso está al lado de cada nombre.", "aplauso felicitar planilla asistencia", ".planilla-aplauso", { toca: SOC(1), cuando: "Sale cuando un amigo entrenó hoy o ayer." }),
  F("social", "amigos", "Sumar amigos", "agregar a un amigo", "En Amigos buscalo por su nombre, mandale tu link por WhatsApp o escaneá su código.", "buscar invitar whatsapp agregar", 'section[aria-label="Sumar amigos"]', { toca: SOC(2) }),
  F("social", "ranking", "El ranking", "compararme con mis amigos", "Ordená al grupo por rango, por racha o por récords. En Récords, la pizarra dice quién tiene la mejor marca de cada ejercicio.", "podio racha records tabla pizarra", '[aria-label="Cómo ordenar el ranking"]', { toca: SOC(3) }),
  F("social", "mano", "Mano a mano", "medirme contra un amigo", "En Ranking tocá a un amigo: se comparan músculo por músculo y te dice cuánto te falta para pasarlo.", "versus duelo comparar", ".podio-lugar:not(.yo), .ranking-fila", { toca: SOC(3), cuando: "Sale cuando tenés amigos." }),
  F("social", "reto", "Retar a un amigo", "retar a un amigo", "Desde la pizarra de récords o el mano a mano, retalo a superar tu mejor serie esta semana. Le llega en sus avisos.", "desafio reto apuesta", '[aria-label="Cómo ordenar el ranking"]', { toca: SOC(3) }),
  F("social", "privacidad", "Qué ven tus amigos", "elegir qué ven mis amigos", "Adentro de tu casillero, en Privacidad, apagás por separado cuándo entrenás, tus marcas, tus medidas y tu rutina, o ponés el perfil en privado. Lo oculto no se sube.", "privado ocultar esconder medidas marcas", ".privacidad-fila", { toca: ".casillero-chico .casillero-cuerpo", cuando: "Sale con tu cuenta de Google vinculada." }),
  F("social", "bloquear", "Reportar o bloquear", "bloquear a alguien que me molesta", "Tocá los tres puntos al lado de su nombre o en su perfil. No se entera. Lo deshacés en Privacidad.", "denunciar reportar bloquear molesta acoso spam desbloquear", ".persona-mas", { toca: SOC(2), cuando: "Sale en un perfil, una búsqueda o una solicitud." }),
  F("social", "entrenador", "Entrenador y alumno", "vincularme con mi entrenador", "En Entrenador elegís si sos el profe o el alumno y buscás al otro. El profe ve tu progreso y te manda rutinas, que aceptás o no.", "profe coach alumno personal", '[aria-label="Secciones de Social"] button:nth-child(4)', {}),

  F("rutinas", "pesas", "Tu semana en las pesas", "ver qué toca cada día de la semana", "Cada pesa lleva grabado lo que toca ese día y la de hoy está levantada. Tocá una y vas a entrenar ese día.", "rack kettlebell semana estante", ".rack-kb"),
  F("rutinas", "balance", "El balance de la rutina", "saber si mi rutina está equilibrada", "Balance compara el empuje con la tracción y cuenta las series por semana de cada músculo. La raya marca 10, una buena referencia para crecer.", "series por musculo empuje traccion volumen", ".rack-acciones button>>Balance"),
  F("rutinas", "cronograma", "El cronograma", "cambiar qué día entreno cada cosa", "En Cronograma ponés qué toca cada día de la semana, y cuáles descansás.", "dias semana calendario mover descanso", ".rack-acciones button>>Cronograma"),
  F("rutinas", "compartirrutina", "Compartir tu rutina", "pasarle mi rutina a alguien", "Manda un link que la suma con un toque, o la hoja como imagen.", "enviar link hoja imagen", '[aria-label="Compartir rutina activa"]'),
  F("rutinas", "crear", "Crear una rutina", "crear mi propia rutina", "A mano, día por día, o con la IA. En cada ejercicio elegís series, rango, superseries, el salto del peso y si va cada lado por separado.", "armar nueva editar superserie personalizada", ".accion-rutina>>Crear"),
  F("rutinas", "importar", "Importar una rutina", "pasar la hoja de mi profe a la app", "Sacale una foto a la hoja, o subí un PDF, un Excel, un Word o el texto. Antes de guardarla ves cómo quedó y la corregís.", "foto pdf excel word papel hoja profe", ".accion-rutina>>Importar"),
  F("rutinas", "listas", "Rutinas listas", "elegir una rutina ya armada", "Push/Pull/Legs, torso y pierna, cuerpo completo y más. Tocá una hoja para verla entera antes de activarla.", "preestablecidas ppl upper lower arnold bro split", ".corcho"),
  F("rutinas", "creadas", "Cambiar de rutina", "cambiar o editar una rutina que ya tengo", "Tus rutinas creadas están en una lista: Activar la pone en uso y en Más la editás, la compartís o la eliminás. Las marcas no se pierden al cambiar.", "activar editar eliminar otra rutina", ".rutinas-creadas", { cuando: "Sale cuando creás o importás una." }),

  F("entrenador_ia", "pedidos", "Los pedidos de Kettle", "saber qué puedo pedirle a Kettle", "Los cuatro más usados están en la pizarra; en Más pedidos, el resto. También podés escribirle como te salga.", "ia chat preguntar entrenador", ".pizarra-ia .ia-tarjetas", { cuando: "Está al empezar una charla nueva." }),
  F("entrenador_ia", "iarutina", "Que Kettle arme la rutina", "que Kettle me arme una rutina", "Tocá Armar una rutina: seis preguntas cortas y te la muestra. No cambia nada hasta que la confirmás.", "ia crear encuesta generar", ".ia-tarjeta>>Armar", { cuando: "Está al empezar una charla nueva." }),
  F("entrenador_ia", "iacambios", "Que Kettle cambie algo", "pedirle a Kettle que cambie algo de la app", "Puede corregir o borrar una marca de cualquier día, cambiar tu rutina, armar tu plan o prender un ajuste. Te muestra el antes y el después, lo confirmás y lo podés deshacer.", "acciones editar ajustar receta confirmar", '[data-recorrido="escribir"]'),
  F("entrenador_ia", "voz", "Hablarle", "hablarle en vez de escribir", "Tocá el micrófono y dictá. Lo que decís se escribe solo y lo podés corregir antes de mandarlo.", "microfono dictar voz audio", '[aria-label="Hablar"]'),
  F("entrenador_ia", "charlas", "Charlas anteriores", "encontrar una charla anterior", "El globo a la izquierda de la barra de escribir guarda tus charlas: volvé a una, ponele nombre o borrala.", "conversaciones historial mensajes", '[aria-label="Tus conversaciones"]'),

  F("entrenador_ia", "reportar", "Avisar de una respuesta mala", "avisar que Kettle se equivocó", "La banderita, debajo de cada respuesta, nos la manda para revisarla.", "reportar error bandera denunciar", null, { cuando: "Está debajo de cada respuesta." }),

  F("perfil", "datos", "Tus datos", "cambiar mi nombre, mi peso o mi cumpleaños", "En Editar tus datos están el nombre, el sexo, el cumpleaños, la altura y el peso. Se usan para el rango según tu contexto.", "nombre edad altura sexo editar", "button>>Editar tus datos"),
  F("perfil", "carnet", "La foto del carnet", "poner mi foto", "Tocá la foto del carnet para elegir una. Es la que ven tus amigos.", "foto avatar carnet socio imagen", ".socio-foto"),
  F("perfil", "medallas", "Tus medallas", "ver mis medallas", "Cada mes que entrenaste deja una medalla con los días que fuiste.", "premio mes logros vitrina", ".vitrina"),
  F("perfil", "google", "Guardar tus datos en la nube", "no perder mis datos si cambio de teléfono", "Vinculá Google: tu entrenamiento queda guardado y lo recuperás en otro teléfono. También hace falta para Social. Las fotos de progreso no se suben.", "respaldo copia cuenta google celular nuevo sincronizar", 'section[aria-label="Tu cuenta"]'),
  F("perfil", "ajusteciclo", "Configurar el ciclo", "cambiar cuántas semanas dura el ciclo", "En Tu ciclo elegís cuántas semanas entrenás, si querés descarga, con cuánto peso, y desde cuándo contás.", "semanas descarga adaptacion inicio", ENTRENA + "Tu ciclo"),
  F("perfil", "suplementos", "Suplementos", "acordarme de tomar los suplementos", "Cargá los que tomás y cuántas veces por día. Un toque anota la toma. Queda sólo en tu teléfono.", "creatina proteina vitaminas toma", ENTRENA + "Suplementos"),
  F("perfil", "descansos", "Cuánto descansás", "cambiar el tiempo de descanso", "En Descansos ponés el corto y el largo, si arranca solo y si avisa con sonido o vibración.", "segundos minutos sonido vibrar automatico", ENTRENA + "Descansos"),
  F("perfil", "gimnasio", "Modo gimnasio", "ver los números más grandes al entrenar", "En Descansos, el modo gimnasio agranda la serie mientras dura la sesión, para leerla de lejos.", "grande pantalla letra numeros", ENTRENA + "Descansos"),
  F("perfil", "pantalla", "La pantalla, siempre encendida", "que no se apague la pantalla al entrenar", "En Descansos: mientras dura la sesión el teléfono no se bloquea, así ves el reloj y anotás sin desbloquear.", "bloquear apagar encendida bateria", ENTRENA + "Descansos"),
  F("perfil", "sonidos", "Sonidos del gimnasio", "prender los sonidos del gimnasio", "En Descansos: el clac del disco al guardar una serie y la impresora al salir el ticket. Vienen apagados.", "ruido disco clac silencio", ENTRENA + "Descansos"),
  F("perfil", "estancado", "Aviso de estancamiento", "saber si estoy estancado", "Marca los ejercicios que llevan 21 días o más sin mejorar. Se prende en Qué ves al registrar.", "estancado meseta quieto", ENTRENA + "Qué ves al registrar"),
  F("perfil", "queves", "Qué ves al registrar", "ver menos cosas en cada serie", "Elegí Lo justo, Equilibrado o Completo, o prendé y apagá cada dato por separado.", "simple formato ocultar mostrar personalizar", ENTRENA + "Qué ves al registrar"),
  F("perfil", "avisos", "Avisos", "que me avise cuándo entrenar", "En Avisos prendés el recordatorio con su hora, los resúmenes y lo que hacen tus amigos.", "notificaciones recordatorio hora alarma", LAAPP + "Avisos"),
  F("perfil", "apariencia", "Tema y tamaño de letra", "cambiar el tamaño de la letra o el modo claro", "En Apariencia están el modo claro y el oscuro, cuatro tamaños de letra y la unidad de peso.", "oscuro claro grande accesibilidad tema", LAAPP + "Apariencia"),
  F("perfil", "widgets", "Widgets", "poner la app en la pantalla de inicio", "Para arrancar la sesión o el descanso, anotar suplementos, ver tu semana y leer lo que te digo hoy. Desde Widgets los agregás con un botón.", "android inicio pantalla widget", LAAPP + "Widgets", { cuando: "Está en la app de Android." }),
  F("perfil", "medir", "El uso anónimo", "que la app no mida mi uso", "Apagá «Medir el uso de la app». Es anónimo y nunca incluye lo que levantás ni lo que le escribís a Kettle.", "privacidad datos medicion", "button>>Medir el uso"),
  F("perfil", "codigo", "Código de regalo", "usar un código de regalo", "Al pie de Perfil, tocá «¿Tenés un código de regalo?» y escribilo.", "premium codigo canjear", 'section[aria-label="Código de regalo"]'),
  F("perfil", "resumenes", "Los resúmenes", "ver mi resumen de la semana o del mes", "Salen solos, una vez cada uno: el de la semana, al terminar de entrenar un domingo; el del mes, cuando cierra; y Tu año, a principios de diciembre.", "semana mes año wrapped resumen", null, { cuando: "Salen solos cuando cierra cada período." }),
  F("perfil", "salir", "Cerrar sesión", "cerrar la sesión de mi perfil", "Al pie de Perfil. Si vinculaste Google, tus datos te esperan en la nube.", "salir cuenta logout cambiar usuario", ".ajuste-renglon>>Cerrar sesión"),
  F("perfil", "eliminar", "Eliminar el perfil", "borrar mi cuenta", "Al pie de Perfil. Borra tu cuenta y tus datos, del teléfono y de la nube, y no se puede deshacer.", "eliminar cuenta borrar datos baja", ".ajuste-renglon.peligro"),
];

// El buscador: sin tildes ni mayúsculas, cada palabra tiene que estar en
// algún lado; primero lo que coincide en el nombre o en la pregunta. Se
// ignoran las palabras que no distinguen y se tolera el plural.
const llano = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const VACIAS = new Set("como hago para puedo quiero que el la los las un una de del en mi mis me a y o con se es donde esta hay al por lo".split(" "));
export function buscarFunciones(texto, lista = FUNCIONES) {
  const todas = llano(texto).split(/[^a-z0-9]+/).filter(Boolean);
  const palabras = todas.filter((x) => !VACIAS.has(x)).map((x) => (x.length > 4 ? x.replace(/(es|s)$/, "") : x));
  if (!palabras.length) return todas.length ? [] : lista;
  return lista.map((f, i) => {
    const fuerte = llano(`${f.n} ${f.c}`), p = llano(f.p), d = llano(f.d);
    let puntos = 0;
    for (const w of palabras) {
      const ini = new RegExp(`(^|[^a-z0-9])${w}`);
      const s = ini.test(fuerte) ? 6 : ini.test(p) ? 4 : ini.test(d) ? 1 : 0;
      if (!s) return null;
      puntos += s;
    }
    return { f, puntos, i };
  }).filter(Boolean).sort((a, b) => b.puntos - a.puntos || a.i - b.i).map((x) => x.f);
}
