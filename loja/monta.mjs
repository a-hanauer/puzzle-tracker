// Monta a versão da App Store em dist-loja/ (não vai para o git). Uso: node loja/monta.mjs
// A versão da web não muda: tudo o que é diferente na loja está aqui, em trocas sobre uma cópia dos arquivos.
// Diferenças (29/12/2026, escolha do dono): só os jogos da casa; sem adicionar jogo pelo link; sem nomes de jogos de terceiros.
// O que a pessoa já tem salvo (jogos adicionados, histórico dos de fora) continua guardado: só não aparece.
// Cada troca confere que achou o trecho; se o código mudou, para com erro em vez de sair incompleta.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), ".."), SAIDA = join(RAIZ, "dist-loja");
const JOGOS = ["5pila", "almanaque", "brigadeiro", "cofre", "cordel", "cortado", "cruzadinha", "eclipse", "geranio", "mondrian", "novelo", "sanduba"];
const FORA = ["termo", "spotle", "betweenle", "word500", "foximax", "linkedin"];
// ferramentas de geração não vão para o app
const NAO = [/gerador.*\.mjs$/, /\.py$/, /\/temas.*\.mjs$/, /comum\/(acervo|banco|selecao)\.mjs$/, /almanaque\/banco\//, /\.cache/,
  /\/livre\.json$/, /geranio\/(comuns\.mjs|base\.json|uso\.json|verbetes\.json|bloqueadas\.txt|nomes-proprios\.txt|vocabulos-.*\.txt)$/, /cordel\/(alternativas|respostas)\.json$/];

const APP = join(RAIZ, "loja/app"), MOD = join(APP, "node_modules");
if (!existsSync(join(MOD, "firebase"))) throw new Error("falta instalar as dependências: cd loja/app && npm install");

rmSync(SAIDA, { recursive: true, force: true });
mkdirSync(SAIDA);
const copia = p => cpSync(join(RAIZ, p), join(SAIDA, p), { recursive: true, filter: f => !NAO.some(r => r.test(relative(RAIZ, f))) });
["index.html", "nuvem.js", "comum", ...JOGOS].forEach(copia);

function troca(arq, pares) {
  const p = join(SAIDA, arq);
  let t = readFileSync(p, "utf8");
  for (const [de, para, vezes = 1] of pares) {
    const n = typeof de === "string" ? t.split(de).length - 1 : (t.match(new RegExp(de.source, de.flags.includes("g") ? de.flags : de.flags + "g")) || []).length;
    if (n !== vezes) throw new Error(`${arq}: esperava ${vezes} e achei ${n}: ${String(de).slice(0, 90)}`);
    t = typeof de === "string" ? t.split(de).join(para) : t.replace(de, para);
  }
  writeFileSync(p, t);
}

troca("comum/catalogo.js", [
  ...FORA.map(id => [new RegExp(`^  \\{ id: "${id}",.*\\n`, "m"), ""]),
  ['desc: "Betweenle em português"', 'desc: "A palavra está no recheio"'],
  ['name: "Mondrian"', 'name: "Moldura"'],
  ['desc: "Word500 em português"', 'desc: "Dedução por contagem"'],
]);
troca("comum/proximo.js", [["...s.custom.map(c => ({ ...c, custom: true }))", ""]]);
// Sem jogo livre (02/01/2027, pedido do dono: era para a fase de testes): sai o toque longo no nome e na data, a chave fica sempre desligada,
// o "Como jogar" não fala dele e os desafios extras (livre.json) não vão no app. Só existe o desafio do dia. A web não muda.
troca("comum/proximo.js", [
  [/  \/\/ modo de teste escondido: toque longo na linha da data\n  \(function \(\) \{[^]*?\n  \}\)\(\);\n/, ""],
  [/  const chave = \(\(\) => \{[^]*?\n  \}\)\(\);\n/, "  const chave = { on: () => false, set: () => {} };\n"],
]);
for (const j of ["cofre", "cortado", "eclipse", "mondrian", "novelo"])
  troca(j + "/index.html", [[/ *<p class="ajuda-full">No <b>Jogo livre<\/b>[^\n]*<\/p>\n/, ""]]);
