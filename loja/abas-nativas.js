/* Barra de abas do iOS no painel (30/12/2026; só no app e só no modo normal, escolha do dono; posta pelo loja/monta.mjs). No minimalista fica a
   barra plana da página, e daqui só vai o tema para o app. No normal, a barra da página continua no lugar, invisível: ela segue
   dizendo qual é a aba atual e se há novidade no Ranking. Aqui isso vai para o app (AbasPlugin em CapacitorView.swift), que chama
   abaNativa(nome) no toque. Bandeja aberta = barra escondida, porque a do iOS fica por cima da página. Nos jogos quem esconde é o app. */
(function () {
  var bar = document.getElementById("tabbar"), raiz = document.documentElement, cap = window.Capacitor, ultimo = "",
    minimal = raiz.hasAttribute("data-minimal"), saindo = false;
  if (!bar || !cap || !cap.nativePromise) return;
  window.abaNativa = function (aba) { irPara("#" + aba); };
  function manda(repete) {
    if (saindo) return;
    var atual = bar.querySelector('[aria-current="page"]');
    var e = {
      aba: atual ? atual.dataset.aba : "jogos",
      novo: !!bar.querySelector(".novo"),
      tema: raiz.getAttribute("data-theme") || "",
      seco: minimal,   // ligou o minimalista: a barra do iOS some na hora, sem aparecer junto com a plana
      // na abertura, só entra junto com a página (sem-margem: monta.mjs)
      visivel: !minimal && !raiz.classList.contains("sem-margem") && !document.querySelector(".sheet-bg:not([hidden]), .overlay.open")
    };
    var s = JSON.stringify(e);
    if (s === ultimo && !repete) return;
    ultimo = s;
    cap.nativePromise("Abas", "estado", e).then(function (r) {
      if (minimal) return;
      if (!r || !(r.altura > 0)) throw 0;
      raiz.style.setProperty("--tb-h", r.altura + "px");
      raiz.style.setProperty("--tb-b", "0px");
    }).catch(function () { raiz.classList.remove("abas-nativas"); });   // sem a barra do iOS, a da página volta (a classe entra no <head>, pelo monta.mjs)
  }
  // ligar o minimalista recarrega a página: antes disso a barra do iOS já saiu, senão ela aparece por cima da plana
  var jm = window.jogosMinimal, liga = jm && jm.set;
  if (liga && !minimal) jm.set = function (v) {
    if (!v || saindo) return liga.call(jm, v);
    saindo = true;
    var foi = false, vai = function () { if (!foi) { foi = true; liga.call(jm, v); } };
    cap.nativePromise("Abas", "estado", { aba: "configuracoes", tema: raiz.getAttribute("data-theme") || "", seco: true, visivel: false }).then(vai, vai);
    setTimeout(vai, 300);
  };
  new MutationObserver(function () { manda(); }).observe(raiz, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-current", "class", "hidden", "data-theme"] });
  window.addEventListener("pageshow", function () { manda(true); });
  window.addEventListener("resize", function () { manda(true); });
  manda(true);
})();
