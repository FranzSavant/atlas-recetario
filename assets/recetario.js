// recetario.js — dos cosas: el contador de porciones de la ficha y el filtro del índice.
// Sin dependencias. Los datos vienen embebidos en la página (script#datos).

(function () {
  "use strict";

  // ---- números: 1.5 -> 1½, 0.75 -> ¾, 2.4 -> 2.4
  var FRACCIONES = [[0, ""], [0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"]];

  function formatear(v) {
    if (v === null || v === undefined || isNaN(v)) return "";
    if (v === 0) return "0";
    var entero = Math.floor(v + 1e-9);
    var resto = v - entero;
    var mejor = FRACCIONES[0], dist = 1;
    for (var i = 0; i < FRACCIONES.length; i++) {
      var d = Math.abs(resto - FRACCIONES[i][0]);
      if (d < dist) { dist = d; mejor = FRACCIONES[i]; }
    }
    if (dist > 0.06) return String(Math.round(v * 100) / 100);   // sin fracción clara
    if (entero === 0) return mejor[1] || "0";
    return mejor[1] ? entero + mejor[1] : String(entero);
  }

  // ---- contador de porciones
  var datos = document.getElementById("datos");
  var N = document.getElementById("n");
  if (datos && N) {
    var cfg;
    try { cfg = JSON.parse(datos.textContent); } catch (e) { cfg = null; }
    if (cfg && cfg.ingredientes) {
      var base = cfg.base || 4;
      var porGrupo = {};
      cfg.ingredientes.forEach(function (i) {
        (porGrupo[i.grupo] = porGrupo[i.grupo] || []).push(i);
      });

      var celdas = document.querySelectorAll(".lista-ing .cant, .cascada .cant[data-idx]");
      var actual = base;
      var MIN = 1, MAX = 24;

      function pintar() {
        var factor = actual / base;
        celdas.forEach(function (celda, idx) {
          var i = celda.hasAttribute("data-idx") ? parseInt(celda.getAttribute("data-idx"), 10) : idx;
          var ing = cfg.ingredientes[i];
          if (!ing) return;
          if (ing.cantidad === null || ing.cantidad === undefined) {
            celda.textContent = "";
            return;
          }
          celda.textContent = formatear(ing.cantidad * factor);
        });
        N.textContent = actual;
        menos.disabled = actual <= MIN;
        mas.disabled = actual >= MAX;
      }

      function mover(delta) {
        var nuevo = Math.min(MAX, Math.max(MIN, actual + delta));
        if (nuevo === actual) return;
        actual = nuevo;
        celdas.forEach(function (c) {
          c.classList.add("cambia");
          setTimeout(function () { c.classList.remove("cambia"); }, 140);
        });
        pintar();
      }

      var menos = document.getElementById("menos");
      var mas = document.getElementById("mas");
      if (menos) menos.addEventListener("click", function () { mover(-1); });
      if (mas) mas.addEventListener("click", function () { mover(1); });
      pintar();
    }
  }

  // ---- filtro del índice (por nombre y por ingrediente)
  var buscador = document.getElementById("buscar");
  if (buscador) {
    var filas = Array.prototype.slice.call(document.querySelectorAll(".indice .fila"));
    var vacio = document.getElementById("sin-resultados");
    var filtrar = function () {
      var q = buscador.value.trim().toLowerCase();
      var visibles = 0;
      filas.forEach(function (fila) {
        var coincide = !q || (fila.getAttribute("data-busca") || "").indexOf(q) !== -1;
        fila.hidden = !coincide;
        if (coincide) visibles++;
      });
      if (vacio) vacio.hidden = visibles !== 0;
    };
    buscador.addEventListener("input", filtrar);
  }
})();

// ---- ficha en cascada: marcas que se guardan, avance de la receta y navegación
(function () {
  "use strict";
  var marcas = document.querySelectorAll("input[data-marca]");
  if (!marcas.length) return;

  function llave(id) { return "recetario:" + location.pathname + ":" + id; }
  function guardar(input) {
    try {
      if (input.checked) localStorage.setItem(llave(input.id), "1");
      else localStorage.removeItem(llave(input.id));
    } catch (e) { /* modo privado: se pierde al cerrar, no rompe */ }
  }

  var pasos = document.querySelectorAll('input[data-marca="etapa"]');
  var texto = document.getElementById("progreso-texto");
  var barra = document.getElementById("progreso-barra");
  var medidor = document.querySelector(".progreso .barra");

  function actualizar() {
    if (!pasos.length || !texto) return;
    var hechos = 0;
    pasos.forEach(function (p) { if (p.checked) hechos++; });
    texto.textContent = hechos + " de " + pasos.length + " pasos hechos";
    if (barra) barra.style.width = Math.round((hechos / pasos.length) * 100) + "%";
    if (medidor) medidor.setAttribute("aria-valuenow", String(hechos));
  }

  marcas.forEach(function (input) {
    try { if (localStorage.getItem(llave(input.id)) === "1") input.checked = true; } catch (e) {}
    input.addEventListener("change", function () { guardar(input); actualizar(); });
  });

  document.querySelectorAll("[data-limpiar]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var marca = btn.getAttribute("data-limpiar");
      document.querySelectorAll('input[data-marca="' + marca + '"]').forEach(function (input) {
        input.checked = false;
        guardar(input);
      });
      actualizar();
    });
  });

  actualizar();

  var enlaces = Array.prototype.slice.call(document.querySelectorAll(".escalera .escalon"));
  if (enlaces.length && "IntersectionObserver" in window) {
    var secciones = enlaces
      .map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); })
      .filter(Boolean);
    var activar = function (id) {
      enlaces.forEach(function (a) {
        a.setAttribute("aria-current", a.getAttribute("href") === "#" + id ? "true" : "false");
      });
    };
    var obs = new IntersectionObserver(function (entradas) {
      var visibles = entradas.filter(function (x) { return x.isIntersecting; });
      if (!visibles.length) return;
      visibles.sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
      activar(visibles[0].target.id);
    }, { rootMargin: "-20% 0px -65% 0px", threshold: 0 });
    secciones.forEach(function (s) { obs.observe(s); });
    activar(secciones[0].id);
  }
})();
