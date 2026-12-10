import { useEffect } from 'react'
import { avisarListo } from './arranque.js'

// Avisa que la primera pantalla ya se dibujó, para sacar la de carga (ver
// src/arranque.js e #arranque en index.html).
export default function AvisoDeListo() {
  useEffect(() => { avisarListo(); }, []);
  return null;
}
