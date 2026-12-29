// Tema geral (Automático / Claro / Escuro), escolhido no painel e aplicado em todas as páginas.
// Carregado no <head>, antes de desenhar a página, para não piscar a cor errada.
// "auto" segue o celular; "light"/"dark" forçam o tema com data-theme no <html>.
(function () {
  var KEY = "jogosDoDia.tema";
  function get() { try { return localStorage.getItem(KEY) || "auto"; } catch (e) { return "auto"; } }
  // Ícones com versão escura: <img data-escuro="…"> troca de arquivo conforme o tema.
  function escuro() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t === "dark") return true;
    if (t === "light") return false;
    return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  }
  function trocaIcones() {
    var imgs = document.querySelectorAll("img[data-escuro]"), e = escuro();
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (!im.getAttribute("data-claro")) im.setAttribute("data-claro", im.getAttribute("src"));
      var want = e ? im.getAttribute("data-escuro") : im.getAttribute("data-claro");
      if (im.getAttribute("src") !== want) im.setAttribute("src", want);
    }
  }
  function apply(t) {
    var root = document.documentElement;
    if (t === "light" || t === "dark") root.setAttribute("data-theme", t);
    else root.removeAttribute("data-theme");
    // cor da barra do sistema: usa a <meta theme-color> do tema escolhido
    var metas = document.querySelectorAll('meta[name="theme-color"][media]');
    for (var i = 0; i < metas.length; i++) {
      var m = metas[i], want = m.getAttribute("data-media") || m.getAttribute("media");
      m.setAttribute("data-media", want);
      if (t === "auto") m.setAttribute("media", want);
      else m.setAttribute("media", want.indexOf(t) >= 0 ? "all" : "not all");
    }
    trocaIcones();
  }
  // Sem zoom em nenhuma página: nem dois toques rápidos nem pinça.
  // (touch-action: manipulation em tudo desliga o zoom por dois toques sem
  // atrasar os toques; o gesto de pinça do Safari é cancelado aqui.)
  try {
    var st = document.createElement("style");
    st.textContent = "html,body,*{touch-action:manipulation}";
    document.head.appendChild(st);
    ["gesturestart", "gesturechange", "gestureend"].forEach(function (ev) {
      document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
    });
  } catch (e) {}
  // Vibração leve ao tocar nas teclas dos jogos (.key, .kb-key).
  // Android: navigator.vibrate. iPhone (iOS 18+): o Safari não tem API de
  // vibração, mas alternar um <input type="checkbox" switch> dá um toque
  // háptico. O iOS só aceita isso dentro de um gesto do usuário, que no toque
  // conta quando o dedo sai da tela (touchend/pointerup), não quando encosta.
  // ---------- vibração ----------
  // Android: navigator.vibrate, chamado pelos jogos a cada toque e a cada casa do arrasto.
  // iPhone: o Safari não tem API de vibração. O único jeito é o próprio dedo tocar num
  // interruptor (<input type="checkbox" switch>): desde o iOS 26.5, um clique feito pelo
  // código não vibra mais. Por isso, cada tecla, casa e tabuleiro ganha por cima um
  // <label> transparente com um interruptor escondido: o toque de verdade cai no label,
  // o iPhone vibra, e o clique segue normalmente para a tecla/casa (o label está dentro dela).
  // Limite do iPhone: só vibra em toques; no meio de um arrasto não há clique, então não vibra.
  try {
    var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var ultimoHap = 0;
    var haptico = function (forte) {
      var agora = Date.now();
      if (agora - ultimoHap < 35 && !forte) return;
      ultimoHap = agora;
      if (navigator.vibrate) { try { navigator.vibrate(forte ? [14, 40, 14] : 8); } catch (e) {} }
    };
    window.jogosHaptico = haptico;
    // Android: teclas e fim de cada toque nos tabuleiros
    var naTecla = function (e) {
      var t = e.target && e.target.closest ? e.target : null;
      if (!t) return;
      var k = t.closest(".key, .kb-key");
      if ((k && !k.disabled) || t.closest("[data-tabuleiro], #board")) haptico();
    };
    document.addEventListener("touchend", naTecla, true);
    if (IOS) {
      // teclas, casas, tabuleiros e qualquer botão ou link da interface (inclusive os cartões do painel)
      var ALVOS = ".key, .kb-key, .tile.paintable, .cell, [data-haptico], button, a[href], [role=button], [role=switch]";
      var FORA = "label, label *, svg *, [data-haptic-trigger], [data-haptic-trigger] *";
      var gatilho = function (el) {
        if (el.matches(FORA) || el.querySelector(":scope > [data-haptic-trigger]")) return;
        var lb = document.createElement("label");
        lb.setAttribute("data-haptic-trigger", ""); lb.setAttribute("aria-hidden", "true");
        lb.style.cssText = "position:absolute;inset:0;z-index:2;touch-action:manipulation;-webkit-tap-highlight-color:transparent;border-radius:inherit";
        var sw = document.createElement("input");
        sw.type = "checkbox"; sw.setAttribute("switch", ""); sw.tabIndex = -1;
        sw.style.cssText = "position:absolute;width:1px;height:1px;margin:0;visibility:hidden";
        sw.addEventListener("click", function (e) { e.stopPropagation(); });   // o label repassa o clique ao interruptor: essa cópia não conta para a tecla
        lb.appendChild(sw);
        // link: o toque no label vibra mas não abriria o link (o label "ganha" o clique);
        // então o clique do label para aqui e o link é aberto logo em seguida
        if (el.tagName === "A") lb.addEventListener("click", function (e) { e.stopPropagation(); setTimeout(function () { el.click(); }, 0); });
        if (getComputedStyle(el).position === "static") el.style.position = "relative";
        el.appendChild(lb);
      };
      var pendente = false;
      var varre = function () { pendente = false; document.querySelectorAll(ALVOS).forEach(gatilho); };
      var agenda = function () { if (!pendente) { pendente = true; requestAnimationFrame(varre); } };
      document.addEventListener("DOMContentLoaded", function () {
        varre();
        new MutationObserver(agenda).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      });
    }
  } catch (e) {}
  if (window.matchMedia) { try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", trocaIcones); } catch (e) {} }
  document.addEventListener("DOMContentLoaded", trocaIcones);
  window.jogosTema = {
    escuro: escuro,
    trocaIcones: trocaIcones,
    get: get,
    set: function (t) { try { localStorage.setItem(KEY, t); } catch (e) {} apply(t); },
  };
  apply(get());
  // App instalado na tela inicial do iPhone: o iPhone recorta tudo o que é
  // "fixo na tela" antes da borda de baixo (sobra a altura da barra de
  // status), então as bandejas ficavam com um vão. Nesse modo, ao abrir uma
  // bandeja (.overlay aberta ou .sheet-bg visível), ela deixa de ser fixa e
  // vira parte da página, posicionada onde a tela está e com a altura da
  // tela inteira; a rolagem da página trava enquanto ela está aberta.
  try {
    if (navigator.standalone === true) {          // só o iPhone/iPad tem essa propriedade
      var root = document.documentElement;
      root.classList.add("standalone");
      // sobra = altura da tela − altura da janela (a faixa que o iPhone deixa de fora)
      var medirSobra = function () {
        var portrait = matchMedia("(orientation: portrait)").matches;
        var t = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
        // a menor das medidas da janela: no app instalado, a altura da página
        // (clientHeight) pode ser menor que innerHeight
        var janela = Math.min(window.innerHeight, root.clientHeight || window.innerHeight,
          (window.visualViewport && window.visualViewport.height) || window.innerHeight);
        var sobra = Math.round(t - janela);
        root.style.setProperty("--sobra", (sobra > 0 && sobra <= 80 ? sobra : 0) + "px");
      };
      medirSobra();
      window.addEventListener("resize", medirSobra);
      window.addEventListener("orientationchange", function () { setTimeout(medirSobra, 300); });
      var alturaTela = function () {
        var portrait = matchMedia("(orientation: portrait)").matches;
        var t = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
        return Math.max(t, window.innerHeight);
      };
      var aberta = function (el) {
        return el.classList.contains("overlay") ? el.classList.contains("open") : !el.hidden;
      };
      var ajustar = function () {
        var algum = false;
        document.querySelectorAll(".overlay, .sheet-bg").forEach(function (el) {
          if (aberta(el)) {
            algum = true;
            if (!el.dataset.solta) {
              el.dataset.solta = "1";
              el.style.setProperty("position", "absolute", "important");
              el.style.setProperty("top", window.scrollY + "px", "important");
              el.style.setProperty("bottom", "auto", "important");
              el.style.setProperty("left", "0", "important");
              el.style.setProperty("right", "0", "important");
            }
            el.style.setProperty("height", alturaTela() + "px", "important");
          } else if (el.dataset.solta) {
            delete el.dataset.solta;
            ["position", "top", "bottom", "left", "right", "height"].forEach(function (k) { el.style.removeProperty(k); });
          }
        });
        root.classList.toggle("bandeja-aberta", algum);
      };
      new MutationObserver(ajustar).observe(root, { subtree: true, attributes: true, attributeFilter: ["class", "hidden"] });
      window.addEventListener("orientationchange", function () { setTimeout(ajustar, 300); });
    }
  } catch (e) {}
  // Telas dos jogos (<html data-fixa>): a página não rola nem "estica" com o dedo — o arrasto
  // é do jogo (Novelo, Mondrian...). Continua rolando o que precisa rolar (texto das
  // bandejas, fileiras que rolam para o lado) e, se num celular pequeno a página não couber na tela, ela rola normalmente.
  try {
    if (document.documentElement.hasAttribute("data-fixa")) {
      var st2 = document.createElement("style");
      st2.textContent = "html[data-fixa],html[data-fixa] body{overscroll-behavior:none}";
      document.head.appendChild(st2);
      var rolavel = function (el) {
        for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
          var cs = getComputedStyle(el), oy = cs.overflowY, ox = cs.overflowX;
          if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) return true;
          if ((ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 1) return true;   // fileiras que rolam para o lado (doca de jogos)
        }
        return false;
      };
      var cabe = function () {
        var se = document.scrollingElement || document.documentElement;
        var sobra = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sobra")) || 0;
        return se.scrollHeight <= window.innerHeight + sobra + 2;
      };
      document.addEventListener("touchmove", function (e) {
        if (e.touches && e.touches.length > 1) return;
        if (!cabe() || rolavel(e.target)) return;
        if (e.cancelable) e.preventDefault();
      }, { passive: false });
    }
  } catch (e) {}
  document.addEventListener("DOMContentLoaded", function () { apply(get()); });   // metas que vêm depois do script
  // se o tema mudar em outra aba (ou ao voltar do painel), acompanha
  window.addEventListener("storage", function (e) { if (e.key === KEY) apply(get()); });
  window.addEventListener("pageshow", function () { apply(get()); });
})();

