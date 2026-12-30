    // Vibração do app (30/12/2026, pedido do dono: só ao toque, nunca ao tirar o dedo). Posto em comum/tema.js pelo loja/monta.mjs, no lugar do "touchend".
    // Vibra quando o dedo encosta num botão, link, tecla ou tabuleiro; jogosHaptico() só vale com o dedo na tela (casas e dentes do arrasto).
    // Onde a página rola, espera 60 ms para não vibrar a cada rolagem, como os botões do iOS; toque mais curto que isso vibra na hora em que é reconhecido.
    var ALVO = ".key, .kb-key, .tile.paintable, .cell, [data-haptico], [data-tabuleiro], #board, button, a[href], [role=button], [role=switch], [role=slider]";
    var espera = null, rolou = 0;
    var rolavel = function (el) {
      for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
        var s = getComputedStyle(el);
        if (s.touchAction === "none") return false;
        if (/auto|scroll/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
        if (/auto|scroll/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1) return true;
        if (s.position === "fixed") return false;
      }
      return !document.documentElement.hasAttribute("data-fixa") && document.documentElement.scrollHeight > window.innerHeight + 1;
    };
    var cancela = function () { if (espera) clearTimeout(espera.t); espera = null; };
    window.addEventListener("pointerdown", function (e) {
      if (e.isPrimary) dedos.clear();   // sobra de um toque cujo fim não chegou (o elemento saiu da página)
      dedos.add(e.pointerId);
      cancela();
      var b = e.target && e.target.closest ? e.target.closest(ALVO) : null;
      if (!b || b.disabled) return;
      if (!rolavel(b)) { haptico(); return; }
      if (Date.now() - rolou < 100) return;   // o toque que para a rolagem não é toque no botão
      espera = { id: e.pointerId, x: e.clientX, y: e.clientY, t: setTimeout(function () { espera = null; haptico(); }, 60) };
    }, true);
    window.addEventListener("pointermove", function (e) {
      if (espera && e.pointerId === espera.id && Math.hypot(e.clientX - espera.x, e.clientY - espera.y) > 8) cancela();
    }, true);
    window.addEventListener("scroll", function () { rolou = Date.now(); cancela(); }, true);
    window.addEventListener("pointerup", function (e) {
      if (espera && e.pointerId === espera.id) { cancela(); haptico(); }
      dedos.delete(e.pointerId);
    }, true);
    window.addEventListener("pointercancel", function (e) { cancela(); dedos.delete(e.pointerId); }, true);
