# Análisis de calidad antes de volver a pedir producción en Play

18/12/2026. Es un análisis de toda la app: el código, el rendimiento, lo visual y lo que puede frenar la aprobación en Google Play. Acá no se cambió código de la app.

**Cómo se hizo:**
- **Play:** el manifiesto final de la 1.0.31 (`build/intermediates/merged_manifest/release`), `npm run play -- estado`, `resenas` y `cierres --dias 30`, las reglas de la skill de Google `play-policy-insights` y la página de requisitos de prueba de Play (support.google.com/googleplay/android-developer/answer/14151465).
- **Código:** `npx eslint src api`, `npx vitest run` y el armado de producción, y dos revisiones de bugs con el método de `engineering:code-review` (servidor y nube; interfaz y lógica).
- **Pantallas y accesibilidad:** `npm run capturas -- --datos --fecha 2026-12-17` (también con `--ancho 320 --letra 1.3` y `--claro`, en `.taste-skill/capturas/analisis-*`) y `npm run accesibilidad`.
- **Comparación:** las fichas de Play de Hevy, Strong y Fitbod (Firecrawl, 18/12/2026).
- **Pre-mortem:** `the-fool` sobre la lista final.

No se repite lo que están haciendo las otras sesiones (el arranque, la hoja de estilos de 690 KB y Firebase Analytics), salvo lo que se les escapa.

## Resumen

1. **Por qué Play dijo "más pruebas":** Google lo da por dos motivos, menos de 12 testers o **testers que no usan la app** ("insufficient tester engagement"). Nuestra página de testers les pide justamente lo contrario: "abrila un par de veces por semana; lo único importante es no desinstalarla". Además, la versión que tienen (1.0.31, del 27/11) todavía abre con hasta 8 s de pantalla negra: el arreglo está hecho pero no se subió.
2. **Tres bugs pueden borrar el historial de alguien.** El más grave: si al entrar con Google la lectura de la nube falla (sin señal, o la sesión tarda), la app la toma como "no hay nada" y **sube un perfil vacío encima del historial**.
3. **La IA y Firestore se pueden agotar desde afuera** sin sesión. Ya se aceptó como riesgo, pero con más testers es la forma más barata de dejar a todos sin Kettle o sin sincronización por un día.
4. **Lo que está bien:**
   - 0 cierres y 0 ANR en 30 días.
   - 132 pruebas pasan.
   - El lint no suma errores: siguen los 12 de base.
   - Apunta a la API 36 y no trae librerías nativas, así que no le toca lo de las páginas de 16 KB.
   - Pide alarmas exactas con `SCHEDULE_EXACT_ALARM` (la que la política acepta), no con `USE_EXACT_ALARM`.
   - Los receptores internos no se exportan y todos los PendingIntent son inmutables.
   - Tiene el link de borrado de la cuenta y el reporte de las respuestas de la IA (lo pide la política de IA generativa).

Las etiquetas: **[obvio]** se arregla directo y se publica; **[importante]** cambia algo que se ve o es de producto y necesita la aprobación del usuario.

---

## 1. Lo que puede hacer que Play vuelva a decir que no

**1.1 La prueba cerrada pide poco uso [importante]**
- **Evidencia:**
  - `public/probar.html`, paso 3: "Anotá tus entrenamientos como siempre, o abrila un par de veces por semana. Lo único importante es no desinstalarla hasta que pasen los catorce días."
  - La ayuda de Play dice que uno de los dos motivos para pedir más prueba es "insufficient tester engagement during the testing period". En el formulario hay que resumir lo que dijeron los testers y qué se cambió.
  - `npm run play -- resenas`: no hay reseñas con texto. Tampoco hay un canal de opinión dentro de la app: el mail de soporte sólo aparece en el aviso de nube llena y en el reporte de la IA (`App.jsx:26526`, `33877`).
- **Por qué importa:** Google mide si los testers usan la app y si se juntaron opiniones. Doce instalaciones quietas son exactamente lo que se rechaza.
- **Propuesta:**
  1. Que `probar.html` pida un uso concreto: 3 entrenamientos por semana, o una tarea por semana: anotar una sesión, mirar Progreso, preguntarle algo a Kettle, sumar un amigo.
  2. Que pida dejar una opinión en la ficha de Play: los testers tienen el botón de opinión privada, que se ve en Play Console › Comentarios de la prueba.
  3. Sumar en la app una tarjeta "Estás probando Modus Fit: contanos qué te parece", sólo para quien instaló desde la pista de prueba, con un toque a un formulario o un mail.
  4. Llevar un registro de lo que dijeron y de lo que se cambió por eso. Es la respuesta de la parte 1 del formulario.

**1.2 La versión de Play abre con pantalla negra [obvio]**
- **Evidencia:**
  - La 1.0.31 (versionCode 32) se armó el 27/11.
  - El commit 47fe2c8 ("El splash de Android se queda hasta que se ve la página", 10/12) cambia `MainActivity` y `styles.xml`, y nunca se subió: `git log --since=2026-11-27 -- android/` lo muestra solo.
  - Medido en el emulador: 8,5 s de negro mientras baja la página.
- **Por qué importa:** es lo primero que ve un revisor y cada tester en cada apertura. Google pide "Functional reliability… free from broken functionality… missing screens".
- **Arreglo:** subir `versionCode` a 33, `npm run play -- aab` y `subir --pista alpha`, y después `promover 33 --pista internal`. Conviene que entre también el arreglo de 2.1.

