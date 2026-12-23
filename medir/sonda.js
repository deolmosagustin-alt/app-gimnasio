// Va adentro de cada variante, antes que la app: carga el perfil de muestra,
// mide una apertura, visita sola las cuatro pestañas y vuelve a la página de medición.
(function () {
  var CLAVE = "medir_arranque";
  // Sólo si la página de medición lo pidió: nunca tocar el almacenamiento de otra cosa.
  var pedido = null;
  try { pedido = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* nada */ }
  if (!pedido || !pedido.enCurso) { location.replace("/"); return; }
  var muestra = __MUESTRA__;
  localStorage.clear(); localStorage.setItem(CLAVE, JSON.stringify(pedido));
  for (var k in muestra) localStorage.setItem(k, muestra[k]);
  // Sin ventanas que se abran solas (resúmenes, novedades, recorrido), y con la
  // fecha del perfil de muestra: así las pantallas salen con datos.
  Object.defineProperty(navigator, "webdriver", { get: function () { return true; } });
  var Real = Date, corre = new Real(2026, 9, 22, 18, 30).getTime() - Real.now();
  function Falsa() {
    if (!(this instanceof Falsa)) return new Real(Real.now() + corre).toString();
    var a = arguments;
    return Reflect.construct(Real, a.length ? a : [Real.now() + corre], new.target || Falsa);
  }
  Falsa.prototype = Real.prototype; Falsa.prototype.constructor = Falsa;
  Object.setPrototypeOf(Falsa, Real);
  Falsa.now = function () { return Real.now() + corre; };
  window.Date = Falsa;
  try { if (navigator.wakeLock) navigator.wakeLock.request("screen").catch(function () {}); } catch (e) { /* nada */ }

  var cuadros = [], sale = 0, lista = false, hubo = false, tapada = document.hidden, fin = false;
  document.addEventListener("visibilitychange", function () { if (document.hidden) tapada = true; });
  function cuadro(t) {
    if (fin) return;
    cuadros.push(t);
    var a = document.getElementById("arranque");
    if (a) hubo = true;
    if (!sale && hubo && (!a || a.classList.contains("sale"))) sale = performance.now();
    if (document.querySelector(".dia-hero")) lista = true;
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // El hueco más largo entre dos cuadros en una ventana de tiempo. Si después de
  // `hasta` todavía no salió ningún cuadro, el hueco sigue contando.
  function corte(desde, hasta) {
    var peor = 0;
    for (var i = 1; i < cuadros.length; i++) if (cuadros[i] > desde && cuadros[i - 1] < hasta) peor = Math.max(peor, cuadros[i] - Math.max(cuadros[i - 1], desde - 17));
    return Math.round(peor);
  }
  function dosCuadros() { return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); }
  function volver(r) {
    fin = true;
    pedido.ultimo = r;
    localStorage.setItem(CLAVE, JSON.stringify(pedido));
    location.replace("/");
  }
  (async function () {
    while (!sale) { if (performance.now() > 60000) return volver({ error: "no abrió" }); await espera(50); }
    var nav = performance.getEntriesByType("navigation")[0];
    var r = { aparece: Math.round(sale - (nav ? nav.responseStart : 0)) };
    await espera(1500); await dosCuadros();
    if (!lista) return volver({ error: "sin Rutina" });
    r.salida = corte(sale, sale + 1500);
    var pestanas = ["Progreso", "Social", "Rutinas", "Kettle"];
    for (var i = 0; i < 4; i++) {
      var b = Array.prototype.find.call(document.querySelectorAll(".barra-pestanas button"), function (x) { return x.textContent.trim() === pestanas[i]; });
      if (!b) return volver({ error: "sin " + pestanas[i] });
      var t = performance.now(); b.click();
      await espera(1100); await dosCuadros();
      r[pestanas[i]] = corte(t, t + 1100);
    }
    if (tapada) r = { error: "pantalla tapada" };
    volver(r);
  })();
})();
