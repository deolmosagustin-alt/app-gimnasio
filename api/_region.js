// QUÉ IA LE TOCA A CADA PAÍS (23/12/2026, decisión de Agustín: desde los 18 y,
// en Europa, "u otra solución"). Leído ese día en las páginas oficiales:
// - Gemini API (aistudio.google.com/docs/terms, vigente desde el 23/03/2026):
//   en el EEE, Suiza y el Reino Unido una app sólo puede usar el plan pago
//   ("Use Restrictions"), sólo se ofrece en los países de su lista
//   (aistudio.google.com/docs/available-regions) y no en apps a las que puedan
//   entrar menores de 18 ("Age Requirements").
// - Groq (console.groq.com/docs/legal/services-agreement, 22/06/2026): deja
//   integrarlo en una app para sus usuarios (3.1), también lo que da gratis
//   (5.1), contrata con clientes del EEE y Suiza sin excluir la región, no
//   entrena con lo que recibe (4.2) y su acuerdo de datos trae las cláusulas
//   europeas de transferencia (DPA, 8.2 a 8.4).
// Así que Gemini va sólo donde se puede gratis, y el resto (Europa, los países
// que Gemini no lista o cuando no se sabe el país) va entero a Groq.

// La lista de Gemini sin el EEE, Suiza ni el Reino Unido, y tampoco los
// territorios y microestados pegados a ellos (Gibraltar, Jersey, Guayana
// Francesa, Reunión, Mónaco, San Marino…): ante la duda, el camino seguro.
const CON_GEMINI = new Set((
  "AL DZ AS AO AI AQ AG AR AM AW AU AZ BS BH BD BB BZ BJ BM BT BO BA BW BR IO VG BN BF BI CV KH CM CA BQ KY CF TD CL CX CC CO KM CK CR CI CW CD DJ DM DO EC EG SV GQ ER SZ ET FK FJ GA GM GE GH GD GU GT GN GW GY HT HM HN IN ID IQ IL JM JP JO KZ KE KI XK KW KG LA LB LS LR LY MG MW MY MV ML MH MR MU MX FM MD MN ME MS MA MZ NA NR NP NC NZ NI NE NG NU NF MK MP OM PK PW PS PA PG PY PE PH PN PR QA CG RW SH KN LC VC WS ST SA SN RS SC SL SG SB SO ZA GS KR SS LK SD SR SY TW TJ TZ TH TL TG TK TO TT TN TM TC TV TR UG UA AE US UM UY VI UZ VU VE VN WF EH YE ZM ZW"
).split(" "));

// Con embargo de Estados Unidos: las condiciones de Groq (6.3.d.v) no dejan
// usarlo contra sus leyes de exportación, y Gemini tampoco los lista.
const SIN_IA = new Set(["CU", "IR", "KP"]);

// El país lo pone Vercel en la cabecera, según la conexión: el teléfono no lo
// puede elegir (Vercel pisa la que venga de afuera).
export function paisDe(req) {
  const c = req?.headers?.["x-vercel-ip-country"];
  return typeof c === "string" && /^[A-Za-z]{2}$/.test(c) ? c.toUpperCase() : null;
}

// "gemini" (con Groq de respaldo), "groq" (sólo Groq) o "ninguna".
export function iaDelPais(pais) {
  if (SIN_IA.has(pais)) return "ninguna";
  return CON_GEMINI.has(pais) ? "gemini" : "groq";
}