**1.3 El micrófono con un permiso amplio para un uso ocasional [importante, evaluar después de producción]**
- **Evidencia:**
  - El manifiesto final pide `RECORD_AUDIO` y `MODIFY_AUDIO_SETTINGS` sólo para dictarle a Kettle (`webkitSpeechRecognition` en el WebView).
  - La regla de Google en `play-policy-insights` (`resources/goal_permissions_and_apis.md`, línea 396) dice: con target 34 o más, pedir `RECORD_AUDIO` para una entrada de voz ocasional que inicia el usuario es `IMPORTANT`, y hay que pasar al botón de micrófono del sistema o al reconocedor por intent.
- **Por qué importa:** no es un rechazo seguro, pero es un permiso sensible que el revisor ve en la lista sin una función central que lo justifique.
- **Arreglo:** dictar con `RecognizerIntent.ACTION_RECOGNIZE_SPEECH` (abre el diálogo de voz de Google y no necesita permiso), con un método más en un plugin propio, y sacar los dos permisos. Viaja con un APK. La alternativa sin APK es dejarlo y explicarlo en la declaración, con un riesgo bajo.

**1.4 Las instrucciones de "Acceso a la app" no coinciden con la app [obvio, lo pega el usuario]**
- **Evidencia:** `docs/play-console.md` §2 dice "elegí un PIN de 4 números". El PIN ahora es opcional (`App.jsx:12112`, "+ Proteger con PIN (opcional)").
- **Por qué importa:** un revisor que sigue los pasos y no encuentra el PIN puede marcar "no se pudo acceder".
- **Arreglo:** el texto nuevo está en la sección 8.

**1.5 La clasificación de contenido y Social [lo hace el usuario]**
- **Evidencia:** la app tiene amigos, búsqueda por nombre, aplausos, retos y fotos de perfil que ven otros. Hevy declara "Interacción de usuarios" en su clasificación (ficha de Play, 18/12).
- **Por qué importa:** si el cuestionario IARC dice que no hay interacción entre usuarios y el revisor la encuentra, es una discrepancia de metadatos.
- **Arreglo:** sección 8.

**1.6 Firebase Analytics cambia la declaración de datos [obvio, para la sesión que lo suma]**
- **Evidencia:** `scripts/play-datos/declaracion.mjs` no declara "Interacciones con la app" ni ids del dispositivo de analítica, y la política (`public/privacy-policy.html`, actualizada el 26/11) no nombra la analítica.
- **Por qué importa:** con el SDK adentro, una declaración que dice que no se recopila eso es la causa más común de rechazo por "Datos del usuario".
- **Arreglo:** que la sesión de Analytics actualice en el mismo cambio la declaración (`npm run play -- datos --enviar`), la política y el modal de Perfil, antes de publicar. Ya le avisé por las notas compartidas.

**1.7 La app es la web publicada (`server.url`) [importante, decisión de arquitectura]**
- **Evidencia:** `capacitor.config.json` apunta a `https://app-gimnasio-two.vercel.app`. La documentación de Capacitor presenta `server.url` como el modo para recarga en vivo, no para producción, y la skill `capacitor-best-practices` lo marca como "a dev `server.url` shipped to production".
- **Por qué importa:**
  - Para la política, JavaScript en un WebView está permitido ("code that runs in a virtual machine or an interpreter… such as JavaScript in a webview"), y la app tiene funciones nativas propias: widgets, el descanso en la notificación, los App Links. El riesgo de rechazo es bajo.
  - El costo real es otro. Si Vercel o el dominio `vercel.app` fallan, la app depende del service worker. Y todo lo que se publica en `main` llega a los usuarios sin que Play lo revise (también un error).
- **Propuesta:** dejarlo así para el lanzamiento, que es lo que permite publicar todos los días, y hacer dos cosas:
  1. Un dominio propio, para no depender de `*.vercel.app` en los App Links.
  2. Un arreglo de emergencia documentado: el APK con la web adentro, como ya se arma para el emulador.

## 2. Cierres, errores y pérdida de datos

Están ordenados por gravedad. Los 2.1 a 2.3 pueden borrar el historial de alguien: van primero.

**2.1 Un error al leer la nube pisa la nube con un perfil vacío [obvio, CRÍTICO]**
- **Evidencia (verificada):** `fetchProfileFromCloud` (`App.jsx:482-501`) devuelve `null` ante cualquier error, igual que cuando el documento no existe.
- **Qué pasa:**
  - En el inicio de sesión (`App.jsx:12023-12067`): sin perfil local, se crea uno vacío y `await syncProfileToCloud` hace un `setDoc` que reemplaza el documento entero (12064-12067). Con un solo perfil local, sube ése sin unir (12050-12055). Con `matchEntry`, `mergeProfiles(local, null)` sube lo local sin lo de la nube (12031-12041).
  - El mismo patrón está en `26417` y `39632-39635` ("Volver a entrar").
