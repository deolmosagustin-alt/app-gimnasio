# Cronograma de Modus Fit

Armado el 23/12/2026. Las fuentes se consultaron ese día y están al final, con un número entre corchetes.

## En corto

- **Mensual es una buena forma para Modus Fit, pero no es "lo que hacen las grandes"**: ellas publican cada una o dos semanas.
- **La forma recomendada:** un lanzamiento por mes con lo que se ve, probado antes en una app aparte. Los errores graves salen el mismo día.
- **Empieza cuando la app esté en producción.** Hasta entonces se sigue publicando directo a `main`.
- **El reloj de los testers corre en paralelo** a todo lo demás: es lo único que no se puede apurar.

## Dónde estamos (23/12)

| Qué | Estado |
|---|---|
| Google Play (`npm run play -- estado`) | 1.0.34 (versionCode 35) en prueba cerrada e interna. Producción y prueba abierta, vacías |
| Web publicada (`origin/main`) | `ec1b343` |
| Sin publicar | Reportar y bloquear en Social: está en el `main` local (10 commits más que `origin/main`). Sus reglas de Firestore tampoco están publicadas (comparado hoy con las reglas vivas) |
| Fluidez al cambiar de pestaña | En curso, sin commitear (rama `pestanas-fluidas`) |
| Producción | Play ya pidió "más pruebas" una vez (`docs/analisis-calidad.md`) |

## 1. Cómo maneja sus versiones una app profesional

### Cada cuánto publican

| App | Ritmo observado | De dónde sale |
|---|---|---|
| Spotify | Una versión por semana. La lanzan primero a pocos y al día siguiente a todos; las funciones grandes se prenden después, de a poco, desde el servidor | Su blog de ingeniería [1] |
| Strava | Cerca de una por semana (de 478.10 el 27/08 a 494.14 el 19/12) | Historial de un archivo de APK [2] |
| Strong | Cada una o dos semanas (de 6.2.5 a 6.3.1 entre el 01/10 y el 06/12) | Historial de un archivo de APK [3] |
| Hevy | Cada una o dos semanas (de 3.2.x en noviembre a 3.6.x en diciembre) | Historial de un archivo de APK [4] |

Las fechas de [2], [3] y [4] son de sitios que copian los APK, no de la tienda: sirven para el ritmo, no para el día exacto.

Lo que tienen en común no es "una vez por mes", sino un **tren de lanzamiento**: sale en un día fijo, lo que no llegó espera al siguiente, y antes pasó por gente que la prueba.

### Lo que da Google Play

| Pista | Para qué | Condición |
|---|---|---|
| Interna | Hasta 100 personas, llega en segundos o minutos | Ninguna [5][6] |
| Cerrada | Testers elegidos. Es la que cuenta para pedir producción | Completar la ficha [5] |
| Abierta | Cualquiera se anota desde la ficha | Tener ya acceso a producción [5] |
| Producción | Todos | 12 testers anotados 14 días seguidos y que Google apruebe el pedido [5] |

- **Por etapas:** una actualización puede llegar primero a un porcentaje, subirlo o frenarse. **No existe en la primera publicación** [7].
- **Revisiones:** el pedido de producción suele tardar 7 días o menos, a veces más [5]. La publicación de una versión puede tardar hasta 7 días o más, y no se puede apurar [8].

### Nuestro caso: app nativa con una web que se actualiza sola

La app de Android carga la web publicada (`server.url`). Play lo permite: el código que corre dentro de un WebView queda afuera de la prohibición de actualizarse por fuera de la tienda, siempre que no sirva para saltarse otras políticas [9].

Eso cambia las reglas del juego:

| | Web (casi todo) | Nativo (widgets, descanso, ícono, permisos) |
|---|---|---|
| Cómo sale | Push a `main` | AAB por Google Play |
| Cuándo llega | Al instante, a todos | Después de la revisión, cuando cada teléfono actualiza |
| Por etapas | No (se puede imitar con banderas de Remote Config, hoy apagadas) | Sí, después del primer lanzamiento |
| Volver atrás | Revertir y publicar: minutos | No hay vuelta: se sube una versión nueva |

De ahí salen dos reglas fijas:

1. **La web nueva tiene que andar con el APK viejo**, y el APK nuevo con la web vieja. Ya se hace (la app pregunta la versión del plugin).
2. **Primero sale el APK y después la web** que lo aprovecha.

