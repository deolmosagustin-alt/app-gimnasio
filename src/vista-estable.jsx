// UNA PESTAÑA SE REDIBUJA SÓLO SI CAMBIÓ LO QUE MUESTRA (24/12, pedido: "se
// sigue trabando al cambiar de pestaña"). App arma funciones y objetos nuevos
// en cada dibujo, así que volver a una pestaña guardada la redibujaba entera
// aunque no hubiera cambiado nada: con año y medio de historial y el
// procesador 4 veces más lento, 0,1 a 0,3 s por cambio.
import { memo, useInsertionEffect, useMemo, useRef } from "react";

const esSimple = (x) => !!x && typeof x === "object" && (Array.isArray(x) || Object.getPrototypeOf(x) === Object.prototype);
// Iguales, o dos objetos sueltos con lo mismo adentro (los ajustes, el
// cronograma: App los vuelve a armar en cada dibujo). Mira un solo nivel.
export function mismoDato(a, b) {
  if (Object.is(a, b)) return true;
  if (!esSimple(a) || !esSimple(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && Object.is(a[k], b[k]));
}
export function mismasProps(a, b) {
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => k in b && mismoDato(a[k], b[k]));
}

// Envuelve una vista: las funciones le llegan siempre con la misma identidad y
// llaman a la última versión que dio App; los datos se comparan. Lo que la
// vista lea por afuera de sus props (el día, la rutina en uso) va en `alDia`,
// así se entera de que cambió.
export function vistaEstable(Vista) {
  const Quieta = memo(Vista, mismasProps);
  return function VistaEstable(props) {
    const ultimas = useRef(props);
    // Al confirmarse, no al dibujar: un dibujo que React descarta no deja sus
    // funciones. Corre antes que los efectos de la vista.
    useInsertionEffect(() => { ultimas.current = props; });
    const claves = Object.keys(props).filter((k) => typeof props[k] === "function").join(" ");
    const fijas = useMemo(() => Object.fromEntries(claves.split(" ").filter(Boolean).map((k) => [k, (...a) => ultimas.current[k]?.(...a)])), [claves]);
    return <Quieta {...props} {...fijas} />;
  };
}
