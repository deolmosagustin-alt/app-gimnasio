# Fluidez: cómo se mide y qué la rompía (23 y 24/12/2026)

Guiones en `scripts/fluidez/` (primero `npm run capturas -- --datos`, que deja el perfil de muestra; `perfil.mjs` lo estira a año y medio y lo trae a hoy). Se corren desde la raíz:

- `armar.mjs <carpeta> [--perfil]`: un armado con los amigos de muestra (con `--perfil`, sin comprimir).
- `cambio.mjs <A> <B> [--v=4] [--modo=recien] [--sesion] [--descanso]`: de toque a barra y a pestaña a la vista, el peor cuadro y el reparto, intercalando las dos versiones.
- `descanso.mjs <A> <B>`: cuánto del hilo principal se va con el descanso corriendo y la app quieta.
- `dato.mjs <A> <B> [--perf]`: tocar + y guardar una serie. `guardar-traza.mjs` y `quien.mjs`: quién lo gasta.
- `paso.mjs <A> <B>`: la misma secuencia (otra rutina, tema, libras) en las dos y compara texto y colores.
- `reloj-prueba.mjs <A>`: el reloj del descanso (corre, pausa, sigue, reinicia, termina).

Lo que la trababa:

1. **NumberFlow en el reloj del descanso.** Cada segundo medía la pantalla y animaba variables 0,9 s en el hilo principal; con el arco del reloj, 99 % ocupado (procesador 4 veces más lento). Ahora `src/reloj-que-gira.jsx` mueve sólo `transform` y el reloj chico se dibuja una vez por segundo: 11 %. No vuelvas a poner NumberFlow en algo que cambia solo todo el tiempo.
2. **App redibujaba la pestaña que dejabas y la que entraba.** La barra lleva su propio estado y cada vista pasa por `vistaEstable`: se redibuja sólo si cambió un dato suyo. Si una vista empieza a leer algo por afuera de sus props (una variable del módulo), sumalo a `alDia` en App o queda vieja.

3. **El muñeco de Progreso medía la pantalla una vez por músculo** (66 recálculos seguidos, 0,3 a 0,7 s), también con la pestaña oculta. Ahora apaga todas, mide una vez y prende todas; oculta, no hace nada.
4. **Cada pestaña se armaba de antemano en un solo bloque** de 0,2 a 0,4 s que caía adentro de otro cambio. Ahora sus piezas se sueltan en tandas de unos 20 ms por rato libre (`piezasDe`, en `PestanaGuardada`).
5. **La lista de ejercicios de Rutina se armaba en una transición.** React junta las transiciones, así que el cambio de pestaña la esperaba. De a un ejercicio por rato libre se la veía "cargar": desde el 24/12 se arma entera en el primer dibujo, detrás de la mancuerna.

Se probó y no sirvió: frenar el armado de antemano mientras cambiás de pestaña (la siguiente llega sin armar) y que Rutina escuche `PestanaActiva` (se redibuja en cada cambio).

Al medir: `armar.mjs` con `SIN_EMOJI=1` saca el 👏, que en Windows carga una letra de 13 MB y en Android no pesa. Una `vis` de 0 quiere decir que no llegó a verse en 1,5 s. Hasta el 24/12 el armado de prueba dejaba Social sin amigos: los números de Social de esa primera tanda son de la pestaña vacía. Con `--todas` se ve cada vuelta: recién abierta, las medianas saltan entre dos modos.

## Guardar una serie (24/12)

Era una sola tarea de 0,6 a 0,75 s: el toque llega pegado al cuadro, y la cuenta, el redibujo y la disposición caían juntos. Ahora:

1. En el toque: la serie se escribe en el teléfono (`setLogs(logs, true)` → `saveProfilesYa`), suena y arranca el descanso.
2. Un cuadro después, el redibujo (`dibujarDespues`, en `src/dibujar-despues.js`). Si tocás o escribís en el medio, se redibuja primero.
3. En el cuadro siguiente, el deslizamiento (`ListaQueSeAcomoda`): el mismo resorte, movido por el compositor. Reemplaza a `motion`, que ya no se usa en la app.

**Si agregás algo a `handleSave`:** lo que cambia la pantalla va adentro de `dibujarDespues`; lo que no puede perderse, antes.

Para comprobar que se guarda lo mismo: `node scripts/fluidez/guardado-igual.mjs <dirA> <dirB>` (13 casos; compara el perfil, el respaldo, el descanso y los sonidos).