- **Cuándo falla:** un teléfono nuevo o recién reinstalado, con mala señal en el gimnasio, o una sesión de Firebase que tarda más de los 8 s de espera (línea 494). Firestore sin conexión tira "client is offline", y el `setDoc` queda en cola y se escribe al volver la señal.
- **Arreglo:**
  1. Que la función devuelva `null` sólo si `!docSnap.exists()` y lance el error en los demás casos.
  2. Si falla, cortar el inicio de sesión con "No pudimos leer tu copia en la nube. Probá con señal" y no subir nada.
  3. Una prueba: simular `getDoc` caído y verificar que no haya `setDoc`.

**2.2 La subida normal pisa la nube sin unir, entre dos dispositivos [obvio, alto]**
- **Evidencia:** `subirPerfil` (`App.jsx:608`, `setDoc` sin merge). Antes de subir sólo compara `sesionesMasLargas` (576-583), que reemplaza sesiones que están en los dos lados: no agrega las que faltan ni mira `logs` ni `measurements`. `mergeProfiles` corre sólo al iniciar sesión.
- **Cuándo falla:** entrenás con el teléfono A y después abrís la app en el B (o en la web, o en un teléfono nuevo antes de entrar con Google). El B sube lo suyo y se pierden las series de A. El 13/11 ya pasó algo así con una sesión del papá del usuario.
- **Arreglo:** guardar el `_syncedAt` de la última subida. En la primera subida de cada apertura, leer la nube con `mask` (sólo `_syncedAt`); si es más nueva, bajarla y pasarla por `mergeProfiles` antes del `setDoc`.

**2.3 Sin espacio en localStorage, el guardado falla callado y se cargan datos viejos [obvio, alto]**
- **Evidencia:**
  - `saveProfiles` se traga el `QuotaExceededError` (`App.jsx:1268-1271`).
  - Al abrir, se lee localStorage, y `tryRestoreFromIDB` corre sólo si está vacío (37968-37984).
  - La cantidad de conversaciones con Kettle no tiene tope (`App.jsx:37836`).
- **Cuándo falla:** varios perfiles en un teléfono, años de `logs` o muchas charlas. Al reabrir aparece la copia vieja y, por 2.2, sube y pisa la nube.
- **Arreglo:**
  1. Atrapar el error y avisar.
  2. Guardar un `savedAt` en los dos lugares y, al abrir, quedarse con la copia más nueva.
  3. Topar las conversaciones guardadas: las últimas 30, por ejemplo.

**2.4 "Eliminar perfil" sin sesión de Firebase no borra la nube [obvio, alto]**
- **Evidencia:** `App.jsx:38767-38808`. Sin `auth.currentUser` (el caso de `AvisoSesionPerdida`, que ya pasó el 26/11), `deleteDoc(users/{uid})` sale con permiso denegado, el `.catch(() => {})` lo descarta y el perfil local se borra igual. La persona cree que borró su cuenta y sus datos siguen en la nube.
- **Además:**
  - No se limpian `reportes_ia`, `kudos`, `routineProposals` ni `codigos.usadoPor`.
  - Una subida pendiente (el debounce de 4 s, 37923, o `SUBIENDO.siguiente`, 561) puede volver a crear `users/{uid}` y el espejo público después del borrado.
- **Arreglo:**
  1. Antes de borrar, comprobar la sesión. Si no hay, pedir "Volver a entrar" primero.
  2. Cancelar el debounce, vaciar la cola y marcar el uid como borrado.
  3. Esperar los resultados y avisar si algo falló.
  4. Que `eliminar-cuenta.html` diga qué se borra.

**2.5 Una foto de progreso nueva puede borrar las anteriores [obvio, medio]**
- **Evidencia:** `idbGet` devuelve `null` tanto si la clave no existe como si la lectura falló (`App.jsx:1384-1396`). Si falla, o si se agrega una foto antes de que termine la carga, `handleAddPhoto` guarda `[foto]` encima de todas (38721-38745). Además, `idbPut` se traga sus errores (1316): el usuario ve la foto aunque no se haya guardado.
- **Arreglo:** que la lectura rechace ante un error, no dejar agregar mientras `photosLoading` sea verdadero y que `idbPut` lance el error.

**2.6 Unir perfiles revive series borradas [obvio, medio]**
- **Evidencia:** `mergeLogs` une por `fecha|kg|reps|minutes` (`App.jsx:636-660`). Lo borrado en un dispositivo vuelve con "Volver a entrar". Y dos series iguales del mismo día se juntan en una.
- **Arreglo:** guardar las firmas borradas con su fecha (unos pocos KB) y respetarlas al unir.

**2.7 Una respuesta de Kettle cortada se toma como completa [obvio, medio]**
- **Evidencia:** `api/ia.js:268-296`. Si el stream termina sin `finishReason`, se devuelve `ok` con el texto parcial y ese modelo queda como preferido. Kettle puede contestar a medias y sin el bloque `###` de la acción.
- **Arreglo:** sin `finishReason`, pasar al modelo siguiente. Con `MAX_TOKENS`, avisarle a la app.

**2.8 El cardio y el descanso comparten la notificación 9100 [obvio, bajo]**
- **Evidencia:** el camino v12 de `RestTimerPlugin.java` (254-459) no limpia el estado de `Descanso` (`Descanso.java:45`). Si había un descanso corriendo, su alarma del final reemplaza la notificación del cardio por "Terminó el descanso".
- **Arreglo:** en el camino v12, `Descanso.cancelarFin` y `Descanso.guardar(c, null)`. Viaja con el APK.

