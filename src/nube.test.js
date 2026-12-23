import { describe, it, expect } from "vitest";
import { anotarBajas, bajasDelReseteo, MAX_BAJAS, sinLoBorrado, unirBajas, aplicarUnion, cambiosDeLaNube, copiaMasNueva, horaDeGuardado, leerMarcas, mergeLogs, mergeSessions, nubeEsPropia, perfilesConCharlasTopadas, sumarMarca, topeCharlas, unirAlEntrar, unirAntesDeSubir, unirMedidas, unirPerfiles, MAX_CHARLAS } from "./nube.js";

const serie = (date, kg, reps, extra = {}) => ({ date, kg, reps, ...extra });
const T1 = "2026-12-10T20:00:00.000Z", T2 = "2026-12-15T10:00:00.000Z";

describe("de quién es lo que hay en la nube", () => {
  it("lee el formato viejo (una hora) y el nuevo (la lista)", () => {
    expect(leerMarcas(null)).toEqual([]);
    expect(leerMarcas(T1)).toEqual([T1]);
    expect(leerMarcas(sumarMarca(T1, T2))).toEqual([T1, T2]);
    expect(leerMarcas("[roto")).toEqual([]);
  });
  it("guarda sólo las últimas", () => {
    let m = null;
    for (let i = 0; i < 30; i++) m = sumarMarca(m, `x${i}`);
    expect(leerMarcas(m)).toHaveLength(12);
    expect(leerMarcas(m).at(-1)).toBe("x29");
  });
  it("es propia sólo si la marca es una de las de acá", () => {
    expect(nubeEsPropia([T1], { _syncedAt: T1 })).toBe(true);
    expect(nubeEsPropia([T1], { _syncedAt: T2 })).toBe(false);
    expect(nubeEsPropia([T1], {})).toBe(false);
  });
});

describe("unirAntesDeSubir", () => {
  const telefono = { settings: { unidad: "kg" }, logs: { press_0: [serie("2026-12-10", 80, 8)] }, trainingSessions: [{ date: "2026-12-10", dayKey: "a", startedAt: "1", endedAt: "2" }] };
  const nube = { _syncedAt: T2, settings: { unidad: "lbs" }, logs: { press_0: [serie("2026-12-14", 82.5, 8)], sentadilla_0: [serie("2026-12-14", 100, 5)] }, trainingSessions: [{ date: "2026-12-14", dayKey: "b", startedAt: "3", endedAt: "4" }] };

  it("si la subió otro, suma su historial y toma sus ajustes", () => {
    const u = unirAntesDeSubir(telefono, nube, [T1]);
    expect(u.logs.press_0.map((e) => e.date)).toEqual(["2026-12-10", "2026-12-14"]);
    expect(u.logs.sentadilla_0).toHaveLength(1);
    expect(u.trainingSessions).toHaveLength(2);
    expect(u.settings.unidad).toBe("lbs");
    expect(u._syncedAt).toBeUndefined();
  });
  it("con la hora de este teléfono adelantada, igual ve que la subió otro", () => {
    expect(unirAntesDeSubir(telefono, nube, ["2027-05-01T00:00:00.000Z"]).logs.sentadilla_0).toHaveLength(1);
  });
  it("una subida anotada que nunca llegó no tapa la de otro", () => {
    expect(unirAntesDeSubir(telefono, nube, [T1, "2026-12-16T00:00:00.000Z"]).logs.sentadilla_0).toHaveLength(1);
  });
  it("si la subió este teléfono, no revive lo que borraste acá", () => {
    expect(unirAntesDeSubir(telefono, nube, [T2])).toBe(telefono);
  });
  it("si la subió este teléfono, igual queda la sesión más larga del día", () => {
    const corta = { date: "2026-12-10", dayKey: "a", startedAt: "2026-12-10T18:00:00Z", endedAt: "2026-12-10T18:01:00Z" };
    const larga = { date: "2026-12-10", dayKey: "a", startedAt: "2026-12-10T09:00:00Z", endedAt: "2026-12-10T09:44:00Z" };
    expect(unirAntesDeSubir({ trainingSessions: [corta] }, { _syncedAt: T1, trainingSessions: [larga] }, [T1]).trainingSessions).toEqual([larga]);
  });
  it("sin marcas, suma el historial con los ajustes del teléfono y no pierde lo que sólo tiene la nube", () => {
    const u = unirAntesDeSubir(telefono, { ...nube, premiumRegalo: { codigo: "X" } }, []);
    expect(u.logs.sentadilla_0).toHaveLength(1);
    expect(u.settings.unidad).toBe("kg");
    expect(u.premiumRegalo).toEqual({ codigo: "X" });
  });
  it("un perfil vacío no borra la nube", () => {
    const u = unirAntesDeSubir({ logs: {} }, nube, []);
    expect(u.logs.sentadilla_0).toHaveLength(1);
    expect(u.trainingSessions).toHaveLength(1);
  });
  it("sin nube devuelve el perfil", () => expect(unirAntesDeSubir(telefono, null, [])).toBe(telefono));
});

