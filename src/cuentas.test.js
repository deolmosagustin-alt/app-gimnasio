import { describe, it, expect } from "vitest";
import { perfilDeLaCuenta, comoEntrar, resumenDeCopia, errorAlConfirmar, errorAlResponder } from "./cuentas.js";

const ana = { googleUid: "ana" }, sinGoogle = { logs: {} };

describe("una cuenta, un perfil", () => {
  it("encuentra al que ya la usa, también si está quitado de la lista", () => {
    expect(perfilDeLaCuenta({ Ana: ana, Beto: sinGoogle }, "ana", "Beto")).toBe("Ana");
    expect(perfilDeLaCuenta({ Ana: { ...ana, archived: true }, Beto: sinGoogle }, "ana", "Beto")).toBe("Ana");
  });
  it("el que pide vincularse no choca consigo mismo, y sin cuenta no hay nadie", () => {
    expect(perfilDeLaCuenta({ Ana: ana }, "ana", "Ana")).toBeNull();
    expect(perfilDeLaCuenta({ Beto: sinGoogle }, undefined)).toBeNull();
  });
});

describe("continuar con Google", () => {
  it("con tu perfil en el teléfono entra directo, haya o no copia", () => {
    expect(comoEntrar({ Ana: ana, Beto: sinGoogle }, "ana", null)).toEqual({ paso: "entrar", nombre: "Ana" });
    expect(comoEntrar({ Ana: ana }, "ana", { logs: {} })).toEqual({ paso: "entrar", nombre: "Ana" });
  });
  it("con copia en la nube no toca el perfil sin Google", () => {
    expect(comoEntrar({ Beto: sinGoogle }, "caro", { logs: {} })).toEqual({ paso: "de-la-nube" });
  });
  it("una cuenta nueva con un solo perfil sin Google, pregunta", () => {
    expect(comoEntrar({ Ana: ana, Beto: sinGoogle }, "caro", null)).toEqual({ paso: "preguntar", nombre: "Beto" });
  });
  it("con ninguno, con varios o con uno quitado de la lista, crea uno nuevo", () => {
    expect(comoEntrar({}, "caro", null).paso).toBe("nuevo");
    expect(comoEntrar({ Beto: sinGoogle, Dani: sinGoogle }, "caro", null).paso).toBe("nuevo");
    expect(comoEntrar({ Beto: { ...sinGoogle, archived: true } }, "caro", null).paso).toBe("nuevo");
  });
});

describe("de quién es la copia", () => {
  it("cuenta días, no series, y toma el último", () => {
    expect(resumenDeCopia({ name: " Ana ", trainingSessions: [{ date: "2026-12-01" }], logs: { a_0: [{ date: "2026-12-01" }, { date: "2026-12-10" }], a_0_pr_override: { kg: 1 } } }))
      .toEqual({ nombre: "Ana", dias: 2, ultimo: "2026-12-10" });
  });
  it("aguanta una copia vacía o rota", () => {
    expect(resumenDeCopia(null)).toBeNull();
    expect(resumenDeCopia({ logs: { x: [null, { date: 3 }] }, trainingSessions: "no" })).toEqual({ nombre: null, dias: 0, ultimo: null });
  });
});

describe("los errores, en palabras", () => {
  it("cancelar, otra cuenta y sin señal dicen cosas distintas", () => {
    expect(errorAlConfirmar({ code: "auth/popup-closed-by-user" })).toMatch(/Sin confirmar/);
    expect(errorAlConfirmar({ message: "The user canceled the sign-in flow." })).toMatch(/Sin confirmar/);
    expect(errorAlConfirmar({ code: "auth/user-mismatch" })).toMatch(/otra cuenta/);
    expect(errorAlConfirmar({ code: "auth/network-request-failed" })).toMatch(/señal/);
  });
  it("la propuesta que la regla no deja contestar no se confunde con la falta de señal", () => {
    expect(errorAlResponder({ code: "permission-denied" })).toMatch(/de nuevo/);
    expect(errorAlResponder(new Error("client is offline"))).toMatch(/señal/);
  });
});