troca("index.html", [
  [", ...state.custom.map(customGame)]", "]", 3],
  [/    <div class="set-label">Abrir jogos externos<\/div>\n    <div class="seg2"[\s\S]*?\n    <\/div>\n/, ""],
  ['<div class="set-label">Adicionar jogo</div>\n    <form class="add-form" id="addForm" novalidate>', '<form class="add-form" id="addForm" novalidate hidden style="display:none">'],
  ['<div class="cat" id="catExternal">', '<div class="cat" id="catExternal" hidden style="display:none">'],
  ['<ul class="list" id="gridExternal">', '<ul class="list" id="gridExternal" hidden style="display:none">'],
  ['LOCAL_PROGRESS[g.id] ? "jogo da casa" : "outro jogo"', "escHTML(g.desc)"],   // todos são da casa: a linha de baixo diz o que é o jogo
  ['<ul class="mlist" id="mlist">', '<ul class="mlist" id="mlist" style="grid-template-columns:minmax(0,1fr)">'],   // descrição comprida (Cofre) corta com "…" em vez de alargar a lista
  ['    <div class="set-label">Seus jogos</div>\n', ""],
  [/    \["~", "Jogos de fora",.*\n/, ""],
]);
troca("index.html", [[" (ex.: wordle.com)", ""]]);
// Moldura (29/12/2026, escolha do dono): na loja o Mondrian não leva o nome do pintor. A pasta e as chaves salvas seguem as mesmas.
troca("mondrian/index.html", [["Mondrian", "Moldura", 4], ["MONDRIAN", "MOLDURA", 3]]);
troca("nuvem.js", [["(r => r && ", '(r => r && r.tipo !== "fora" && ']]);   // ranking: amigos que jogam pela web também mandam tempo de jogos de fora
troca("sanduba/index.html", [
  [", igual ao Betweenle original", ""],
  ['Inspirado em <a href="https://betweenle.com/" target="_blank" rel="noopener">betweenle.com</a><br>', ""],
]);

// ---------- nada carregado da internet (a Apple pede o app completo; e abre sem conexão) ----------
// Fontes: as mesmas do Google Fonts, dos pacotes do Fontsource (todas OFL), só latim. Um CSS para todas as páginas.
const FONTES = [
  ["@fontsource-variable/noto-sans", "wdth.css", "Noto Sans"],
  ["@fontsource-variable/playfair-display", "wght.css", "Playfair Display"],
  ["@fontsource-variable/doto", "wght.css", "Doto"],
  ["@fontsource/libre-caslon-text", "400.css", "Libre Caslon Text"],
  ["@fontsource/libre-caslon-text", "400-italic.css", "Libre Caslon Text"],
  ["@fontsource/libre-caslon-text", "700.css", "Libre Caslon Text"],
  ["@fontsource/ibm-plex-mono", "400.css", "IBM Plex Mono"],
  ["@fontsource/ibm-plex-mono", "600.css", "IBM Plex Mono"],
  ["@fontsource/ibm-plex-mono", "700.css", "IBM Plex Mono"],
];
mkdirSync(join(SAIDA, "comum/fontes/loja"), { recursive: true });
let css = "";
for (const [pac, arq, nome] of FONTES) {
  const blocos = readFileSync(join(MOD, pac, arq), "utf8").match(/@font-face \{[^}]*\}/g).filter(b => /-latin(-ext)?-[^/]*\.woff2/.test(b));
  if (!blocos.length) throw new Error(`${pac}/${arq}: não achei o latim`);
  for (const b of blocos) {
    const f = b.match(/files\/([^)]+\.woff2)/)[1];
    cpSync(join(MOD, pac, "files", f), join(SAIDA, "comum/fontes/loja", f));
    css += b.replace(/font-family: [^;]+;/, `font-family: "${nome}";`).replace(/src: [^;]+;/, `src: url("fontes/loja/${f}") format("woff2");`) + "\n";
  }
  cpSync(join(MOD, pac, "LICENSE"), join(SAIDA, "comum/fontes/loja", `${nome.replace(/ /g, "")}-OFL.txt`));
}
writeFileSync(join(SAIDA, "comum/fontes-loja.css"), css);
for (const arq of ["index.html", ...JOGOS.map(j => j + "/index.html")]) {
  const p = join(SAIDA, arq), raiz = arq === "index.html" ? "" : "../";
  let n = 0;
  const t = readFileSync(p, "utf8").replace(/<link rel="preconnect"[^>]*>\n?/g, "")
    .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/g, () => (n++, `<link href="${raiz}comum/fontes-loja.css" rel="stylesheet">`));
  if (n !== 1) throw new Error(`${arq}: esperava 1 folha de fontes e achei ${n}`);
  writeFileSync(p, t);
}
troca("comum/tema.js", [['"https://fonts.googleapis.com/css2?family=Doto:wght@700;800;900&display=swap"', 'base + "fontes-loja.css"']]);
troca("index.html", [['<link rel="manifest" href="manifest.json">\n', ""]]);

