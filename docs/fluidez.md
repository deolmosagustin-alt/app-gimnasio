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

Queda (procesador 4 veces más lento): la primera visita a Progreso apenas abre, un bloque de 0,4 s, casi todo del navegador preparando cada letra por primera vez; Rutinas recién abierta, algo más lenta que antes de los puntos 4 y 5; y guardar una serie, un bloque de 0,6 a 0,7 s dentro de `handleSave` (React, la animación de la lista y la disposición juntos).

## Lo que se vio en un teléfono y al abrir (24/12, rama `pestanas-pintadas`)

Guiones nuevos: `segunda.mjs <dir> [--causas] [--css=archivo]` (volver a una pestaña ya armada: estilos, pintado, raster y compositor, y qué los invalida; `--css` prueba una regla sin armar de nuevo) y `publicar.mjs <viejo> <A> <B>` (la primera apertura después de publicar, con la versión vieja y su service worker guardados).

1. **Los estilos de la segunda visita eran de la barra, no de la pestaña.** Animaba el color del ícono y la etiqueta, y un color no lo mueve el compositor: 20 elementos recalculados y la barra repintada en cada cuadro. Regla: en algo que se anima, sólo `transform` y `opacity`.
2. **El puntito del reloj de sesión latía sin fin** y componía la pantalla en cada cuadro toda la sesión. En un Galaxy A16, con la app quieta: 1013 cuadros en 7,1 s contra 19 en 8,3 s, y RenderThread de 30 a 1 %. Regla: nada infinito con la app quieta, tampoco un `transform`.
3. **La lista de ejercicios y las pestañas se arman detrás de la mancuerna** (`armarDetras`, en arranque.js), hasta `TOPE_DETRAS_MS`; las que no entran, de a poco después.
4. **El service worker** espera 8 s para guardar la versión nueva, de a un archivo y sin volver a bajar lo que ya bajó la página (de 25 pedidos a 8 en la primera apertura). No cambió cuánto tarda en abrir en la computadora.

No sirvió: dejar las pestañas visitadas pintadas en su propia capa, sacar sombras y desenfoques, y sacar `content-visibility: auto` de los bloques: los mismos milisegundos.
