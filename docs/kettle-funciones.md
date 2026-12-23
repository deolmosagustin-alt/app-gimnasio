# Lo que se hace a mano en la app y lo que puede hacer Kettle

22/12/2026. Sirve para la guía completa y para que ninguna función quede sin su acción: **una función nueva de la app entra en esta tabla con su acción de Kettle, o con el motivo de por qué queda afuera.**

"Antes" es lo que Kettle podía hasta el 22/12; "Ahora", la acción que lo hace (`src/kettle-prompt.js` las describe, `buildActionPlan` en `src/App.jsx` las arma).

## Cómo se aplica

- Kettle propone; la receta muestra el antes y el después ("8 × 90 → 8 × 80 kg, lunes 7/12") y se aplica con el botón. Después queda **Deshacer** (en las tres últimas propuestas aplicadas de la charla).
- Deshacer sólo vuelve atrás si eso no cambió después; si cambió, lo dice y no toca nada.
- **Lo que no se deshace, y la receta lo avisa antes:** finalizar la sesión, cambiar en qué semana del ciclo estás, eliminar la rutina activa y activar otra rutina con una sesión en curso.
- Si hay más de una serie posible, la app pregunta cuál con botones, sin gastar otra consulta.
- Lo que Kettle borra (o corrige) no vuelve desde otro teléfono con la misma cuenta, y Deshacer también se respeta allá: lo anota `anotarBajas` (`src/nube.js`) en cualquier cambio del perfil, así que una acción nueva no tiene que hacer nada.
- Las fechas viajan como las dijo la persona ("el lunes", "ayer", "14/12") y las calcula la app.

## Rutina

| A mano | Antes | Ahora |
|---|---|---|
| Anotar una serie de hoy | Sí | `registrar_marca` |
| Anotar varias juntas o un día olvidado | No | `registrar_marca` con `fecha` y `series` |
| Anotar cada lado, o cardio | No | `registrar_marca` con `repsIzq` y `repsDer`, o `minutes` |
| Corregir una serie, de cualquier día | No | `corregir_serie` (peso, reps, lados, esfuerzo, minutos) |
| Borrar una serie | No | `borrar_serie` |
| Pasarla a otro ejercicio o a otro día | No existe a mano | `mover_serie` |
| Corregir el récord | Sólo el cargado a mano | `corregir_record`: si salió de una serie, corrige esa serie; `quitar` saca el cargado a mano |
| Iniciar o finalizar la sesión | Sí | `iniciar_sesion`, `finalizar_sesion` |
| Reiniciar un día (lo de hoy) | Sí | `restablecer_dia` |
| Sumar un ejercicio sólo por hoy, o quitarlo | Sólo sumar | `sumar_hoy` (`quitar`) |
| Hacer la descarga esta semana o saltearla | Sí | `descarga_esta_semana` |
| Nota de un ejercicio | Sí, sin ver la anterior | `ajustar_ejercicio` (`nota`) |
| De a cuánto sube, cada lado por separado, el descanso entre lados | Con dos acciones | `ajustar_ejercicio` |
| Bajadas de un dropset y mini-series de un rest-pause | No | No: se anotan en la serie |
| Reloj del descanso | No | No: hay que hacerlo en el momento, con un toque |

## Rutinas

| A mano | Antes | Ahora |
|---|---|---|
| Crear, activar, renombrar, duplicar, eliminar | Sí | `crear_rutina`, `activar_rutina`, `gestionar_rutina` |
| Agregar, quitar o cambiar un ejercicio | Sí | `editar_rutina_activa` |
| Agregar uno que no está en el catálogo | No | `editar_rutina_activa` (`agregar`: se crea como propio) |
| Cambiar series y rango | De todo el ejercicio | `ajustar`, también de una sola serie |
| Tipo de serie (dropset, rest-pause) | No | `ajustar` con `tipo` |
| El orden, o pasarlo a otro día | No | `mover` |
| Superserie | No | `superserie` |
| Sumar, renombrar o sacar un día | No | `editar_dia` |
| Cronograma | Sí, sin ver lo anterior | `cambiar_dia_semana` |
| Calentamiento de un día | Sí | `generar_calentamiento` |
| Peso de cada mancuerna o el total | No | `ajustar_ejercicio` (`dosMancuernas`) |
| Color de un día, el orden de los días | No | No: es visual, se hace mirándolo |
| Importar de una foto o un archivo | No | No: hay que elegir la foto o el archivo |

## El plan

| A mano | Antes | Ahora |
|---|---|---|
| Planificar un ejercicio o la semana | Sí | `planificar_progresion`, `planificar_semana` |
| Pausar o reanudar, entero o de un ejercicio | No | `gestionar_plan` |
| Quitar el plan | No | `gestionar_plan` (`quitar`) |
| Seguir el plan en el ciclo nuevo | No | `gestionar_plan` (`seguir`) |
| Volver de un parón (10 % menos desde las 3 semanas) y la progresión de cada lado | Lo hace la app sola | No lleva acción: lo explica, y `hoy.series` le llega con las mismas cuentas de Rutina (`propuestaDeSerie`, `metaDeHoy`) |

## Progreso

| A mano | Antes | Ahora |
|---|---|---|
| Anotar una medida | Sólo de hoy, sin el peso | `agregar_medida` con `fecha`; el peso de hoy, `editar_perfil` |
| Corregir una medida (también el peso) | No | `corregir_medida` |
| Borrar una medida | No | `corregir_medida` (`borrar`) |
| Marcar una semana | Sí | `marcar_semana` |
| Corregir cuánto duró una sesión, o qué día era | No | `corregir_sesion` |
| Borrar un día del Historial | No | `borrar_dia` |
| Fotos | No | No: hay que elegir la foto |

