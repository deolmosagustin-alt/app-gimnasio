# Detalles de una app madura (para la prioridad 2)

Pedido del 23/12/2026: aplicar las funciones y animaciones básicas de las apps con años en el mercado, "como las del chico de Instagram". La cuenta es **@theecommguy**. El "rubber band" está en el reel `DgqYgXzoJgT`; los demás de la serie: `Dg_YniKNg2k`, `DhG1sPCC21S`, `DhB18uut7Kn`, `DhROXkSNxSZ` y `Dg5dwfkizu0`. Muchos son para tiendas web o para mouse: acá queda sólo lo que sirve en un teléfono.

Regla: primero la fluidez. Nada de esto entra si agrega cuadros lentos; sólo opacidad y transformación, y nada que se repita sin fin.

## A sumar (en este orden)
1. **Resistencia al pasarse del borde** (rubber band): al llegar al final, la pantalla se estira y vuelve. Mirar primero el estiramiento nativo de Android 12+ en el WebView (sería del APK) antes que uno hecho en JavaScript.
2. **Mantener apretado para borrar** lo que no tiene vuelta (eliminar perfil, resetear todo): se llena, y si soltás antes se vacía.
3. **Las ventanas de abajo siguen al dedo**: se bajan arrastrando y, si no llegás, vuelven con un resorte.
4. **La píldora de las pestañas**: el borde de adelante sale primero y el de atrás la alcanza.
5. **Borrar un renglón**: se pliega y la lista cierra el hueco.
6. **El menú sale del botón que tocaste** (los tres puntos, el selector de ejercicio).
7. **Lugar reservado**: nada salta al llegar un dato (Social mientras lee la nube).
8. **El interruptor se estira** apenas al deslizarse.

## Ya está
Los números que ruedan, el título que se achica con el scroll, el ✓ que confirma, el botón principal único y abajo, el buscador que perdona errores, los valores ya escritos en la serie, y lo que se guarda al instante y se sube después.

## Los principios, para revisar cada pantalla
- Lo que se usa mucho se anima menos.
- Contestar a un toque al instante; por encima de 400 ms se siente roto.
- Un solo foco por pantalla.
- Botones grandes y cerca del pulgar; pocas opciones por vez.
- Un cambio de ícono se funde, no salta.