describe("dos teléfonos, hasta quedar iguales", () => {
  // Cada uno: su copia, sus marcas y su reloj (el de B, un día adelantado).
  const nuevo = (n, corrida) => ({ n, corrida, marcas: null, p: { logs: {}, trainingSessions: [], measurements: {}, settings: {} } });
  const subir = (t, estado, hora) => {
    const u = unirAntesDeSubir(t.p, estado.nube, leerMarcas(t.marcas));
    const _syncedAt = new Date(hora + t.corrida).toISOString();
    t.p = u; t.marcas = sumarMarca(t.marcas, _syncedAt);
    estado.nube = JSON.parse(JSON.stringify({ ...u, _syncedAt }));
  };
  it("nadie pierde series, sesiones ni medidas", () => {
    const a = nuevo("a", 0), b = nuevo("b", 86400000), e = { nube: null };
    let hora = Date.parse("2026-12-01T10:00:00Z");
    for (let i = 0; i < 6; i++) {
      const t = i % 2 ? b : a, date = `2026-12-${String(i + 1).padStart(2, "0")}`;
      t.p = { ...t.p, logs: { ...t.p.logs, press_0: [...(t.p.logs.press_0 || []), serie(date, 80 + i, 8)] }, trainingSessions: [...t.p.trainingSessions, { date, dayKey: "x", startedAt: date }], measurements: { weight: [...(t.p.measurements.weight || []), { date, value: 80 - i }] } };
      subir(t, e, hora += 3600000);
    }
    subir(a, e, hora += 3600000); subir(b, e, hora += 3600000);
    [a.p, b.p, e.nube].forEach((p) => {
      expect(p.logs.press_0).toHaveLength(6);
      expect(p.trainingSessions).toHaveLength(6);
      expect(p.measurements.weight).toHaveLength(6);
      expect(p.settings.bodyWeightKg).toBe(75);
    });
  });
});

describe("las series", () => {
  it("la misma serie en los dos lados no se duplica", () => {
    expect(mergeLogs({ p_0: [serie("2026-12-14", 80, 8)] }, { p_0: [serie("2026-12-14", 80, 8, { rpe: 8 })] }).p_0).toHaveLength(1);
  });
  it("un ejercicio en dos días de la rutina: las dos, aunque sean iguales", () => {
    const u = mergeLogs({ b_0: [serie("2026-12-14", 40, 8, { dia: "p1" })] }, { b_0: [serie("2026-12-14", 40, 8, { dia: "p2" }), serie("2026-12-14", 40, 8, { dia: "p1" })] });
    expect(u.b_0.map((e) => e.dia).sort()).toEqual(["p1", "p2"]);
  });
  it("si un lado no tiene el día, es la misma y lo gana", () => {
    expect(mergeLogs({ b_0: [serie("2026-12-14", 40, 8)] }, { b_0: [serie("2026-12-14", 40, 8, { dia: "p1" })] }).b_0).toEqual([serie("2026-12-14", 40, 8, { dia: "p1" })]);
  });
  it("una corrección no deja el error al lado", () => {
    expect(mergeLogs({ p_0: [serie("2026-12-14", 80, 8)] }, { p_0: [serie("2026-12-14", 800, 8)] }).p_0).toEqual([serie("2026-12-14", 80, 8)]);
  });
  it("la descarga y la normal del mismo día son dos", () => {
    expect(mergeLogs({ p_0: [serie("2026-12-14", 80, 8)] }, { p_0: [serie("2026-12-14", 70, 5, { deload: true })] }).p_0).toHaveLength(2);
  });
  it("el récord a mano: manda el corregido en la base; el de cardio, el más largo", () => {
    expect(mergeLogs({ p_0_pr_override: { kg: 100, reps: 5, manual: true } }, { p_0_pr_override: { kg: 200, reps: 5, manual: true } }).p_0_pr_override.kg).toBe(100);
    expect(mergeLogs({ c_0_pr_override: { minutes: 40 } }, { c_0_pr_override: { minutes: 20 } }).c_0_pr_override.minutes).toBe(40);
  });
});

