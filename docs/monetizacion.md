# Monetización de Modus Fit: anuncios que molesten poco, Premium y medir a cada usuario

Revisión del 18/12/2026, como especialista en precios y monetización de apps. Es la estrategia escrita y lista para aplicar; **nada de esto está prendido**. El cobro y los anuncios siguen apagados (`VITE_COBRO_ACTIVO` y `VITE_ANUNCIOS_ACTIVOS` sin poner, ver `docs/suscripcion.md`), y las reglas del usuario siguen igual: **ninguna función se bloquea en el plan gratis**, y nada se prende sin su pedido.

Pedido: lanzar gratis con todo y con anuncios que molesten muy poco, reinvertir esa plata en publicidad para crecer, estudiar a cada usuario sin exprimirlo (la idea de Block Blast, adaptada) y revisar los precios de Premium y el umbral de las 1000 descargas.

## Repaso del 23/12/2026

Se revisó contra el código y las fuentes de ese día. Los números corregidos ya están en su lugar más abajo; acá, lo que cambia el plan. **Nada se aplicó: son propuestas.**

**1. La IA cuesta más de lo estimado, y Premium puede dar pérdida.** El pedido de Kettle pesa hoy unos 22 KB (unos 6.500 tokens) y contesta casi siempre Flash-Lite. Con los precios vigentes (Gemini 3.5 Flash-Lite: US$ 0,30 por millón de tokens de entrada y 2,50 de salida) son **unos US$ 0,003 por consulta** (antes acá decía 0,002, y `suscripcion.md` decía 0,01). Es una estimación: falta medir los tokens reales. Si contestara Flash, desde el 01/01/2027 saldría unas cuatro o cinco veces más.

| Plan | Queda por mes, neto | Consultas por mes que cubre |
|---|---|---|
| Anual, Argentina (4,99) | US$ 0,35 | unas 118 (4 por día) |
| Anual, España (12,99) | US$ 0,92 | unas 300 (10 por día) |
| Anual, EE. UU. (17,99) | US$ 1,27 | unas 425 (14 por día) |

Quien use las 40 todos los días cuesta unos US$ 3,60 por mes: más que cualquier plan. Pocos lo harán, pero es el uso que Premium invita. **Propuesta:** antes de prender, medir cuántas usa la gente; si hace falta, prometer 30 por día o un tope mensual. Una promesa se puede agrandar después de vender; achicarla no.

