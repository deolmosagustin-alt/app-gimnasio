import { describe, it, expect } from "vitest";
import { cambiosDeLaNube, nubeEsMasNueva, unirAntesDeSubir, unirPerfiles, copiaMasNueva, topeCharlas, MAX_CHARLAS } from "./nube.js";

const serie = (date, kg, reps) => ({ date, kg, reps });

describe("nubeEsMasNueva", () => {
  it("sin hora en la nube, no", () => expect(nubeEsMasNueva("2026-12-01T00:00:00Z", {})).toBe(false));
  it("sin subida anotada, sí", () => expect(nubeEsMasNueva(null, { _syncedAt: "2026-12-01T00:00:00Z" })).toBe(true));
  it("compara las horas", () => {
    expect(nubeEsMasNueva("2026-12-01T10:00:00Z", { _syncedAt: "2026-12-01T11:00:00Z" })).toBe(true);
    expect(nubeEsMasNueva("2026-12-01T11:00:00Z", { _syncedAt: "2026-12-01T11:00:00Z" })).toBe(false);
  });
});

describe("unirAntesDeSubir (2.2)", () => {
  const telefono = { settings: { unidad: "kg" }, logs: { press_0: [serie("2026-12-10", 80, 8)] }, trainingSessions: [{ date: "2026-12-10", dayKey: "a", startedAt: "1", endedAt: "2" }] };
  const nube = { _syncedAt: "2026-12-15T10:00:00Z", settings: { unidad: "lbs" }, logs: { press_0: [serie("2026-12-14", 82.5, 8)], sentadilla_0: [serie("2026-12-14", 100, 5)] }, trainingSessions: [{ date: "2026-12-14", dayKey: "b", startedAt: "3", endedAt: "4" }] };

  it("con la nube más nueva, suma las series de otro dispositivo y toma sus ajustes", () => {
    const u = unirAntesDeSubir(telefono, nube, "2026-12-10T20:00:00Z");
    expect(u.logs.press_0).toHaveLength(2);
    expect(u.logs.sentadilla_0).toHaveLength(1);
    expect(u.trainingSessions).toHaveLength(2);
    expect(u.settings.unidad).toBe("lbs");
    expect(u._syncedAt).toBeUndefined();
  });
  it("con la nube vieja, sube lo del teléfono: no revive lo que borraste acá", () => {
    const u = unirAntesDeSubir(telefono, nube, "2026-12-16T00:00:00Z");
    expect(u).toBe(telefono);
    expect(u.logs.sentadilla_0).toBeUndefined();
  });
  it("con la nube vieja, igual queda la sesión más larga del mismo día", () => {
    const corta = { date: "2026-12-10", dayKey: "a", startedAt: "2026-12-10T18:00:00Z", endedAt: "2026-12-10T18:01:00Z" };
    const larga = { date: "2026-12-10", dayKey: "a", startedAt: "2026-12-10T09:00:00Z", endedAt: "2026-12-10T09:44:00Z" };
    const u = unirAntesDeSubir({ trainingSessions: [corta] }, { _syncedAt: "2026-12-01T00:00:00Z", trainingSessions: [larga] }, "2026-12-16T00:00:00Z");
    expect(u.trainingSessions).toEqual([larga]);
  });
  it("sin subida anotada, une el historial pero quedan los ajustes del teléfono", () => {
    const u = unirAntesDeSubir(telefono, nube, null);
    expect(u.logs.sentadilla_0).toHaveLength(1);
    expect(u.settings.unidad).toBe("kg");
  });
  it("un perfil vacío del teléfono no borra la nube", () => {
    const u = unirAntesDeSubir({ logs: {} }, nube, null);
    expect(u.logs.sentadilla_0).toHaveLength(1);
    expect(u.trainingSessions).toHaveLength(1);
  });
  it("sin nube devuelve el perfil", () => expect(unirAntesDeSubir(telefono, null, null)).toBe(telefono));
  it("no duplica una serie que está en los dos lados", () => {
    const u = unirAntesDeSubir({ logs: { press_0: [serie("2026-12-14", 82.5, 8)] } }, nube, null);
    expect(u.logs.press_0).toHaveLength(1);
  });
});

describe("unirPerfiles", () => {
  it("la sesión más larga del mismo día gana", () => {
    const corta = { date: "2026-12-10", dayKey: "a", startedAt: "2026-12-10T18:00:00Z", endedAt: "2026-12-10T18:01:00Z" };
    const larga = { date: "2026-12-10", dayKey: "a", startedAt: "2026-12-10T09:00:00Z", endedAt: "2026-12-10T09:44:00Z" };
    const u = unirPerfiles({ trainingSessions: [corta] }, { trainingSessions: [larga] });
    expect(u.trainingSessions).toEqual([larga]);
  });
});

describe("copiaMasNueva (2.3)", () => {
  it("usa IndexedDB si es más nueva", () => expect(copiaMasNueva("2026-12-10T10:00:00Z", "2026-12-10T10:05:00Z")).toBe("idb"));
  it("con un segundo de diferencia o menos, localStorage", () => expect(copiaMasNueva("2026-12-10T10:00:00.000Z", "2026-12-10T10:00:00.800Z")).toBe("local"));
  it("sin hora en localStorage (de antes), queda localStorage", () => expect(copiaMasNueva(null, "2026-12-10T10:00:00Z")).toBe("local"));
  it("sin hora en ninguno, localStorage", () => expect(copiaMasNueva(null, null)).toBe("local"));
});

describe("topeCharlas (2.3)", () => {
  const charlas = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, updatedAt: `2026-12-${String(1 + (i % 28)).padStart(2, "0")}T${String(i % 24).padStart(2, "0")}:00:00Z` }));
  it("deja a lo sumo MAX_CHARLAS y la activa", () => {
    const vieja = [...charlas].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))[0].id;
    const out = topeCharlas(charlas, vieja);
    expect(out.length).toBe(MAX_CHARLAS + 1);
    expect(out.some((c) => c.id === vieja)).toBe(true);
  });
  it("con pocas no toca nada", () => expect(topeCharlas(charlas.slice(0, 3))).toHaveLength(3));
});

describe("cambiosDeLaNube (lo que se aplica al teléfono)", () => {
  const campos = ["settings", "routines", "logs"];
  it("aplica lo que cambió la nube", () => {
    expect(cambiosDeLaNube({ settings: 1 }, { settings: 2 }, { settings: 1 }, campos)).toEqual({ settings: 2 });
  });
  it("no pisa lo que cambiaste mientras se leía la nube", () => {
    expect(cambiosDeLaNube({ settings: 1 }, { settings: 2 }, { settings: 3 }, campos)).toEqual({});
  });
  it("el historial no va por acá", () => {
    expect(cambiosDeLaNube({ logs: {} }, { logs: { a: [] } }, { logs: {} }, campos)).toEqual({});
  });
});