describe("las sesiones, las medidas y los ajustes", () => {
  it("la sesión más larga del mismo día gana", () => {
    const corta = { date: "2026-12-10", dayKey: "a", startedAt: "2026-12-10T18:00:00Z", endedAt: "2026-12-10T18:01:00Z" };
    const larga = { date: "2026-12-10", dayKey: "a", startedAt: "2026-12-10T09:00:00Z", endedAt: "2026-12-10T09:44:00Z" };
    expect(mergeSessions([corta], [larga])).toEqual([larga]);
  });
  it("los chequeos de los dos lados, en orden, y en la misma fecha manda la base", () => {
    expect(unirMedidas({ weight: [{ date: "2026-12-20", value: 79 }, { date: "2026-12-01", value: 81 }] }, { weight: [{ date: "2026-12-10", value: 80 }, { date: "2026-12-20", value: 99 }], waist: [{ date: "2026-12-10", value: 85 }] }))
      .toEqual({ weight: [{ date: "2026-12-01", value: 81 }, { date: "2026-12-10", value: 80 }, { date: "2026-12-20", value: 79 }], waist: [{ date: "2026-12-10", value: 85 }] });
  });
  it("no se pierde un ajuste nuevo, una nota ni una rutina de un solo lado", () => {
    const u = unirPerfiles({ settings: { a: 1, exerciseNotes: { x: "n1" } }, routines: { r1: { n: "nube" } } }, { settings: { a: 2, novedadesVistas: "v1", exerciseNotes: { x: "vieja", y: "n2" } }, routines: { r1: { n: "tel" }, r2: {} } });
    expect(unirPerfiles({ settings: { tuAnioVisto: 2025 } }, { settings: { tuAnioVisto: 2026 } }).settings.tuAnioVisto).toBe(2026);
    expect(u.settings).toEqual({ a: 1, novedadesVistas: "v1", exerciseNotes: { x: "n1", y: "n2" } });
    expect(u.routines).toEqual({ r1: { n: "nube" }, r2: {} });
  });
  it("la privacidad: manda la última vez que se tocó, entera, aunque el otro teléfono haya subido después", () => {
    const priv = { perfilPrivado: true, compartirMedidas: false, privacidadEn: "2026-12-22T10:00:00Z" };
    expect(unirPerfiles({ settings: { a: 1 } }, { settings: priv }).settings).toEqual({ a: 1, ...priv });
    expect(unirPerfiles({ settings: priv }, { settings: { perfilPrivado: false, compartirRutina: false, privacidadEn: "2026-12-20T10:00:00Z" } }).settings).toEqual(priv);
    // Lo apagado con los interruptores viejos no se pierde, esté del lado que esté.
    expect(unirPerfiles({ settings: { a: 1 } }, { settings: { shareStatsWithFriends: false } }).settings).toEqual({ a: 1, shareStatsWithFriends: false });
    expect(unirPerfiles({ settings: { shareRoutineWithFriends: true } }, { settings: { shareRoutineWithFriends: false } }).settings.shareRoutineWithFriends).toBe(false);
    expect(unirPerfiles({ settings: { shareStatsWithFriends: false } }, { settings: {} }).settings).toEqual({ shareStatsWithFriends: false });
  });
  it("el PIN que sacaste no vuelve", () => expect(unirPerfiles({ pin: null }, { pin: "1234" }).pin).toBe(null));
});

