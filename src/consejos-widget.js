// LOS CONSEJOS DEL WIDGET DE KETTLE (28/12/2026): de tres a cinco, para pasarlos
// tocando la frase (ver WidgetDiscos.kettle). Sin IA: primero lo que Kettle diría en el
// chat (sugerenciaDeKettle y sus `otras`) y después cómo venís con la semana, el
// récord, la descarga y la racha. Sólo con datos de la persona: si no hay, van
// menos. `h` es hasta qué día vale cada uno: el widget se ve sin abrir la app, y
// "hace 5 días que no hacés Piernas" mañana ya es mentira.
const DIA = 86400000;
const mas = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * DIA).toISOString().slice(0, 10);
const diaMes = (f) => `${Number(f.slice(8, 10))}/${Number(f.slice(5, 7))}`;
// Lo que cuenta días o habla de hoy vale sólo hoy; un ejercicio que baja, sube o está quieto, la semana.
const SOLO_HOY = /^(vuelta|dia|salteado|recordatorio)(:|$)/;
export const MAX_CONSEJOS = 4; // el teléfono suma la frase del día

export function consejosParaWidget({ dichos = [], hoy, lunes, hechos = 0, planeados = 0, racha = 0, record = null, agenda = [], faltanParaDescarga = null, enDescarga = false } = {}) {
  const domingo = mas(lunes, 6), xs = [];
  const decir = (t, h) => { const s = String(t || "").trim(); if (s && s.length <= 160 && !xs.some((x) => x.t === s)) xs.push({ t: s, h }); };
  dichos.filter((d) => d?.texto).slice(0, 3).forEach((d) => decir(d.texto, SOLO_HOY.test(d.id || "") ? hoy : mas(hoy, 6)));
  if (planeados > 0 && hechos >= planeados) decir(`Semana cumplida: ${hechos} de ${planeados} días.`, domingo);
  else if (planeados > 0 && hechos > 0) {
    const queda = agenda.find((a) => a.key && a.f > hoy && a.f <= domingo);
    decir(`Vas ${hechos} de ${planeados} días esta semana.${queda ? ` Queda ${queda.titulo} el ${queda.dia}.` : ""}`, hoy);
  }
  if (record) decir(`Tu último récord: ${record.serie} en ${record.ej}, el ${diaMes(record.f)}.`, mas(hoy, 6));
  if (enDescarga) decir("Semana de descarga: menos series y lejos del fallo.", domingo);
  else if (faltanParaDescarga === 1) decir("La semana que viene toca descarga: ésta es la última fuerte del ciclo.", domingo);
  else if (faltanParaDescarga > 1) decir(`Faltan ${faltanParaDescarga} semanas para la descarga del ciclo.`, domingo);
  if (racha >= 2) decir(`Llevás ${racha} semanas seguidas entrenando.${hechos ? "" : " Con un día de ésta, la seguís."}`, hoy);
  return xs.slice(0, MAX_CONSEJOS);
}
