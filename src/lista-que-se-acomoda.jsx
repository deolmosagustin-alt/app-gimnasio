// Las series que se acomodan deslizándose al guardar (24/12). Antes lo hacía
// motion: medía la página adentro del mismo toque (con el procesador 4 veces
// más lento, un tercio del bloque de guardar) y movía cada cuadro con JavaScript.
// Acá se guarda dónde estaba cada una, se mide en el cuadro siguiente (antes de
// que se pinte) y las mueve el compositor.
import { Component } from "react";
import { alturas, corrimientos, RESORTE, SIN_LINEAR } from "./acomodar.js";

export class ListaQueSeAcomoda extends Component {
  caja = null;
  cuadro = 0;
  andando = new Map();
  poner = (el) => { this.caja = el; };

  getSnapshotBeforeUpdate(prev) {
    if (prev.cuando === this.props.cuando || !this.caja) return null;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;
    return alturas(this.caja);
  }

  componentDidUpdate(_prev, _estado, antes) {
    if (!antes) return;
    // Dos cambios en el mismo cuadro: vale de dónde salió el primero.
    if (this.cuadro) cancelAnimationFrame(this.cuadro); else this.antes = antes;
    this.cuadro = requestAnimationFrame(() => {
      this.cuadro = 0;
      if (!this.caja) return;
      this.andando.forEach((a) => a.cancel());
      this.andando.clear();
      corrimientos(this.antes, alturas(this.caja)).forEach(([el, d]) => {
        const pasos = [{ transform: `translateY(${d}px)` }, { transform: "none" }];
        let a;
        try { a = el.animate(pasos, { duration: 500, easing: RESORTE }); }
        catch { a = el.animate?.(pasos, { duration: 500, easing: SIN_LINEAR }); }
        if (!a) return;
        this.andando.set(el, a);
        a.onfinish = () => { if (this.andando.get(el) === a) this.andando.delete(el); };
      });
    });
  }

  componentWillUnmount() { cancelAnimationFrame(this.cuadro); }

  render() { return <div ref={this.poner} className={this.props.className}>{this.props.children}</div>; }
}