describe("unirAlEntrar (con Google, vincular, Volver a entrar)", () => {
  const nube = { _syncedAt: T1, settings: { u: "nube" }, logs: { p_0: [serie("2026-11-22", 80, 8)] } };
  const tel = { settings: { u: "tel" }, logs: { p_0: [serie("2026-12-14", 85, 8)] } };
  it("la sesión perdida: la nube es de este teléfono y vieja, mandan los ajustes de acá", () => {
    expect(unirAlEntrar(tel, nube, [T1]).settings.u).toBe("tel");
    expect(unirAlEntrar(tel, nube, []).settings.u).toBe("tel");
    expect(unirAlEntrar(tel, nube, []).logs.p_0).toHaveLength(2);
  });
  it("un perfil recién creado toma lo de la nube", () => expect(unirAlEntrar({ logs: {}, settings: { u: "tel" } }, nube, []).settings.u).toBe("nube"));
  it("si la subió otro, manda la nube", () => expect(unirAlEntrar(tel, nube, [T2]).settings.u).toBe("nube"));
  it("con un solo lado, ése", () => { expect(unirAlEntrar(null, nube)).toBe(nube); expect(unirAlEntrar(tel, null)).toBe(tel); });
});

describe("lo que se aplica al teléfono", () => {
  const campos = ["settings", "routines", "logs", "measurements", "trainingSessions", "pin"];
  it("aplica lo que cambió la nube y no pisa lo que cambiaste mientras tanto", () => {
    expect(cambiosDeLaNube({ pin: 1 }, { pin: 2 }, { pin: 1 }, campos)).toEqual({ pin: 2 });
    expect(cambiosDeLaNube({ pin: 1 }, { pin: 2 }, { pin: 3 }, campos)).toEqual({});
  });
  it("suma la serie que guardaste mientras se leía, y respeta la que borraste", () => {
    const antes = { logs: { p_0: [serie("2026-12-10", 80, 8)], q_0: [serie("2026-12-10", 50, 8)] }, trainingSessions: [{ date: "2026-12-10", dayKey: "a" }], settings: { a: 1, b: 1 } };
    const unido = { logs: { p_0: [serie("2026-12-10", 80, 8), serie("2026-12-12", 82, 8)], q_0: antes.logs.q_0, r_0: [serie("2026-12-12", 20, 8)] }, trainingSessions: [...antes.trainingSessions, { date: "2026-12-12", dayKey: "b" }], settings: { a: 2, b: 2 } };
    const ahora = { drafts: { x: 1 }, logs: { p_0: [...antes.logs.p_0, serie("2026-12-22", 85, 8)] }, trainingSessions: [{ date: "2026-12-22", dayKey: "c" }], settings: { a: 1, b: 9 } };
    const r = aplicarUnion(antes, unido, ahora, campos);
    expect(r.logs.p_0.map((e) => e.date)).toEqual(["2026-12-10", "2026-12-12", "2026-12-22"]);
    expect(r.logs.q_0).toBeUndefined();
    expect(r.logs.r_0).toHaveLength(1);
    expect(r.trainingSessions.map((x) => x.dayKey)).toEqual(["b", "c"]);
    expect(r.settings).toEqual({ a: 2, b: 9 });
    expect(r.drafts).toEqual({ x: 1 });
  });
  it("una corrección de la nube llega al teléfono", () => {
    const antes = { logs: { p_0: [serie("2026-12-10", 800, 8)] } };
    expect(aplicarUnion(antes, { logs: { p_0: [serie("2026-12-10", 80, 8)] } }, antes, campos).logs.p_0).toEqual([serie("2026-12-10", 80, 8)]);
  });
});

