import { describe, it, expect } from "vitest";
import { escalaAbanico, chequeosDeMedidas, estadoDelChequeo, valorDelChequeo, medidaValida } from "./progreso.js";

describe("escalaAbanico", () => {
  it("deja el cero a la vista y redondea", () => {
    const e = escalaAbanico([3, 8, 12]);
    expect(e.marcas).toContain(0);
    expect(e.hi).toBeGreaterThanOrEqual(12);
    expect(e.lo).toBeLessThan(0);
  });
  it("un cambio enorme no aplasta la escala", () => {
    const e = escalaAbanico([4, 5, 6, 7, 8, 9, 10, 11, 12, 300]);
    expect(e.hi).toBeLessThan(300);
  });
  it("con bajas, la escala baja lo necesario", () => {
    const e = escalaAbanico([-12, 4]);
    expect(e.lo).toBeLessThanOrEqual(-12);
  });
  it("sin datos no se rompe", () => {
    expect(escalaAbanico([]).marcas.length).toBeGreaterThan(1);
  });
});

describe("chequeos de medidas", () => {
  const m = {
    weight: [{ date: "2026-09-01", value: 80 }, { date: "2026-09-08", value: 79.6 }, { date: "2026-10-01", value: 79 }, { date: "2026-10-20", value: 78.4 }],
    waist: [{ date: "2026-09-01", value: 86 }, { date: "2026-10-01", value: 85 }],
  };
  it("agrupa en ventanas de 4 semanas", () => {
    const c = chequeosDeMedidas(m, []);
    expect(c.map((x) => x.desde)).toEqual(["2026-09-01", "2026-10-01"]);
    expect(c[1].fechas).toEqual(["2026-10-01", "2026-10-20"]);
  });
  it("el valor de un chequeo es el último de esas fechas", () => {
    const c = chequeosDeMedidas(m, []);
    expect(valorDelChequeo(m, "weight", c[1])).toBe(78.4);
    expect(valorDelChequeo(m, "waist", c[1])).toBe(85);
    expect(valorDelChequeo(m, "arm", c[1])).toBeNull();
  });
  it("cuenta las fotos como un día de chequeo", () => {
    const c = chequeosDeMedidas({}, [{ id: "a", date: "2026-11-02" }]);
    expect(c.length).toBe(1);
  });
  it("cuánto falta para el próximo", () => {
    const c = chequeosDeMedidas(m, []);
    const e = estadoDelChequeo(c, "2026-10-10");
    expect(e.proximo).toBe("2026-10-27");
    expect(e.faltan).toBe(17);
    expect(e.actual).toBeNull();
    expect(e.anterior.desde).toBe("2026-09-01");
  });
  it("con el chequeo recién hecho, el próximo es en 4 semanas", () => {
    const c = chequeosDeMedidas(m, []);
    const e = estadoDelChequeo(c, "2026-10-22");
    expect(e.actual.fechas).toEqual(["2026-10-20"]);
    expect(e.faltan).toBeGreaterThan(7);
  });
  it("sin nada anotado, el primero es hoy", () => {
    const e = estadoDelChequeo([], "2026-10-22");
    expect(e.faltan).toBe(0);
    expect(e.actual).toBeNull();
  });
  it("ignora valores rotos", () => {
    const c = chequeosDeMedidas({ weight: [{ date: "2026-10-01", value: null }] }, []);
    expect(c).toEqual([]);
  });
});

describe("casos borde del chequeo", () => {
  it("con un solo chequeo de varios días compara su primer día con el último", () => {
    const m = { weight: [{ date: "2026-10-01", value: 80 }, { date: "2026-10-15", value: 79 }] };
    const e = estadoDelChequeo(chequeosDeMedidas(m, []), "2026-10-16");
    expect(valorDelChequeo(m, "weight", e.anterior)).toBe(80);
    expect(valorDelChequeo(m, "weight", e.ultimo)).toBe(79);
  });
  it("con un solo registro no hay con qué comparar", () => {
    const e = estadoDelChequeo(chequeosDeMedidas({ weight: [{ date: "2026-10-01", value: 80 }] }, []), "2026-10-16");
    expect(e.anterior).toBeNull();
  });
  it("una ventana vacía en el medio no rompe la cuenta", () => {
    const m = { weight: [{ date: "2026-06-01", value: 82 }, { date: "2026-10-01", value: 79 }] };
    const c = chequeosDeMedidas(m, []);
    expect(c.length).toBe(2);
    const e = estadoDelChequeo(c, "2026-10-10");
    expect(e.anterior.desde).toBe("2026-06-01");
    expect(e.faltan).toBeGreaterThan(0);
  });
  it("anotar dos días seguidos no corre el próximo chequeo", () => {
    const m1 = { weight: [{ date: "2026-09-01", value: 80 }, { date: "2026-09-27", value: 79 }] };
    const m2 = { weight: [...m1.weight, { date: "2026-09-28", value: 79 }] };
    const a = estadoDelChequeo(chequeosDeMedidas(m1, []), "2026-09-28").proximo;
    const b = estadoDelChequeo(chequeosDeMedidas(m2, []), "2026-09-28").proximo;
    expect(a).toBe(b);
  });
  it("los topes de lo que se puede anotar", () => {
    expect(medidaValida("weight", 600)).toBe(false);
    expect(medidaValida("weight", 78.4)).toBe(true);
    expect(medidaValida("waist", 150)).toBe(true);
    expect(medidaValida("arm", 150)).toBe(false);
  });
});
