// Entrar com Apple e Google (30/12/2026), só na versão da App Store. Usa as bandejas e os estilos do painel (index.html); monta.mjs põe as chamadas
// em renderConta, gSheetExcluir e renderEntrada, e o ID do Google (loja/login.json). O pedido ao iPhone é o LoginPlugin.swift; a conta, nuvem.entrarCom.
const LOGIN_GOOGLE = "";
const LOGIN_TX = "Entre para guardar tudo<small>Progresso, estatísticas, preferências e grupos ficam na sua conta e voltam em qualquer iPhone.</small>";
const LOGIN_NOME = { apple: "Apple", google: "Google" };
// as marcas seguem as regras de cada uma: a maçã na cor do texto; o G sempre nas quatro cores e sobre branco
const LOGIN_MARCA = {
  apple: '<svg class="lg-m" viewBox="0 0 814 1000" aria-hidden="true"><path fill="currentColor" d="M788 341c-6 4-108 62-108 190 0 148 130 200 134 202-1 3-21 71-69 141-43 62-87 123-155 123s-85-39-163-39c-76 0-103 40-165 40s-105-57-155-127C49 790 0 663 0 543c0-194 126-297 250-297 66 0 121 43 162 43 40 0 102-46 177-46 29 0 131 3 199 98zM554 159c31-37 53-88 53-139 0-7-1-14-2-20-50 2-110 34-146 76-28 32-55 83-55 135 0 8 1 16 2 18 3 1 8 1 13 1 45 0 102-30 135-71z"/></svg>',
  google: '<svg class="lg-m" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
};
document.head.insertAdjacentHTML("beforeend", `<style>
  #contaBox .set-grupo .lg-bs { display: grid; gap: 8px; padding: 0 14px 14px; border-top: 0 !important; background-image: none; }
  #contaBox .lg-b { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; min-height: 48px; padding: 0 16px; border: 1px solid transparent; border-radius: 14px;
    font: 600 1rem/1.25 -apple-system, "Noto Sans", sans-serif; cursor: pointer; }
  #contaBox .lg-b .lg-m { width: 18px; height: 18px; flex: none; } #contaBox .lg-b[data-lg=apple] .lg-m { height: 19px; margin-top: -2px; }
  #contaBox .lg-b[data-lg=apple] { background: #000 !important; color: #fff !important; }
  #contaBox .lg-b[data-lg=google] { background: #fff !important; color: #1f1f1f !important; border: 1px solid #747775 !important; }
  #contaBox .lg-b:disabled { opacity: .5; }
  #contaBox .lg-err { font-size: .82rem; line-height: 1.4; color: var(--text); } #contaBox .lg-err.so { padding: 2px 14px 12px; } #contaBox .lg-err:empty { display: none; }
  html[data-theme=dark] #contaBox .lg-b[data-lg=apple] { background: #fff !important; color: #000 !important; }
  @media (prefers-color-scheme: dark) { html:not([data-theme=light]) #contaBox .lg-b[data-lg=apple] { background: #fff !important; color: #000 !important; } }
  html[data-minimal] #contaBox .lg-b { border-radius: 0 !important; }
</style>`);