## La primera visita (24/12)

Preparar cada letra por primera vez también cuesta en el WebView de Android: 82 ms de mediana en el emulador para los textos de Progreso, la misma proporción que en escritorio contra una cuenta de referencia. No es como Intl o el emoji.

Si abrís una pestaña que todavía no se armó, aparece entera, en un solo cambio. Se probó de arriba para abajo en tandas y se sacó: el corte bajaba, pero se la veía cargar.

Queda (procesador 4 veces más lento): guardar, un pedazo de unos 0,2 s; la primera visita a Progreso, otro de 0,15 s. Nada de esto se midió en un teléfono.

## Lo que se vio en un teléfono y al abrir (24/12, rama `pestanas-pintadas`)

Guiones nuevos: `segunda.mjs <dir> [--causas] [--css=archivo]` (volver a una pestaña ya armada: estilos, pintado, raster y compositor, y qué los invalida; `--css` prueba una regla sin armar de nuevo) y `publicar.mjs <viejo> <A> <B>` (la primera apertura después de publicar, con la versión vieja y su service worker guardados).

1. **Los estilos de la segunda visita eran de la barra, no de la pestaña.** Animaba el color del ícono y la etiqueta, y un color no lo mueve el compositor: 20 elementos recalculados y la barra repintada en cada cuadro. Regla: en algo que se anima, sólo `transform` y `opacity`.
2. **El puntito del reloj de sesión latía sin fin** y componía la pantalla en cada cuadro toda la sesión. En un Galaxy A16, con la app quieta: 1013 cuadros en 7,1 s contra 19 en 8,3 s, y RenderThread de 30 a 1 %. Regla: nada infinito con la app quieta, tampoco un `transform`.
3. **La lista de ejercicios y las pestañas se arman detrás de la mancuerna** (`armarDetras`, en arranque.js), hasta `TOPE_DETRAS_MS`; las que no entran, de a poco después.
4. **El service worker** espera 8 s para guardar la versión nueva, de a un archivo y sin volver a bajar lo que ya bajó la página (de 25 pedidos a 8 en la primera apertura). No cambió cuánto tarda en abrir en la computadora.

5. **Con todo quieto, nada por cuadro** (`quieta.mjs <dir> [ms]`: animaciones vivas y trabajo por segundo en cada pestaña, con y sin sesión, descansando y con el descanso terminado). La onda del cardio repintaba en cada cuadro: ya no corre, se acorta. El descanso terminado cambia los segundos sin girar, y los dígitos del que corre giran 0,4 s y no 0,9.

No sirvió: dejar las pestañas visitadas pintadas en su propia capa, sacar sombras y desenfoques, y sacar `content-visibility: auto` de los bloques: los mismos milisegundos.

**El tope, de 0,8 a 2,5 s** (24/12, "que en esa pantalla de carga se carguen todas las pestañas"). Con 0,8 s entraban las cinco sólo en una computadora rápida; con el procesador 2 a 4 veces más lento, 2 o 3. Con sesión, mediana de 3, procesador 3 veces más lento: el peor cuadro al entrar a Social, de 333 a 83 ms; la app aparece a los 5,5 s y no a los 4,5 (2 veces más lento: 3,4 contra 3,3). Sin medir en un teléfono. Es lo que React recomienda para pestañas: dibujarlas ocultas de antemano (react.dev/reference/react/Activity, "Pre-rendering content that's likely to become visible").

## La pestaña, en el mismo toque (28/12, "siguen trabando un poco las pestañas")

1. **La barra muestra la pestaña ella misma** (`mostrarPestanaYa`, en App.jsx): si ya está armada (`data-armada`), le cambia `hidden` a mano en el toque y React se pone al día después, dejando lo mismo. Antes se esperaba a que React redibujara. Si tocás otra en el medio manda la última (`PESTANA_PEDIDA`). Los títulos de todas están siempre (`.titulo-de`): para una prueba, `.titulo-pagina:visible`.
2. **El escaneo del muñeco** eran 66 músculos con `filter` propio, repintados en cada cuadro durante 1,2 s, justo al entrar a Progreso. Ahora son dos copias quietas detrás de una ventana que baja (`escanearFigura`): sólo `transform`. Y sale siempre: el observador se arma con la pestaña a la vista (`AlVerElMuneco`); puesto detrás de la mancuerna, a veces no avisaba.