Y un riesgo: lo que va a `main` llega a la gente sin que Play ni nadie lo mire. Por eso, después del lanzamiento, `main` es "producción" y no se toca para probar.

### La recomendación: un tren mensual con salida de emergencia

| Semana | Qué pasa |
|---|---|
| 1 | Se miran cierres, reseñas y pedidos, y se cierra la lista del mes. Se construye en la rama `prueba` |
| 2 | Se construye |
| 3 | Agustín usa la app de prueba. Si hay algo nativo, se sube el AAB a la prueba interna |
| 4 | Sin cosas nuevas: sólo arreglos. Se manda el AAB a producción (por etapas: 20 % y, si no hay cierres, 100 %). Cuando está en 100 %, se pasa `prueba` a `main` |

- **Día fijo:** se propone el primer martes de cada mes para la web. Si el AAB sigue en revisión, la parte que depende de él espera; el resto sale igual.
- **Lo que no llega, espera un mes.** No se corre la fecha.
- **Errores graves, en el momento.** Grave es: se pierden o se mezclan datos, la app no abre o se cierra, no se puede entrar, un problema de seguridad o privacidad, o algo que Play marca como incumplimiento. Rama desde `main`, arreglo, prueba, publicar, y traer `main` de vuelta a `prueba`.
- **Lo chico que no es grave** (un texto, un color) no justifica saltarse el tren.

**El matiz a la idea de "mensual":** mensual es para lo que la gente ve cambiar. No significa trabajar un mes sin probar: en `prueba` se prueba todos los días. Si en dos o tres meses hay cosas listas esperando, pasar a cada quince días es el paso natural.

## 2. La app de prueba aparte (plan, sin implementar)

**Qué es:** un segundo Modus Fit en el mismo teléfono, llamado "Modus Prueba", con otro ícono, que carga la rama `prueba` y usa datos propios.

### Pasos

| # | Paso | Quién |
|---|---|---|
| 1 | **Rama `prueba`** y un **segundo proyecto en Vercel** ("modus-prueba") del mismo repo, con `prueba` como rama de producción. Da una dirección fija y pública | Claude (Agustín autoriza el conector o lo crea en Vercel) |
| 2 | **Segundo proyecto de Firebase** (`gymapp-prueba`, plan gratis), con su app web y su app de Android `com.modusfit.fitness.prueba`. Entrar con Google activado y el dominio de prueba en "Authorized domains" | Claude; Agustín si pide su sesión |
| 3 | `src/firebase.js` toma el proyecto de variables de armado; sin variables, producción | Claude |
| 4 | Alias `prueba` en `.firebaserc`, para publicar ahí las mismas reglas antes que en producción | Claude |
| 5 | En `android/app/build.gradle`, un tipo de armado `prueba` con `applicationIdSuffix ".prueba"` [10] | Claude |
| 6 | En `android/app/src/prueba/`: nombre, ícono, `google-services.json` propio, `assets/capacitor.config.json` con la dirección de prueba, y un manifiesto que saque los App Links | Claude |
| 7 | `MainActivity` tiene escrita la dirección de producción (para abrir links): pasarla a un valor por tipo de armado | Claude |
| 8 | Registrar en Firebase la huella SHA-1 de la clave que firma el APK de prueba (sin eso, entrar con Google falla) [11] | Claude |
| 9 | Armar el APK (`gradlew assemblePrueba`) e instalarlo por cable o mandando el archivo | Claude arma; Agustín instala |

**No hace falta** una segunda ficha en Play ni pagar nada. La web de prueba se actualiza sola; el APK se vuelve a instalar sólo si cambia algo nativo.

### Riesgos

