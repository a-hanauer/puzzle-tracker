// Linha de informação do cabeçalho comum: "domingo, 27 set" ou, no jogo livre, "Partida extra".
// Uso: ghInfo(elementoDaInfo, () => estaNoJogoLivre, assinar)
// onde assinar(fn) chama fn sempre que o modo muda.
// livre (opcional): { niveis, atual(), aoMudar(v), aoSortear(), diario } — no jogo livre, mostra o seletor de dificuldade;
// diario: o nível do desafio do dia, junto da data ("quarta, 4 nov · normal"), como o "nível 3/7" dos jogos de lógica.
window.ghInfo = function (el, isFree, subscribe, livre) {
  const W = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const M = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const update = () => {
    const d = new Date();
    if (isFree() && livre) { ghNivel(el, { ...livre, atual: livre.atual() }); return; }
    el.classList.remove("gh-nivel");
    el.textContent = isFree() ? "Partida extra" : `${W[d.getDay()]}, ${d.getDate()} ${M[d.getMonth()]}${livre && livre.diario ? " · " + livre.diario : ""}`;
  };
  subscribe(update);
  document.addEventListener("visibilitychange", update);
  update();
};

// Jogo livre: escolha da dificuldade + sortear outro desafio, na linha de informação.
//   ghNivel(el, { niveis: [{ v, rotulo, curto?, opcao? }], atual, aoMudar(v), aoSortear() })
//   rotulo = texto no botão; opcao (ou curto) = texto na bandeja de escolha
// Mostra "Extra · [NÍVEL 4 ▾] [↻]". O botão do nível abre uma bandeja pequena
// com todas as opções; escolher uma já começa um desafio novo nesse nível.
const REFRESH_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg>';
const CHEV_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
window.ghNivel = function (el, { niveis, atual, aoMudar, aoSortear }) {
  const meta = el.closest(".gh-meta") || el.parentNode;
  const cur = niveis.find(n => String(n.v) === String(atual)) || niveis[0];
  el.classList.add("gh-nivel");
  el.innerHTML = `<span>Extra</span><button type="button" class="gh-lv" aria-haspopup="true" aria-expanded="false">${cur.rotulo}${CHEV_SVG}</button>` +
    `<button type="button" class="gh-re" aria-label="Sortear outro" title="Sortear outro">${REFRESH_SVG}</button>`;
  const btn = el.querySelector(".gh-lv");
  let pop = meta.querySelector(".gh-lv-pop");
  const fechar = () => { if (pop) pop.hidden = true; btn.setAttribute("aria-expanded", "false"); };
  btn.addEventListener("click", e => {
    e.stopPropagation();
    if (pop && !pop.hidden) { fechar(); return; }
    if (!pop) { pop = document.createElement("div"); pop.className = "gh-lv-pop"; meta.appendChild(pop); }
    const redondo = niveis.every(n => String(n.curto || n.rotulo).length <= 2);
    pop.innerHTML = `<div class="gh-lv-t">Dificuldade</div><div class="gh-lv-ops${redondo ? " gh-lv-num" : ""}">` +
      niveis.map(n => `<button type="button" data-v="${n.v}" aria-pressed="${String(n.v) === String(cur.v)}">${n.opcao || n.curto || n.rotulo}</button>`).join("") +
      `</div>${redondo ? '<div class="gh-lv-esc"><span>mais fácil</span><span>mais difícil</span></div>' : ""}`;
    pop.querySelectorAll("button[data-v]").forEach(b => b.addEventListener("click", ev => {
      ev.stopPropagation(); fechar();
      const n = niveis.find(x => String(x.v) === b.dataset.v);
      aoMudar(n.v);
    }));
    pop.hidden = false;
    btn.setAttribute("aria-expanded", "true");
  });
  el.querySelector(".gh-re").addEventListener("click", e => { e.stopPropagation(); fechar(); aoSortear(); });
  if (!window.__ghLvFecha) {
    window.__ghLvFecha = true;
    document.addEventListener("click", e => { document.querySelectorAll(".gh-lv-pop").forEach(p => { if (!p.contains(e.target)) p.hidden = true; }); });
  }
  fechar();
};

// Compartilhar (ícone .fim-share na janela de fim): usa a folha do sistema quando
// existe; senão copia o texto e o ícone vira um ✓ por um instante.
window.ghCompartilhar = function (btn, text) {
  if (navigator.share) { navigator.share({ text }).catch(() => {}); return; }
  const ok = () => { btn.classList.add("copiado"); setTimeout(() => btn.classList.remove("copiado"), 1500); };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok).catch(() => prompt("Copie o resultado:", text));
  else prompt("Copie o resultado:", text);
};