describe("las dos copias del teléfono (2.3)", () => {
  it("usa IndexedDB sólo si es más nueva", () => {
    expect(copiaMasNueva("2026-12-10T10:00:00.000Z", "2026-12-10T10:00:00.001Z")).toBe("idb");
    expect(copiaMasNueva("2026-12-10T10:00:00.000Z", "2026-12-10T10:00:00.000Z")).toBe("local");
    expect(copiaMasNueva(null, "2026-12-10T10:00:00Z")).toBe("local");
  });
  it("con la hora atrasada, un guardado sigue siendo posterior al anterior", () => {
    const antes = "2026-12-22T10:00:00.000Z";
    expect(copiaMasNueva(antes, horaDeGuardado(antes, Date.parse("2020-01-01T00:00:00Z")))).toBe("idb");
  });
});

describe("las charlas (2.3)", () => {
  const charlas = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, updatedAt: `2026-12-01T${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}:00Z` }));
  it("deja a lo sumo MAX_CHARLAS y la activa", () => {
    const out = topeCharlas(charlas, "c0");
    expect(out).toHaveLength(MAX_CHARLAS + 1);
    expect(out.some((c) => c.id === "c0")).toBe(true);
    expect(topeCharlas(charlas.slice(0, 3))).toHaveLength(3);
  });
  it("sin espacio, los perfiles sin las viejas; null si no hay qué sacar", () => {
    const r = perfilesConCharlasTopadas({ a: { logs: { p_0: [1] }, aiConversations: charlas }, b: {} });
    expect(r.a.aiConversations).toHaveLength(MAX_CHARLAS);
    expect(r.a.logs).toEqual({ p_0: [1] });
    expect(perfilesConCharlasTopadas({ b: {} })).toBe(null);
  });
});