| Riesgo | Qué hacer |
|---|---|
| La vista previa de hoy está protegida por Vercel (responde 302 al inicio de sesión de Vercel, comprobado hoy): la app de prueba mostraría ese login | Por eso el segundo proyecto: con la protección estándar, su dominio de producción es público [12] |
| Tocar datos reales | Proyecto de Firebase aparte; Firebase aconseja no compartir recursos entre prueba y producción [13]. Antes de dar por buena la app, mirar en la consola que una serie anotada ahí no aparece en la real |
| Las pruebas gastan la cuota gratis de IA de la gente | Claves de Gemini y Groq propias del proyecto de prueba |
| La medición cuenta las pruebas como uso | No poner `VITE_MEDICION_ACTIVA` en el proyecto de prueba |
| Dos apps reclaman los mismos links | El paso 6 los saca de la de prueba |
| Un `npm run cap sync` pisa la configuración | El archivo de prueba vive en `src/prueba/`, que `sync` no toca. Verificarlo al armar |
| El APK de prueba arranca vacío | Cargar un perfil de muestra, o anotar a mano |
| Desde 2027 Google pide verificar al desarrollador también para instalar fuera de la tienda (global desde enero de 2027, empezando por las tiendas; por cable con `adb` no cambia) [14][15] | Instalar por cable, o registrar el paquete de prueba en la cuenta verificada (gratis) |

**Cuándo hacerla:** mientras Google revisa el pedido de producción. Así está lista para el primer mes.

## 3. El calendario

Sin fechas donde decide Google: cada etapa tiene una condición para pasar a la siguiente.

### En paralelo desde hoy: los testers

- Conseguir **12 o más personas que la usen** y que sigan anotadas 14 días seguidos [5].
- Antes de invitar a más, cambiar `probar.html`: hoy dice "abrila un par de veces por semana", y Google rechaza por poco uso [5].
- Anotar qué dijo cada uno y qué se cambió: el formulario lo pregunta [5].
- No sabemos cuántos hay hoy: la API no muestra las listas de mails. Se ve en Play Console.

### Hasta el lanzamiento

| Etapa | Qué entra | Se pasa cuando |
|---|---|---|
| 0. Cerrar lo en curso | Publicar las reglas de bloqueos y después la web de reportar y bloquear. Cambiar `probar.html`. Terminar o soltar rango, notificaciones y voz de Kettle | `origin/main` tiene todo lo terminado y no queda trabajo a medias |
| 1. Fluidez | Cambio de pestañas, primera apertura, bajar y tocar | Ver criterio A |
| 2. Comparación con la competencia | Lista contra Hevy, Strong y otras, dividida en "antes de lanzar" y "después" | La lista "antes" está en cero. Agustín aprueba qué va en cada una |
| 3. Pasar Play | Declaraciones de Play Console, informe previo al lanzamiento, decidir la medición, última versión nativa | Criterios B y C |
| 4. Pedir producción | Congelado: sólo arreglos | Google aprueba. Si pide más pruebas, se vuelve a la 3 |
| 5. Lanzar | Primera publicación a producción (sin etapas [7]) y avisar | La app aparece en la tienda y se instala desde un teléfono que no era tester |

Lo que no sea de estas tres prioridades (diseño épico del rango, notificaciones más vistosas, voz de Kettle) entra antes sólo si ya está terminado; si no, es del primer mes.

### "Listo para lanzar" (propuesta, para que Agustín la confirme)

**A. Fluidez**
- [ ] En un teléfono de gama media o baja, ningún cambio de pestaña deja la pantalla quieta más de 0,2 s, medido como dice `docs/medir-en-telefono.md` (no en el emulador).
- [ ] Agustín la usa tres días en su teléfono y no ve trabas.

**B. Calidad**
- [ ] Cero formas conocidas de perder datos.
- [ ] `npm test` sin fallas, el lint sin errores nuevos, y las pruebas de Playwright de lo tocado.
- [ ] Cero cierres y cero ANR en los últimos 14 días.
- [ ] Informe previo al lanzamiento sin errores.

**C. Play**
- [ ] 12 testers o más, anotados 14 días seguidos, usándola.
- [ ] Todas las declaraciones de "Contenido de la app" en "Completado" (`docs/play-console.md` y `docs/analisis-calidad.md`, sección 8).
- [ ] Política, términos y declaración de datos dicen lo que la app hace hoy (incluido Social con reportes).
- [ ] Registro de opiniones de testers y qué se cambió.

### El primer mes después de lanzar

| Semana | Qué entra |
|---|---|
| 1 | Sólo vigilar: cierres, reseñas, mails y los reportes de Social en la consola. Errores graves, en el día |
| 2 | La lista "después" de la comparación con la competencia: se eligen 3 o 4 cosas. Se arman en `prueba` |
| 3 | Probarlas en "Modus Prueba". AAB a la prueba interna si hay algo nativo |
| 4 | Primer tren: AAB al 20 %, después 100 %, después `prueba` a `main`, con las novedades contadas por Kettle |