// Firebase dentro do app. initializeAuth no lugar de getAuth: o getAuth carrega a janela de login do Google pela internet, que o app não usa e trava fora do navegador.
const { buildSync } = createRequire(join(APP, "package.json"))("esbuild");
buildSync({ stdin: { contents: `export { initializeApp } from "firebase/app";
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInAnonymously, EmailAuthProvider, linkWithCredential,
  signInWithEmailAndPassword, signOut, sendPasswordResetEmail, reauthenticateWithCredential, deleteUser,
  signInWithCredential, getAdditionalUserInfo, OAuthProvider, GoogleAuthProvider } from "firebase/auth";
export { getFirestore, doc, getDoc, setDoc, updateDoc, collection, getDocs, query, where, writeBatch, deleteDoc, arrayUnion, arrayRemove, deleteField, onSnapshot } from "firebase/firestore";`,
  resolveDir: APP }, bundle: true, format: "esm", minify: true, platform: "browser", target: "safari16", legalComments: "none", outfile: join(SAIDA, "comum/firebase.js") });
// Proteção de apelidos e grupos (ver loja/moderacao.js): o filtro e o bloqueio envolvem a nuvem em todas as páginas; as telas, só no painel.
cpSync(join(RAIZ, "loja/moderacao.js"), join(SAIDA, "comum/moderacao.js"));
cpSync(join(RAIZ, "loja/moderacao-telas.js"), join(SAIDA, "comum/moderacao-telas.js"));
troca("nuvem.js", [
  ["window.nuvem = {", "window.nuvem = modera({"],
  ['\n};\nwindow.dispatchEvent(new Event("nuvem"))', '\n});\nwindow.dispatchEvent(new Event("nuvem"))'],
  ["const app = initializeApp(", 'import { modera } from "./comum/moderacao.js";\nconst app = initializeApp('],
]);
troca("index.html", [
  ['<script type="module" src="nuvem.js?v=28"></script>', '<script src="comum/moderacao-telas.js"></script>\n<script type="module" src="nuvem.js?v=28"></script>'],
  // o aviso do filtro aparece no lugar do erro genérico (todos os trechos têm o erro em x)
  ['"Não deu certo agora. Confira a internet e tente de novo."', "erroNome(x)", 7],
  ["  el.innerHTML = h;\n  el.querySelectorAll(\"#pfPer button\")", "  el.innerHTML = h;\n  modPerfil(el, e, uid, nome, dados.grupo || {});\n  el.querySelectorAll(\"#pfPer button\")"],
  ["  const bg = $(\"gSheet\");\n  bg.querySelectorAll(\".og\")", "  modGrupo(d);\n  const bg = $(\"gSheet\");\n  bg.querySelectorAll(\".og\")"],
  ['  if ($("contaLigar")) $("contaLigar").onclick', '  modConta();\n  if ($("contaLigar")) $("contaLigar").onclick'],
  ['    <p class="rk-nota">Sem cadastro:', '    <p class="rk-nota">${MOD_REGRA}</p>\n    <p class="rk-nota">Sem cadastro:'],
]);
// Entrar com Apple e Google (30/12/2026): as telas em loja/login-telas.js, o pedido ao iPhone em LoginPlugin.swift. O ID do Google é o do app iOS no
// Firebase (termina em .apps.googleusercontent.com; não é segredo) e mora em loja/login.json; vazio = o botão do Google não aparece.
const LOGIN = JSON.parse(readFileSync(join(RAIZ, "loja/login.json"), "utf8"));
if (LOGIN.googleClientId && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(LOGIN.googleClientId)) throw new Error("loja/login.json: o ID do Google não parece certo");
if (!LOGIN.googleClientId) console.warn("aviso: sem o ID do Google em loja/login.json; o botão do Google não vai aparecer");
writeFileSync(join(SAIDA, "comum/login-telas.js"), readFileSync(join(RAIZ, "loja/login-telas.js"), "utf8").replace('const LOGIN_GOOGLE = "";', `const LOGIN_GOOGLE = ${JSON.stringify(LOGIN.googleClientId)};`));
troca("index.html", [
  ['<script src="comum/moderacao-telas.js"></script>', '<script src="comum/moderacao-telas.js"></script>\n<script src="comum/login-telas.js"></script>'],
  ['Sem conta ainda<small>Entre no Ranking para salvar seu progresso na nuvem e jogar com amigos.</small></div>', '${LOGIN_TX}</div>${loginBotoes(e)}'],
  ['<button class="set-btn" id="contaRk">${I_TROFEU}<span class="tx">Abrir o Ranking</span></button>', ""],
  ['    $("contaRk").onclick = () => irPara("#ranking");\n', "    loginLiga(e);\n"],
  ['<span class="tx">Já tenho conta com e-mail</span>', '<span class="tx">Entrar com e-mail e senha</span>'],
  ['${e.email ? escHTML(e.email) : "Conta deste aparelho"}', "${loginQuem(e)}"],
  ['    ${e.grupos.length ? `<div class="set-info" id="contaHist">', '    ${loginBotoes(e)}${e.grupos.length ? `<div class="set-info" id="contaHist">'],
  ['Ligar e-mail e senha<small>Para usar a mesma conta em outro aparelho</small>', "Criar conta com e-mail e senha"],
  ['"Entrar numa conta que já tenho" : "Sair da conta"', '"Entrar com e-mail e senha" : "Sair da conta"'],
  ['  modConta();\n', "  modConta();\n  loginLiga(e);\n"],
  ['e.anonimo ? contaForm("entrar") : n.sair().then(renderConta);', 'e.anonimo ? contaForm("entrar") : loginSair();'],
  ['Object.assign(state, novo); render(); }\n      renderConta(true);', 'Object.assign(state, novo); render(); return loginChegou("juntou"); }\n      renderConta(true);'],
  // excluir: quem entrou com Apple ou Google confirma por lá, em vez da senha
  ['${e.anonimo ? "" : `<input class="x-in" id="excSenha"', '${e.anonimo || loginProva(e) ? "" : `<input class="x-in" id="excSenha"'],
  ["if (!e.anonimo && !senha) {", "if (!e.anonimo && !loginProva(e) && !senha) {"],
  ["await window.nuvem.excluirConta(senha);", "await window.nuvem.excluirConta(loginProva(e) ? await loginPede(loginProva(e)) : senha);"],
  ['err.textContent = /password|credential/.test(c)', 'err.textContent = x.code === "cancelado" ? "" : loginProva(e) && loginErro(x) ? loginErro(x) : /password|credential/.test(c)'],
  ["Para usar em outro celular, ligue um e-mail e senha em Ajustes → Conta na nuvem.</p>", 'Para levar tudo para outro iPhone, entre com a sua conta em Ajustes.</p>\n    <button class="rk-link" id="lgJa">Já tenho conta</button>'],
  ['  $("rkTenho").onclick = () =>', '  $("lgJa").onclick = loginAbre;\n  $("rkTenho").onclick = () =>'],
]);
troca("nuvem.js", [
  [/https:\/\/www\.gstatic\.com\/firebasejs\/[\d.]+\/firebase-(app|auth|firestore)\.js/g, "./comum/firebase.js", 3],
  ["import { getAuth, ", "import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, "],
  ["getAuth(app)", "initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })"],
]);

