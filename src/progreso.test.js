import { describe, it, expect } from "vitest";
import { escalaAbanico, chequeosDeMedidas, estadoDelChequeo, ultimoDelChequeo, parDeChequeos, medidaValida, fotosEnOrden, porSemana, conRecords, lunesDe } from "./progreso.js";

describe("escalaAbanico", () => {
  it("deja el cero a la vista y redondea", () => {
    const e = escalaAbanico([3, 8, 12]);
    expect(e.marcas).toContain(0);
    expect(e.hi).toBeGreaterThanOrEqual(12);
    expect(e.lo).toBeLessThan(0);
  });
  it("un cambio enorme no aplasta al resto, con muchos o con pocos ejercicios", () => {
    expect(escalaAbanico([4, 5, 6, 7, 8, 9, 10, 11, 12, 300]).hi).toBeLessThan(50);
    expect(escalaAbanico([4, 6, 300]).hi).toBeLessThan(50);
    expect(escalaAbanico([-3, -80, 4]).lo).toBeGreaterThan(-50);
  });
  it("el único ejercicio entra entero", () => {
    expect(escalaAbanico([300]).hi).toBeGreaterThanOrEqual(300);
  });
  it("con bajas, la escala baja lo necesario", () => {
    expect(escalaAbanico([-12, 4]).lo).toBeLessThanOrEqual(-12);
  });
  it("nunca llena la gráfica de rayas", () => {
    [[-60, 4], [300], [80, -80], [1, -1], [900, 800], []].forEach((c) => {
      const n = escalaAbanico(c).marcas.length;
      expect(n).toBeGreaterThan(1);
      expect(n).toBeLessThanOrEqual(6);
    });
  });
});

const dias = (desde, cada, n) => Array.from({ length: n }, (_, i) => { const d = new Date(`${desde}T12:00:00`); d.setDate(d.getDate() + i * cada); return { date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, value: 80 - i }; });

describe("los chequeos", () => {
  it("pesándote todos los días o una vez por semana, uno cada cuatro semanas", () => {
    expect(chequeosDeMedidas({ weight: dias("2026-09-01", 1, 60) }).map((c) => c.desde)).toEqual(["2026-09-01", "2026-09-29", "2026-10-27"]);
    expect(chequeosDeMedidas({ weight: dias("2026-09-01", 7, 9) }).map((c) => c.desde)).toEqual(["2026-09-01", "2026-09-29", "2026-10-27"]);
  });
  it("una vez por mes, cada vez es uno, aunque vuelvas unos días antes", () => {
    const m = { weight: [{ date: "2026-09-01", value: 80 }, { date: "2026-09-26", value: 79 }, { date: "2026-10-30", value: 78 }] };
    expect(chequeosDeMedidas(m).length).toBe(3);
  });
  it("cuenta las fotos e ignora los valores rotos", () => {
    expect(chequeosDeMedidas({}, [{ id: "a", date: "2026-11-02" }]).length).toBe(1);
    expect(chequeosDeMedidas({ weight: [{ date: "2026-10-01", value: null }] })).toEqual([]);
    expect(chequeosDeMedidas(undefined, undefined)).toEqual([]);
  });
});

describe("cuánto falta", () => {
  const c = chequeosDeMedidas({ weight: [{ date: "2026-09-01", value: 80 }] });
  it("cuatro semanas desde que lo empezaste", () => {
    expect(estadoDelChequeo(c, "2026-09-01")).toMatchObject({ proximo: "2026-09-29", faltan: 28, avance: 0 });
    expect(estadoDelChequeo(c, "2026-09-28")).toMatchObject({ faltan: 1 });
    expect(estadoDelChequeo(c, "2026-09-28").actual).not.toBeNull();
  });
  it("el día que toca te toca, y si te lo salteaste también", () => {
    ["2026-09-29", "2026-10-10", "2027-03-01"].forEach((hoy) => {
      expect(estadoDelChequeo(c, hoy)).toMatchObject({ faltan: 0, avance: 1, actual: null });
    });
  });
  it("sin nada anotado, el primero es hoy", () => {
    expect(estadoDelChequeo([], "2026-10-22")).toMatchObject({ faltan: 0, actual: null });
  });
  it("con el reloj del teléfono atrasado no se rompe", () => {
    expect(estadoDelChequeo(c, "2026-08-01").avance).toBe(0);
  });
});

