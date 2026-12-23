import { execFileSync } from "node:child_process";
import process from "node:process";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Un plugin de RevenueCat de mentira, con la forma de su API
// (purchases-capacitor, src/definitions.ts), para probar el proveedor real.
const tienda = vi.hoisted(() => ({ nativo: true, plugin: {} }));
vi.mock("@capacitor/core", () => ({
  registerPlugin: () => new Proxy({}, { get: (_, k) => tienda.plugin[k] }),
  Capacitor: { isNativePlatform: () => tienda.nativo, isPluginAvailable: () => tienda.nativo },
}));
const cliente = (extra) => ({ entitlements: { active: extra ? { premium: { productIdentifier: "modus_premium", productPlanIdentifier: "anual", periodType: "NORMAL", expirationDate: "2027-12-23T00:00:00Z", willRenew: true, ...extra } } : {} } });

async function cargar({ cobro = true, anuncios = false } = {}) {
  vi.resetModules();
  vi.stubEnv("VITE_COBRO_ACTIVO", cobro ? "1" : "");
  vi.stubEnv("VITE_ANUNCIOS_ACTIVOS", anuncios ? "1" : "");
  vi.stubEnv("VITE_REVENUECAT_ANDROID", "goog_prueba");
  return import("./suscripcion.js");
}
beforeEach(() => {
  tienda.nativo = true;
  tienda.plugin = {
    configure: vi.fn(async () => {}), addCustomerInfoUpdateListener: vi.fn(async () => "1"),
    getCustomerInfo: vi.fn(async () => ({ customerInfo: cliente({}) })),
    logIn: vi.fn(async () => ({ customerInfo: cliente(null) })), logOut: vi.fn(async () => ({ customerInfo: cliente(null) })),
    restorePurchases: vi.fn(async () => ({ customerInfo: cliente(null) })),
  };
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("con el cobro apagado", () => {
  it("nadie ve un paywall, ni necesita Premium, ni se habla con la tienda", async () => {
    const s = await cargar({ cobro: false });
    await s.iniciarSuscripcion("ana");
    expect([s.suscripcionVisible(), s.necesitaPremium(), s.pedirPaywall("perfil"), s.paywallAutomatico("primer_entrenamiento"), s.proveedor()]).toEqual([false, false, false, false, null]);
    expect(tienda.plugin.configure).not.toHaveBeenCalled();
  });
});

describe("la cuenta de la tienda", () => {
  it("reconoce el plan por el plan base de Google Play", async () => {
    const s = await cargar();
    expect(s.desdeCliente(cliente({})).plan).toBe("anual");
    expect(s.desdeCliente(cliente({ productPlanIdentifier: null, productIdentifier: "modus_premium:mensual" })).plan).toBe("mensual");
    expect(s.desdeCliente(cliente(null))).toEqual({ activo: false });
  });
  it("configura una sola vez y, al cambiar de cuenta, entra con la otra", async () => {
    const s = await cargar();
    await s.iniciarSuscripcion("ana");
    expect(s.esPremium()).toBe(true);
    await s.iniciarSuscripcion("beto");
    expect(tienda.plugin.configure).toHaveBeenCalledTimes(1);
    expect(tienda.plugin.logIn).toHaveBeenCalledWith({ appUserID: "beto" });
    expect(s.esPremium()).toBe(false);
    await s.iniciarSuscripcion(null);
    expect(tienda.plugin.logOut).toHaveBeenCalledTimes(1);
  });
  it("sin señal no le saca Premium a quien ya lo tenía, ni se lo pasa a otra cuenta", async () => {
    const s = await cargar();
    await s.iniciarSuscripcion("ana");
    tienda.plugin.getCustomerInfo = async () => { throw new Error("red"); };
    tienda.plugin.logIn = async () => { throw new Error("red"); };
    await s.iniciarSuscripcion("ana");
    expect(s.esPremium()).toBe(true);
    await s.iniciarSuscripcion("beto");
    expect(s.esPremium()).toBe(false);
  });
  it("restaurar siempre contesta algo, y un regalo no cuenta como compra", async () => {
    const s = await cargar();
    s.aplicarRegalo({ codigo: "MODUS-AAAA-BBBB", hasta: null });
    expect(await s.restaurarCompras()).toBe(s.NADA_QUE_RESTAURAR);
    tienda.plugin.restorePurchases = async () => { throw new Error("red"); };
    expect(await s.restaurarCompras()).toMatch(/No pudimos revisar/);
    tienda.plugin.restorePurchases = async () => ({ customerInfo: cliente({}) });
    expect(await s.restaurarCompras()).toBeNull();
  });
  it("sin el plugin (un APK viejo o la web) dice qué hacer y no sale solo", async () => {
    tienda.nativo = false;
    const s = await cargar();
    expect(s.sinPlanes()).toMatch(/app de Android/);
    expect(s.paywallAutomatico("primer_entrenamiento")).toBe(false);
  });
});

describe("los errores de la compra", () => {
  it("cancelar no es un error, un pago pendiente se explica y nunca se jura que no se cobró", async () => {
    const { errorDeCompra } = await cargar();
    expect(errorDeCompra({ code: "1" })).toBeNull();
    expect(errorDeCompra({ userCancelled: true })).toBeNull();
    expect(errorDeCompra({ code: "20" })).toMatch(/pendiente/);
    expect(errorDeCompra({ code: "10", message: "network" })).toMatch(/Restaurar compras/);
    expect(errorDeCompra({})).not.toMatch(/no se te cobró/i);
  });
});

describe("el regalo", () => {
  it("corre desde que se canjeó, en el día del teléfono", async () => {
    const { regaloDeCodigo } = await cargar();
    const usadoEn = new Date(2026, 11, 23, 22, 30).toISOString();
    expect(regaloDeCodigo("X", { dias: 30, usadoEn })).toEqual({ codigo: "X", desde: "2026-12-23", hasta: "2027-01-22" });
    expect(regaloDeCodigo("X", { dias: null, usadoEn }).hasta).toBeNull();
    expect(regaloDeCodigo("X", { dias: 5, usadoEn: "roto" }).hasta).toMatch(/^\d{4}-\d\d-\d\d$/);
  });
  it("vence con la app abierta", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 23, 23, 0));
    const s = await cargar();
    s.aplicarRegalo({ codigo: "X", hasta: "2026-12-23" });
    expect(s.esPremium()).toBe(true);
    expect(s.estadoPremium()).toBe(s.estadoPremium());
    vi.setSystemTime(new Date(2026, 11, 24, 0, 5));
    expect(s.esPremium()).toBe(false);
    expect(s.necesitaPremium()).toBe(true);
  });
});