// Faixa de fim de jogo (jogos de palavras): ghFim(el, opções) mostra; ghFim(el, null) esconde.
//   { img, imgEscuro, titulo, sub, perdeu, diario, aoTocar }  (o resultado, "sub", vai em destaque; o título fica na linha pequena)
// A linha de baixo (jogo livre + contagem) e o próximo jogo são preenchidos por comum/proximo.js.
window.ghFim = function (el, o) {
  if (!o) { el.classList.remove("on"); el.innerHTML = ""; document.dispatchEvent(new Event("gh-fim")); return; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const escuro = window.jogosTema && jogosTema.escuro();
  const was = el.classList.contains("on");
  el.innerHTML = `<div class="fim-row"><button type="button" class="gh-fim-bar${o.perdeu ? " perdeu" : ""}" aria-label="${esc(o.titulo)}: ${o.diario ? "ver resultado" : "jogar outro"}">` +
    `<img src="${esc(escuro && o.imgEscuro ? o.imgEscuro : o.img)}"${o.imgEscuro ? ` data-claro="${esc(o.img)}" data-escuro="${esc(o.imgEscuro)}"` : ""} alt="">` +
    `<span class="t"><b>${esc(o.sub)}</b><span>${esc(o.titulo)}${o.diario ? "" : " · jogar outro"}</span></span>` +
    `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><span class="fim-nx"></span></div>` +
    `<div class="fim-subrow" hidden></div>`;
  el.querySelector("button").addEventListener("click", o.aoTocar);
  el.classList.add("on");
  if (was) el.querySelector("img").style.animation = "none";      // só anima na primeira vez
  document.dispatchEvent(new Event("gh-fim"));
};

/* Bandejas (janelas que sobem de baixo): puxar para baixo fecha.
   O arrasto só começa com o conteúdo rolado até o topo; soltando depois de
   ~90 px (ou com um puxão rápido) a bandeja desce e fecha como um toque no
   fundo escuro; antes disso, ela volta para o lugar. */
(function () {
  "use strict";
  const LIMITE = 90;
  let d = null;
  const bandeja = t => t && t.closest && t.closest(".overlay.open > .modal:not(.fim)");   // a janela de fim é um diálogo, não se arrasta
  function inicio(m, y) { d = m.scrollTop > 0 ? null : { m, y0: y, dy: 0, t0: Date.now(), vai: false }; }
  function move(y, e) {
    if (!d) return;
    const dy = y - d.y0;
    if (!d.vai) {
      if (dy < -6) { d = null; return; }            // subindo: é rolagem normal
      if (dy < 8) return;
      d.vai = true; d.t0 = Date.now(); d.y0 = y - 8;
      d.m.style.animation = "none"; d.m.style.transition = "none";
    }
    d.dy = Math.max(0, y - d.y0);
    d.m.style.transform = `translateY(${d.dy}px)`;
    if (e && e.cancelable) e.preventDefault();
  }
  function fim() {
    if (!d) return;
    const { m, dy, t0, vai } = d; d = null;
    if (!vai) return;
    const rapido = dy / Math.max(1, Date.now() - t0) > .7 && dy > 30;
    m.style.transition = "transform .22s ease";
    const limpa = () => { m.style.transition = m.style.transform = m.style.animation = ""; };
    if (dy > LIMITE || rapido) {
      m.style.transform = "translateY(105%)";
      setTimeout(() => { const ov = m.closest(".overlay"); if (ov) ov.click(); limpa(); }, 210);
    } else {
      m.style.transform = "translateY(0)";
      setTimeout(limpa, 230);
    }
  }
  document.addEventListener("touchstart", e => { const m = bandeja(e.target); if (m) inicio(m, e.touches[0].clientY); }, { passive: true });
  document.addEventListener("touchmove", e => move(e.touches[0].clientY, e), { passive: false });
  document.addEventListener("touchend", fim);
  document.addEventListener("touchcancel", fim);
  document.addEventListener("mousedown", e => { const m = bandeja(e.target); if (m) inicio(m, e.clientY); });
  document.addEventListener("mousemove", e => move(e.clientY, e));
  document.addEventListener("mouseup", fim);
})();
