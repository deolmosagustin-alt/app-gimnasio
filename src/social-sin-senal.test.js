// Sin señal, el grupo no desaparece: vale lo último que se leyó de cada amigo.
import { beforeEach, describe, expect, it, vi } from "vitest";

const getDoc = vi.fn();
vi.mock("firebase/firestore", async (real) => ({ ...(await real()), getFirestore: () => ({}), doc: (...p) => p.slice(1).join("/"), getDoc: (...a) => getDoc(...a) }));
vi.mock("firebase/auth", async (real) => ({ ...(await real()), getAuth: () => ({ currentUser: { uid: "yo" } }) }));
vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
const { getPublicFull } = await import("./social.js");

const hay = (d) => ({ exists: () => true, data: () => d });
const falla = (code) => Object.assign(new Error(code), { code });
const DOS_MINUTOS = 120 * 1000;

describe("getPublicFull sin señal", () => {
  beforeEach(() => { vi.useFakeTimers(); getDoc.mockReset(); });

  it("devuelve la última copia aunque haya vencido", async () => {
    getDoc.mockResolvedValueOnce(hay({ name: "Martina" }));
    expect(await getPublicFull("a")).toEqual({ name: "Martina" });
    vi.advanceTimersByTime(DOS_MINUTOS);
    getDoc.mockRejectedValueOnce(falla("unavailable"));
    expect(await getPublicFull("a")).toEqual({ name: "Martina" });
  });
  it("al volver la señal lee lo nuevo", async () => {
    getDoc.mockResolvedValueOnce(hay({ n: 1 }));
    await getPublicFull("b");
    vi.advanceTimersByTime(DOS_MINUTOS);
    getDoc.mockRejectedValueOnce(falla("unavailable")).mockResolvedValueOnce(hay({ n: 2 }));
    await getPublicFull("b");
    expect(await getPublicFull("b")).toEqual({ n: 2 });
  });
  it("sin permiso olvida lo guardado", async () => {
    getDoc.mockResolvedValueOnce(hay({ n: 1 }));
    await getPublicFull("c");
    vi.advanceTimersByTime(DOS_MINUTOS);
    getDoc.mockRejectedValueOnce(falla("permission-denied")).mockRejectedValueOnce(falla("unavailable"));
    expect(await getPublicFull("c")).toBeNull();
    expect(await getPublicFull("c")).toBeNull();
  });
  it("sin nada guardado, null", async () => {
    getDoc.mockRejectedValueOnce(falla("unavailable"));
    expect(await getPublicFull("d")).toBeNull();
  });
});
