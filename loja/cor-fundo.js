/* A faixa do relógio, no app, é pintada com a <meta theme-color> (AbasPlugin em CapacitorView.swift). Aqui ela passa a ser a cor de fundo de verdade
   da página, que muda com o tema, com o Modo minimalista e, no Eclipse, com sol e lua. Vale para todas as páginas (posto pelo loja/monta.mjs). */
(function () {
  var raiz = document.documentElement, meta = document.createElement("meta"), nula = /^(transparent|rgba\(.*, 0\))$/;
  document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.remove(); });
  meta.name = "theme-color";
  document.head.appendChild(meta);
  function poe() {
    var c = getComputedStyle(document.body).backgroundColor;
    if (nula.test(c)) c = getComputedStyle(raiz).backgroundColor;
    if (!nula.test(c) && meta.content !== c) meta.content = c;
  }
  poe();
  window.addEventListener("load", poe);
  window.addEventListener("pageshow", poe);
  document.addEventListener("transitionend", function (e) { if (e.target === raiz || e.target === document.body) poe(); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { requestAnimationFrame(poe); });
  var ob = new MutationObserver(function () { requestAnimationFrame(poe); });
  ob.observe(raiz, { attributes: true }); ob.observe(document.body, { attributes: true });
})();
