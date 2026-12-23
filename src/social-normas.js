// LAS NORMAS, antes de publicar nada. Sube el número si cambian: se vuelven a pedir.
const VERSION_NORMAS = 1;
export const aceptoNormas = (settings) => (settings?.terminosSocial?.v || 0) >= VERSION_NORMAS;
export const normasAceptadas = () => ({ v: VERSION_NORMAS, en: new Date().toISOString() });
// Con el Social de muestra no se piden, salvo que la prueba lo diga.
export const faltanNormas = (uid, settings) => {
  if (!uid || aceptoNormas(settings)) return false;
  if (import.meta.env.DEV && localStorage.getItem("modusfit_demo_social") === "1") return localStorage.getItem("modusfit_demo_normas") === "1";
  return true;
};
