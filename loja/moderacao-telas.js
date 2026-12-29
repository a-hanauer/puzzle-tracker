// Telas da proteção de apelidos e grupos (só na versão da App Store; ver moderacao.js). Usa as bandejas e os estilos do painel (index.html).
// monta.mjs põe as chamadas: modPerfil (perfil de outra pessoa), modGrupo (menu do grupo), modConta (Ajustes → Conta) e MOD_REGRA (entrada).
const MOD_REGRA = "Não use apelidos ou nomes de grupo ofensivos. Quem ofende pode ser denunciado, bloqueado e suspenso do ranking.";
const erroNome = x => (/^Escolha outro/.test(x?.message || "") ? x.message : "Não deu certo agora. Confira a internet e tente de novo.");
const modIC = p => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const MOD_BANDEIRA = modIC('<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>'), MOD_BLOQ = modIC('<path d="M6 6l12 12"/><circle cx="12" cy="12" r="8.5"/>');
const MOTIVOS = [["nome", "Nome ofensivo"], ["outra-pessoa", "Finge ser outra pessoa"], ["ofensa", "Ofensa ou assédio"], ["outro", "Outro motivo"]];

document.head.insertAdjacentHTML("beforeend", `<style>#gSheet .mod-err { margin: 10px 4px 0; } #gSheet .mod-err:empty { display: none; }
  #gSheet .mod-tx { margin: 0 4px 16px; font-size: .9rem; } #gSheet .rm.mod-de { color: var(--text); background: var(--surface-2); min-height: 36px; padding: 5px 14px; position: relative; } #gSheet .rm.mod-de::after { content: ""; position: absolute; inset: -4px 0; }
  .mod-mais { position: relative; } .mod-mais::after { content: ""; position: absolute; inset: -2px; }</style>`);
