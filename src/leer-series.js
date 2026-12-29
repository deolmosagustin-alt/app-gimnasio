// Series y repeticiones de un renglón de una rutina importada: "4x8-10",
// "4 x 10 a 12", "3 series de 12 a 15". Lo usan el lector de texto y las
// planillas (parseRoutineFromText, en App.jsx).
//
// Lo que sigue al primer número de reps no siempre es el tope del rango
// (consultor, 29/12): "4x10 a 80kg" quedaba en 10-80 reps y "3x12 - 60 seg"
// en 12-60, y con ese rango la progresión no sube el peso nunca.
const CON_X = /(\d+)\s*(?:series|sets)?\s*[x×X]\s*(\d+)/;
const CON_SERIES = /(\d+)\s*(?:series|sets)\s*(?:de\s*)?(\d+)/i;
const TOPE = /^\s*(?:[-–]|a)\s*(\d+)([.,]\d+)?\s*(?:(kg|kgs|kilos?|lbs?|libras?|%)(?![a-záéíóúñ])|(s|segs?|segundos?|mins?|minutos?)(?![a-záéíóúñ])|('|"|″|′))?/i;

function topeDelRango(cola, piso) {
  const m = cola.match(TOPE);
  if (!m) return null;
  const tope = parseInt(m[1], 10);
  if (m[2] || m[3]) return null; // un peso: "a 62,5", "a 80 kg", "- 75%"
  // Segundos: "Plancha 3x30-45 seg" es un rango; "3x12 - 60 seg", el descanso.
  if (m[4] || m[5]) return piso >= 20 && tope > piso && tope - piso <= 30 ? tope : null;
  // Un rango de verdad es angosto: "4x10 a 80", sin unidad, también es el peso.
  return tope <= 50 && tope - piso <= 15 ? tope : null;
}

export const tieneSeriesConX = (linea) => CON_X.test(linea);

// { index, series, repRange } o null; `index` es dónde empieza, para sacar el
// nombre del ejercicio de lo que está antes.
export function leerSeriesYReps(linea) {
  const m = linea.match(CON_X) || linea.match(CON_SERIES);
  if (!m) return null;
  const piso = parseInt(m[2], 10);
  const tope = topeDelRango(linea.slice(m.index + m[0].length), piso);
  return { index: m.index, series: parseInt(m[1], 10), repRange: tope && tope !== piso ? `${piso}-${tope}` : `${piso}` };
}
