/* Barra de abas do iOS no painel (30/12/2026; só no app, posta pelo loja/monta.mjs). A barra da página continua no lugar, invisível: ela segue
   dizendo qual é a aba atual e se há novidade no Ranking. Aqui isso vai para o app (AbasPlugin em CapacitorView.swift), que chama
   abaNativa(nome) no toque. Bandeja aberta = barra escondida, porque a do iOS fica por cima da página. Nos jogos quem esconde é o app. */
(function () {
  var bar = document.getElementById("tabbar"), raiz = document.documentElement, cap = window.Capacitor, ultimo = "";
  if (!bar || !cap || !cap.nativePromise) return;
  window.abaNativa = function (aba) { irPara("#" + aba); };
  function manda(repete) {
    var atual = bar.querySelector('[aria-current="page"]');
    var e = {
      aba: atual ? atual.dataset.aba : "jogos",
      novo: !!bar.querySelector(".novo"),
      minimal: raiz.hasAttribute("data-minimal"),
      tema: raiz.getAttribute("data-theme") || "",
      visivel: !document.querySelector(".sheet-bg:not([hidden]), .overlay.open")
    };
    var s = JSON.stringify(e);
    if (s === ultimo && !repete) return;
    ultimo = s;
    cap.nativePromise("Abas", "estado", e).then(function (r) {
      if (!r || !(r.altura > 0)) throw 0;
      raiz.style.setProperty("--tb-h", r.altura + "px");
      raiz.style.setProperty("--tb-b", "0px");
    }).catch(function () { raiz.classList.remove("abas-nativas"); });   // sem a barra do iOS, a da página volta
  }
  var st = document.createElement("style");
  st.textContent = "html.abas-nativas #tabbar { visibility: hidden !important; pointer-events: none !important; }";
  document.head.appendChild(st);
  raiz.classList.add("abas-nativas");   // já some aqui, antes da resposta do app: senão as duas aparecem juntas ao voltar de um jogo
  new MutationObserver(function () { manda(); }).observe(raiz, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-current", "class", "hidden", "data-theme"] });
  window.addEventListener("pageshow", function () { manda(true); });
  window.addEventListener("resize", function () { manda(true); });
  manda(true);
})();
