# Medir en un teléfono real, gratis

Probado el 23/12/2026 con un Galaxy A16 y un A06. Usa Android Device Streaming (Firebase Test Lab).

**El costo:** el plan gratis (Spark) trae 30 minutos por mes para todo el proyecto. El proyecto no tiene facturación: cuando se terminan, no deja pedir más y no cobra. No hace falta prenderla ni habilitar ninguna API. Fuente: [cuotas de Test Lab](https://firebase.google.com/docs/test-lab/usage-quotas-pricing).

## Cómo se conecta

1. La credencial es la sesión de la línea de comandos de Firebase (`firebase-tools`, `lib/auth.js`). No se imprime.
2. Se pide el teléfono: `POST https://testing.googleapis.com/v1/projects/gymapp-1e2a1/deviceSessions` con `ttl` y `androidDevice` (`a16` y `a06`, versión `35`; hay más modelos en el catálogo). Se consulta hasta que dice `ACTIVE`: medio minuto.
3. adb va por gRPC a `testing.googleapis.com`: `google.devtools.testing.v1.DirectAccessService/AdbConnect`, con el encabezado **`X-FTL-Session-Name`** y el nombre de la sesión. La documentación de Device Streaming nombra otro (`X-Omnilab-Session-Name`) y otro servicio, que este proyecto no tiene habilitado. **No contesta nada hasta que se abre el primer comando**: parece colgado y no lo está. Definición: `google/devtools/testing/v1` en [googleapis](https://github.com/googleapis/googleapis/tree/master/google/devtools/testing/v1).
4. Se instala el APK con `exec:cmd package install -r -t -S <bytes>` y se manejan las aperturas con `shell:`.
5. **Soltar siempre el teléfono** (`<sesión>:cancel`), también si falla: sigue gastando minutos hasta que vence el `ttl`.

## Cómo medir bien

- Las dos versiones van en el mismo APK, sin `server.url`, y se alternan en cada apertura: de 6 a 8 de cada una. La página anota los cortes y los escribe en la consola, que se lee con `logcat`.
- Probar antes todo el recorrido en el emulador, que no gasta minutos.
- Antes de cerrar la app a la fuerza, ir al inicio y esperar 2 s: si no, se pierde lo guardado.
- La primera apertura después de instalar es otro caso y hay que medirla aparte.
- **El emulador exagera los cortes de la placa de video unas diez veces:** sirve para ver si algo cambia, no cuánto.

## Lo medido el 23/12 (la salida de la pantalla de carga, medianas)

| Teléfono | Versión | Peor corte de la salida | La app aparece |
|---|---|---|---|
| Galaxy A16 | anterior | 0,21 s | 1,10 s |
| Galaxy A16 | con el arreglo | 0,11 s | 1,54 s |
| Galaxy A06 | anterior | 0,27 s | 1,56 s |
| Galaxy A06 | con el arreglo | 0,07 s | 1,98 s |

Pintar además las cuatro pestañas detrás de la mancuerna no conviene: en el A16 la app aparece a los 2,7 s.
