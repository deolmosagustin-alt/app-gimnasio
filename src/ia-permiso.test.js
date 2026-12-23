import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { permisoDeIA, cumpleValido, permisoIA, conectarPermiso } from "./ia-permiso.js";

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 23, 12)); });
afterEach(() => vi.useRealTimers());

describe("La edad para usar la IA", () => {
  it("el día que cumple 18, sí; el día antes, no", () => {
    expect(permisoDeIA({ birthDate: "2008-12-23" })).toBe("si");
    expect(permisoDeIA({ birthDate: "2008-12-24" })).toBe("menor");
  });
  it("sin fecha: una edad vieja alcanza sólo si ya era mayor", () => {
    expect(permisoDeIA({ age: 30 })).toBe("si");
    expect(permisoDeIA({ age: "30" })).toBe("si");
    for (const p of [{ age: 16 }, {}, null, { birthDate: "" }, { birthDate: "ayer" }, { birthDate: "2050-01-01" }]) expect(permisoDeIA(p)).toBe("falta");
  });
  it("la fecha manda sobre la edad vieja", () => {
    expect(permisoDeIA({ age: 30, birthDate: "2012-01-01" })).toBe("menor");
  });
  it("no acepta fechas que no existen ni de hoy", () => {
    for (const f of ["2000-02-31", "2026-12-23", "2030-01-01", "1890-01-01", "", null]) expect(cumpleValido(f)).toBe(false);
    expect(cumpleValido("2012-02-29")).toBe(true);
  });
  it("un mayor pasa sin que se le pregunte nada", async () => {
    const abrir = vi.fn();
    conectarPermiso({ birthDate: "1998-05-05" }, abrir);
    await permisoIA();
    expect(abrir).not.toHaveBeenCalled();
  });
  it("sin fecha pregunta una sola vez, aunque lleguen dos pedidos juntos", async () => {
    const abrir = vi.fn(async () => "1998-05-05");
    conectarPermiso({}, abrir);
    await Promise.all([permisoIA(), permisoIA("plan")]);
    await permisoIA();
    expect(abrir).toHaveBeenCalledTimes(1);
  });
  it("si es menor, o cierra sin contestar, no pasa y dice qué puede hacer", async () => {
    conectarPermiso({}, async () => "2012-05-05");
    await expect(permisoIA("importar")).rejects.toMatchObject({ sinEdad: "menor", message: expect.stringMatching(/mayores de 18.*Pegá el texto/) });
    conectarPermiso({}, async () => null);
    await expect(permisoIA("plan")).rejects.toMatchObject({ sinEdad: "falta" });
  });
});