const loginTem = (e, p) => (e.provs || []).includes(p + ".com");
const loginOpcoes = e => ["apple", ...(LOGIN_GOOGLE ? ["google"] : [])].filter(p => !loginTem(e, p));
// por onde a pessoa confirma para excluir (Apple primeiro: é ali que se cancela o acesso); "" = senha
const loginProva = e => ["apple", "google"].find(p => loginTem(e, p)) || "";
const loginQuem = e => e.anonimo || !e.provs?.length ? "Conta deste aparelho" : loginTem(e, "google") || (loginTem(e, "password")) ? escHTML(e.email) : "Conta Apple";
// sem conta fixa: os dois botões. Com conta: uma linha para ligar o que falta
function loginBotoes(e) {
  const op = loginOpcoes(e);
  if (e.conectado && !e.anonimo) return op.map(p => `<button class="set-btn" data-lg="${p}"><span class="lg-i">${LOGIN_MARCA[p]}</span><span class="tx">Entrar também com ${p === "apple" ? "a Apple" : "o Google"}</span></button>`).join("") + `<div class="lg-err so" id="lgErr" role="alert">${loginMsg}</div>`;
  return `${e.conectado ? `<div class="set-info">${LOGIN_TX}</div>` : ""}<div class="lg-bs">${op.map(p => `<button class="lg-b" data-lg="${p}">${LOGIN_MARCA[p]}<span>Continuar com ${p === "apple" ? "a Apple" : "o Google"}</span></button>`).join("")}<div class="lg-err" id="lgErr" role="alert">${loginMsg}</div></div>`;
}
let loginAberto = false, loginMsg = "";
function loginLiga() {
  $("contaBox").querySelectorAll("[data-lg]").forEach(b => { b.disabled = loginAberto; b.onclick = () => loginEntra(b.dataset.lg); });
}
async function loginPede(prov) {
  if (!navigator.onLine) throw Object.assign(new Error("offline"), { code: "offline" });
  return { prov, ...(await window.Capacitor.nativePromise("Login", prov, prov === "google" ? { clientId: LOGIN_GOOGLE } : {})) };
}
function loginErro(x) {
  const c = x?.code || "";
  if (c === "cancelado") return "";
  if (c.includes("account-exists")) return "O e-mail dessa conta já é usado aqui de outro jeito. Entre como das outras vezes e depois ligue esta conta em Ajustes.";
  if (/credential-already|email-already|provider-already/.test(c)) return "Essa conta já tem outro progresso guardado. Para usar aquele, saia desta conta e entre com ela.";
  if (c.includes("user-mismatch")) return "Essa não é a conta que está aberta aqui. Use a mesma com que você entrou.";
  if (c.includes("operation-not-allowed")) return "Este jeito de entrar ainda não está ligado.";
  return "Não deu certo agora. Confira a internet e tente de novo.";
}
async function loginEntra(prov) {
  if (loginAberto) return;
  loginAberto = true; loginMsg = ""; loginLiga(); $("lgErr").textContent = "";
  let fim = "";
  try { fim = await window.nuvem.entrarCom(await loginPede(prov)); }
  catch (x) { console.warn("login", x); loginMsg = loginErro(x); }
  loginAberto = false;
  if (fim) return loginChegou(fim, prov);
  renderConta();
}
// Sanduba e 5PILA guardam só contadores: depois de juntar dois aparelhos, confere com os resultados dia a dia (o histórico somado)
function loginContadores() {
  const rs = resultadosParaRanking();
  for (const [id, k] of [["sanduba", "sanduba-stats"], ["quinhentos", "quinhentao:stats:padrao"]]) {
    const l = rs.filter(r => r.jogo === id), s = readJSON(k) || {};
    if (l.length <= (s.played || 0)) continue;
    s.played = l.length; s.wins = Math.max(s.wins || 0, l.filter(r => r.won).length);
    if (Array.isArray(s.dist)) l.filter(r => r.won).reduce((d, r) => (d[r.valor - 1] = (d[r.valor - 1] || 0) + 1, d), s.dist.map(() => 0)).forEach((v, i) => { s.dist[i] = Math.max(s.dist[i] || 0, v); });
    localStorage.setItem(k, JSON.stringify(s));
  }
}
const LOGIN_AVISO = { nova: "Conta criada. Seu progresso está guardado", ligou: "Pronto. Seu progresso está guardado", juntou: "Bem-vindo de volta. Juntamos tudo" };
// chegou progresso e preferências de outra conta: a página abre de novo, já com o tema e o Modo minimalista de lá
async function loginChegou(fim) {
  if (fim !== "juntou") { toast(LOGIN_AVISO[fim]); renderConta(true); nuvemAgenda(200); return; }
  Object.keys(state).forEach(k => delete state[k]); Object.assign(state, load());
  loginContadores(); await reentraGrupos(window.nuvem); await window.nuvem.sincroniza();
  sessionStorage.setItem("loginAviso", LOGIN_AVISO.juntou); location.reload();
}
{ const a = sessionStorage.getItem("loginAviso"); if (a) { sessionStorage.removeItem("loginAviso"); setTimeout(() => toast(a), 500); } }
async function loginSair() {
  const b = $("contaJaLog"); b.disabled = true;
  await window.nuvem.sair(); rkCod = null; rkCache = {}; render(); renderConta(); toast("Você saiu. O progresso continua aqui");
}
const loginAbre = () => { irPara("#configuracoes"); requestAnimationFrame(() => $("contaBox").scrollIntoView({ block: "center" })); };