Medido en Chrome de escritorio, procesador 4 veces más lento, con sesión, dos corridas intercaladas de 3 vueltas (`toque.mjs <dirA> <dirB> --v=3`), del toque a la pestaña dibujada. Primera entrada a Progreso: 393 y 382 ms → 236 y 181. Al volver: Progreso 196 y 181 → 152 y 124; Kettle 168 y 186 → 110 y 111; Social 179 y 142 → 105 y 122; Rutina 169 y 157 → 152 y 139; Rutinas quedó igual. El peor cuadro al volver a Rutina, de 61 y 57 a 38 y 26. La primera de Social dio una vez mejor (168 → 139) y otra peor (106 → 234): ahí no se puede decir nada. **Sin medir en un teléfono.**

Pruebas: `node scripts/probar-pestanas.mjs [dir]` (también a los apurones, con el procesador 6 veces más lento). `vivas.mjs <dir>` dice qué se anima al entrar a cada pestaña.

**Con el dedo apoyado** (28/12, a la noche): la pestaña que tocás se calcula, invisible, antes de que sueltes (`prepararPestana`, clase `.por-verse`), y el reloj de sesión de arriba ya no se vuelve a armar al entrar y salir de Rutina. Mismo método, 4 vueltas, de soltar el dedo a verla: la primera entrada baja en las cinco (Progreso 258 → 190 ms, Rutinas 263 → 168, Social 190 → 120, Rutina 173 → 133, Kettle 127 → 107). Al volver no cambia (106 a 175 ms contra 125 a 162): ahí queda poco por sacar. El peor cuadro no mejoró. Sin medir en un teléfono.

## Cambiar de día y de sección (29/12, "que los cambios sean limpios")

Antes, al pasar de Push a Pull se borraba y volvía a armarse la sección entera, con la pared, el piso y la barra. Ahora el nombre y los discos cambian con la píldora y la lista viene detrás (`useDeferredValue`). Medido en Chrome de escritorio, procesador 4 veces más lento, 4 vueltas intercaladas, con la computadora ocupada (`node scripts/fluidez/dias.mjs <dirA> <dirB> --v=4`): del toque a que cambia el nombre, de 485 a 82 ms; la tarea más larga, de 222 a 200 (ruido). Dibujar todo de una sola vez daba 282 ms y una tarea de 283. Todo con `startTransition` daba 535. La pestaña de abajo aparece con opacidad en 160 ms: sin costo medible (`toque.mjs`, ±20 ms para los dos lados). Sin medir en un teléfono.

## Con la señal colgada y las insignias (31/12)

`node scripts/probar-sin-senal.mjs <dir> [dir]`: la segunda apertura, sin señal y con un servidor que no contesta. El service worker espera la red 0,8 s y no 1,5: con la señal colgada, de 3,2 a 2,5 s (Chrome de escritorio, mediana de 3, una corrida por versión, con la computadora ocupada); sin señal, igual (1,6). Si la página nueva tarda más de 0,8 s, se abre la guardada y la nueva queda para la próxima. Las insignias pasaron de PNG en `/public` (785 KB, no se guardaban y sin señal salían como círculos) a WebP en `src/insignias` (54 KB), con el apagado del color ya adentro. Los PNG viejos quedan un tiempo en `/public` para quien tenga abierta la versión anterior.

**En el teléfono de Agustín:** el catálogo tiene un Galaxy A55 con Android 16 (`a55xzh`, versión `36`). `.taste-skill/lab/` tiene el recorrido: `armar-tel.mjs nombre=. nombre=<carpeta>`, `apk-tel.sh`, `telefono-tel.cjs`. Por toque anota cuándo se ve, el peor hueco y en qué se fue cada cuadro largo. El cupo de diciembre se había gastado, y a las 00:00 UTC del 1/1 seguía sin renovarse.

## Las secciones de Progreso quedan armadas, y el movimiento con dirección (31/12)

`SeccionGuardada`: una sección que ya abriste no se vuelve a dibujar al volver. Del toque a que responde, 188 → 89 ms; el contenido, 183 → 139; el peor cuadro, 169 → 104 (Chrome de escritorio, procesador 4 veces más lento, 4 vueltas intercaladas: `node scripts/fluidez/rieles.mjs <dirA> <dirB> --v=4 --solo=Progreso`). Las pestañas entran deslizándose 36 px: con sesión, 4 vueltas contra la versión anterior, los tiempos quedaron parejos o algo mejores (diferencias dentro del ruido). Las cuentas del rango se hacen una vez por historial (`recordarPorLogs`). Nada de esto se midió en un teléfono.