**2.9 `RECEIVE_BOOT_COMPLETED` sin receptor propio [obvio, bajo]**
- **Evidencia:** el permiso está, pero ningún receptor reprograma el descanso al reiniciar el teléfono.
- **Arreglo:** dejarlo así (un descanso de 2 minutos no sobrevive a un reinicio y no importa), y sacar el permiso si sólo lo pide la app y no un plugin. Menos permisos, menos preguntas.

**2.10 Un solo ErrorBoundary para toda la app [obvio, bajo]**
- **Evidencia:** `src/main.jsx:72`. Un error de dibujo en una pestaña tira la app entera, y si viene de datos guardados se repite en cada apertura.
- **Arreglo:** un ErrorBoundary por `PestanaGuardada` y, en la pantalla de error, "Copiar mis datos".

**2.11 El vaciado del sync al salir [obvio, bajo]**
- **Evidencia:** el debounce de 4 s (`App.jsx:37923-37929`) no se vacía en `pagehide` ni en `visibilitychange`. Si cerrás la app justo después de Finalizar, la nube se entera en la próxima apertura, y por 2.2 se puede perder.
- **Arreglo:** vaciarlo ahí, como ya se hace con `GUARDADO_PENDIENTE`.

**2.12 Iniciar otro día borra la sesión en curso [obvio, alto]**
- **Evidencia:** `sessionForThisDay` mira sólo el día que estás viendo (`App.jsx:19941`, `20825`), y `handleStartSession` (39093) pisa `activeSession` sin guardar la anterior. La acción del chat (32555) tampoco revisa; las del widget sí (38335, 38400).
- **Qué pasa:** iniciás Push, anotás series y pasás a la solapa Pull, donde aparece "Iniciar sesión". Si lo tocás, Push queda sin registro en `trainingSessions`, sin ticket y sin duración.
- **Arreglo:** con una sesión activa de otro día, no mostrar "Iniciar sesión" o cerrar la anterior como `handleEndSession`. Además, `setProfiles(prev => …)` en vez de `setProfiles(np)` (39100, 39114), que pisa cambios pendientes.

**2.13 El ticket no cuenta el peso corporal ni el cardio [obvio, alto] (verificado)**
- **Evidencia:** `armarTicket` descarta toda serie sin `kg` (`App.jsx:14028`: `if (!e || !e.kg || !e.reps …) return`). Las series a peso corporal se guardan con kg 0 (17805) y el cardio, con minutos.
- **Qué pasa:** una sesión de dominadas, fondos y flexiones, o sólo de cardio, da `series === 0`: no hay molinete de salida ni ticket. Una sesión mezclada cuenta de menos.
- **Arreglo:** contar la serie con `reps > 0` o `minutes > 0`, y sumar 0 kg al volumen.

**2.14 Una sesión que pasa la medianoche se corre de día [obvio, medio]**
- **Evidencia:** al finalizar se guarda `date: todayStr()` (`App.jsx:39132`, `39163`, `39208`) y el ticket filtra por la fecha de hoy.
- **Qué pasa:**
  - De 23:30 a 00:20, la sesión queda en el día siguiente, el ticket sale vacío o incompleto y el día real queda sin sesión (la racha y el calendario).
  - Una sesión olvidada no se cierra nunca: suma horas y en Social seguís "entrenando".
- **Arreglo:** la fecha de la sesión, `localDateStr(new Date(startedAt))`; el ticket, desde `startedAt`; y cerrar sola, o preguntar, después de 6 horas.

**2.15 Las fechas del resumen del mes salen un día antes [obvio, medio] (verificado)**
- **Evidencia:** `fechaCorta` (`App.jsx:15059`) hace `new Date("AAAA-MM-DD")`, que es la medianoche UTC: en Argentina es el día anterior. Se usa en "Tu día más pesado", los récords y "Primera vez" (16499, 16516, 16558), mientras `diaSemana` (16442) usa `T12:00:00`. Sale "Jueves 4" cuando fue el jueves 5.
- **Arreglo:** agregar `T12:00:00` cuando el texto tiene 10 caracteres.

**2.16 Una actualización puede dejar la app sin un módulo [obvio, medio]**
- **Evidencia:** en `src/sw-plantilla.js:179-191` (`archivo`), si el archivo de la versión vieja ya no está, Vercel contesta 404 sin tirar error y nunca se llega a `buscarEnTodos`. `recargarPorChunkViejo` (`main.jsx:35-46`) recarga una sola vez por sesión: la marca de sessionStorage no se borra, y en la app de Android la sesión dura días.
- **Qué pasa:** a la segunda publicación, abrir el escáner de QR, importar un PDF o algo de motion falla callado. Cuando recarga, puede hacerlo en medio de una serie.
- **Arreglo:** con `!res.ok`, probar `buscarEnTodos` antes de devolver la respuesta, y guardar la versión junto con la marca de recarga.

**2.17 Tu año puede salir dos veces en enero [obvio, medio]**
- **Evidencia:** `App.jsx:38026-38038` y `38960-39005`. Para quien no abrió la app del 2 al 31 de diciembre, el efecto de Tu año programa `setTuAnio` a 2,5 s sin volver a mirar la marca, y el de los resúmenes abre `periodRecap` "anio" a los 0 ms.
- **Arreglo:** volver a leer la marca adentro del `setTimeout`.