// ---------- seletores (segmented control) no padrão do iOS 26 (opção "A", 10/11/2026) ----------
// Trilho em cápsula cinza e uma "pílula" clara que desliza até a opção escolhida. Vale para os seletores do
// painel (.segx, .seg2), a chave Resumo | Grade do Gerânio (.modo), o tema do 5PILA (#theme-seg) e quem tiver [data-seg].
// A opção escolhida é a que tiver aria-checked/aria-pressed="true" ou a classe .active/.on.
(function () {
  var SEL = ".segx,.seg2,.modo,#theme-seg,[data-seg]";
  var ATIVO = ['[aria-checked="true"]', '[aria-pressed="true"]', ".active", ".on"];
  var css = ":root{--sg-track:rgba(118,118,128,.12);--sg-thumb:#fff;--sg-sh:0 3px 8px rgba(0,0,0,.12),0 1px 1px rgba(0,0,0,.04)}" +
    "@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--sg-track:rgba(118,118,128,.24);--sg-thumb:#636366;--sg-sh:0 3px 8px rgba(0,0,0,.28)}}" +
    ":root[data-theme=dark]{--sg-track:rgba(118,118,128,.24);--sg-thumb:#636366;--sg-sh:0 3px 8px rgba(0,0,0,.28)}" +
    ".sg.sg{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:0;padding:3px;border:0;border-radius:999px;background:var(--sg-track);isolation:isolate}" +
    ".sg.sg>button{position:relative;z-index:1;min-width:0;min-height:32px;padding-top:6px;padding-bottom:6px;border:0;border-radius:999px;background:transparent!important;box-shadow:none!important;color:inherit;font-weight:600;transition:opacity .15s}" +
    ".sg.sg>button:active{opacity:.6}" +
    ".sg.sg>.sg-pill{position:absolute;z-index:0;top:3px;bottom:3px;left:0;width:0;border-radius:999px;background:var(--sg-thumb);box-shadow:var(--sg-sh);pointer-events:none;" +
    "transition:transform .34s cubic-bezier(.3,1.15,.5,1),width .34s cubic-bezier(.3,1.15,.5,1),opacity .2s}" +
    "@media (prefers-reduced-motion:reduce){.sg.sg>.sg-pill{transition:none}}";
  var ult = {}, pend = 0;
  function ativo(c) {
    for (var i = 0; i < c.children.length; i++) {
      var b = c.children[i];
      if (b.tagName !== "BUTTON") continue;
      for (var j = 0; j < ATIVO.length; j++) if (b.matches(ATIVO[j])) return b;
    }
    return null;
  }
  function arruma(c) {
    if (!c.classList.contains("sg")) c.classList.add("sg");
    var p = c.querySelector(":scope > .sg-pill"), novo = !p;
    if (novo) { p = document.createElement("i"); p.className = "sg-pill"; p.setAttribute("aria-hidden", "true"); c.insertBefore(p, c.firstChild); }
    var b = ativo(c);
    if (!b || !b.offsetWidth) { p.style.opacity = "0"; return; }
    var k = c.id || c.getAttribute("aria-label") || c.className, x = b.offsetLeft, w = b.offsetWidth;
    if (novo && ult[k]) {   // o seletor foi desenhado de novo: a pílula sai de onde estava e desliza
      p.style.transition = "none"; p.style.width = ult[k].w + "px"; p.style.transform = "translateX(" + ult[k].x + "px)";
      void p.offsetWidth; p.style.transition = "";
    }
    if (novo && !ult[k]) { p.style.transition = "none"; }
    p.style.opacity = "1"; p.style.width = w + "px"; p.style.transform = "translateX(" + x + "px)";
    if (novo && !ult[k]) { void p.offsetWidth; p.style.transition = ""; }
    ult[k] = { x: x, w: w };
  }
  function tudo() { pend = 0; var l = document.querySelectorAll(SEL); for (var i = 0; i < l.length; i++) arruma(l[i]); }
  function agenda() { if (!pend) pend = requestAnimationFrame(tudo); }
  function liga() {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    tudo();
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (!(t.classList && t.classList.contains("sg-pill"))) { agenda(); return; } }
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-checked", "aria-pressed", "class", "hidden"] });
    window.addEventListener("resize", agenda);
    window.addEventListener("pageshow", agenda);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", liga); else liga();
})();

