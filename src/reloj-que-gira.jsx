// UN RELOJ QUE GIRA: los dígitos ruedan al cambiar, como en un cronómetro de
// verdad. Es sólo lo que se ve: el texto real lo lleva en aria-label el
// elemento que lo contiene (role="timer").
//
// Hasta el 24/12 lo hacía NumberFlow, que en cada segundo del descanso medía la
// pantalla y animaba variables en el hilo principal durante 0,9 s, y al
// arrancar un descanso sumaba su propia hoja de estilos: guardar una serie
// recalculaba estilos por 1,4 s (procesador 4 veces más lento). Acá sólo se
// mueve `transform`, que corre fuera del hilo principal, y no se mide nada.
import { useState } from "react";
import { partesDelReloj } from "./partes-del-reloj.js";

function Digito({ c, sube }) {
  // El que se va queda dibujado mientras sale; `vuelta` rehace la animación.
  const [d, setD] = useState({ c, antes: null, vuelta: 0 });
  if (d.c !== c) setD({ c, antes: d.c, vuelta: d.vuelta + 1 });
  return (
    <span className={`gira-digito ${sube ? "sube" : ""}`}>
      <span key={d.vuelta} className={d.antes == null ? undefined : "gira-entra"}>{d.c}</span>
      {d.antes != null && <span key={`s${d.vuelta}`} className="gira-sale">{d.antes}</span>}
    </span>
  );
}

// `quieto`: cambia sin girar. El descanso terminado puede quedar media hora a la
// vista y no tiene que mover nada.
export function RelojQueGira({ segundos, sube = false, quieto = false }) {
  return (
    <span className="reloj-gira" aria-hidden="true">
      {partesDelReloj(segundos).map(({ c, clave }) => (c === ":" || quieto ? <span key={clave}>{c}</span> : <Digito key={clave} c={c} sube={sube} />))}
    </span>
  );
}