**2. Las condiciones de Gemini condicionan todo lo demás** ([vigentes desde el 23/03/2026](https://ai.google.dev/gemini-api/terms)):
- **Sólo para mayores de 18**, también con el plan pago: prohíben usarlo en apps dirigidas a menores o a las que sea probable que entren. Los términos de Modus Fit dicen 13. Pagar no lo resuelve. Mientras Premium venda sobre todo IA, a un menor no se le puede vender: o Kettle pasa a ser para mayores de 18 (y el paywall no se le ofrece a los demás), o se cambia de proveedor.
- **En Europa, Suiza y el Reino Unido exigen el plan pago.** España entonces va recién después de activar la facturación, o con Kettle apagado ahí. La prueba de US$ 100 de publicidad en España depende de esto y del permiso para medir, que en Europa todavía no existe: conviene empezarla sólo en EE. UU.
- Con el plan gratis piden no mandar datos personales. Es otra razón para que la facturación vaya **antes** que el cobro y no junto con él.

**3. Hoy cualquiera se puede poner Premium solo.** `premiumRegalo` vive en el perfil, que escribe el teléfono, y el cupo de IA se cuenta en el localStorage. Además, la regla de `codigos` acepta cualquier fecha en `usadoEn`: un código de 30 días canjeado con una fecha futura dura años. Con el cobro apagado no se gana nada. Prendido, lo que cuesta plata es la IA, así que **el control va en el servidor**:
- `api/ia.js` pide el token de Firebase, lo verifica y cuenta las consultas por cuenta;
- Premium se decide ahí, con lo que diga RevenueCat para ese uid o con `codigos/{código}.usadoPor`, nunca con lo que mande la app;
- la regla de `codigos` exige que `usadoEn` sea la hora del servidor;
- si se guarda el resultado, va en un documento aparte (`premium/{uid}`) que la app sólo lee. No sirve un campo en `users/{uid}`: la app sube el perfil entero y lo pisaría.
- Quien usa la app sin Google no tiene uid: hace falta el inicio de sesión anónimo de Firebase, o pedir Google para comprar.

Que alguien se saque los anuncios a mano sólo lo afecta a él: no vale la pena perseguirlo.

**4. Premium antes que los anuncios vende una sola cosa.** La sección 7 prende Premium en la etapa 1 y los anuncios en la 2. Sin anuncios, el paywall no puede prometer sacarlos y queda sólo "más consultas". O van juntos (la decisión del 03/11), o lo estético tiene que estar listo antes.

**5. La web y los APK viejos.** Al prender la bandera, el cupo baja a 15 también para quien no puede comprar (la web y las versiones sin el plugin). Conviene prender recién cuando la versión con la tienda ya le llegó a casi todos, o que ahí siga el cupo de antes.

**6. La medición ya está programada** (18/12, `src/medicion.js`): Analytics y Remote Config de la web, apagados con `VITE_MEDICION_ACTIVA`. La etapa 0 no necesita un APK nuevo. No mide en Europa.

**Lo que no se pudo comprobar:** el precio mínimo de Play por país (la tabla de Google carga con JavaScript) y nada contra la tienda real.

## Lo esencial, en diez renglones

1. **Primero medir, después cobrar.** Hoy la app no mide nada: no se sabe cuánta gente vuelve al día 7 ni al 30. La medición ya está programada y apagada (`src/medicion.js`): prenderla es lo primero, aunque los anuncios tarden meses.
2. **Los anuncios en Latinoamérica dejan muy poco**: alrededor de **US$ 0,013 por usuario activo por mes**. No llegan a pagar la IA de ese usuario (unos US$ 0,018), menos todavía publicidad. Con 10.000 usuarios activos por mes, anuncios y Premium juntos dejan del orden de **US$ 200 a 500 por mes**, según el escenario, antes de restar unos US$ 180 de IA.
3. **Por eso la publicidad paga no se financia sola en Latinoamérica.** La plata que entre conviene ponerla primero en crecer gratis (la ficha de Play, invitar por WhatsApp, compartir) y en pruebas chicas de campañas sólo donde Premium se pague (España y EE. UU.).
4. **Período de captación sin anuncios**: nadie ve un anuncio hasta tener **8 entrenamientos terminados y 21 días** desde que instaló (lo que se cumpla último). Quien ya usa la app hoy (los testers) queda como **socio fundador**, sin anuncios durante un año.
5. **Formatos**: un **banner chico** sólo en las pantallas de mirar (Progreso, Social, Rutinas), **un intersticial por día como mucho, al cerrar el ticket**, y un **video a elección** para sumar consultas a Kettle cuando se acaba el cupo. Nunca con una sesión abierta, en el descanso, en la bienvenida, en los resúmenes ni al abrir la app.
6. **Un tope que se adapta a la fatiga de cada uno**: si alguien entrena menos que su costumbre o cierra la app justo después de un anuncio, baja de nivel (menos anuncios o ninguno) durante dos semanas. Todo con números que se cambian desde Remote Config sin publicar.
7. **Un 10 % de la gente nunca ve anuncios** (el grupo de control): es la única forma de saber cuánta retención cuestan.
8. **Precios**: los de hoy están bien para empezar. Cambiaría dos cosas: **dos planes en vez de tres** (sacar el semestral) y, más adelante, probar un **pago único de por vida**. El anual a US$ 19,99 en EE. UU. y España queda como prueba, no como cambio.
9. **Premium suma comodidad, nunca funciones**: sin anuncios, más IA, y lo estético (colores del carnet y de la barra, la calcomanía de socio en Social, el ícono de la app).
10. **El umbral de las 1000 descargas se cambia** por uno de uso: la app en producción, la medición andando seis semanas y **300 usuarios activos por semana**, o antes si la IA gratis se agota seguido.

---

## 1. Cuánto puede dejar cada usuario (con datos)

### Los precios de los anuncios (eCPM: dólares por cada mil anuncios vistos, Android)

| Lugar | Banner | Intersticial | Video recompensado | Fuente |
|---|---|---|---|---|
| Latinoamérica (región) | 0,08 | 1,25 | 1,75 | Appodeal, *The Latest eCPM Report 2025* (oct-dic 2024, 100.000 apps) |
| Argentina, Colombia (estimado) | 0,10 | 1,10 | 2,50 | appadrevenue.com, eCPM por país (base abr-jun 2024; marcado como estimación) |
| México | 0,29 | 3,10 | 3,44 | ídem, medido |
| Brasil | 0,40 | 2,79 | 3,08 | ídem, medido |
| Europa (región) / España (estimado) | 0,17 / 0,28 | 3,60 / 3,50 | 5,10 / 8,00 | Appodeal 2025 / appadrevenue |
| EE. UU. | 0,60 | 12,30 | 13,20 | Appodeal 2025 |
| EE. UU. (otra medición) | 1,18 | 16,15 | 30,25 | Tenjin, Q2 2024; Tenjin 2026 da 16,49 para el recompensado en Android |

Son datos de juegos sobre todo; una app de fitness suele andar parecido o un poco mejor (anunciantes de salud). **Hay que reemplazarlos con los de la cuenta de AdMob en el primer mes.** No se encontró un eCPM confiable por país para los anuncios de apertura (*app open*); igual no se usan (ver más abajo).

### La retención de las apps de fitness

- Día 1: **27 %** en Salud y fitness (Adjust, 2024). Android en general: 24 % al día 1, 11 % al día 7 y 6 % al día 30 (Adjust).
- Día 30: **3 %** en Salud y fitness (Business of Apps, actualizado el 15/12/2026).
- No se encontró un día 7 propio de la categoría: se usa el general de Android (11 %).

Una app de gimnasio que se usa tres veces por semana puede estar bastante por encima de ese 3 %, pero **hoy no se sabe**: por eso medir es lo primero.

### La suscripción en la categoría

- Salud y fitness tiene el mayor ingreso por instalación a 60 días (mediana US$ 0,63) y el mayor valor por pagador al año (mediana US$ 16,44). En Latinoamérica el ingreso por instalación es de los más bajos (mediana US$ 0,06 a 0,09). Freemium convierte el 2,18 % de las descargas a pago (mediana), y los precios bajos convierten menos que los altos (1,5 % contra 2,7 %). El 67 % de las suscripciones de fitness son anuales. Prueba a pago: mediana 39,9 % en la categoría y 25 % en Latinoamérica. (RevenueCat, *State of Subscription Apps 2025*.)

### La cuenta por usuario activo

Supuestos de un usuario que ya ve anuncios (pasó la captación): 12 días activos por mes; por día activo, 3 banners vistos (unos 3 minutos fuera del entrenamiento, con el banner que se renueva cada 60 s), 0,6 intersticiales (uno al cerrar el ticket los días que entrena) y 0,05 videos (pocos se quedan sin consultas).

| Por usuario activo, por mes | Latinoamérica | España | EE. UU. |
|---|---|---|---|
| Anuncios (si ve anuncios) | **US$ 0,013** | US$ 0,035 | US$ 0,12 |
| Premium (2 % paga el anual, neto de la comisión del 15 %) | US$ 0,007 (AR) a 0,011 (MX) | US$ 0,018 | US$ 0,025 |
| Costo de la IA (6 consultas por mes, ~US$ 0,003 cada una con facturación) | ~US$ 0,018 | ~US$ 0,018 | ~US$ 0,018 |

**Lectura**: en Latinoamérica, los anuncios de un usuario pagan unos dos tercios de su IA; con Premium, el promedio apenas la cubre. En España, Premium y anuncios dejan unas 2,5 veces más por persona, y en EE. UU., unas 7.

### Escenarios (por mes, con la mezcla de hoy: 85 % Latinoamérica, 10 % España, 5 % EE. UU.; el 60 % de los activos ve anuncios)

| Usuarios activos por mes | Conservador (2 % a pago) | Base (3 % a pago, banner mejor ubicado) | Optimista (4 % a pago, 30 % de España y EE. UU.) |
|---|---|---|---|
| 1.000 | US$ 20 | US$ 30 | US$ 50 |
| 10.000 | US$ 200 | US$ 300 | US$ 500 |
| 100.000 | US$ 2.000 | US$ 3.000 | US$ 5.000 |

A restar: la IA (~US$ 18 por cada 1.000 activos) y Firebase en plan Blaze cuando haga falta. **El negocio grande no está en los anuncios de Latinoamérica; está en crecer en cantidad y en convertir a Premium en los países que pagan.** Los números son para ordenar las decisiones: con seis semanas de medición se reemplazan por los reales.

### Block Blast, lo que sirve y lo que no

Block Blast llegó a 70 millones de usuarios por día y 300 millones por mes con un sistema de experimentos: más de 10.000 pruebas A/B en 2025 y unas 300 corriendo a la vez (GamingonPhoneBiz, 09/01/2026). Vive de anuncios (recompensados, intersticiales entre partidas, banners) y vende sacarlos. **Lo que se adapta**: decidir con pruebas y no con intuición, un nivel de anuncios distinto según la etapa de cada usuario y la compra para sacarlos. **Lo que no**: la frecuencia de un juego. Una partida dura dos minutos y tiene cortes naturales cada rato; un entrenamiento dura una hora y no se corta. El caso que más se parece es el de Qtonz en la guía de Firebase: **menos anuncios el primer día, sólo después de una acción terminada, y más para quien usa mucho** (de 2 a 3 o 4 por día), con ingresos 4 veces más altos.

---

## 2. Los anuncios: dónde, cuándo, cuántos y de qué tipo

### Las reglas de Google Play que mandan

De la política de anuncios de Play (*Better Ads Experiences* y *Disruptive Ads*):

- Prohibido el intersticial **inesperado**, "cuando el usuario eligió hacer otra cosa", al principio de un contenido o **antes de la pantalla de carga**. Permitido el que no interrumpe, "después de la pantalla del puntaje": en Modus Fit, **al cerrar el ticket**.
- Todo intersticial se tiene que poder cerrar a los 15 segundos.
- Prohibido mostrar intersticiales seguidos para distraer (*Made for Ads*) y cualquier anuncio en la pantalla bloqueada (los widgets y la notificación del descanso quedan fuera siempre).
- El recompensado elegido por la persona queda fuera de esas reglas.
- El ID de publicidad sólo para anuncios y medición, respetando "Desactivar anuncios personalizados".

Y la guía de AdMob: nada de intersticiales al abrir o cerrar la app, no más de uno cada dos acciones y nunca dos seguidos.

### Dónde sí y dónde nunca

| Pantalla | Anuncios | Por qué |
|---|---|---|
| Rutina con la sesión iniciada, el dock, el descanso, el cambio de lado | **Nunca** | Es el momento de la app. Un anuncio entre series es lo único que haría desinstalar a quien entrena. |
| Rutina sin sesión | Nunca | Es la puerta del entrenamiento; además el banner quedaría pegado a "Iniciar sesión" (riesgo de toques sin querer, que AdMob castiga). |
| El molinete, el ticket mientras se imprime, la campana del récord | Nunca | Son el pico y el final del recuerdo (regla de pico y final). |
| La bienvenida, el recorrido guiado, la guía del ?, los resúmenes de la semana, el mes y Tu año, el paywall | Nunca | Primer uso o momentos de festejo. |
| Al abrir la app (anuncio de apertura) | Nunca | Play lo prohíbe antes del splash y la app ya tiene su pantalla de carga. |
| Kettle mientras contesta o con el teclado abierto | Nunca | Se tapa lo que estás escribiendo. |
| Perfil, lo legal, eliminar la cuenta | Nunca | Ajustes y trámites. |
| Progreso (Historial, Ejercicios, Medidas, Rango), Social, Rutinas | **Banner** abajo, arriba de la barra de pestañas, con aire entre los dos | Pantallas de mirar, sin apuro. |
| Al tocar "Listo" en el ticket | **Intersticial**, a lo sumo 1 por día | El corte natural: terminaste, cerrás el ticket. |
| Kettle sin consultas | **Video recompensado, a elección**: "Mirá un video y sumá 3 consultas hoy" | La persona lo pide y recibe algo. |

**El banner**: adaptativo anclado (el plugin de Capacitor dibuja una vista nativa sobre el WebView), sólo en las tres pestañas de mirar y escondido apenas se abre una sesión, una ventana o el teclado. Hay que dejar el lugar en la web (un relleno abajo igual al alto del banner) para que no tape la barra de pestañas, con unos píxeles de separación para no provocar toques sin querer.

**El intersticial**: sólo si la sesión duró 15 minutos o más (una sesión de prueba no es un entrenamiento) y si en las últimas 20 horas no hubo otro. Primero sale el ticket entero (el pico), y el anuncio recién cuando la persona lo cierra.

**El recompensado**: además de servir, sirve de medición: cuánta gente elige ver un video para seguir con Kettle dice cuánto vale la IA.

**Nada de**: anuncios nativos dentro de las listas (el plugin no los dibuja sobre el WebView), intersticiales con video al iniciar la sesión, ni el "banner colapsable".

### Cuántos (los topes de fábrica, todos en Remote Config)

| Tope | De fábrica |
|---|---|
| Intersticiales por día | 1 |
| Intersticiales por semana | 4 |
| Horas mínimas entre dos intersticiales | 20 |
| Videos recompensados por día | 2 (cada uno suma 3 consultas) |
| Renovación del banner | 60 s |

Por semana, quien entrena 4 días ve a lo sumo 4 anuncios de pantalla entera, todos al terminar.

---

## 3. Estudiar al usuario sin exprimirlo

### Las etapas de cada persona

| Etapa | Quién | Anuncios | Premium |
|---|---|---|---|
| **Captación** | Menos de 8 entrenamientos terminados **o** menos de 21 días desde que instaló | Ninguno | No se ofrece solo (sí desde Perfil). Al tercer ticket, el paywall una vez (hoy `paywallAutomatico` lo muestra después del primero: `paywall_tras_tickets` está en Remote Config pero el código todavía no lo lee) |
| **Socio fundador** | Quien tenía la app antes del día en que se prendan los anuncios | Ninguno durante 12 meses, con la calcomanía de socio fundador | Se le ofrece con un descuento único |
| **Habitual** | Pasó la captación y entrena parecido a su costumbre | Banner + hasta 1 intersticial por día (tope semanal) + recompensado a elección | Una vez por mes como mucho, después del ticket en lugar del intersticial |
| **Muy activo** | 4 o más entrenamientos por semana durante 4 semanas | Igual que el habitual (no se le suben los topes: es quien más vale cuidar) | Es el mejor candidato: se le muestra la prueba de 7 días al día siguiente de su primera semana de 4 |
| **En riesgo** | Sus entrenamientos de las últimas 2 semanas bajaron un 30 % o más contra su promedio de las 4 anteriores, o dejó de abrir la app 7 días | Sólo el banner (sin intersticiales) durante 14 días | No |
| **Cansado de los anuncios** | Cerró la app dentro de los 10 s después de un intersticial dos veces en una semana | Sin intersticiales durante 14 días | No |
| **Control** | Un 10 % al azar, fijo | Nunca ve anuncios | Igual que los demás |
| **Premium** | Paga o tiene un código de regalo | Ninguno | — |

Por qué 8 entrenamientos y 21 días: es entrenar casi tres veces por semana durante tres semanas, cuando el hábito ya se armó; la mayoría de las desinstalaciones pasan antes (día 1: 27 %, día 30: 3 % en la categoría). La guía de Firebase usa justamente ese criterio en el caso Qtonz (menos anuncios para los nuevos). Los dos números van en Remote Config, así se prueban 14 días o 6 sesiones con una prueba A/B.

Las etapas se calculan **en el teléfono**, con lo que la app ya tiene (las sesiones del perfil, la fecha de instalación). No hace falta mandar nada a un servidor para decidir; a Analytics sólo va la etapa como propiedad del usuario, para comparar.

### Qué medir (eventos de Analytics)

Automáticos de Firebase Analytics (nativo): `first_open`, `session_start`, `app_remove` (la desinstalación, sólo en Android), `screen_view`, `ad_impression` y el ingreso de cada anuncio (al vincular AdMob).

Propios, pocos y sin datos de salud (**nunca kilos, medidas, peso corporal ni lo que se le escribe a Kettle**):

| Evento | Parámetros |
|---|---|
| `entrenamiento_iniciado` | `cantidad_ejercicios`, `es_descarga` |
| `entrenamiento_finalizado` | `minutos` (en tramos de 15), `series`, `es_descarga` |
| `rutina_creada` | `origen`: armado, importar, ia, preestablecida, compartida |
| `kettle_consulta` | `tipo`: chat, rutina, planificar, foto |
| `kettle_sin_cupo` | — |
| `recompensado_ofrecido` / `recompensado_visto` | — |
| `intersticial_mostrado` / `cerro_app_tras_anuncio` | `segundos` |
| `amigo_agregado`, `invitacion_enviada` | `canal`: whatsapp, qr, buscador |
| `compartir` | `que`: ticket, récord, rango, rutina, resumen |
| `resumen_visto` | `periodo` |
| `paywall_visto`, `compra_iniciada` | `motivo` (las compras las mide RevenueCat) |

Propiedades del usuario: `etapa` (captación, habitual, en riesgo, premium, control), `semanas_desde_instalacion` en tramos, `dias_por_semana` del cronograma, `fundador` (sí o no).

### Los números que se miran, y dónde

| Número | Qué dice | Dónde |
|---|---|---|
| Retención día 1, 7 y 30 por cohorte semanal | Si la app engancha | Analytics › Retención; exploración de cohortes |
| Activación: % que termina 3 entrenamientos en sus primeros 7 días | Si la primera semana funciona | Embudo en Analytics |
| Entrenamientos por semana por usuario activo, y usuarios activos por semana y por mes | El hábito | Analytics |
| ARPDAU (ingreso por usuario activo por día) de anuncios | Cuánto deja cada día activo | AdMob vinculado a Firebase |
| Conversión a pago, prueba a pago, ingreso por instalación a 30 y 90 días | Premium | RevenueCat |
| LTV (lo que deja un usuario en su vida) por país y por origen | Cuánto se puede pagar por traer a alguien | Analytics + RevenueCat |
| **Retención y desinstalaciones del grupo de control contra el resto** | Cuánto cuestan los anuncios de verdad | Prueba A/B permanente de Firebase |
| Costo de la IA por usuario activo | Si el cupo gratis es sostenible | `uso_ia/{día}` y la facturación de Gemini |

La regla de decisión: **si el grupo con anuncios retiene al día 30 más de 2 puntos menos que el control, se bajan los topes** (y si no hay diferencia, se puede probar subir uno).

### Remote Config (cambiar sin publicar)

| Parámetro | De fábrica |
|---|---|
| `anuncios_activos` | false |
| `banner_activo`, `intersticial_activo`, `recompensado_activo` | true (si `anuncios_activos`) |
| `banner_pestanas` | `["progreso","social","rutinas"]` |
| `captacion_sesiones` / `captacion_dias` | 8 / 21 |
| `fundadores_hasta` | la fecha de prendido + 365 días |
| `intersticial_max_dia` / `intersticial_max_semana` / `intersticial_horas_min` | 1 / 4 / 20 |
| `intersticial_sesion_min_minutos` | 15 |
| `recompensado_consultas` / `recompensado_max_dia` | 3 / 2 |
| `riesgo_baja` / `riesgo_pausa_dias` | 0,3 / 14 |
| `fatiga_cierres` / `fatiga_pausa_dias` | 2 / 14 |
| `control_porcentaje` | 10 (el grupo se elige con un número al azar guardado en el teléfono, no se recalcula) |
| `cupo_ia_gratis` / `cupo_ia_premium` | 15 / 40 (hoy son constantes en `src/suscripcion.js`) |
| `paywall_tras_tickets` / `paywall_espera_dias` | 3 / 3 |

Las pruebas A/B de frecuencia se hacen como explica la guía de Firebase (*Optimize AdMob ad frequency*): un parámetro por variante, A/B Testing con la retención y el ingreso como metas, y se aplica a todos sólo si gana sin bajar la retención.

### Las herramientas

- **Hoy**: Firebase Analytics de la web y Remote Config (`src/medicion.js`), sin APK nuevo. Para más adelante, lo que sigue.
- **Firebase Analytics nativo** con `@capacitor-firebase/analytics` (Capawesome, el mismo autor de los plugins de Firebase que ya usa la app; las reglas de R8 ya dejan `io.capawesome`). El de la web (`firebase/analytics` en el WebView) mediría como sitio web, sin `app_remove` ni el origen de Play.
- **Remote Config** desde la web (`firebase/remote-config`): no necesita APK.
- **AdMob** con `@capacitor-community/admob`: banner, intersticial, recompensado y el mensaje de consentimiento (UMP). Al principio **sin mediación**: AdMob ya subasta entre otras redes (*bidding*). Con más de 10.000 usuarios activos por día vale probar AppLovin MAX, que en 2026 pasó a tener la mayor parte del ingreso de anuncios en Android (Tenjin, Q3 2026).
- **RevenueCat** para Premium (ya preparado, ver `docs/suscripcion.md`).

---

## 4. Lo que cambia en Play y en lo legal

**La declaración de seguridad de los datos** (`scripts/play-datos/declaracion.mjs`), al prender Analytics y AdMob:

| Tipo de dato | Para qué | ¿Se comparte? |
|---|---|---|
| Actividad en la app › Interacciones (`PSL_APP_INTERACTIONS`) | Analytics, publicidad | Sí, con Google (AdMob) |
| Identificadores del dispositivo (`PSL_DEVICE_ID`, ya declarado contra el abuso: se suma publicidad y analytics) | Analytics, publicidad, fraude | Sí, con Google (AdMob) |
| Diagnóstico (`PSL_CRASH_LOGS`, `PSL_PERFORMANCE_DIAGNOSTICS`) | Analytics | Sí, con Google (AdMob) |
| Ubicación aproximada (la estima AdMob por la IP) | Publicidad | Sí, con Google |

AdMob dice que recopila y comparte automáticamente la IP, las interacciones, el diagnóstico y los identificadores (ID de publicidad, *app set ID*) para publicidad, analytics y prevención de fraude, cifrado en tránsito (guía de AdMob para la declaración de Play). Los ids exactos de la API hay que sacarlos de `plantilla.csv` antes de enviar; recordar que la API pisa la declaración entera y no deja leerla.

**Lo demás**:

- El permiso `com.google.android.gms.permission.AD_ID` vuelve al manifiesto, y en Play Console "ID de publicidad" pasa a **Sí** (hoy está en No).
- Play Console › "Contiene anuncios": **Sí** (se ve en la ficha).
- **Consentimiento**: el mensaje de UMP de Google (Privacidad y mensajería en AdMob) para el Espacio Económico Europeo, el Reino Unido y Suiza: hay usuarios de España. Con la ley de varios estados de EE. UU., el mensaje de "no vender mis datos" también sale por UMP.
- **Salud**: Modus Fit es de fitness, y lo que anotás es dato de fitness. **No se usa para personalizar anuncios** ni se manda a Analytics (por eso los eventos no llevan kilos ni medidas). En AdMob, la clasificación máxima de los anuncios en "Para mayores de 12" (PG) y bloquear las categorías sensibles (dietas extremas, citas, apuestas).
- **La política de privacidad** (`public/privacy-policy.html` y el modal de Perfil): sumar Firebase Analytics y Remote Config, AdMob, el ID de publicidad, el consentimiento, cómo desactivar los anuncios personalizados y que los datos de entrenamiento no se usan para publicidad. Hoy dice "gratis y sin anuncios": se cambia el mismo día.
- **La ficha**: el cierre de `scripts/ficha-play/textos.mjs` dice "sin anuncios"; se cambia a "todo gratis, con un anuncio chico fuera del entrenamiento".
- **AdMob revisa la app** antes de servir anuncios del todo ("preparación de la app"): necesita la ficha publicada. En prueba cerrada se sirve poco o nada.

---

## 5. Precios y Premium

### Qué conviene cambiar (decisión del usuario)

| Tema | Hoy | Recomendación | Por qué |
|---|---|---|---|
| Cantidad de planes | Mensual, semestral y anual | **Mensual y anual** | Con dos duraciones la conversión es un 67 % más alta (Adapty 2026, ya citado en `suscripcion.md`). El 67 % de las suscripciones de fitness son anuales (RevenueCat 2025). El semestral sólo divide la elección. |
| Anual en EE. UU. y España | US$ 17,99 | Lanzar a 17,99 y **probar 19,99** con RevenueCat Experiments | Hevy cobra 23,99 y Strong 29,99. Los precios bajos convierten menos (1,5 % contra 2,7 % de descarga a pago) y retienen parecido al año (RevenueCat 2025). Quedaría igual por debajo de todos. |
| Mensual | US$ 2,99 | Igual | Igual que Hevy; ancla al anual (ahorra 49 % en EE. UU.; por el redondeo al ,99, de 32 % en México a 62 % en Brasil). |
| Latinoamérica | Paridad de poder adquisitivo (AR 4,99 al año) | Igual | En la región el ingreso por instalación es de los más bajos; bajar más no suma, subir espanta. Revisar cada seis meses el de Argentina por la inflación (Play cobra en pesos). |
| Pago único de por vida | No hay | **Probarlo después**, a US$ 49,99 (AR con paridad) | Hevy (74,99) y Strong (99,99) lo tienen. Sirve a quien no quiere suscripciones; se prueba cuando haya 3 meses de datos, porque puede comerse al anual. |
| Prueba gratis | 7 días en el anual | Igual | En fitness, 5 a 9 días convierten mejor que 10 a 16 (RevenueCat). |

### Qué suma Premium sin bloquear nada

La regla: Premium es **más** de algo que ya tenés gratis, o algo **estético**. Nunca una función nueva que el gratis no tenga.

1. **Sin anuncios**, en ninguna pantalla.
2. **40 consultas por día a Kettle** en vez de 15, y los videos para sumar consultas desaparecen.
3. **Lo estético**: colores y acabados del carnet de socio, el color de los discos de la barra, el ícono de la app (Android deja íconos alternativos) y la calcomanía de **Socio** en tu casillero de Social (lo ven tus amigos: es estatus, que en un producto social vende más que una función).
4. **Acceso anticipado**: lo nuevo llega primero a Premium unas semanas y después a todos (no es un candado: es un orden).

No van a Premium: exportar los datos, el historial entero, la planificación, importar, los resúmenes ni nada de lo que hoy es gratis.

**Ojo con la competencia**: Hevy y Strong no tienen anuncios ("Gratis y sin anuncios" en la ficha de Hevy); a cambio, limitan el plan gratis (tres rutinas en Strong; rutinas, ejercicios propios e historial de gráficas en Hevy). Modus Fit da todo gratis y pone un anuncio chico fuera del entrenamiento: hay que decirlo así en la ficha, para que el anuncio se lea como el precio de no tener candados.

### Cómo ganar más sin espantar a nadie

- **Que los anuncios vendan Premium solos**: quien ve un intersticial por día es quien más valora sacarlo. En el ticket, una vez por mes, en lugar del intersticial: "Sin anuncios y con más Kettle: 7 días gratis".
- **El cupo de la IA como límite que se siente**: si los datos muestran que casi nadie llega a 15, no se baja de golpe; se prueba 12 en las cohortes nuevas.
- **El video recompensado mide el valor de la IA**: si mucha gente ve videos para seguir, la IA es lo que vende Premium.
- **Socios fundadores**: los primeros usuarios sin anuncios un año y con un descuento único en el anual. Cuidan las reseñas justo cuando la ficha más las necesita.
- **Nunca** contadores falsos, insignias de "más popular" sin datos, ni el botón de cerrar escondido (política de Play y la skill de paywalls).

---

## 6. Reinvertir en publicidad: qué dicen las cuentas

Lo que deja un usuario nuevo de Latinoamérica en sus primeros seis meses, con la retención de la categoría: unos 7 días activos, de los que sólo los posteriores a la captación ven anuncios (unos 4) → **menos de un centavo de dólar en anuncios**, más Premium (mediana de la región: US$ 0,06 a 0,09 por instalación a 60 días, RevenueCat). Cualquier campaña de instalaciones cuesta varias veces eso por usuario. **Pagar para traer gente de Latinoamérica no se recupera con anuncios.**

El plan, en orden:

1. **Crecer gratis primero**: la ficha de Play (con fichas por país y contenido promocional, que son gratis), invitar por WhatsApp desde Social, el QR y todo lo que se comparte (el ticket, los récords, Tu año) con el link de la app. Medir qué canal trae gente que se queda (`invitacion_enviada`, `compartir` y el origen en Analytics).
2. **Una prueba chica y acotada** cuando haya Premium: US$ 100 en Google App Campaigns, en España y EE. UU., optimizando por "inicio de la prueba" (no por instalación). Si a los 60 días lo que dejaron esos usuarios no llega al 70 % de lo gastado, se corta.
3. **Una regla de presupuesto**: lo que se invierte en publicidad no pasa del 50 % del ingreso neto del mes anterior, y sólo en países donde la prueba se pagó.

---

## 7. Cuándo prender todo (reemplaza "a las 1000 descargas")

Las descargas no dicen si la gente se queda: 1000 descargas con un 3 % al día 30 son 30 personas. Propuesta, por etapas:

| Etapa | Cuándo | Qué se prende |
|---|---|---|
| **0. Medir** | Ya (está programado, no necesita APK) | Subir la declaración de datos y poner `VITE_MEDICION_ACTIVA=1`. Sin anuncios ni cobro. |
| **1. Premium** | La app en producción (hoy está en prueba cerrada), 6 semanas de medición y **300 usuarios activos por semana** | Cobro (RevenueCat), Gemini con facturación, el cupo en el servidor. |
| **2. Anuncios** | Junto con Premium o después, con los mismos números | Los anuncios sólo para quien pasó la captación y no es fundador, con el 10 % de control. |
| **Antes, si** | La IA gratis se agota más de 3 días por semana durante dos semanas | Gemini con facturación y Premium, para no pagar la IA sin ingresos. |

Con menos de 300 usuarios por semana, las pruebas A/B no llegan a dar resultados y lo que entra no paga el trabajo de mantenerlo.

---

## 8. Lo que hay que programar después, en orden

1. **Medición web: hecha el 18/12.** Queda, si hace falta, **Analytics nativo** (`@capacitor-firebase/analytics`, APK nuevo; sumar su `-keep` si no está y probar el release en el emulador): los eventos y propiedades de la sección 3, en un módulo propio (`src/medicion.js`) con pruebas, y nada de datos de salud.
2. **Remote Config: hecho** (en `src/medicion.js`), con los valores de fábrica en el código. El cupo y los textos del paywall ya lo leen.
3. **La etapa de cada persona** (`src/etapas.js`, sin React, con pruebas en Vitest): captación, fundador, habitual, muy activo, en riesgo, cansado, control, Premium, con la fecha de instalación y la de prendido guardadas.
4. **La declaración de datos y la política** (`declaracion.mjs`, `privacy-policy.html`, el modal de Perfil, `terminos.html`), antes de publicar el APK del punto 1.
5. **Premium**: los pasos de "Para prenderlo" de `docs/suscripcion.md` (Play, RevenueCat, el SDK, el cupo validado en `api/ia.js`), con dos planes.
6. **AdMob** (`@capacitor-community/admob`, APK nuevo): `src/anuncios.js` con `puedeMostrar(formato, pantalla, etapa)` que junta `mostrarAnuncios(esPremium)`, la etapa, los topes y la lista de pantallas prohibidas; el lugar del banner en la web (relleno abajo) y que se esconda con una sesión, una ventana o el teclado; el intersticial al cerrar el ticket; el recompensado en el aviso de "sin cupo" de Kettle; el mensaje de UMP.
7. **Lo estético de Premium**: colores del carnet y de la barra, la calcomanía de Socio, el ícono alternativo.
8. **El tablero**: una pestaña en el informe semanal (o un Artifact) con retención por cohorte, ingreso por usuario, control contra anuncios y costo de la IA.
9. **Las pruebas**, de a una: captación de 21 contra 14 días; anual 17,99 contra 19,99; dos planes contra tres (si se queda el semestral); el pago único.

---

## 9. Las decisiones que le quedan al usuario

1. **Prender la medición** (Analytics y Remote Config) con la próxima versión: cambia la declaración de datos y la política, aunque no haya anuncios.
2. **El criterio para prender todo**: ¿300 usuarios activos por semana con la app en producción, en vez de 1000 descargas?
3. **El período de captación**: ¿8 entrenamientos y 21 días? ¿Un año sin anuncios para los socios fundadores?
4. **Los formatos**: ¿banner en Progreso, Social y Rutinas, un intersticial por día al cerrar el ticket y el video a elección para Kettle?
5. **Los planes**: ¿sacar el semestral? ¿Probar el anual a 19,99 en EE. UU. y España? ¿Un pago único más adelante?
6. **Lo estético de Premium**: ¿colores del carnet, la calcomanía de Socio, el ícono de la app?
7. **La plata**: la facturación de Gemini (Google AI Studio), el plan Blaze de Firebase si hace falta, y el presupuesto de la prueba de US$ 100 de publicidad.
8. **Pasos que sólo hace él**: en AdMob, el mensaje de consentimiento (Privacidad y mensajería) y los datos de pago; en Play Console, "Contiene anuncios" e "ID de publicidad".

## Fuentes

- Appodeal, *The Latest eCPM Report 2025* (oct-dic 2024): https://appodeal.com/wp-content/uploads/2025/03/Appodeal-The-Latest-eCPM-Report-2025.pdf
- eCPM por país (abr-jun 2024, medidos y estimados): https://www.appadrevenue.com/guides/mobile-ad-ecpm-by-country
- Tenjin, *Ad Monetization Benchmark Report 2026* (participación de redes y países, Q3 2026): https://tenjin.com/blog/ad-mon-gaming-2026/ ; datos de Q2 2024 resumidos en https://gamedevreports.substack.com/p/tenjin-ad-monetization-in-mobile-00b
- Adjust, *What makes a good retention rate* (2024): https://www.adjust.com/blog/what-makes-a-good-retention-rate/
- Business of Apps, *Health & fitness app benchmarks* (actualizado 15/12/2026): https://www.businessofapps.com/data/health-fitness-app-benchmarks/
- RevenueCat, *State of Subscription Apps 2025*: https://www.revenuecat.com/state-of-subscription-apps-2025/
- Firebase, *Optimize AdMob ad frequency* (caso Qtonz): https://firebase.google.com/docs/tutorials/optimize-ad-frequency/solution-overview
- Google Play, política de anuncios: https://support.google.com/googleplay/android-developer/answer/9857753
- AdMob, guía de intersticiales: https://support.google.com/admob/answer/6201362 ; topes de frecuencia: https://support.google.com/admob/answer/6244508
- AdMob, datos para la declaración de Play: https://developers.google.com/admob/android/privacy/play-data-disclosure ; Firebase: https://firebase.google.com/docs/android/play-data-disclosure
- Block Blast: https://www.gamingonphonebiz.com/block-blast-hits-70m-daily-users-as-hungry-studio-redefines-growth-through-data/
- Precios de Hevy (App Store Argentina, "Gratis y sin anuncios"): https://apps.apple.com/ar/app/hevy-rutina-entrenamiento-gym/id1458862350 ; Strong: https://apps.apple.com/uy/app/strong-workout-tracker-gym-log/id464254577 ; comparación: https://www.volm.app/blog/hevy-vs-strong
- Encuestas sobre anuncios y desinstalación (30 % borra una app por exceso de anuncios, Airship 2023): https://www.marketingprofs.com/charts/2023/49361/why-people-delete-apps-from-their-phones
- Skills: `paywalls`, `pricing`, `rc-subscriptions`, `play-policy-insights` (política de anuncios y datos), `firebase-remote-config-basics`.