let modOnde = "topo";
function modPerfil(el, e, uid, nome, g) {
  const den = () => modDenunciar(uid, nome, g, e), blo = () => modBloquear(uid, nome, g, e);
  const linhas = `<button class="ia-acao" data-a="d" aria-haspopup="dialog">${MOD_BANDEIRA}Denunciar</button><button class="ia-acao" data-a="b" aria-haspopup="dialog">${MOD_BLOQ}Bloquear</button>`;
  const liga = x => { x.querySelector('[data-a="d"]').onclick = den; x.querySelector('[data-a="b"]').onclick = blo; };
  if (modOnde === "pe") { const b = document.createElement("div"); b.className = "mod-pe"; b.innerHTML = linhas; liga(b); el.appendChild(b); return; }
  const topo = $("pfVolta")?.parentNode; if (!topo) return;
  topo.querySelector(".mod-mais")?.remove();   // trocar de período redesenha o perfil
  topo.insertAdjacentHTML("beforeend", `<button class="ia-ic mod-mais" aria-haspopup="dialog" aria-label="Mais sobre ${escHTML(nome)}: denunciar ou bloquear">${modIC('<path stroke-width="3.2" d="M5 12h.01M12 12h.01M19 12h.01"/>')}</button>`);
  topo.lastElementChild.onclick = () => { gSheet(escHTML(nome), linhas); liga($("gSheet")); };
}
// denúncia: um toque no motivo envia; depois oferece o bloqueio (uma pessoa) ou a saída já está no menu (o grupo)
function modDenunciar(uid, nome, g, e) {
  const grupo = uid === "grupo", cod = rkCod;
  gSheet(grupo ? "Denunciar grupo" : `Denunciar ${escHTML(nome)}`, `<div class="x-lbl" style="margin-top:0">Qual é o problema?</div>
    ${MOTIVOS.filter(([m]) => !grupo || m !== "outra-pessoa").map(([m, t]) => `<button class="ia-acao" data-m="${m}">${t}</button>`).join("")}
    <div class="x-err mod-err" id="modErr" role="alert"></div><p class="x-nota">${grupo ? "Ninguém do grupo" : escHTML(nome) + " não"} fica sabendo. A denúncia leva o nome, o grupo e o motivo.</p>`);
  const bg = $("gSheet"), bs = [...bg.querySelectorAll("[data-m]")];
  bs.forEach(b => (b.onclick = async () => {
    bs.forEach(x => (x.disabled = true)); $("modErr").textContent = "Enviando…";
    try { await window.nuvem.denunciar(cod, uid, b.dataset.m, grupo ? "" : nome, g.nome); }
    catch (x) { console.warn(x); bs.forEach(y => (y.disabled = false)); $("modErr").textContent = erroNome(x); return; }
    if (grupo) { gFecha(); toast("Denúncia enviada"); return; }
    gSheet("Denúncia enviada", `<p class="x-nota mod-tx">Obrigado. Se quiser, bloqueie ${escHTML(nome)} para não ver mais nada dessa pessoa.</p><button class="ia-acao" id="modB">${MOD_BLOQ}Bloquear ${escHTML(nome)}</button>`);
    $("modB").onclick = () => modBloquear(uid, nome, g, e);
  }));
}
function modBloquear(uid, nome, g, e) {
  const dono = g.dono === e.uid, cod = rkCod;
  gSheet(`Bloquear ${escHTML(nome)}?`, `<p class="x-nota mod-tx">${dono
    ? "A pessoa sai do seu grupo, não consegue voltar com o código e some do seu ranking."
    : "A pessoa some do seu ranking e do fim dos jogos. Ela continua no grupo e ainda vê os seus resultados; para evitar isso, saia do grupo."}</p>
    <button class="x-sair" id="modOk">Bloquear</button><div class="x-err mod-err" id="modErr" role="alert"></div><p class="x-nota">Dá para desfazer em Ajustes → Conta na nuvem.</p>`);
  $("modOk").onclick = async () => {
    $("modOk").disabled = true;
    try { await window.nuvem.bloquear(cod, uid, nome, dono); }
    catch (x) { console.warn(x); $("modErr").textContent = erroNome(x); $("modOk").disabled = false; return; }
    rkCache = {}; gFecha(); toast(`${nome} não aparece mais para você`);
    if (history.state?.pessoa) history.back(); else renderAtual();
  };
}
// menu do grupo: quem não criou pode denunciar o grupo
function modGrupo(d) {
  if (d.grupo.dono === window.nuvem.estado.uid) return;
  $("gSairMenu").insertAdjacentHTML("beforebegin", `<button class="ia-acao" id="gDen">${MOD_BANDEIRA}Denunciar grupo</button>`);
  $("gDen").onclick = () => modDenunciar("grupo", "", d.grupo, window.nuvem.estado);
}
// Ajustes → Conta: só aparece com alguém bloqueado
function modConta() {
  const l = window.nuvem.bloqueados(); if (!l.length) return;
  $("contaExc").insertAdjacentHTML("beforebegin", `<button class="set-btn" id="contaBloq" aria-haspopup="dialog">${MOD_BLOQ}<span class="tx">Pessoas bloqueadas<small>${l.length === 1 ? escHTML(l[0].nome) : l.length + " pessoas"}</small></span></button>`);
  $("contaBloq").onclick = modLista;
}
function modLista() {
  const l = window.nuvem.bloqueados();
  gSheet("Pessoas bloqueadas", `<div class="ml">` + l.map(b => `<div class="p e">${rkAv(b.uid, b.nome)}<span style="min-width:0"><b>${escHTML(b.nome)}</b>${b.dono ? "<small>saiu do seu grupo</small>" : ""}</span><button class="rm mod-de" data-u="${escHTML(b.uid)}">Desbloquear</button></div>`).join("") +
    `</div><div class="x-err mod-err" id="modErr" role="alert"></div>${l.some(b => b.dono) ? `<p class="x-nota">Quem saiu do seu grupo pode voltar com o código depois de desbloqueado.</p>` : ""}`);
  $("gSheet").querySelectorAll(".rm").forEach(b => (b.onclick = async () => {
    b.disabled = true;
    try { await window.nuvem.desbloquear(b.dataset.u); } catch (x) { console.warn(x); $("modErr").textContent = erroNome(x); b.disabled = false; return; }
    rkCache = {}; renderConta(); if (window.nuvem.bloqueados().length) modLista(); else { gFecha(); toast("Ninguém bloqueado"); }
  }));
}