describe("los textos y los precios", () => {
  it("sin anuncios en la app, Premium no promete sacarlos", async () => {
    const textos = (s) => JSON.stringify([s.beneficios(), s.queHacePremium(), ...["perfil", "ia_cupo", "primer_entrenamiento"].map(s.textoDelPaywall)]);
    expect(textos(await cargar())).not.toMatch(/anuncio|interrupciones/i);
    expect(textos(await cargar({ anuncios: true }))).toMatch(/saca los anuncios/);
  });
  it("lo que da por mes nunca es menos de lo que es, con los decimales de cada moneda", async () => {
    const s = await cargar();
    expect(s.porMesHaciaArriba(17.99, 12)).toBe(1.5);
    expect(s.porMesHaciaArriba(10990, 12, "CLP")).toBe(916);
    expect(s.precioEscrito(916, "CLP")).not.toMatch(/,/);
    expect(s.ahorroContraMensual({ monto: 17.99, meses: 12, moneda: "USD" }, { monto: 2.99, moneda: "USD" })).toBe(49);
  });
});

describe("el producto de Play", () => {
  it("coincide con los planes de la app y tiene lo que pide la API", async () => {
    const s = await cargar();
    const correr = (...a) => execFileSync(process.execPath, ["scripts/play-suscripcion/planes.mjs", ...a], { encoding: "utf8", env: { ...process.env, VITE_ANUNCIOS_ACTIVOS: "" } });
    const { suscripcion, ofertas } = JSON.parse(correr("--json"));
    expect(suscripcion.productId).toBe(s.PRODUCTO);
    expect(suscripcion.basePlans.map((b) => [b.basePlanId, b.autoRenewingBasePlanType.billingPeriodDuration, Number(b.regionalConfigs[0].price.units) + b.regionalConfigs[0].price.nanos / 1e9]).sort())
      .toEqual(s.PLANES.map((p) => [p.basePlan, p.periodo, p.precioUSD]).sort());
    expect(ofertas[0].phases[0].recurrenceCount).toBe(1);
    expect(ofertas[0].targeting.acquisitionRule.scope).toEqual({ thisSubscription: {} });
    expect(ofertas[0].regionalConfigs.map((r) => r.regionCode)).toEqual(ofertas[0].phases[0].regionalConfigs.map((r) => r.regionCode));
    expect(JSON.stringify(suscripcion)).not.toMatch(/Sin anuncios/);
    expect(correr()).toMatch(/entran en los límites/);
  });
});
