import { describe, expect, it } from "vitest";
import { consejosParaWidget, MAX_CONSEJOS } from "./consejos-widget.js";

const base = { hoy: "2026-12-30", lunes: "2026-12-28", hechos: 1, planeados: 3, racha: 4, record: { f: "2026-12-21", ej: "Press Banca", serie: "8 × 82,5 kg" }, faltanParaDescarga: 2, agenda: [{ f: "2026-12-30", dia: "miércoles", key: "a", titulo: "Push" }, { f: "2027-01-01", dia: "viernes", key: "b", titulo: "Pull" }] };
describe("consejosParaWidget", () => {
  it("lo de Kettle primero, y cada uno con hasta cuándo vale", () => {
    const xs = consejosParaWidget({ ...base, dichos: [{ id: "dia:c:9", texto: "Hace 9 días que no hacés Piernas." }, { id: "quieto:banca:4", texto: "Press Banca lleva 4 semanas sin superar 8 × 82,5 kg." }] });
    expect(xs).toEqual([
      { t: "Hace 9 días que no hacés Piernas.", h: "2026-12-30" },
      { t: "Press Banca lleva 4 semanas sin superar 8 × 82,5 kg.", h: "2027-01-05" },
      { t: "Vas 1 de 3 días esta semana. Queda Pull el viernes.", h: "2026-12-30" },
      { t: "Tu último récord: 8 × 82,5 kg en Press Banca, el 21/12.", h: "2027-01-05" },
    ]);
  });
  it("sin nada que corregir, igual hay de qué hablar; sin datos, no inventa", () => {
    expect(consejosParaWidget(base).map((x) => x.t)).toEqual(["Vas 1 de 3 días esta semana. Queda Pull el viernes.", "Tu último récord: 8 × 82,5 kg en Press Banca, el 21/12.", "Faltan 2 semanas para la descarga del ciclo.", "Llevás 4 semanas seguidas entrenando."]);
    expect(consejosParaWidget({ hoy: base.hoy, lunes: base.lunes })).toEqual([]);
  });
  it("la semana cumplida, la descarga y los topes", () => {
    const t = (x) => consejosParaWidget({ ...base, record: null, ...x }).map((y) => y.t);
    expect(t({ hechos: 3 })).toContain("Semana cumplida: 3 de 3 días.");
    expect(t({ enDescarga: true })).toContain("Semana de descarga: menos series y lejos del fallo.");
    expect(t({ faltanParaDescarga: 1 }).join()).toContain("La semana que viene toca descarga");
    expect(t({ hechos: 0 })).toContain("Llevás 4 semanas seguidas entrenando. Con un día de ésta, la seguís.");
    expect(consejosParaWidget({ ...base, dichos: Array.from({ length: 9 }, (_, i) => ({ id: "x", texto: `${i}` })) })).toHaveLength(MAX_CONSEJOS);
    expect(t({ dichos: [{ texto: "a".repeat(161) }, { texto: "Hola" }, { texto: "Hola" }] }).filter((x) => x === "Hola")).toHaveLength(1);
  });
});
