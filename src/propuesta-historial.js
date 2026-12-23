/* La lógica (sin React) de la propuesta del 22/12: el calendario del Historial.
   Sólo vive en la rama previa-progreso. */
import { localDateStr } from "./utils";

export const CLAVES = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const fecha = (iso) => new Date(`${iso}T12:00:00`);
export const sumarDias = (iso, n) => { const d = fecha(iso); d.setDate(d.getDate() + n); return localDateStr(d); };
export const diasEntre = (a, b) => Math.round((fecha(b) - fecha(a)) / 86400000);
export const claveDe = (iso) => CLAVES[(fecha(iso).getDay() + 6) % 7];
export const lunes = (iso) => sumarDias(iso, -((fecha(iso).getDay() + 6) % 7));