## Perfil

| A mano | Antes | Ahora |
|---|---|---|
| Sexo y peso | Sí | `editar_perfil` |
| Cumpleaños y altura | No | `editar_perfil` |
| Ciclo: semanas, descarga | Sí, sin ver lo anterior | `config` |
| Semana de adaptación; en qué semana estás | No | `config` |
| Descansos largo y corto, aviso, arranque solo | Sí | `config` |
| Descanso entre ejercicios, pantalla encendida, modo gimnasio, sonidos | No | `config` |
| Qué ves al registrar | Sí | `config` |
| Los tres formatos de la serie; los kilómetros | No | `config` (`formato`, `showKm`) |
| Recordatorio y resúmenes | Sí | `config` |
| Avisos de Social, de un amigo que entrena, la imagen de cada récord | No | `config` |
| Tema y unidad | Sí | `config` |
| Tamaño de letra, zoom, cómo se mide el rango | No | `config` |
| Suplementos: sumar y anotar la toma | Sí | `suplemento` |
| Suplementos: sacar, cambiar las tomas, desanotar | No | `suplemento` |
| Suplementos: el color y la forma de uno cargado | No | No: es visual |

## Afuera, a propósito

- **Borrar el perfil o la cuenta, y borrar todo el historial.** No tiene vuelta: se hace a mano.
- **Pagos y códigos de regalo.**
- **Mandar algo a otras personas** (compartir, invitar, aplaudir, retar, proponer una rutina) **y tocar datos de amigos.**
- **Qué ven tus amigos (la privacidad de Social).** Se decide mirándolo, no por chat.
- **Reportar, bloquear y desbloquear a una persona, y aceptar las normas de Social.** Es sobre otra persona: lo hace uno mismo, desde los tres puntos de su perfil. A Kettle no le llega nada de Social.
- **El nombre y la foto, el PIN, vincular Google, "Medir el uso de la app" y los permisos del teléfono.** Son de la identidad o la privacidad de la persona.
- **Marcar una semana como enfermedad o lesión.** Sería un dato de salud, que no está declarado en Play.

## El análisis

`src/kettle-balance.js`, sin IA:

- `planeadoContraHecho` cruza el cronograma y la rutina con lo que anotaste: qué días faltaron y hace cuánto, qué ejercicios salteás, qué sube, qué está quieto y qué baja (el 1RM estimado de las últimas tres veces contra las tres de antes), y arma los próximos pasos que la app sabe aplicar. A la IA le llega en pocas líneas (`planVsHecho`) y propone uno con `{"type":"paso","id":"p1"}`.
- `loQueDiriaKettle(profile, pantalla, { cycleStart })`, en `src/App.jsx`: lo más útil que Kettle tendría para decir en esa pantalla (`rutina`, `progreso`, `rutinas`, `perfil`, `entrenador_ia`), o `null`. Devuelve `{ id, texto, etiqueta, accion, pregunta, prioridad }`. No llama a la IA ni gasta cupo. `accion` se aplica con `planDeKettle(accion, ctx)`, igual que en el chat; `pregunta` es lo que conviene dejar escrito si hace falta hablarlo; `id` cambia con el hallazgo y sirve para no repetir uno cerrado. Todavía no se muestra en ninguna pantalla.

La recomendación de que corregir sea fácil viene de la guía 9 de Microsoft para interacción con IA ("Support efficient correction", CHI 2019).

## Lo que contesta sin IA

`respuestaExacta` (`src/kettle-pregunta.js`): el récord de un ejercicio, la última vez que lo hizo, qué toca hoy, con cuánto peso arranca hoy, cuántos días entrenó (esta semana, la pasada, un mes, el año) y el último pesaje. No gasta cupo y anda sin señal. Si la pregunta tiene algo más, va a la IA.

## Quién puede usar la IA, y con cuál

Desde los 18 años (23/12/2026). `src/ia-permiso.js` lo calcula en el teléfono con el cumpleaños; si falta, se pide una vez antes de la primera consulta (`EdadParaIA`). Al servidor le llega sólo `adulto: true`; sin eso contesta 403 y no llama a nadie. Toda llamada nueva a la IA pasa por `fetchIA`, y llama antes a `permisoIA(lugar)` para decir qué se puede hacer sin ella.

| Sin IA | Qué queda |
|---|---|
| Kettle | El récord, la última vez, qué toca hoy (`respuestaExacta`), el "?" y las novedades |
| Planificar con IA | El plan con la regla del entrenador (`planDeEntrenador`) |
| Importar una foto | Pegar el texto |
| Crear una rutina | Las rutinas armadas, o a mano |
| Calentamiento | El que propone la app, o elegirlo de la lista |

El país lo mira el servidor (`api/_region.js`, la cabecera de Vercel). Gemini, donde su plan gratis se puede usar; en el Espacio Económico Europeo, el Reino Unido, Suiza, los demás países y cuando no se sabe, sólo Groq, con el pedido recortado (`api/_liviano.js`: su plan gratis no acepta más de 8.000 tokens por minuto) y hasta dos fotos por vez. En Cuba, Irán y Corea del Norte, ninguna.

Fuentes, leídas el 23/12/2026: aistudio.google.com/docs/terms y /docs/available-regions; console.groq.com/docs/legal/services-agreement.
