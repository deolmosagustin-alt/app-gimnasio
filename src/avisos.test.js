import { describe, it, expect } from "vitest";
import { DISENO_AVISOS, chipSegunModelo, modeloDelTelefono, colorAndroid, cartelRecordatorio, cartelSemana, cartelMes, cartelLlego, cartelReto, cartelPaso } from "./avisos.js";

const cuando = new Date(2026, 11, 27, 18, 0).getTime();
const recap = { dias: 3, planeados: 4, series: 40, volumen: 12480, records: 2, diasDetalle: [{ date: "2026-12-21", color: "#D08A4E" }, { date: "2026-12-23", color: null }, { date: "2026-12-27", color: "#4FA08F" }] };

describe("los carteles del teléfono", () => {
  it("sólo está prendido lo aprobado", () => {
    expect(DISENO_AVISOS).toMatchObject({ descanso: true, chip: "afuera", social: true, recordatorio: true, resumenes: true });
  });
  it("pasa los colores al entero de Android y nunca manda uno roto", () => {
    expect(colorAndroid("#D08A4E") >>> 0).toBe(0xffd08a4e);
    expect(colorAndroid("rojo")).toBe(colorAndroid("#14B8A6"));
    expect(colorAndroid(null, "#000000") >>> 0).toBe(0xff000000);
  });
  it("el recordatorio vence esa misma noche", () => {
    const c = cartelRecordatorio({ id: 9200, cuando, dia: "Empuje", color: "#D08A4E", ejercicios: 5, minutos: 60, hace: 4, dayKey: "push" });
    expect(c).toMatchObject({ titulo: "Hoy toca Empuje", abajo: "5 ejercicios, unos 60 min. Lo hiciste hace 4 días.", n: 5, accion: "iniciar" });
    expect(new Date(c.caduca).getDate()).toBe(27);
    expect(cartelRecordatorio({ id: 1, cuando, dia: "Empuje" }).abajo).toBe("Tu rutina te espera.");
    expect(cartelRecordatorio({ id: 1, cuando, dia: "X", ejercicios: 1, hace: 1 }).abajo).toBe("1 ejercicio. Lo hiciste ayer.");
  });
  it("la semana pone cada día en su lugar, de lunes a domingo", () => {
    const c = cartelSemana({ id: 9300, cuando, recap });
    expect(c.grande).toBe("3 de 4 días");
    expect(c.dias.map(Boolean)).toEqual([true, false, true, false, false, false, true]);
    expect(c.abajo).toBe("12 t, 2 récords");
    expect(cartelSemana({ id: 1, cuando, recap: { ...recap, planeados: 2 } }).grande).toBe("3 días");
    expect(cartelSemana({ id: 1, cuando, recap: { ...recap, volumen: 0, records: 0 } }).abajo).toBe("40 series");
    expect(cartelSemana({ id: 1, cuando, recap: null })).toBeNull();
  });
  it("el mes sabe en qué día empieza y cuántos tiene", () => {
    const c = cartelMes({ id: 9301, cuando, recap, anio: 2026, mes: 11 });
    expect(c).toMatchObject({ grande: "Diciembre", primero: 1, total: 31, mes: [21, 23, 27], corto: "3 días, 2 récords" });
    expect(cartelMes({ id: 1, cuando, recap, anio: 2028, mes: 1 }).total).toBe(29);
  });
  it("los de Social llaman a la persona por el nombre", () => {
    expect(cartelLlego({ id: 1, nombre: "Martina Paz", dia: "Pierna", hora: "18:42" })).toMatchObject({ titulo: "Martina empezó a entrenar", abajo: "Pierna, desde las 18:42", ir: "social" });
    expect(cartelLlego({ id: 1, nombre: "", hora: "18:42" })).toMatchObject({ grande: "Un amigo", abajo: "Desde las 18:42" });
    expect(cartelReto({ id: 1, nombre: "Bruno", marca: "8 × 80 kg", ejercicio: "Press banca" }).corto).toBe("Superá 8 × 80 kg en Press banca");
    expect(cartelPaso({ id: 1, nombre: "Martina", musculo: "Pecho", suyo: "Oro 2", tuyo: null }).abajo).toBe("Oro 2. Todavía no tenés rango ahí");
  });
});

describe("el formato del descanso al salir de la app", () => {
  it("en un Samsung, o sin saber el modelo, siempre el nuestro", () => {
    for (const m of ["SM-A556E", "SM-S938B", "Galaxy A55", "K", "", null]) expect(chipSegunModelo(m, "afuera")).toBe("nunca");
    for (const m of ["Pixel 9", "sdk_gphone64_x86_64", "moto g85 5G"]) expect(chipSegunModelo(m, "afuera")).toBe("afuera");
  });
  it("saca el modelo del teléfono", async () => {
    expect(await modeloDelTelefono({ userAgent: "Mozilla/5.0 (Linux; Android 16; SM-A556E Build/BP2A.250605.031; wv) AppleWebKit/537.36" })).toBe("SM-A556E");
    expect(await modeloDelTelefono({ userAgent: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36" })).toBe("K");
    expect(await modeloDelTelefono({ userAgent: "x", userAgentData: { getHighEntropyValues: async () => ({ model: "SM-A556E" }) } })).toBe("SM-A556E");
    expect(await modeloDelTelefono({ userAgent: "Mozilla/5.0 (Windows NT 10.0)" })).toBe("");
  });
});