describe("la comparación", () => {
  const par = (lista, m = { weight: lista }) => parDeChequeos(lista, chequeosDeMedidas(m));
  it("lo último de cada chequeo, con la fecha en que lo anotaste", () => {
    const p = par([{ date: "2026-09-15", value: 78.6 }, { date: "2026-09-29", value: 78 }, { date: "2026-10-06", value: 77.8 }, { date: "2026-10-13", value: 77.4 }, { date: "2026-10-20", value: 77.1 }]);
    expect(p.a).toEqual({ date: "2026-10-06", value: 77.8 });
    expect(p.b).toEqual({ date: "2026-10-20", value: 77.1 });
  });
  it("con un solo chequeo, el primer día con el último", () => {
    const p = par([{ date: "2026-10-01", value: 80 }, { date: "2026-10-08", value: 79.5 }, { date: "2026-10-15", value: 79 }]);
    expect([p.a.value, p.b.value]).toEqual([80, 79]);
  });
  it("un registro no se compara con sí mismo", () => {
    expect(par([{ date: "2026-10-01", value: 80 }])).toBeNull();
    const cintura = [{ date: "2026-10-01", value: 85 }];
    expect(par(cintura, { waist: cintura, weight: dias("2026-10-01", 7, 3) })).toBeNull();
  });
  it("si falta en uno de los dos, no hay comparación", () => {
    const cintura = [{ date: "2026-09-01", value: 85 }];
    expect(par(cintura, { waist: cintura, weight: dias("2026-09-01", 28, 2) })).toBeNull();
  });
  it("de dos fotos del mismo día, la primera de la lista (la más nueva)", () => {
    const fotos = [{ id: "b", date: "2026-10-01" }, { id: "a", date: "2026-10-01" }];
    expect(ultimoDelChequeo(fotos, chequeosDeMedidas({}, fotos)[0]).id).toBe("b");
  });
});

it("los topes de lo que se puede anotar", () => {
  expect(medidaValida("weight", 600)).toBe(false);
  expect(medidaValida("weight", 78.4)).toBe(true);
  expect(medidaValida("arm", 150)).toBe(false);
  expect(medidaValida("waist", NaN)).toBe(false);
});

describe("las fotos para comparar", () => {
  const f = (id, date) => ({ id, date, dataUrl: "x" });
  it("van de la más vieja a la más nueva, con el año si es otro", () => {
    expect(fotosEnOrden([f("c", "2026-10-13"), f("b", "2026-09-15"), f("a", "2025-12-01")], "2026-10-22").map((x) => [x.id, x.rotulo])).toEqual([["a", "1/12/25"], ["b", "15/9"], ["c", "13/10"]]);
  });
  it("dos del mismo día se numeran en el orden en que se sacaron", () => {
    expect(fotosEnOrden([f("segunda", "2026-10-13"), f("primera", "2026-10-13")], "2026-10-22").map((x) => [x.id, x.rotulo])).toEqual([["primera", "13/10 (1)"], ["segunda", "13/10 (2)"]]);
  });
  it("sin fotos, o con una rota, no rompe", () => { expect(fotosEnOrden(null, "2026-10-22")).toEqual([]); expect(fotosEnOrden([{ id: "x", date: "2026-10-13" }], "2026-10-22")).toEqual([]); });
});

describe("la evolución", () => {
  const dia = (i) => new Date(Date.UTC(2026, 0, 5 + i, 12)).toISOString().slice(0, 10);
  it("con muchas sesiones queda la mejor de cada semana y las descargas", () => {
    const ps = Array.from({ length: 60 }, (_, i) => ({ fecha: dia(i), v: i % 7 === 3 ? 90 : 60 + (i % 7), ...(i === 58 ? { descarga: true } : {}) }));
    const q = porSemana(ps);
    expect(q.filter((x) => x.v === 90)).toHaveLength(9);
    expect(q).toHaveLength(10);
    expect(porSemana(ps.slice(0, 30))).toHaveLength(30);
  });
  it("un empate en la misma semana no se come el récord", () => {
    const ps = Array.from({ length: 60 }, (_, i) => ({ fecha: dia(i), v: i === 57 || i === 58 ? 90 : 60, record: i === 57 }));
    expect(porSemana(ps).filter((x) => x.record)).toHaveLength(1);
  });
  it("la descarga nunca es récord", () => {
    expect(conRecords([{ x: 5 }, { x: 9, deload: true }, { x: 6 }], (d) => d.x)).toEqual([true, false, true]);
  });
  it("el lunes de un domingo es el de esa semana", () => {
    expect(lunesDe("2026-12-20")).toBe("2026-12-14");
    expect(lunesDe("2027-01-01")).toBe("2026-12-28");
  });
});