// ---------- o que muda por ser app ----------
// Vibração: a do sistema (plugin Haptics), ao encostar o dedo e no meio do arrasto, nunca ao soltar (loja/vibracao.js); sai o interruptor escondido por cima dos botões.
troca("comum/tema.js", [
  ["if (navigator.vibrate) { try { navigator.vibrate(forte ? [14, 40, 14] : 8); } catch (e) {} }",
   'try { window.Capacitor.nativePromise("Haptics", "impact", { style: forte ? "MEDIUM" : "LIGHT" }).catch(function () {}); } catch (e) {}'],
  ["var haptico = function (forte) {\n", "var dedos = new Set();   // dedos na tela agora\n    var haptico = function (forte) {\n      if (!dedos.size) return;\n"],
  [/    \/\/ Android: teclas e fim de cada toque[^]*?addEventListener\("touchend", naTecla, true\);\n/, () => readFileSync(join(RAIZ, "loja/vibracao.js"), "utf8")],
  ["    if (IOS) {\n", "    if (false) {\n"],
]);
// Compartilhar: sem o endereço da web, que vai fechar. Quando o app tiver link na App Store, ele entra aqui.
for (const j of JOGOS) {
  const p = join(SAIDA, j, "index.html"), t = readFileSync(p, "utf8");
  writeFileSync(p, t.replace(/\\nhttps:\/\/a-hanauer\.github\.io\/puzzle-tracker\/[\w/-]*/g, "").replace(/ *lines\.push\('https:\/\/a-hanauer\.github\.io[^\n]*\n/, ""));
}
troca("index.html", [["\\nhttps://a-hanauer.github.io/puzzle-tracker/`", "`"]]);

// Nome e ícone do app (30/12/2026): o nome mora só em loja/nome.json (com as formas "do …" e "ao …"); trocou lá, `npm run sync` leva para as telas,
// o nome embaixo do ícone e o projeto. As chaves salvas e o código de backup não dependem do nome; o id do app é fixo (com.ahanauer.cachola).
const NOME = JSON.parse(readFileSync(join(RAIZ, "loja/nome.json"), "utf8"));
for (const arq of ["index.html", "comum/proximo.js", ...JOGOS.map(j => j + "/index.html")]) {
  const p = join(SAIDA, arq), t = readFileSync(p, "utf8");
  if (!t.includes("Jogos do Dia")) throw new Error(`${arq}: não achei o nome do app`);
  writeFileSync(p, t.replace(/\baos Jogos do Dia/g, NOME.ao).replace(/\bdos Jogos do Dia/g, NOME.do).replace(/Jogos do Dia/g, NOME.nome));
}
troca("index.html", [["`recibo-jogos-do-dia-", "`recibo-" + NOME.arquivo + "-"], ["`jogos-do-dia-backup-", "`" + NOME.arquivo + "-backup-", 2]]);
// Ajustes → Sobre: contato e política de privacidade (loja/sobre-telas.js)
if (!/^[\w.-]+@[\w.-]+\.\w+$/.test(NOME.contato || "")) throw new Error("loja/nome.json: falta o e-mail de contato");
{
  const t = readFileSync(join(RAIZ, "loja/sobre-telas.js"), "utf8");
  if (!t.includes('const CONTATO = "";') || !t.includes("O Jogos do Dia")) throw new Error("sobre-telas.js: não achei o contato ou o nome");
  writeFileSync(join(SAIDA, "comum/sobre-telas.js"), t.replace('const CONTATO = "";', `const CONTATO = ${JSON.stringify(NOME.contato)};`).replace(/Jogos do Dia/g, NOME.nome));
}
troca("index.html", [['<script src="comum/login-telas.js"></script>', '<script src="comum/login-telas.js"></script>\n<script src="comum/sobre-telas.js"></script>']]);
for (const [arq, de, para] of [
  ["capacitor.config.json", /("appName": ")[^"]*/, NOME.nome],
  ["ios/App/App/Info.plist", /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*/, NOME.nome],
]) {
  const p = join(APP, arq), t = readFileSync(p, "utf8");
  if (!de.test(t)) throw new Error(`${arq}: não achei onde fica o nome`);
  writeFileSync(p, t.replace(de, (_, a) => a + para));
}
for (const n of ["claro", "escuro"]) cpSync(join(RAIZ, `loja/icones/painel-${n}.png`), join(SAIDA, `icone-${n}.png`));
troca("index.html", [
  [/<link rel="icon" id="favicon"[^>]*>\n<link rel="apple-touch-icon"[^>]*>\n/, ""],
  ['<img src="icon-192.png?v=23" alt="">', '<img src="icone-claro.png" data-escuro="icone-escuro.png" alt="">'],
  // o ícone na tela de início acompanha o Modo minimalista (CapacitorView.swift, IconePlugin)
  ["</body>", '<script>try { window.Capacitor.nativePromise("Icone", "usar", { minimal: document.documentElement.hasAttribute("data-minimal") }).catch(function () {}); } catch (e) {}</script>\n</body>'],
]);

// Barra de abas do iOS (30/12/2026): só no modo normal; os ícones são os mesmos da barra da página, tirados daqui para o projeto como SVG.
cpSync(join(RAIZ, "loja/abas-nativas.js"), join(SAIDA, "comum/abas-nativas.js"));
cpSync(join(RAIZ, "loja/cor-fundo.js"), join(SAIDA, "comum/cor-fundo.js"));
for (const arq of ["index.html", ...JOGOS.map(j => j + "/index.html")])
  troca(arq, [["</body>", `<script src="${arq === "index.html" ? "" : "../"}comum/cor-fundo.js"></script>\n</body>`]]);
// a barra da página já nasce escondida: no fim do <body> seria tarde, e as duas apareceriam juntas ao voltar de um jogo
troca("index.html", [
  ["</head>", `<style>html.abas-nativas #tabbar { visibility: hidden !important; pointer-events: none !important; }</style>
<script>if (window.Capacitor && Capacitor.nativePromise && !document.documentElement.hasAttribute("data-minimal")) document.documentElement.classList.add("abas-nativas");</script>
<style>html.sem-margem body { visibility: hidden; }</style>
<script>/* na abertura a frio o app desenha a página antes de saber a altura do relógio: só mostra com a margem de cima certa (no máximo 0,6 s) */
if (window.Capacitor && Capacitor.nativePromise) (function (r) {
  var p = document.createElement("div"), t0 = Date.now();
  p.style.cssText = "position:fixed;visibility:hidden;height:env(safe-area-inset-top,0px)";
  r.appendChild(p); r.classList.add("sem-margem");
  function ve() {
    if (!r.classList.contains("sem-margem")) return;
    if (p.offsetHeight > 0 || Date.now() - t0 > 600) { r.classList.remove("sem-margem"); p.remove(); }
  }
  (function quadro() { ve(); if (r.classList.contains("sem-margem")) requestAnimationFrame(quadro); })();
  setTimeout(ve, 650);
})(document.documentElement);</script>\n</head>`],
  ["</body>", '<script src="comum/abas-nativas.js"></script>\n</body>'],
]);
{
  const painel = readFileSync(join(RAIZ, "index.html"), "utf8");
  for (const aba of ["jogos", "ranking", "estatisticas", "configuracoes"]) {
    const traco = painel.match(new RegExp(`data-aba="${aba}"[^>]*>(<svg[\\s\\S]*?</svg>)`))?.[1], nome = `aba-${aba}`;
    if (!traco) throw new Error(`barra de abas: não achei o ícone de "${aba}"`);
    const d = join(APP, "ios/App/App/Assets.xcassets", nome + ".imageset");
    mkdirSync(d, { recursive: true });
    writeFileSync(join(d, nome + ".svg"), traco.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" ').replace(' aria-hidden="true"', "").replace(/currentColor/g, "#000") + "\n");
    writeFileSync(join(d, "Contents.json"), JSON.stringify({ images: [{ filename: nome + ".svg", idiom: "universal" }], info: { author: "xcode", version: 1 },
      properties: { "preserves-vector-representation": true, "template-rendering-intent": "template" } }, null, 2) + "\n");
  }
}

// conferência: nenhum endereço nem nome de jogo de fora no que a pessoa vê (comentários do código não contam)
const semComentario = t => t.replace(/<!--[\s\S]*?-->/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[\s;,{}])\/\/.*$/gm, "$1");
const NOMES = /term\.ooo|spotle|betweenle|word500|foximax|linkedin|wordle/i;
let bytes = 0;
(function anda(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f), s = statSync(p);
    if (s.isDirectory()) { anda(p); continue; }
    bytes += s.size;
    if (!/\.(html|js|mjs|css)$/.test(f) || f === "firebase.js") continue;   // firebase.js é biblioteca, não texto do app
    const m = semComentario(readFileSync(p, "utf8")).match(NOMES);
    if (/Mondrian|MONDRIAN/.test(semComentario(readFileSync(p, "utf8")))) throw new Error(`${relative(SAIDA, p)}: ainda cita Mondrian`);
    if (/Jogos do Dia/.test(semComentario(readFileSync(p, "utf8")))) throw new Error(`${relative(SAIDA, p)}: ainda usa o nome antigo`);
    if (/fonts\.googleapis|gstatic\.com|a-hanauer\.github\.io/.test(semComentario(readFileSync(p, "utf8")))) throw new Error(`${relative(SAIDA, p)}: ainda usa um endereço da internet`);
    if (m) throw new Error(`${relative(SAIDA, p)}: ainda cita "${m[0]}"`);
  }
})(SAIDA);
console.log(`dist-loja pronta: ${JOGOS.length} jogos, ${(bytes / 1048576).toFixed(1)} MB`);
