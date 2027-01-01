# Play Console: lo que no tiene API, listo para pegar

Preparado el 03/11/2026 para el lanzamiento. Todo esto se carga a mano en Play Console (la API de Google Play no lo permite). Cada apartado dice dónde está y qué poner.

## 0. Antes que nada: la 1.0.25

1. Android Studio › Build › Generate Signed App Bundle › Android App Bundle › release. El almacén, el alias y las contraseñas ya están cargados: tocás Siguiente y Crear. Queda en `android/app/release/app-release.aab`.
2. Avisale a Claude: la sube a la prueba cerrada con `npm run play -- subir android/app/release/app-release.aab --pista alpha`.

Revisado el 03/11: compila, apunta a Android 16 (API 36) y ya no pide el ID de publicidad. Sus permisos: cámara (el QR), micrófono (dictarle al Entrenador IA), notificaciones, alarmas exactas y notificaciones destacadas (el descanso), arranque del teléfono (reprogramar el descanso) e internet.

## 1. ID de publicidad

**Dónde:** Política y programas › Contenido de la app › ID de publicidad.
**Qué poner:** "¿Tu app usa un ID de publicidad?" → **No**. Hacerlo después de que la 1.0.25 reemplace a la 1.0.24 (la 1.0.24 todavía lo pedía).
Cuando se prendan los anuncios (a las 1000 descargas) vuelve a ser **Sí**, con el SDK de AdMob.

## 2. Acceso a la app

**Dónde:** Contenido de la app › Acceso a la app › "Todas las funciones o algunas están restringidas".
**Instrucciones para la revisión (pegar):**

> La app funciona sin cuenta: en la primera pantalla, tocá "Crear perfil sin Google", escribí un nombre y tocá Continuar (el PIN es opcional). Después elegí "Empezar con esta" y los días. Así se usan Rutina, Progreso, Rutinas y Kettle, el entrenador con IA.
> Social (amigos, ranking, aplausos) necesita iniciar sesión con cualquier cuenta de Google: tocá "Continuar con Google" en la primera pantalla. No hace falta ninguna cuenta especial ni datos de prueba.

## 3. Apps de salud

**Dónde:** Contenido de la app › Apps de salud.
**Qué marcar:** "Actividad física y fitness" (registro de entrenamientos de fuerza, progreso y medidas corporales).
**No marcar:** nada médico (no diagnostica ni trata enfermedades) ni Health Connect (la app no lo usa).
**Si pregunta por la IA:** el Entrenador IA da consejos generales de entrenamiento con reglas de seguridad (ante dolor o síntomas de alarma deriva a un profesional) y avisa debajo de cada respuesta "No reemplaza el consejo de un profesional de la salud".

## 4. Categoría y etiquetas

**Dónde:** Presencia en la tienda › Configuración de la tienda.
**Categoría:** Salud y bienestar.
**Etiquetas (hasta cinco):** las que más encajan entre las que ofrece Play: Entrenamiento de fuerza, Gimnasio, Seguimiento de entrenamientos, Ejercicio, Fitness.

## 5. Condición de comerciante (ley europea de servicios digitales)

**Dónde:** Configuración › Detalles de la cuenta de desarrollador (o el aviso en Inicio).
**Qué poner, hoy:** **No soy comerciante** (la app es gratis, sin cobros ni anuncios).
**A las 1000 descargas,** cuando se prendan el cobro y los anuncios, pasa a **Soy comerciante**, y Play pide mostrar en la ficha una dirección y un teléfono o mail de contacto.

## 6. Verificación de desarrollador

**Dónde:** Inicio (aviso de "Verificación de desarrolladores").
Revisar que el paquete `com.modusfit.fitness` figure registrado. Si pide verificar identidad, lo hacés vos con tu documento.

## 7. La prueba cerrada y el paso a producción

- Hacen falta **12 testers durante 14 días seguidos** (cuenta personal). Link para sumarse: https://play.google.com/apps/testing/com.modusfit.fitness (los pasos, en `probar.html`).
- Para cargarlos más rápido: creá un Grupo de Google (groups.google.com), pasale el mail del grupo a Claude y lo suma a la pista con `npm run play -- testers --pista alpha --grupo <mail>`. Quien entra al grupo queda como tester.
- Pasados los 14 días con 12 personas, en Play Console aparece "Solicitar acceso a producción": son tres preguntas sobre la prueba (cuántos testers, qué cambiaste con lo que dijeron, si la app está lista). Claude te prepara las respuestas con lo que haya pasado en la prueba.

## 8. Notas de la versión 1.0.25 (pegar en la pista)

> Ahora el descanso se ve en la barra de arriba y en la pantalla bloqueada, con pausa y +15 s. El código QR de tu perfil abre la app con cualquier cámara. Arreglamos un cierre al guardar una imagen. Y la app ya no pide el ID de publicidad.

## 9. Notas de la versión 1.0.26 (versionCode 27)

> La notificación del descanso ahora se expande: al bajarla ves la serie que sigue, cuánto dura el descanso y a qué hora termina.

## 10. Pedir acceso a producción (31/12/2026)

Visto en Play Console el 31/12: los tres requisitos están tildados y "Solicitar acceso a producción" se puede tocar. "Contenido de la app" no pide nada. Queda declarar la condición de comerciante antes de febrero de 2027. Dispositivos activos en 28 días: **3**. Google ya pidió "más pruebas" una vez, y la poca participación es uno de los motivos que nombra (support.google.com/googleplay/android-developer/answer/14151465).

El formulario guarda las respuestas del pedido anterior. Lo que conviene cambiar (cada casillero, hasta 300 caracteres). Agustín confirma que es cierto antes de mandarlo:

- **Interacciones de los testers** (hoy: "Informacion de bugs, funciones a aplicar…"): > Registran sus entrenamientos en el gimnasio: series, pesos y descansos, y miran su progreso. Es el uso que esperamos de cualquier usuario. Lo que menos usan es la parte social, porque necesita que tus amigos también tengan la app.
- **Comentarios y cómo los juntaste:** > Por WhatsApp y en persona. Pidieron anotar en kilos o libras, buscar ejercicios aunque no se escriba el nombre exacto, elegir de a cuánto sube cada máquina y que las pestañas cambien más rápido. Anotamos cada pedido y lo que se hizo.
- **Cambios por la prueba:** > Kilos y libras, buscador que entiende apodos y errores, salto de peso por máquina, arreglo de un cierre al guardar imágenes, cambio de pestañas más rápido, uso sin señal, y reportar y bloquear personas en la parte social.
- **Cómo decidiste que está lista:** > Play no registra cierres ni bloqueos en los últimos 14 días. Cada versión pasa más de 600 pruebas automáticas y recorridos completos de la app, y se usa en entrenamientos reales antes de publicarla.
- **Qué hiciste distinto esta vez:** > Cambiamos la guía de los testers: ahora les pide entrenar con la app y contar qué cambiarían, no sólo instalarla. Publicamos ocho versiones, de la 1.0.32 a la 1.0.39, con arreglos y pedidos de la prueba.