/* Quem já terminou o jogo algumas vezes não precisa da instrução fixa embaixo do tabuleiro (o "?" do topo continua lá).
   jogoVeterano("novelo:") = true com 5 ou mais dias terminados guardados neste aparelho. */
window.jogoVeterano = function (prefixo) {
  if (document.documentElement.hasAttribute("data-minimal")) return true;   // minimalista: nenhuma instrução na tela (o "?" basta)
  try {
    var n = 0;
    for (var i = 0; i < localStorage.length && n < 5; i++) {
      var k = localStorage.key(i);
      if (k.indexOf(prefixo + "dia:") === 0 && /"done":true/.test(localStorage.getItem(k) || "")) n++;
    }
    return n >= 5;
  } catch (e) { return false; }
};

/* Modo minimalista (27/11/2026, chave em Ajustes → Aparência; referência: a interface do Nothing Phone).
   jogosDoDia.minimal = "1" → <html data-minimal>: tela de pontos, só traço, preto e branco e um vermelho para "certo / feito / agora";
   títulos e números em Doto (matriz de pontos), o resto em IBM Plex Mono (comum/fontes). comum/minimal.css cuida do que é comum; cada jogo troca o
   próprio desenho quando vê html[data-minimal] (window.jogosMinimal.on). Os ícones dos jogos viram glifos de traço (GLIFOS, abaixo),
   usados também no painel, na doca e na celebração. <html data-jogo="pasta"> diz em que jogo está (ou "painel"). */