describe("lo borrado no vuelve", () => {
  const H = Date.parse("2026-12-20T12:00:00Z"), MIN = 60000;
  const ses = (date, dayKey = "a", h = "10") => ({ date, dayKey, startedAt: `${date}T${h}:00:00Z`, endedAt: `${date}T${h}:50:00Z` });
  const inicial = (extra = {}) => ({
    googleUid: "u1", activeRoutineId: "r1", settings: { bodyWeightKg: 80, exerciseNotes: { press_0: "codos" }, marcasSemana: { "2026-12-07": "Viaje" } },
    logs: { press_0: [serie("2026-12-10", 80, 8), serie("2026-12-14", 82.5, 8)], press_0_pr_override: { kg: 90, reps: 3, manual: true } },
    trainingSessions: [ses("2026-12-10"), ses("2026-12-14")],
    measurements: { weight: [{ date: "2026-12-01", value: 79 }, { date: "2026-12-14", value: 80 }] },
    routines: { r1: { name: "Una" }, r2: { name: "Dos" } }, ...extra,
  });
  const cambiar = (p, f, t = H) => anotarBajas(p, { ...p, ...f(p) }, t);
  // Las cuatro formas de encontrarse dos teléfonos dan lo mismo.
  const juntas = (a, b) => [unirPerfiles(a, b), unirPerfiles(b, a), unirAlEntrar(b, { ...a, _syncedAt: T2 }, [T2]), aplicarUnion(b, unirPerfiles(a, b), b, Object.keys({ ...a, ...b }))];
  const sacarSerie = (p) => ({ logs: { ...p.logs, press_0: p.logs.press_0.slice(0, 1) } });

  it("una serie, una sesión, una medida, una rutina, una nota, una semana y un récord a mano", () => {
    const b = inicial();
    const a = cambiar(b, (p) => ({
      logs: { press_0: p.logs.press_0.slice(0, 1) }, trainingSessions: p.trainingSessions.slice(0, 1),
      measurements: { weight: p.measurements.weight.slice(0, 1) }, routines: { r1: p.routines.r1 },
      settings: { ...p.settings, bodyWeightKg: 79, exerciseNotes: {}, marcasSemana: {} },
    }));
    juntas(a, b).forEach((u) => {
      expect(u.logs).toEqual({ press_0: [serie("2026-12-10", 80, 8)] });
      expect(u.trainingSessions).toEqual([ses("2026-12-10")]);
      expect(u.measurements.weight).toEqual([{ date: "2026-12-01", value: 79 }]);
      expect(Object.keys(u.routines)).toEqual(["r1"]);
      expect(u.settings.exerciseNotes).toEqual({});
      expect(u.settings.marcasSemana).toEqual({});
      expect(u.settings.bodyWeightKg).toBe(79);
    });
  });
  it("sin nada borrado no agrega nada, y sin Google tampoco", () => {
    const p = inicial();
    expect(cambiar(p, () => ({ tab: 1 })).bajas).toBeUndefined();
    expect(cambiar(p, (x) => ({ logs: { ...x.logs, press_0: [...x.logs.press_0, serie("2026-12-20", 85, 8)] } })).bajas).toBeUndefined();
    expect(cambiar(inicial({ googleUid: undefined }), sacarSerie).bajas).toBeUndefined();
  });
  it("volver a anotar lo mismo gana, en el mismo teléfono o en el otro, aun con la hora atrasada", () => {
    const viejo = inicial();
    const a = cambiar(viejo, sacarSerie);
    const otraVez = cambiar(a, () => ({ logs: viejo.logs }), H - 9e6);
    juntas(otraVez, a).forEach((u) => expect(u.logs.press_0).toHaveLength(2));
    const b = unirPerfiles(a, viejo);
    const enB = cambiar(b, () => ({ logs: viejo.logs }), H + MIN);
    juntas(enB, a).forEach((u) => expect(u.logs.press_0).toHaveLength(2));
    // y se puede volver a borrar
    const fin = cambiar(enB, sacarSerie, H + MIN);
    juntas(fin, enB).forEach((u) => expect(u.logs.press_0).toHaveLength(1));
  });
  it("anotar otra cosa en el mismo lugar gana sobre la baja", () => {
    const viejo = inicial();
    const a = cambiar(viejo, sacarSerie);
    const b = { ...viejo, logs: { ...viejo.logs, press_0: [viejo.logs.press_0[0], serie("2026-12-14", 85, 6)] } };
    juntas(a, b).forEach((u) => expect(u.logs.press_0[1].kg).toBe(85));
  });
  it("Deshacer quita la baja aunque el parche traiga el registro de antes", () => {
    const viejo = inicial();
    const a = cambiar(viejo, sacarSerie);
    const subido = a;
    const d = anotarBajas(a, { ...a, logs: viejo.logs, bajas: undefined }, H + MIN);
    juntas(d, subido).forEach((u) => expect(u.logs.press_0).toHaveLength(2));
  });
  it("una corrección le gana a la versión vieja del otro teléfono, sea o no la base", () => {
    const viejo = inicial({ logs: { press_0: [serie("2026-12-14", 800, 8)] } });
    const a = cambiar(viejo, () => ({ logs: { press_0: [serie("2026-12-14", 80, 8)] } }));
    juntas(a, viejo).forEach((u) => expect(u.logs.press_0).toEqual([serie("2026-12-14", 80, 8)]));
    const borrada = cambiar(a, () => ({ logs: {} }), H + MIN);
    juntas(borrada, viejo).forEach((u) => expect(u.logs).toEqual({}));
  });
  it("Resetear todo se respeta, con lo que el otro no había subido; lo de después queda", () => {
    const viejo = inicial({ logs: { press_0: [serie("2026-12-14", 82.5, 8), serie("2026-12-20", 85, 8)], press_0_pr_override: { kg: 90, reps: 3 } } });
    const a = cambiar(viejo, (p) => ({ logs: { press_0_pr_override: p.logs.press_0_pr_override }, trainingSessions: [], bajas: bajasDelReseteo(p.bajas, "2026-12-20", H) }));
    expect(Object.keys(a.bajas)).toHaveLength(2); // el reseteo y la serie de hoy
    const b = { ...viejo, logs: { ...viejo.logs, sentadilla_0: [serie("2026-12-16", 100, 5), serie("2026-12-21", 105, 5)] }, trainingSessions: [...viejo.trainingSessions, ses("2026-12-21")] };
    juntas(a, b).forEach((u) => {
      expect(u.logs).toEqual({ press_0_pr_override: { kg: 90, reps: 3 }, sentadilla_0: [serie("2026-12-21", 105, 5)] });
      expect(u.trainingSessions).toEqual([ses("2026-12-21")]);
      expect(u.measurements.weight).toHaveLength(2);
    });
    // Un día olvidado de antes del reseteo, anotado después, queda.
    const c = cambiar(a, (p) => ({ logs: { ...p.logs, press_0: [serie("2026-12-14", 82.5, 8)] } }), H + MIN);
    juntas(c, b).forEach((u) => expect(u.logs.press_0).toEqual([serie("2026-12-14", 82.5, 8)]));
    // Y un segundo reseteo se lo lleva.
    const d = cambiar(c, (p) => ({ logs: {}, bajas: bajasDelReseteo(p.bajas, "2026-12-22", H + 2 * MIN) }), H + 2 * MIN);
    juntas(d, c).forEach((u) => expect(u.logs.press_0).toBeUndefined());
  });
  it("la rutina que se está usando no se saca, y sigue después de cambiar", () => {
    const viejo = inicial();
    const a = cambiar(viejo, (p) => ({ routines: { r1: p.routines.r1 } }));
    const b = { ...viejo, activeRoutineId: "r2" };
    const u = unirPerfiles(b, a);
    expect(Object.keys(u.routines).sort()).toEqual(["r1", "r2"]);
    expect(Object.keys(unirPerfiles({ ...u, activeRoutineId: "r1" }, a).routines).sort()).toEqual(["r1", "r2"]);
  });
  it("con la versión vieja: sube sin el registro y no rompe ni revive nada acá", () => {
    const viejo = inicial();
    const a = cambiar(viejo, sacarSerie);
    const u = unirAntesDeSubir(a, { ...viejo, _syncedAt: T2 }, [T1]);
    expect(u.logs.press_0).toHaveLength(1);
    expect(unirPerfiles(viejo, inicial()).bajas).toBeUndefined();
    expect(sinLoBorrado(viejo, "roto")).toBe(viejo);
  });
  it("la sesión más larga de la nube no vuelve si la borraste", () => {
    const larga = { ...ses("2026-12-14", "a", "08"), endedAt: "2026-12-14T09:50:00Z" };
    const p0 = inicial({ trainingSessions: [larga, ses("2026-12-14")] });
    const p = cambiar(p0, (x) => ({ trainingSessions: x.trainingSessions.slice(1) }));
    expect(unirAntesDeSubir(p, { ...p0, _syncedAt: T1 }, [T1]).trainingSessions).toEqual([ses("2026-12-14")]);
  });
  it("borrar mientras se lee la nube no revive", () => {
    const antes = inicial(), unido = unirPerfiles({ ...inicial(), logs: { ...antes.logs, remo_0: [serie("2026-12-15", 60, 10)] } }, antes);
    const ahora = cambiar(antes, (p) => ({ ...sacarSerie(p), trainingSessions: [], routines: { r1: p.routines.r1 } }));
    const u = aplicarUnion(antes, unido, ahora, Object.keys(unido));
    expect(u.logs.press_0).toHaveLength(1);
    expect(u.logs.remo_0).toHaveLength(1);
    expect(u.trainingSessions).toEqual([]);
    expect(Object.keys(u.routines)).toEqual(["r1"]);
  });
  it("ocupa poco, no dice qué se borró y se limpia solo", () => {
    const muchas = Array.from({ length: 4000 }, (_, i) => serie("2026-12-10", i, 8));
    const p = cambiar(inicial({ logs: { press_0: muchas } }), () => ({ logs: {} }));
    expect(Object.keys(p.bajas)).toHaveLength(MAX_BAJAS);
    const json = JSON.stringify(p.bajas);
    expect(json.length).toBeLessThan(40000);
    expect(json).not.toMatch(/press|2026/);
    expect(unirBajas(p.bajas, {}, H + 500 * 86400000)).toEqual({});
  });
});
