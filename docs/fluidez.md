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

Queda: recién abierta, mientras se arman las otras pestañas, hay cortes de más de 0,3 s; y guardar una serie todavía bloquea unos 0,7 s con ese freno.