(function () {
  var KEY = "jogosDoDia.minimal", root = document.documentElement;
  var JOGOS = ["sanduba", "5pila", "eclipse", "novelo", "mondrian", "cordel", "geranio", "brigadeiro", "cruzadinha", "cortado", "cofre", "almanaque"];
  var on = function () { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } };
  var cs = document.currentScript, base = cs && cs.src ? cs.src.replace(/tema\.js.*$/, "") : "comum/";
  var m = location.pathname.match(/\/([^\/]+)\/(?:index\.html)?$/), pasta = m && JOGOS.indexOf(m[1]) >= 0 ? m[1] : "painel";
  root.setAttribute("data-jogo", pasta);
  // ?minimal=1 (ou 0) no endereço liga/desliga o modo: serve para abrir no Safari já no modo e instalar com o ícone dele (30/11/2026)
  try {
    var qm = new URLSearchParams(location.search).get("minimal");
    if (qm === "1" || qm === "0") {
      if (qm === "1") localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY);
      history.replaceState(null, "", location.pathname + location.hash);
    }
  } catch (e) {}
  // ícone da tela de início no modo (30/11/2026, opção "A1" do dono: o glifo do painel em pontos, quadros de 4 e vão de 1, o cheio em
  // vermelho, sobre preto). O iPhone lê o ícone só ao "Adicionar à Tela de Início": para trocar, instalar de novo com o modo ligado.
  if (pasta === "painel" && on()) {
    var ati = document.querySelector('link[rel="apple-touch-icon"]');
    if (ati) ati.href = base + "../apple-touch-icon-minimal.png?v=1";
  }
  // glifos de traço (viewBox 0 0 34 34), por pasta (28/11/2026: Novelo com a ponta do fio, Gerânio com pétalas soltas, doce do Brigadeiro mais baixo, entrando na forminha)
  var G = {
    sanduba: '<rect x="5" y="8" width="24" height="5" rx="2.5"/><path d="M5 17h24"/><rect x="5" y="21" width="24" height="5" rx="2.5"/>',
    "5pila": '<rect x="5" y="9" width="24" height="16" rx="3"/><path d="M13 13h7M13 13v4h5a2.5 2.5 0 0 1 0 5h-5"/>',
    eclipse: '<circle cx="17" cy="17" r="10"/><path d="M17 7a10 10 0 0 1 0 20z" fill="currentColor"/>',
    novelo: '<circle cx="15" cy="15" r="10"/><path d="M6.5 11c4 2.2 12.5 2.2 17 0M5.4 16.5c5 2.2 14.2 2.2 19.2 0M8 21.6c4 1.6 10 1.6 14 0"/><path d="M15 25c3.5 0 4 2.6 7 2.6s3.5-1.6 6-1.6"/>',
    mondrian: '<rect x="6" y="6" width="22" height="22"/><path d="M13 6v14M6 12.5h22M6 20h22M19.5 20v8"/><rect x="13" y="12.5" width="15" height="7.5" fill="currentColor"/>',
    cordel: '<path d="M10 9l14 16M10 25l5-5.5"/><path d="M23 6v6M20 9h6" />',
    geranio: '<circle cx="17" cy="17" r="3.6" fill="currentColor"/><circle cx="17" cy="8.2" r="3.6"/><circle cx="24.6" cy="12.6" r="3.6"/><circle cx="24.6" cy="21.4" r="3.6"/><circle cx="17" cy="25.8" r="3.6"/><circle cx="9.4" cy="21.4" r="3.6"/><circle cx="9.4" cy="12.6" r="3.6"/>',
    brigadeiro: '<path d="M9 19l2.5 8h11l2.5-8z"/><circle cx="17" cy="15.5" r="6.5"/>',
    cruzadinha: '<rect x="6" y="6" width="22" height="22" rx="4"/><circle cx="11.5" cy="11.5" r="1.7" fill="currentColor"/><circle cx="17" cy="17" r="1.7" fill="currentColor"/><circle cx="22.5" cy="22.5" r="1.7" fill="currentColor"/>',
    cortado: '<path d="M7 11h17v8a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7z"/><path d="M24 13.5h1.5a3 3 0 0 1 0 6H24M7 16.5h17"/>',
    cofre: '<circle cx="17" cy="17" r="11"/><circle cx="17" cy="17" r="6"/><circle cx="17" cy="17" r="2" fill="currentColor"/><path d="M17 4v3"/>',
    almanaque: '<rect x="7" y="5" width="20" height="24" rx="2"/><path d="M7 11h20M11 16h12M11 20h12M11 24h7"/>',
    painel: '<rect x="5" y="5" width="10" height="10" rx="2.5"/><rect x="19" y="5" width="10" height="10" rx="2.5" fill="currentColor"/><rect x="5" y="19" width="10" height="10" rx="2.5"/><rect x="19" y="19" width="10" height="10" rx="2.5"/>',
  };
  // glifos em pontos (29/11/2026, opção "A" do dono): cada jogo numa grade de 11 × 11, um ponto redondo por casa (como a Doto)
  var PX = {
    "sanduba": ".........../.#########./#.........#/.#########./.........../###########/.........../.#########./#.........#/.#########./...........",
    "5pila": ".........../###########/#.........#/#...###...#/#...#.....#/#...###...#/#.....#...#/#...###...#/#.........#/###########/...........",
    "eclipse": "...#####.../.##..#####./.#...#####./#....######/#....######/#....######/#....######/#....######/.#...#####./.##..#####./...#####...",
    "novelo": "..#####..../.#.....#.../#.#####.#../#.......#../#.#####.#../#.......#../#.#####.#../.#.....#.../..#####..#./........#.#/...........",
    "mondrian": "###########/#..#......#/#..#......#/###########/#..########/#..########/#..########/###########/#.....#...#/#.....#...#/###########",
    "cordel": "........#../.......###./.#......#../..#......../...#......./....#....../.....#...../......#..../...#...#.../..#.....#../.#.......#.",
    "geranio": "....###..../....#.#..../###.###.###/#.#.....#.#/###.###.###/....###..../###.###.###/#.#.....#.#/###.###.###/....#.#..../....###....",
    "brigadeiro": ".........../...#####.../..#.....#../.#.......#./.#.......#./.#.......#./###########/.#.......#./.#.......#./..#.....#../..#######..",
    "cruzadinha": ".#########./#.........#/#.##......#/#.##......#/#....#....#/#...###...#/#....#....#/#......##.#/#......##.#/#.........#/.#########.",
    "cortado": ".........../.........../#########../#.......###/#.......#.#/#########.#/#.......###/#.......#../.#.....#.../..#####..../...........",
    "cofre": ".....#...../...#####.../..#.....#../.#..###..#./.#.#...#.#./.#.#.#.#.#./.#.#...#.#./.#..###..#./..#.....#../...#####.../...........",
    "almanaque": ".#########./.#.......#./.#########./.#.......#./.#.#####.#./.#.......#./.#.#####.#./.#.......#./.#.###...#./.#.......#./.#########.",
    "painel": "####...####/#..#...####/#..#...####/####...####/.........../.........../.........../####...####/#..#...#..#/#..#...#..#/####...####"
  };
  // pontos de uma grade ("..#./.##." …) num quadrado de lado L, a partir de (x0, y0); raio = 44% do passo
  function pontos(grade, x0, y0, L) {
    var ls = grade.split("/"), n = ls.length, u = L / n, out = "";
    for (var y = 0; y < n; y++) for (var x = 0; x < ls[y].length; x++)
      if (ls[y].charAt(x) === "#") out += '<circle cx="' + (x0 + (x + .5) * u).toFixed(2) + '" cy="' + (y0 + (y + .5) * u).toFixed(2) + '" r="' + (u * .44).toFixed(2) + '"/>';
    return out;
  }
  // ícones de controle em pontos (29/11/2026, opção "A" do dono): grade de 9 × 9 no quadro de 24, o mesmo passo dos glifos dos jogos
  // (≈ 2,2 px na tela). Cada ícone é reconhecido por um pedaço do próprio desenho (ICO_M) e trocado no lugar; o que não está na lista fica.
  var ICO = {
    "bandeira": ".#######./.#.....#./.#....#../.#...#.../.#....#../.#.....#./.#######./.#......./.#.......",
    "bloqueio": "..#####../.#.....#./#.#.....#/#..#....#/#...#...#/#....#..#/#.....#.#/.#.....#./..#####..",
    "mais3": "........./........./........./........./#...#...#/........./........./........./.........",
    "recomecar2": "..####.#./.#....##./#....###./#......../#.......#/#.......#/.#.....#./..#####../.........",
    "envia": "..#####../.#.....#./#...#...#/#..###..#/#.#.#.#.#/#...#...#/#...#...#/.#.....#./..#####..",
    "pessoamais": ".###...../#...#..#./#...#.###/.###...#./........./.#####.../#.....#../#.....#../.........",
    "sair": ".....####/........#/..#.....#/.#......#/#######.#/.#......#/..#.....#/........#/.....####",
    "entrar": ".....####/........#/....#...#/.....#..#/#######.#/.....#..#/....#...#/........#/.....####",
    "saida": "####...../#......../#.....#../#......#./#..######/#......#./#.....#../#......../####.....",
    "maiscirc": "..#####../.#.....#./#...#...#/#...#...#/#.#####.#/#...#...#/#...#...#/.#.....#./..#####..",
    // pílulas de resultado do painel (30/11/2026, pedido do dono: o cronômetro parecia maior que o ✓): grade de 7 × 7 a 14 px, os dois com a
    // mesma largura (7 pontos) e a base na mesma linha; o ✓ com 5 de altura e o cronômetro com 6
    "pl-checar": "......./......#/.....#./#...#../.#.#.../..#..../.......",
    "pl-cronometro": "...#.../..###../.#.#.#./.#.#.#./.#...#./..###../.......",
    "pl-fechar": "......./.#...#./..#.#../...#.../..#.#../.#...#./.......",
    "cronometro": "...###.../....#..../..#####.#/.#.....#./#...#...#/#...#...#/#.......#/.#.....#./..#####..",
    "info": "..#####../.#.....#./#...#...#/#.......#/#...#...#/#...#...#/#...#...#/.#.....#./..#####..",
    "lixeira": "...###.../#########/.#.....#./.#.#.#.#./.#.#.#.#./.#.#.#.#./.#.....#./..#####../.........",
    "email": "........./#########/##.....##/#.#...#.#/#..#.#..#/#...#...#/#.......#/#########/.........",
    "checar": "........./........./.......#./......#../.#...#.../..#.#..../...#...../........./.........",
    "cadeado": "...###.../..#...#../..#...#../.#######./.#######./.###.###./.###.###./.#######./.#######.",
    "voltar": "........./.....#.../....#..../...#...../..#....../...#...../....#..../.....#.../.........",
    "chev": "........./...#...../....#..../.....#.../......#../.....#.../....#..../...#...../.........",
    "chevbaixo": "........./........./........./.#.....#./..#...#../...#.#.../....#..../........./.........",
    "fechar": "........./.#.....#./..#...#../...#.#.../....#..../...#.#.../..#...#../.#.....#./.........",
    "desfazer": "........./..#....../.#......./#######../.#.....#./..#.....#/........#/.......#./...####..",
    "recomecar": "........./.#..###../.#.#...#./.###....#/........#/.#......#/..#....#./...####../.........",
    "externo": "........./.....####/.......##/.###..#.#/.#...#.../.#..#..#./.#.....#./.#######./.........",
    "grade": "........./.###.###./.#.#.#.#./.###.###./........./.###.###./.#.#.#.#./.###.###./.........",
    "sino": "....#..../..#####../.#.....#./.#.....#./.#.....#./#.......#/#########/........./...###...",
    "exportar": "....#..../...###.../..#.#.#../....#..../....#..../.#..#..#./.#.....#./.#######./.........",
    "importar": "....#..../....#..../....#..../..#.#.#../...###.../.#..#..#./.#.....#./.#######./.........",
    "baixar": "....#..../....#..../....#..../..#.#.#../...###.../....#..../........./.#######./.........",
    "mais": "........./....#..../....#..../....#..../.#######./....#..../....#..../....#..../.........",
    "trofeu": "........./.#######./#.#...#.#/#.#...#.#/.##...##./...#.#.../....#..../...###.../..#####..",
    "barras": "........./...#...../...#...#./...#...#./.#.#.#.#./.#.#.#.#./.#.#.#.#./.#.#.#.#./.........",
    "ajustes": "........./.....#.../####.#.##/.....#.../........./...#...../##.#.####/...#...../.........",
    "dica": "...###.../..#...#../.#.....#./.#.....#./..#...#../...#.#.../...###.../........./....#....",
    "ajuda": "..#####../.#.....#./#..###..#/#.....#.#/#....#..#/#...#...#/#.......#/.#..#..#./..#####..",
    "apagar": "........./...######/..#.....#/.#..#.#.#/#....#..#/.#..#.#.#/..#.....#/...######/.........",
    "compartilhar": "....#..../...###.../..#.#.#../....#..../.##.#.##./.#.....#./.#.....#./.#######./.........",
    "casa": "........./....#..../...#.#.../..#...#../.##...##./..#...#../..#...#../..#####../.........",
    "borracha": "........./.....#.../....#.#../...#...#./..#...#../.#...#.../..#.#..../...#...../.#######.",
    "embaralhar": "........./.......#./###...###/...#.#.#./....#..../...#.#.#./###...###/.......#./.........",
    "olho": "........./........./..#####../.#..#..#./#..###..#/.#..#..#./..#####../........./.........",
    "olhofechado": "........./.#......./..#####../.#.#...#./#...#...#/.#...#.#./..#####../.......#./.........",
    "enviar": "........./........./.....#.../......#../.#######./......#../.....#.../........./.........",
    "seta": "........./....#..../...###.../..#.#.#../....#..../....#..../....#..../....#..../.........",
    "lapis": "........./......#../.....#.#./....#.#../...#.#.../..#.#..../.#.#...../.##....../.........",
    "auto": "...###.../.##.####./.#..####./#...#####/#...#####/#...#####/.#..####./.##.####./...###...",
    "sol": "....#..../.#.....#./...###.../..#...#../#.#...#.#/..#...#../...###.../.#.....#./....#....",
    "lua": "...###.../.#######./.#######./#########/#########/#########/.#######./.#######./...###...",
    "formas": ".##..#..#/#..#..##./#..#..##./.##..#..#/........./..#..####/.#.#.#..#/######..#/.....####",
    "grafico3": "........./......##./......##./...##.##./...##.##./##.##.##./##.##.##./##.##.##./........."
  };
  var ICO_M = [["bandeira", "M6 21V4M6 5h12"], ["bloqueio", "M6 6l12 12\""], ["mais3", "M5 12h.01M12 12h.01"], ["recomecar2", "M20 12a8 8 0 1 1-2.34-5.66"], ["envia", "M12 16V7.5"], ["pessoamais", "M3.5 20a6.5 6.5 0 0 1 13 0"], ["sair", "M15 4h4v16h-4"], ["entrar", "M14 4h4.5a2"], ["saida", "M10 4H5.5a2"], ["maiscirc", "M12 8v8M8 12h8"], ["trofeu", "M7 3h10v2h3"], ["trofeu", "M8 6H5v1a3"], ["dica", "M12 2a7 7 0 0 0-4 12.7"], ["cronometro", "M12 13.5V10M10 3h4"], ["info", "M12 11v5.5M12 7.6v.2"], ["lixeira", "M3 6h18M8 6V4"], ["email", "m4 7.5 8 6 8-6"], ["checar", "M6 12.6l4 4 8-8.6"], ["checar", "M5 12.5l4.5 4.5L19 7.5"], ["fechar", "M7 7l10 10"], ["olhofechado", "M10.6 5.1A10.6"], ["chevbaixo", "M6 9l6 6 6-6"], ["cadeado", "M7.6 10.4V7.6a4.4"], ["voltar", "M15 5l-7 7 7 7"], ["chev", "M9 5l7 7-7 7"], ["chevbaixo", "M6 9l6 6 6-6"], ["fechar", "M6 6l12 12M18 6L6 18"], ["fechar", "M6.5 6.5l11 11"], ["desfazer", "M9 14L4 9l5-5"], ["recomecar", "M3 12a9 9 0 1 0 3-6.7"], ["externo", "M14 4h6v6"], ["grade", "rect x=\"3.5\" y=\"3.5\" width=\"7\""], ["sino", "M6 9a6 6 0 0 1 12 0"], ["exportar", "M12 15V3.5"], ["importar", "M12 3.5V15"], ["baixar", "M12 4v11M7 10l5 5 5-5"], ["mais", "M12 5v14M5 12h14"], ["trofeu", "M8 4h8v5a4 4"], ["barras", "M5 20V13M10 20V6"], ["ajustes", "M4 7h9M17 7h3"], ["dica", "M9 18h6M10 21h4"], ["ajuda", "M9.3 9.3a2.8"], ["ajuda", "M9.5 9.4a2.6"], ["apagar", "M21 5H9l-6 7"], ["apagar", "M8.4 4.8h11.2"], ["compartilhar", "class=\"sh\""], ["casa", "M3.5 11 12 4.5"], ["borracha", "m7 21-4.3-4.3"], ["embaralhar", "M3 7h3.5c3"], ["olhofechado", "M3 3l18 18"], ["olho", "M2 12s3.6-7"], ["enviar", "M5 12h14M13 6l6 6-6 6"], ["seta", "M12 19V5"], ["lapis", "M4 20h4L19 9"], ["auto", "M12 3.5a8.5 8.5 0 0 1 0 17z"], ["auto", "M12 4a8 8 0 0 1 0 16z"], ["sol", "M12 2.5v2.2"], ["lua", "M20 14.5A8.5"], ["formas", "M15 4.5l4.5 4.5"], ["grafico3", "rect x=\"3.6\" y=\"13\""]];
  function iconesMin() {
    if (!root.hasAttribute("data-minimal") || !document.body) return;
    // botões que eram um caractere (✕ das bandejas, ⌫ do 5PILA) ganham o ícone em pontos
    var tx = document.querySelectorAll("button.close:not([data-pxt]), .key.del:not([data-pxt])");
    for (var t = 0; t < tx.length; t++) {
      var tt = tx[t].textContent.trim(), kk = tt === "✕" || tt === "×" ? "fechar" : tt === "⌫" ? "apagar" : null;
      tx[t].setAttribute("data-pxt", "");
      if (kk) tx[t].innerHTML = '<svg viewBox="0 0 24 24" data-px="' + kk + '" aria-hidden="true"><g class="px-dots">' + pontos(ICO[kk], 0, 0, 24) + "</g></svg>";
    }
    var ss = document.querySelectorAll('svg[viewBox="0 0 24 24"]:not([data-px])');
    for (var i = 0; i < ss.length; i++) {
      var s = ss[i];
      if (s.closest(".demo, .check")) { s.setAttribute("data-px", ""); continue; }
      var h = s.innerHTML, k = null;
      for (var j = 0; j < ICO_M.length; j++) if (h.indexOf(ICO_M[j][1]) >= 0) { k = ICO_M[j][0]; break; }
      s.setAttribute("data-px", k || "");
      if (!k) continue;
      if (s.closest(".pl, .row .tx") && ICO["pl-" + k]) { k = "pl-" + k; s.setAttribute("data-px", k); }   // pílula: grade menor, ícones parelhos
      var dots = '<g class="px-dots">' + pontos(ICO[k], 0, 0, 24) + "</g>", sh = s.querySelector("g.sh");
      if (sh) sh.innerHTML = dots; else s.innerHTML = dots;
    }
  }
  // peças e sinais dos tabuleiros em pontos (29/11/2026, pedido do dono): a figura vira pontos com o mesmo passo dos ícones (≈ 2,25 px na
  // tela). A geometria original fica no lugar, escondida ([data-pxf]); um <g class="pxf …"> com as mesmas classes recebe os pontos.
  // modo: "cheio" = todos os pontos de dentro; "contorno" = só a borda (+ o miolo em .i, que aparece quando a peça "enche");
  // "traco" = pontos sobre o traço (sinais). esparso = um ponto sim, um não (forminha tracejada).
  var PXF = [
    { s: '[data-jogo="brigadeiro"] .m-doce', m: "contorno" },
    { s: '[data-jogo="brigadeiro"] .m-forminha', m: "contorno", esparso: 1, c: "sub" },
    { s: '[data-jogo="cortado"] .m-cafe', m: "cheio" },
    { s: '[data-jogo="cortado"] .m-leite', m: "contorno" },
    { s: '[data-jogo="cortado"] .sg', m: "traco" },
    { s: '[data-jogo="mondrian"] .tg-sh', m: "contorno" },
    { s: '[data-jogo="mondrian"] svg.g rect, [data-jogo="mondrian"] svg.g path', m: "cheio" },
  ];
  var NS = "http://www.w3.org/2000/svg";
  function pontilha() {
    if (!root.hasAttribute("data-minimal") || !document.body) return;
    for (var t = 0; t < PXF.length; t++) {
      var cf = PXF[t], els = document.querySelectorAll("html" + cf.s.replace(/, \[/g, ", html[") + ":not([data-pxf])");
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (!el.isPointInFill || el.closest(".demo")) continue;
        var M = el.getScreenCTM(); if (!M || !M.a) continue;
        var bb; try { bb = el.getBBox(); } catch (e) { continue; }
        if (!bb.width && !bb.height) continue;
        var k = Math.hypot(M.a, M.b), u = 2.25 / k, cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
        var nx = Math.ceil(bb.width / 2 / u) + 1, ny = Math.ceil(bb.height / 2 / u) + 1, svg = el.ownerSVGElement, P = svg.createSVGPoint();
        var sw0 = el.getAttribute("stroke-width"), st0 = el.style.strokeWidth;
        if (cf.m === "traco") el.style.strokeWidth = (u * 1.05) + "px";
        var dentro = {}, pts = [];
        for (var y = -ny; y <= ny; y++) for (var x = -nx; x <= nx; x++) {
          P.x = cx + x * u; P.y = cy + y * u;
          var d = cf.m === "traco" ? el.isPointInStroke(P) : el.isPointInFill(P);
          if (d) { dentro[x + "," + y] = 1; pts.push([x, y]); }
        }
        if (cf.m === "traco") el.style.strokeWidth = st0;
        var o = "", ii = "", bd = [];
        for (var q = 0; q < pts.length; q++) {
          var a = pts[q][0], b = pts[q][1], borda = !(dentro[(a + 1) + "," + b] && dentro[(a - 1) + "," + b] && dentro[a + "," + (b + 1)] && dentro[a + "," + (b - 1)]);
          var c = '<circle cx="' + (cx + a * u).toFixed(2) + '" cy="' + (cy + b * u).toFixed(2) + '" r="' + (u * .4).toFixed(2) + '"';
          if (cf.m === "contorno" && !borda) ii += c + ' class="i"/>';
          else bd.push([Math.atan2(b, a), c]);
        }
        // esparso (forminha "tracejada"): pontos sobre o próprio contorno, a cada dois passos, medidos pelo comprimento da linha
        // (a amostra pela grade fazia escadinha nas diagonais: o triângulo saía quebrado e o losango sumia)
        if (cf.m === "traco" && el.getAttribute("d")) {
          // traço (sinais = e × do Cortado): pontos ao longo de cada risco, um por passo, pontas incluídas
          // (a amostra pela grade dependia da espessura do traço, que o modo fixa em 1,2 px: o "=" saía vazio)
          o = "";
          var rt = (el.classList.contains("bad") ? u * .5 : u * .4).toFixed(2); // violado: ponto mais cheio (o quadrado em volta fica pontilhado)
          var subs = el.getAttribute("d").match(/[Mm][^Mm]*/g) || [], usados = [], tp = document.createElementNS(NS, "path");
          svg.appendChild(tp);
          for (var s1 = 0; s1 < subs.length; s1++) {
            tp.setAttribute("d", subs[s1]); var L1 = tp.getTotalLength(), n1 = Math.max(1, Math.round(L1 / u));
            for (var q4 = 0; q4 <= n1; q4++) {
              var p4 = tp.getPointAtLength(L1 * q4 / n1), perto = false;
              for (var q5 = 0; q5 < usados.length; q5++) if (Math.hypot(usados[q5][0] - p4.x, usados[q5][1] - p4.y) < u * .8) { perto = true; break; }
              if (perto) continue; usados.push([p4.x, p4.y]); o += '<circle cx="' + p4.x.toFixed(2) + '" cy="' + p4.y.toFixed(2) + '" r="' + rt + '"/>';
            }
          }
          svg.removeChild(tp);
        } else if (cf.esparso && el.getTotalLength) {
          var L = el.getTotalLength(), nn = Math.max(6, Math.round(L / (2 * u)));
          for (var q3 = 0; q3 < nn; q3++) { var pp = el.getPointAtLength(L * q3 / nn); o += '<circle cx="' + pp.x.toFixed(2) + '" cy="' + pp.y.toFixed(2) + '" r="' + (u * .4).toFixed(2) + '"/>'; }
        } else for (var q2 = 0; q2 < bd.length; q2++) o += bd[q2][1] + "/>";
        var g = document.createElementNS(NS, "g");
        g.setAttribute("class", "pxf " + (cf.c || "") + " " + (el.getAttribute("class") || ""));
        var tr = el.getAttribute("transform"); if (tr) g.setAttribute("transform", tr);
        g.innerHTML = o + ii;
        el.setAttribute("data-pxf", ""); el.parentNode.insertBefore(g, el.nextSibling);
        if (sw0 != null) el.setAttribute("stroke-width", sw0);
      }
    }
  }
  // svg do glifo; cor = a dos pontos (para <img>, que não herda a cor do texto)
  function glifo(p, cor, tile) {
    var c = cor || "currentColor", L = tile ? 20 : 28, o = (34 - L) / 2;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34" fill="' + c + '">' + pontos(PX[p] || PX.painel, o, o, L) + "</svg>";
  }
  var url = function (svg) { return "data:image/svg+xml," + encodeURIComponent(svg); };
  // as figuras dos jogos (<img> com …/icon.png ou o ícone do próprio jogo) viram o glifo, nas duas cores do tema
  var RX = new RegExp("(?:^|/)(" + JOGOS.join("|") + ")/icon(?:-escuro|-claro)?\\.png");
  function trocaFiguras() {
    if (!root.hasAttribute("data-minimal")) return;
    var imgs = document.querySelectorAll("img"), mudou = false;
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i], s = im.getAttribute("src") || "";
      if (/^data:image\/svg/.test(im.getAttribute("data-claro") || "")) { if (!/^data:image\/svg/.test(s)) mudou = true; continue; }
      var mm = s.match(RX), p = mm ? mm[1] : (/^icon(?:-escuro|-claro)?\.png/.test(s) && pasta !== "painel" ? pasta : (/apple-touch-icon|icone-painel|(?:^|\/)icon-192\.png/.test(s) ? "painel" : null));
      if (!p) continue;
      im.setAttribute("data-min", p);
      im.setAttribute("data-claro", url(glifo(p, "#0d0d0d", false)));
      im.setAttribute("data-escuro", url(glifo(p, "#f2f2f2", false)));
      im.style.boxShadow = "none"; im.style.background = "none"; mudou = true;
    }
    if (mudou && window.jogosTema) jogosTema.trocaIcones();
  }
  // sem emoji no modo: medalha vira "1º", lâmpada vira "dica", o resto sai; ícone que era só emoji vira a inicial do nome
  var MAPA = { "🥇": "1º", "🥈": "2º", "🥉": "3º", "💡": "dica", "❄️": "*", "❄": "*" };
  var EMO = /\p{Extended_Pictographic}\uFE0F?|\uFE0F|\u200D/gu, TEM = /\p{Extended_Pictographic}/u;
  function semEmoji() {
    if (!root.hasAttribute("data-minimal") || !document.body) return;
    var ics = document.querySelectorAll(".icon, .em, .px-ic");
    for (var i = 0; i < ics.length; i++) {
      var e = ics[i];
      // o emoji era só o lugar do ícone enquanto ele carrega: quando a imagem chega, a inicial (e o círculo) saem
      if (e.children.length) { if (e.classList.contains("min-ini")) e.classList.remove("min-ini"); continue; }
      if (!TEM.test(e.textContent)) continue;
      var dono = e.closest(".row, .app, .hrow, .mitem, .dk-j, li") || e.parentNode;
      // o nome: primeiro os rótulos certos; nunca o próprio ícone (o .px-ic da doca é um span e vinha antes do <small>)
      var nm = e.getAttribute("data-nome") ? null : dono && (dono.querySelector(".nm, .name") || dono.querySelector("small") || dono.querySelector("b:not(.px-ic b), span:not(.em):not(.icon):not(.px-ic)"));
      var t = (e.getAttribute("data-nome") || (nm && nm.textContent) || "").replace(EMO, "").trim();
      e.textContent = t ? t.charAt(0).toUpperCase() : "";
      e.classList.add("min-ini");
    }
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, muda = [];
    while ((n = w.nextNode())) if (TEM.test(n.nodeValue) && !(n.parentNode && /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(n.parentNode.nodeName))) muda.push(n);
    muda.forEach(function (n) {
      var v = n.nodeValue;
      for (var k in MAPA) v = v.split(k).join(MAPA[k]);
      n.nodeValue = v.replace(EMO, "").replace(/ {2,}/g, " ");
    });
  }
  // faixa de fim (28/11/2026): no modo, todas iguais — só o número em Doto ("3:15", "7/10", "10/9") e, embaixo, "Resultado de hoje"
  // (no jogo extra, "Extra · jogar outro"); a posição no grupo sai da faixa (fica no Ranking e na bandeja)
  function faixaMin() {
    if (!root.hasAttribute("data-minimal") || !document.body) return;
    var fs = document.querySelectorAll(".done-bar .txt, .gh-fim-bar .t");
    for (var i = 0; i < fs.length; i++) {
      var b = fs[i].querySelector("b"), s = fs[i].querySelector("span"); if (!b || !s) continue;
      if (b.getAttribute("data-min") === b.textContent && s.getAttribute("data-min") === s.textContent) continue;
      var tb = b.textContent, ts = s.textContent, num = (tb.match(/^\s*([\d:\/.,]+)/) || [])[1];
      if (num && /inclina/.test(tb) && !/\//.test(num)) { var m = ts.match(/[Mm][íi]nimo (\d+)/); num += "/" + (m ? m[1] : /no m[íi]nimo/i.test(ts) ? num : "?"); if (/\/\?$/.test(num)) num = num.slice(0, -2); }
      if (num) b.textContent = num;
      s.textContent = /jogar outro/.test(ts) ? "Extra · jogar outro" : /dessa vez|n[ãa]o acertou|perdeu/i.test(ts) ? ts : "Resultado de hoje";
      b.setAttribute("data-min", b.textContent); s.setAttribute("data-min", s.textContent);
    }
  }
  // bandeja de fim (29/11/2026): a linha de baixo do resultado sem o número do desafio, o nível e a contagem de palavras
  // ("#57 · nível 7 de 7 · 7 palavras · sem dica" → "sem dica"); fica o que diz algo da partida (dica, mínimo, porcentagem)
  function subMin() {
    if (!root.hasAttribute("data-minimal") || !document.body) return;
    var ss = document.querySelectorAll(".fim-sub");
    for (var i = 0; i < ss.length; i++) {
      var el = ss[i], t = el.firstChild && el.firstChild.nodeType === 3 ? el.firstChild.nodeValue : null;
      if (t == null || el.getAttribute("data-min") === t) continue;
      // fica só o que é do resultado e não se repete: sai número do desafio, nível, data, tamanho do tabuleiro (7×7, 4 discos),
      // "N palavras" e "sem dica" (o normal; "com dica" fica)
      var resto = t.split(" · ").filter(function (p) { p = p.trim(); return !/^#\d+$/.test(p) && !/^n[íi]vel \d/i.test(p) && !/^\d+ palavras$/.test(p) &&
        !/^\d+\s*[×x]\s*\d+$/.test(p) && !/^\d+ discos$/.test(p) && !/^sem dica$/.test(p) &&
        !/^\d{1,2} (jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\.?$/i.test(p); }).join(" · ");
      el.firstChild.nodeValue = resto; el.setAttribute("data-min", resto);
    }
  }
  // estética quadrada (28/11/2026): casas e peças desenhadas em SVG perdem o canto (rx/ry); ícones pequenos ficam como estão
  function quadra() {
    if (!root.hasAttribute("data-minimal") || !document.body) return;
    var rs = document.querySelectorAll("svg rect[rx]:not([rx='0']), svg rect[ry]:not([ry='0'])");
    for (var i = 0; i < rs.length; i++) { if (rs[i].closest(".tabbar, button, a, .icon, .px-ic, .gh-head, .gh-btn, label, .set-btn")) continue; rs[i].setAttribute("rx", "0"); rs[i].setAttribute("ry", "0"); }
  }
  // peças redondas viram quadradas no modo (28/11/2026): café/leite do Cortado, números e anéis do Novelo
  var CIRQ = "circle.m-leite, circle.m-cafe, circle.btn, circle.next-ring, circle.head-ring";
  function quadraPecas() {
    if (!root.hasAttribute("data-minimal") || !document.body) return;
    var cs = document.querySelectorAll(CIRQ);
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i], r = +c.getAttribute("r"); if (!r) continue;
      var cx = +(c.getAttribute("cx") || 0), cy = +(c.getAttribute("cy") || 0), s = 2 * r * .92;
      var q = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      for (var k = 0; k < c.attributes.length; k++) { var at = c.attributes[k]; if (at.name !== "cx" && at.name !== "cy" && at.name !== "r") q.setAttribute(at.name, at.value); }
      q.setAttribute("x", cx - s / 2); q.setAttribute("y", cy - s / 2); q.setAttribute("width", s); q.setAttribute("height", s);
      c.parentNode.replaceChild(q, c);
    }
  }
  function injeta() {
    if (document.getElementById("min-css")) return;
    var h = document.head || root;
    var f = document.createElement("link"); f.rel = "stylesheet"; f.id = "min-fontes";
    f.href = "https://fonts.googleapis.com/css2?family=Doto:wght@700;800;900&display=swap"; h.appendChild(f);
    var l = document.createElement("link"); l.rel = "stylesheet"; l.id = "min-css"; l.href = base + "minimal.css?v=121"; h.appendChild(l);
  }
  if (on()) { root.setAttribute("data-minimal", ""); injeta(); }
  window.GLIFOS = G;
  // espera antes do fim (bandeja, faixa): no minimalista não há animação para esperar (29/11/2026)
  window.fimEspera = function (ms) { return root.hasAttribute("data-minimal") ? 0 : ms; };
  window.jogosMinimal = {
    on: function () { return root.hasAttribute("data-minimal"); },
    get: on,
    glifo: glifo,
    pontos: pontos,
    grade: function (k) { return ICO[k] || PX[k]; },
    // ligar/desligar recarrega a página: cada jogo desenha o tabuleiro de um jeito
    set: function (v) { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch (e) {} location.reload(); },
  };
  var observa = function () {
    trocaFiguras(); semEmoji(); faixaMin(); subMin(); quadra(); quadraPecas(); iconesMin(); pontilha();
    if (root.hasAttribute("data-minimal")) new MutationObserver(function () { trocaFiguras(); if (!semEmoji.p) semEmoji.p = requestAnimationFrame(function () { semEmoji.p = 0; semEmoji(); faixaMin(); subMin(); quadra(); quadraPecas(); iconesMin(); pontilha(); }); }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", observa); else observa();
  window.addEventListener("storage", function (e) { if (e.key === KEY) location.reload(); });
  window.addEventListener("pageshow", function (e) { if (e.persisted && on() !== root.hasAttribute("data-minimal")) location.reload(); });
})();