**2.18 El resumen del domingo y el ticket de la descarga dependen de React [obvio, medio]**
- **Evidencia:** `updatedTrainingSessions` se escribe adentro del updater de `setProfiles` y se lee justo después (`App.jsx:39158-39177`, `39210-39236`). Si hay una transición pendiente (el + de las reps usa `startTransition`), queda `null`: no sale el resumen y, en la descarga, tampoco el ticket.
- **Arreglo:** calcular el perfil nuevo afuera del updater y decidir con eso.

**2.19 Un inicio del ciclo en el futuro da "Semana 0" [obvio, bajo]**
- **Evidencia:** el campo de fecha de `App.jsx:26573` no tiene `max`, y `getWeekInfo` (1859-1870) no pone piso.
- **Arreglo:** `max={todayStr()}` y un piso de 0 días.

**2.20 Sin tope para el peso ni las reps [obvio, bajo]**
- **Evidencia:** `App.jsx:18322` y `17759-17762`. Se aceptan reps "8.5" o "1e3", y un "800" por "80" queda como récord, sube el rango y aparece en el ranking de los amigos.
- **Arreglo:** reps enteras de 1 a 100, y confirmar un peso que pase de 400 kg o duplique tu mejor marca.

**2.21 El código de regalo vence 3 horas antes [obvio, bajo]**
- **Evidencia:** `regaloVigente` compara con la fecha UTC (`src/suscripcion.js:118`).
- **Arreglo:** `todayStr()`.

**2.22 Lo que no tiene pruebas [obvio]**
- **Evidencia:** las 132 pruebas cubren `entrenamiento.js`, `kettle.js` y `suplementos.js`. Viven dentro de `App.jsx`, sin pruebas: `metaDeHoy`, `cumpleMeta`, `planesParaSeguir`, `armarTicket`, `sanearRutina`, `mergeProfiles` y `mergeSessions`, `getWeekInfo` y `computeSmartStreak`. Tampoco hay pruebas de `buscar-ejercicios.js` ni de `estimate1RM` y `localDateStr` en `utils.js`.
- **Por qué importa:** los bugs de noviembre (el −10 %, la meta con más peso, el resumen repetido) y los de esta lista caen justo ahí.
- **Arreglo:** pasar `armarTicket`, `mergeSessions`, `mergeProfiles` y `getWeekInfo` a módulos propios y probar 2.1, 2.6, 2.13, 2.14 y 2.19.

## 3. Seguridad y costo (abuso desde afuera)

**3.1 `/api/ia` es un Gemini gratis para cualquiera [importante; riesgo ya aceptado en el CLAUDE.md, baja probabilidad con 12 testers]**
- **Evidencia:** `api/ia.js:621-665`. `systemPrompt` y `history` llegan del cliente sin sesión ni App Check, con hasta 400.000 caracteres. El límite por IP es un `Map` en la memoria de cada instancia (176-206): se reinicia con cada instancia fría. El cupo por persona (`uso_ia`) se controla sólo en el cliente.
- **Por qué importa:** con un script se agota el cupo diario de Gemini y de Groq, y Kettle queda sin contestar para todos los testers justo en los 14 días.
- **Arreglo:**
  1. Armar el system prompt en el servidor (importar `src/kettle-prompt.js`) y aceptar del cliente sólo los datos.
  2. Exigir un token de Firebase (Auth anónima para los perfiles sin Google) o de App Check.
  3. Llevar el cupo por uid en el servidor.
  4. Que `probarRespaldo` y `probarGroq` (663, 764, 775) pidan un secreto, y la clave de Gemini vaya en el encabezado `x-goog-api-key` y no en la URL (108, 253).

**3.2 Escrituras sin sesión que agotan la cuota gratis de Firestore [obvio, alto]**
- **Evidencia:** `firestore.rules:337-346`: `uso_ia` deja crear y sumar sin sesión, y la expresión regular acepta fechas como el mes 00. `firestore.rules:368-391`: `shared_routines` deja crear sin sesión.
- **Por qué importa:** son 20.000 escrituras por día para toda la app. Al llegar al tope, nadie sincroniza hasta el día siguiente. Inflar `personas` además baja el cupo de IA de todos al mínimo.
- **Arreglo:** validar que `dia` sea hoy o ayer (`request.time`), exigir sesión (anónima si hace falta) y prender App Check.

**3.3 El padrón de usuarios se puede listar [obvio, medio]**
- **Evidencia:** `firestore.rules:117-127`: `buscador` deja `list` con `limit <= 25` sin filtro obligatorio, así que paginando se bajan todos los nombres. `public/basic` (66-67) no tiene lista de campos permitidos.
- **Arreglo:** `keys().hasOnly([...])` con tamaños en `public/basic`, y aceptar el listado como riesgo o moverlo a una función.

**3.4 Premium y los códigos se pueden autorregalar [obvio, cuando se prenda el cobro]**
- **Evidencia:** `premiumRegalo` está en `CLOUD_PROFILE_FIELDS` (`App.jsx:411`) y `users/{uid}` acepta cualquier campo del dueño (`firestore.rules:60-61`).
- **Arreglo:** que la regla rechace `premiumRegalo` en `users/{uid}` (lo escribe sólo el canje) y validar Premium en el servidor antes de prender el cobro. Anotarlo en "Para prenderlo" de `docs/suscripcion.md`.