Candidatos para ese primer tren: diseño del rango por músculo, notificaciones, voz y animación de Kettle (si no entraron antes), y lo de "después del lanzamiento" del análisis de calidad.

## 4. Pendientes

| Pendiente | Estado | Quién |
|---|---|---|
| Fluidez al cambiar de pestaña | En curso | Claude |
| Reglas de bloqueos y reportes, y después publicar reportar y bloquear | Hecho en local, sin publicar | Claude |
| Revisar `reportes_social` en la consola | Desde que se publique, cada semana | Claude (Agustín decide si hay que sacar a alguien) |
| Gráfico de Evolución y recuadros de Progreso | Lo elegido el 23/12 ya está en `origin/main`; no hay en git otra tanda sin publicar | Claude, si queda algo por ajustar |
| Diseño del rango de cada músculo | En curso, sin nada en git | Claude; Agustín aprueba |
| Notificaciones con más diseño | En curso, sin nada en git. Si es nativo, pide versionCode 36 | Claude; Agustín aprueba |
| Animación y voz de Kettle | En curso, sin nada en git | Claude; Agustín aprueba |
| Cambiar el texto de `probar.html` | Pendiente | Claude |
| Juntar 12 testers que la usen (Grupo de Google o lista) | Pendiente o sin confirmar: no hay grupo cargado en la pista | Agustín |
| Comparación estricta con la competencia | Pendiente | Claude; Agustín decide qué entra |
| Play Console: acceso a la app, clasificación de contenido, ID de publicidad, apps de salud, categoría, comerciante, verificación de desarrollador | No se puede ver por la API | Agustín (Claude le pasa los textos) |
| Informe previo al lanzamiento | Pendiente de mirar | Agustín lo abre; Claude corrige |
| Prender o no la medición antes de pedir producción (cambia la declaración de datos) | Publicada y apagada | Agustín decide, Claude hace |
| Web dentro del APK o `server.url`, y dominio propio (cuesta) | Sin decidir. Se recomienda dejar `server.url` para lanzar | Agustín |
| Micrófono: permiso o dictado del sistema | Para después de producción | Claude |
| IA y Firestore sin sesión (se pueden agotar desde afuera) | Riesgo aceptado | Claude, después |
| Pedir producción y contestar el formulario | Espera los criterios A, B y C | Agustín envía; Claude redacta |
| App "Modus Prueba" | Plan listo (sección 2) | Claude; Agustín instala |
| Gemini pago y Firebase Blaze | A las 1000 descargas | Agustín |

## Fuentes

1. Spotify Engineering, "How We Release the Spotify App" (parte 1): https://engineering.atspotify.com/2025/4/how-we-release-the-spotify-app-part-1
2. Uptodown, versiones de Strava: https://strava.en.uptodown.com/android/versions
3. APKPure, versiones de Strong: https://apkpure.com/strong-workout-tracker-gym-log/io.strongapp.strong/versions
4. Uptodown, versiones de Hevy: https://hevy.en.uptodown.com/android/versions
5. Play Console, requisitos para cuentas personales nuevas: https://support.google.com/googleplay/android-developer/answer/14151465
6. Play Console, pruebas interna, cerrada y abierta: https://support.google.com/googleplay/android-developer/answer/9845334
7. Play Console, lanzamientos por etapas: https://support.google.com/googleplay/android-developer/answer/6346149
8. Play Console, publicar la app (tiempos de revisión): https://support.google.com/googleplay/android-developer/answer/9859751
9. Play, "Device and Network Abuse": https://support.google.com/googleplay/android-developer/answer/16559646
10. Android, variantes de armado: https://developer.android.com/build/build-variants
11. Firebase, entrar con Google en Android: https://firebase.google.com/docs/auth/android/google-signin
12. Vercel, protección de despliegues: https://vercel.com/docs/deployment-protection
13. Firebase, buenas prácticas de proyectos: https://firebase.google.com/docs/projects/dev-workflows/general-best-practices
14. Android, verificación de desarrolladores: https://developer.android.com/developer-verification
15. Android, la expansión de 2027: https://developer.android.com/blog/posts/android-developer-verification-2027