**3.5 El entrenador ve los datos del alumno, y el alumno los del entrenador [a confirmar]**
- **Evidencia:** `isAcceptedTrainerOrStudentOf` vale en los dos sentidos (`firestore.rules:46-53`, 91).
- **Arreglo:** si no es buscado, que sólo el entrenador lea al alumno.

**3.6 La web sin cabeceras de seguridad [obvio, bajo]**
- **Evidencia:** `vercel.json` sólo fija el caché.
- **Arreglo:** sumar `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y `Content-Security-Policy: frame-ancestors 'self'`: hoy cualquier página puede meter la app en un iframe.

**3.7 ProGuard depende de la regla de Capacitor [obvio, bajo]**
- **Evidencia:** `android/app/proguard-rules.pro` no deja enteros `RestTimerPlugin` ni `TodayWidgetPlugin`.
- **Arreglo:** `-keep class com.agustin.fitness.** extends com.getcapacitor.Plugin { *; }`.

## 4. Rendimiento

Lo grande (el arranque, la hoja de estilos dentro de `App.jsx` y separar los resúmenes) lo está haciendo otra sesión. Lo que vi y no está en su lista:

**4.1 Firebase pesa 644 KB [importante si cambia la sincronización]**
- **Evidencia:** el armado del 18/12 en el scratchpad: `firebase-*.js` pesa 643.670 bytes sin comprimir. El JS principal pesa 1,86 MB y el worker de pdf.js 1,27 MB, que sólo se baja al importar.
- **Arreglo:** si la app no usa `onSnapshot` en lo que se ve al abrir, cargar Firestore diferido, después de la primera pantalla. Medirlo con `fluidez.mjs` antes de tocarlo.

**4.2 El service worker y una versión rota:** está en 2.16.

## 5. Accesibilidad

`npm run accesibilidad` (axe-core con WCAG 2.2 AA, las seis pestañas en oscuro y en claro, con el perfil de muestra, 18/12) encontró **una sola regla**. El resto no tiene fallas.

**5.1 El zoom con los dedos viene apagado [importante, decisión ya tomada]**
- **Evidencia:** axe marca `meta-viewport` en las 12 vistas. `App.jsx:38467-38474` pone `maximum-scale=1, user-scalable=no` salvo que prendas Perfil › Zoom (`allowZoom`). Es a propósito: un pellizco sin querer en medio de una serie desencuadraba la app.
- **Por qué importa:** WCAG 1.4.4 pide poder agrandar el texto. La app lo cumple por otro camino, con el tamaño de letra de Perfil (hasta "Muy grande", probado con 320 px y 1,3, sin cortes), pero los revisores automáticos lo marcan igual.
- **Propuesta:** dejarlo, y que la guía o Perfil › Apariencia diga que el zoom se prende ahí. Si se quiere quitar la marca de axe sin perder el freno, una opción es `maximum-scale=1` sin `user-scalable=no`: en Android permite el zoom de accesibilidad del sistema. Eso hay que probarlo en el emulador.

**5.2 Lo que axe no mide**
- **El contraste de la tiza en claro:** ver 6.8.
- **Botones que no parecen botones:** ver 6.5.
- **El ícono de Kettle:** tiene rótulo, pero se ve como candado (6.1).

## 6. Detalles visuales y de producto

(Capturas en `.taste-skill/capturas/analisis-base`, `analisis-320` y `analisis-claro`, con el perfil de muestra y el 17/12/2026.)

**6.1 El ícono de Kettle es un candado [importante]**
- **Evidencia:** `MarcaPesa` (`App.jsx:15544`): un arco arriba y un cuerpo redondo, a 24 px y relleno. En la barra de abajo (`celular-rutina.png` y todas) se lee como un candado.
- **Por qué importa:** con Premium preparado, un candado en la barra dice "bloqueado" o "pago", y la regla de la app es no poner candados. Una persona nueva puede no tocar la pestaña de la IA, que es la diferencia contra Strong y Hevy.
- **Propuesta:** la pesa rusa en contorno, con la manija más ancha que el cuerpo y la base plana, o el avatar de Kettle con su carita. A 24 px tiene que distinguirse de un candado sin leer el rótulo.

**6.2 El sello "Entrenamiento" tapa los músculos [obvio]**
- **Evidencia:** `celular-rutina.png`: el sello cae encima de "Tríceps" en la cinta de papel.
- **Arreglo:** correr el sello a la punta derecha de la cinta o achicarlo para que no tape texto. Revisarlo con `--ancho 320`.

**6.3 La bienvenida es larga para entrar a entrenar [importante]**
- **Evidencia:** antes de la primera serie hay unas nueve pantallas: el inicio, los 4 pasos de la bienvenida, las 3 de la descarga (si tocás "No, explicame"), "¿Cómo querés ver la serie?", la primera rutina y los días. Los puntitos dicen 4 pasos y después vienen 4 más. Un paso va en violeta y el siguiente en turquesa.
- **Comparación:** Hevy y Strong dejan empezar un entrenamiento vacío en el primer minuto (fichas de Play: "el tracker de gimnasio más simple del mundo", "la interfaz más simple").
- **Por qué importa:** para la prueba cerrada, cada tester que abandona en la bienvenida es uso que no cuenta.
- **Propuesta:**
  1. Que la descarga se pregunte recién al terminar el primer ciclo.
  2. Que el formato venga en "Equilibrado" sin preguntar (se cambia en Perfil).
  3. Que los puntitos cuenten los pasos reales.

**6.4 El logo cambia entre pantallas [importante]**
- **Evidencia:** en el inicio (`celular-login.png`) el logo es una llama en un círculo turquesa. El ícono de la app y la pantalla de carga son la mancuerna.
- **Propuesta:** la mancuerna también en el inicio.

**6.5 "Mis marcas del ciclo" y "Mi descarga" no parecen botones [obvio]**
- **Evidencia:** `celular-progreso.png`: texto con ícono suelto sobre el piso moteado de goma, sin fondo ni borde.
- **Arreglo:** ponerlos como `.boton-tonal` chico arriba del piso, o con una placa de la misma goma.

**6.6 Detalles de textos [obvio]**
- **Las medallas:** dicen "1 de los últimos 11 meses" y muestran 6 lugares (`App.jsx:14681`). Mejor: "1 medalla este año" o contar sólo los que se ven.
- **El emoji:** en la lista de perfiles se ve 🔒 (`App.jsx:12166`), y la regla es sin emojis. Usar el ícono `Lock` o "Con PIN".
- **El nombre de la IA:** la política, los términos y la ficha dicen "Entrenador IA" y la pestaña dice "Kettle". Sumar "Kettle, el entrenador con IA" en la política, para que el revisor lo relacione.

**6.8 En el modo claro, la tiza del ciclo no se lee [obvio]**
- **Evidencia:** `analisis-claro/celular-progreso.png`. Las marcas de tiza celeste arriba de cada cajón, "2 de 3 esta semana" y los cajones punteados de las semanas que vienen van sobre la pared de madera clara, con muy poco contraste.
- **Arreglo:** en `.light-mode`, oscurecer la tiza del ciclo o la madera hasta 3:1 (son marcas gráficas) y 4,5:1 para "2 de 3 esta semana".

**6.7 Lo que tienen las otras apps y acá falta [importante, para después del lanzamiento]**
- **Evidencia:** las fichas de Play del 18/12:
  - Hevy: 4,9 con 303.000 opiniones, Wear OS y Google Fit.
  - Strong: 4,5, con exportar e importar CSV, Wear OS y Health Connect.
  - Fitbod: 4,0, con Wear OS y videos de cada ejercicio.
- **Lo que falta:** exportar tus datos (el PDF y el Word se sacaron el 01/11) y Health Connect.
- **Por qué importa:** exportar es lo que más se pide en las reseñas de estas apps, y da confianza: "mis datos no quedan presos". Health Connect cambia la declaración de datos, así que va después de producción.
- **Propuesta:** un "Descargar mis datos (CSV)" en Perfil › Tu cuenta, sin datos nuevos. Además sirve de salida si pasa algo como 2.1.

## 7. Pre-mortem: "Play volvió a decir que no" o "un tester perdió su historial"

Dos subagentes, con la skill `the-fool`:
- **El pesimista** buscó qué no cubre este plan, en modo pre-mortem.
- **El defensor** probó los hallazgos más graves contra el código.

**Lo que agregó el pesimista, y ya está aplicado en el orden de la sección 9:**

1. **Los arreglos de la sincronización son el riesgo nuevo.** 2.2 propone unir con `mergeProfiles` en cada apertura, pero `mergeLogs` tiene los problemas de 2.6. Corrido siempre, ese bug medio pasa a permanente, y llega a todos los testers al instante, sin pasar por Play.
   - **Va así:** primero las pruebas de `mergeProfiles` y `mergeSessions` (2.22). 2.6 va junto con 2.2, no después. Antes de un `setDoc` que reemplaza la nube, se guarda la versión anterior en `users/{uid}/respaldo/ultimo`, y una bandera permite apagar la unión.
2. **2.12 y 2.13 son la forma más probable de que un tester diga "perdí mi entrenamiento"**, y el arreglo es chico. Pasan al paso 1.
3. **No hay forma de recuperar nada:** la base no tiene copias y sólo se puede leer lo de hace una hora. Por eso "Descargar mis datos" (6.7) se adelanta y va antes de tocar la sincronización.
4. **El plan cambia la forma de la prueba pero no mide el uso.**
   - **Hay que agregar** un conteo por tester de sesiones por semana (de `trainingSessions` en la nube o de Analytics) y un tope: si en la segunda semana no hay 12 personas usándola, se sigue probando antes de pedir producción.
   - **La 1.0.32:** los testers actualizan tarde, así que conviene avisarles que la actualicen.
   - **Por eso**, cambiar el texto de `probar.html` pasa al paso 1: no cambia la app, son las instrucciones para los testers.
5. **`server.url` tal vez no sea tan "bajo".** Un revisor puede ver "una web empaquetada", y un push malo llega a todos sin pasar por Play.
   - **Queda como decisión del usuario antes de pedir producción**, no después: armar el APK con la web adentro o seguir como ahora.

**Lo que corrigió el defensor:**
- **1.3 (el micrófono)** es `IMPORTANT` en la regla de Google, no un bloqueo. La prueba no se cae por eso, y pasar a `RecognizerIntent` es un cambio nativo con riesgo propio. Baja a "evaluar después de producción".
- **2.4 (borrar sin sesión)** se sostiene. El código ya lo trata como "mejor esfuerzo", y la vía oficial para Play es `eliminar-cuenta.html`. Lo que sí hace falta es avisarle a la persona que la nube no se borró. Sigue en el paso 1, con esa gravedad.
- **3.1 (la IA abierta)** ya estaba aceptado como riesgo en el CLAUDE.md. Con 12 testers la probabilidad es baja: pasa al paso 3, igual que 3.2.
- **1.1** se sostiene como riesgo. Google no dijo cuál de los dos motivos fue, así que "por qué dijo que no" es la explicación más probable, no una certeza.
- **1.2:** los 8,5 s son del emulador. En un teléfono real puede ser menos, pero igual se ve la pantalla negra.
- **6.1 y 6.3** son opiniones con evidencia (la captura y el conteo de pantallas), no obstáculos para Play. La bienvenida de la descarga y la elección de formato fueron pedidos del usuario: tocarlas es su decisión.

## 8. Lo que tiene que hacer el usuario en Play Console

Cada paso, con dónde está y qué poner.

1. **Subir la 1.0.32 con el arreglo de la pantalla negra** (lo hace Claude): `versionCode` 33, `npm run play -- aab` y `npm run play -- subir --pista alpha --notas "…"`. El usuario no tiene que hacer nada; está acá para que sepa que hay una versión nueva antes de pedir producción.
2. **Acceso a la app:** Política y programas › Contenido de la app › Acceso a la app › Editar. Reemplazar el texto por:
   > La app funciona sin cuenta: en la primera pantalla, tocá "Crear perfil sin Google", escribí un nombre y tocá Continuar (el PIN es opcional). Después elegí "Empezar con esta" y los días. Así se usan Rutina, Progreso, Rutinas y Kettle, el entrenador con IA.
   > Social (amigos, ranking, aplausos) necesita iniciar sesión con cualquier cuenta de Google: "Continuar con Google" en la primera pantalla. No hace falta una cuenta especial.
3. **Clasificación de contenido:** Contenido de la app › Clasificación de contenido › Editar el cuestionario. En "¿Los usuarios pueden interactuar o intercambiar contenido?" va **Sí** (amigos, aplausos, retos, foto y nombre visibles). Guardar y enviar.
4. **Comentarios de la prueba:** Supervisar y mejorar › Calificaciones y opiniones › Comentarios de la prueba. Leerlos una vez por semana y pasárselos a Claude, para el resumen del formulario.
5. **Informe previo al lanzamiento:** Probar y publicar › Pruebas › Informe previo al lanzamiento. Revisar que esté prendido y mirar lo que dice de la 1.0.32 (capturas, errores, accesibilidad). Es lo que Google mira en "Functional reliability".
6. **Los testers:** que sean 12 o más que **usen** la app. Mandarles el link nuevo de `probar.html` (cuando se cambie, ver 1.1) y pedirles una opinión en Play.
7. **Volver a pedir producción** recién cuando:
   - hayan pasado 14 días seguidos con 12 testers desde la 1.0.32;
   - estén arreglados 1.2, 2.1 y 2.4;
   - haya un registro de opiniones y cambios.

   Claude prepara las respuestas de las tres partes del formulario.
8. **Lo que ya estaba pendiente** (de `docs/play-console.md`): el ID de publicidad en No, la declaración de apps de salud ("Actividad física y fitness"), la categoría y las etiquetas, la condición de comerciante ("No soy comerciante" mientras no se cobre) y la verificación de desarrollador. Revisar en Contenido de la app que **todas** las declaraciones digan "Completado", también las de apps financieras y de gobierno, que se contestan con No.

## 9. Orden propuesto

1. **[obvio, ya, en este orden]**
   - 2.1 (el perfil vacío que pisa la nube);
   - 2.12 y 2.13 (la sesión borrada y el ticket);
   - 2.4 (avisar si no se borró la nube);
   - 2.3, 2.15, 2.16 y 2.17;
   - el texto de `probar.html` (1.1) con el conteo de uso por tester (sección 7);
   - 6.2, 6.5, 6.6 y 6.8;
   - 3.6 y 3.7.

   Se publican directo, con prueba de Playwright de cada uno.
2. **[red de seguridad, antes de tocar la sincronización]**
   - "Descargar mis datos", en JSON: es una copia, no un dato nuevo. El CSV con diseño va en el paso 4.
   - El respaldo de la nube antes de cada `setDoc` que la reemplaza.
   - Las pruebas de `mergeProfiles` y `mergeSessions`.

   Recién después, 2.2 junto con 2.6, y 2.11.
3. **[APK 1.0.32]** El splash (ya hecho) y 2.8. Avisarles a los testers que actualicen.
4. **[aprobación del usuario]**
   - 1.7 (la web adentro del APK o no), antes de pedir producción;
   - la tarjeta para testers dentro de la app (1.1);
   - 6.1 (el ícono), 6.3 (la bienvenida) y 6.4 (el logo);
   - 6.7 (exportar CSV con diseño);
   - 3.1 y 3.2 (la IA y Firestore con sesión).
5. **[después de producción]** 1.3 (el micrófono por intent), 3.3, 3.4 (antes de prender el cobro) y 4.1.
6. **[Play Console, el usuario]** La sección 8.
