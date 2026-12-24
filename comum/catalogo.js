/* =========================================================================
   Catálogo comum do Jogos do Dia — usado pelo painel e pelos jogos da casa.
   Carregado como script comum (não módulo): as constantes abaixo ficam
   visíveis para os outros scripts da página.
   ========================================================================= */

// raiz do site (a pasta do painel), para resolver os endereços relativos
const CATALOGO_RAIZ = new URL("../", document.currentScript.src).href;

/* ============================================================
   LISTA DE JOGOS — para adicionar um jogo, copie uma linha.
   url:   endereço completo, ou o nome da pasta para jogos dentro deste repositório (ex.: "sanduba/")
   id:    identificador único (não mude depois, é usado no progresso)
   emoji: usado enquanto o ícone carrega ou se o site não tiver ícone
   icon:  (opcional) URL de um ícone específico, ignora a busca automática
   app:   (opcional) true = link que abre o app do celular
   iconFull: (opcional) true = o ícone ocupa o quadrado inteiro (para ícones com fundo próprio)
   cor:   (jogos da casa) cor do cartão no painel — [fundo claro, texto claro, fundo escuro, texto escuro];
          a mesma de index.html, usada no botão "Próximo" dos jogos
   ============================================================ */
const BASE_GAMES = [
  { id: "termo",      name: "Termo",      emoji: "🟩", desc: "Wordle em português",           url: "https://term.ooo/" },
  { id: "spotle",     name: "Spotle",     emoji: "🎵", desc: "Adivinhe o artista",            url: "https://spotle.io/" },
  { id: "betweenle",  name: "Betweenle",  emoji: "↕️", desc: "A palavra está entre…",         url: "https://betweenle.com/" },
  { id: "sanduba",    name: "Sanduba",      emoji: "🥪", desc: "Betweenle em português",        url: "sanduba/", icon: "sanduba/icon-claro.png?v=21", iconDark: "sanduba/icon-escuro.png?v=21", iconFull: true, cor: ["#f1e7c6", "#3b3316", "#3c3520", "#f4f2eb"] },
  { id: "word500",    name: "Word500",    emoji: "🔢", desc: "Dedução por contagem",          url: "https://word500.com/game?mode=daily" },
  { id: "quinhentos", name: "5PILA",      emoji: "💵", desc: "Word500 em português",          url: "5pila/", icon: "5pila/icon-claro.png?v=21", iconDark: "5pila/icon-escuro.png?v=21", iconFull: true, cor: ["#c6f1da", "#163b28", "#203c2d", "#ebf4ef"] },
  { id: "foximax",    name: "Foximax",    emoji: "🦊", desc: "foximax.com",                   url: "https://foximax.com/" },
  { id: "linkedin",   name: "LinkedIn",   emoji: "💼", desc: "Queens, Tango, Zip, Pinpoint…", url: "https://www.linkedin.com/games/", app: true },
  { id: "eclipse",    name: "Eclipse",    emoji: "🌗", desc: "Um sol e uma lua em cada linha", url: "eclipse/", icon: "eclipse/icon-claro.png?v=21", iconDark: "eclipse/icon-escuro.png?v=21", iconFull: true, cor: ["#c6ccf1", "#161b3b", "#20243c", "#ebecf4"] },
  { id: "novelo",     name: "Novelo",     emoji: "🧶", desc: "Um fio por todas as casas",     url: "novelo/", icon: "novelo/icon.png?v=21", iconDark: "novelo/icon-escuro.png?v=21", iconFull: true, cor: ["#f1c6c9", "#3b1619", "#3c2022", "#f4ebec"] },
  { id: "retalhos",   name: "Mondrian",   emoji: "🟥", desc: "Uma tela em retângulos",        url: "mondrian/", icon: "mondrian/icon.png?v=22", iconDark: "mondrian/icon-escuro.png?v=22", iconFull: true, cor: ["#e3dfd4", "#2b2820", "#34322e", "#f1efe9"] },
  { id: "cordel",     name: "Cordel",     emoji: "🧵", desc: "Palavras escondidas na grade",  url: "cordel/", icon: "cordel/icon.png?v=22", iconDark: "cordel/icon-escuro.png?v=22", iconFull: true, cor: ["#dcd9d2", "#141210", "#2b2a28", "#f1e7d6"] },
  { id: "girassol",   name: "Gerânio",    emoji: "🌺", desc: "Palavras com as letras da flor", url: "geranio/", icon: "geranio/icon.png?v=4", iconDark: "geranio/icon-escuro.png?v=4", iconFull: true, cor: ["#f7cdc6", "#4a1410", "#3c2220", "#f7ebe9"] },
  { id: "almanaque",  name: "Almanaque",  emoji: "📜", desc: "Em que ano foi?",              url: "almanaque/", icon: "almanaque/icon.png?v=2", iconDark: "almanaque/icon-escuro.png?v=2", iconFull: true, cor: ["#f1e8d3", "#3a1410", "#2e2620", "#f6efe0"] },
  { id: "brigadeiro", name: "Brigadeiro", emoji: "🍫", desc: "Incline até as forminhas",      url: "brigadeiro/", icon: "brigadeiro/icon.png?v=1", iconDark: "brigadeiro/icon-escuro.png?v=1", iconFull: true, cor: ["#f6d3de", "#4a2030", "#3a2228", "#f7e6ec"] },
  { id: "cruzadinha", name: "Ponto Cruz", emoji: "🪡", desc: "Sudoku de dados bordados",      url: "cruzadinha/", icon: "cruzadinha/icon.png?v=24", iconDark: "cruzadinha/icon-escuro.png?v=24", iconFull: true, cor: ["#dfe9b8", "#2f3a12", "#2f3620", "#f1f4e6"] },
  { id: "pingado",    name: "Cortado",    emoji: "☕", desc: "Café e leite em equilíbrio",    url: "cortado/", icon: "cortado/icon.png?v=21", iconDark: "cortado/icon-escuro.png?v=21", iconFull: true, cor: ["#e9c3aa", "#3b2516", "#3c2b20", "#f4efeb"] },
  { id: "engrenagem", name: "Cofre", emoji: "🔐", desc: "Gire os discos: um número de cada em cada raio", url: "cofre/", icon: "cofre/icon.png?v=3", iconDark: "cofre/icon-escuro.png?v=3", iconFull: true, cor: ["#d9dde2", "#1b1f24", "#25292e", "#eef1f4"] },
];

/* ============================================================ */

/* ---------- Progresso dos jogos deste repositório ----------
   Mondrian (id "retalhos", o nome antigo), Sanduba (id "sanduba") e 5PILA (id "quinhentos", o nome antigo) rodam no mesmo endereço do painel, então o painel
   consegue ler a partida do dia que eles salvam no navegador.
   Cada função devolve null (não começou) ou { tries, max, finished, won }. */
function readJSON(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }

const LOCAL_PROGRESS = {
  sanduba() {
    const d = new Date();                    // o Misto usa a data sem zeros: 2026-9-27
    const p = readJSON(`sanduba-daily-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
    if (!p || !Array.isArray(p.guesses) || !p.guesses.length) return null;
    const max = p.max || 14, tries = p.guesses.length;          // antes do nível pela semana eram sempre 14
    const won = p.guesses.some(g => g.word === p.secret);
    return { tries, max, won, finished: won || tries >= max, dica: !!p.dica };
  },
  quinhentos() {
    const p = readJSON("quinhentao:game:padrao");
    // mesmo cálculo do jogo: dias desde 1º/jan/2024, contando a partir de 1
    const today0 = new Date(); today0.setHours(0, 0, 0, 0);
    const dayNum = Math.floor((today0 - new Date(2024, 0, 1)) / 86400000) + 1;
    if (!p || p.dayNum !== dayNum || !Array.isArray(p.guesses) || !p.guesses.length) return null;
    return { tries: p.guesses.length, max: p.max || 8, won: !!p.won, finished: !!p.finished, dica: !!p.dica };
  },
  eclipse() {
    // desafio #1 = 27/09/2026 (mesma conta do jogo)
    const today0 = new Date(); today0.setHours(0, 0, 0, 0);
    const dayNum = Math.round((today0 - new Date(2026, 8, 27)) / 86400000) + 1;
    const p = readJSON(`eclipse:dia:${dayNum}`);
    if (!p || typeof p.cells !== "string") return null;
    const placed = (p.cells.match(/[SM]/g) || []).length;
    if (!p.done && !p.started) return null;             // aberto, mas nenhuma jogada ainda
    const max = 2 * Math.round(Math.sqrt(p.cells.length));   // o tabuleiro vai de 8×8 a 10×10
    return { tries: placed, max, won: !!p.done, finished: !!p.done, time: p.done ? p.time : null, dica: !!p.dica };
  },
  // Novelo, Retalhos e Pingado: desafio #1 = 28/09/2026; prog = [feito, total]
  novelo() { return progressoPorTempo("novelo"); },
  retalhos() { return progressoPorTempo("retalhos"); },
  pingado() { return progressoPorTempo("pingado"); },
  // Engrenagem: desafio #1 = 27/11/2026; prog = [raios fechados, total]
  engrenagem() { return progressoPorTempo("engrenagem", [2026, 10, 27]); },
  // Cordel: desafio #1 = 04/10/2026; prog = [palavras achadas, total]
  cordel() { return progressoPorTempo("cordel", [2026, 9, 4]); },
  // Ponto Cruz (pasta e id "cruzadinha", o nome antigo): desafio #1 = 10/10/2026; prog = [casas preenchidas, total]
  cruzadinha() { return progressoPorTempo("cruzadinha", [2026, 9, 10]); },
  // Gerânio (pasta e id "girassol", o nome antigo): desafio #1 = 04/11/2026; sem tempo — o resultado são os pontos. Feito = achou todas as palavras do dia
  // (desde 28/11/2026; antes bastava chegar a Gerânio, a meta de pontos)
  girassol() {
    const today0 = new Date(); today0.setHours(0, 0, 0, 0);
    const p = readJSON(`girassol:dia:${Math.round((today0 - new Date(2026, 10, 4)) / 86400000) + 1}`);
    if (!p || (!p.done && !p.started)) return null;
    return { tries: p.pts || 0, max: p.meta || 1, won: !!p.done, finished: !!p.done, time: null, dica: !!p.dica, pts: p.pts || 0, pleno: !!p.pleno,
      nAch: p.nAch || 0, nTot: p.nTot || 0,
      pct: p.nTot ? Math.round(100 * (p.nAch || 0) / p.nTot) : null };
  },
  // Brigadeiro (entrou no lugar da Panelinha): desafio #1 = 17/10/2026; prog = [doces nas forminhas, total]
  // o resultado é o número de inclinações (sem tempo): inc e min aparecem na pílula do painel
  // Almanaque: desafio #1 = 14/12/2026; o resultado são os chutes (como o Sanduba: pode perder)
  almanaque() {
    const today0 = new Date(); today0.setHours(0, 0, 0, 0);
    const p = readJSON(`almanaque:dia:${Math.round((today0 - new Date(2026, 11, 14)) / 86400000) + 1}`);
    if (!p || (!p.done && !p.started)) return null;
    // terminado: tries = a nota (chutes até acertar; sem acertar, chutes + distância), sem denominador
    return p.done ? { tries: p.nota ?? p.tries, nota: p.nota ?? p.tries, max: 0, won: !!p.won, finished: true, dica: !!p.dica }
      : { tries: p.tries || 0, max: p.max || 7, won: false, finished: false, dica: !!p.dica };
  },
  brigadeiro() {
    const r = progressoPorTempo("brigadeiro", [2026, 9, 17]);
    if (!r || !r.finished) return r;
    const today0 = new Date(); today0.setHours(0, 0, 0, 0);
    const p = readJSON(`brigadeiro:dia:${Math.round((today0 - new Date(2026, 9, 17)) / 86400000) + 1}`) || {};
    return { ...r, time: null, inc: p.inc, min: p.min ?? p.inc };
  },
};
function progressoPorTempo(jogo, ep = [2026, 8, 28]) {
  const today0 = new Date(); today0.setHours(0, 0, 0, 0);
  const dayNum = Math.round((today0 - new Date(ep[0], ep[1], ep[2])) / 86400000) + 1;
  const p = readJSON(`${jogo}:dia:${dayNum}`);
  if (!p || (!p.done && !p.started)) return null;
  const [tries, max] = Array.isArray(p.prog) ? p.prog : [0, 0];
  return { tries, max, won: !!p.done, finished: !!p.done, time: p.done ? p.time : null, dica: !!p.dica };
}

const fmtTime = s => { s = Math.round(s || 0); const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` : `${m}:${String(s % 60).padStart(2, "0")}`; };

function progressOf(g) {
  const fn = LOCAL_PROGRESS[g.id];
  if (!fn) return null;
  try { return fn(); } catch { return null; }
}

/* ---------- Ícones ----------
   Tenta, em ordem: ícone definido → favicon do próprio caminho do site
   → serviço de favicons do Google. Se nada servir, fica o emoji. */
function iconCandidates(g) {
  if (g.icon) {                                  // versão escura: veja marcaIconeEscuro
    const escuro = g.iconDark && window.jogosTema && jogosTema.escuro();
    return [new URL(escuro ? g.iconDark : g.icon, CATALOGO_RAIZ).href];
  }
  const u = new URL(g.url, CATALOGO_RAIZ);   // aceita endereços relativos (jogos dentro deste repositório)
  const base = u.origin + u.pathname.replace(/[^/]*$/, "");
  const list = [];
  // sites em github.io compartilham domínio: procura o ícone dentro da pasta do jogo
  if (u.origin === location.origin || u.hostname.endsWith("github.io")) {
    list.push(base + "favicon.svg", base + "favicon.png", base + "favicon.ico", base + "apple-touch-icon.png");
  } else {
    list.push(`https://www.google.com/s2/favicons?domain=${u.hostname}&sz=128`);
    list.push(u.origin + "/apple-touch-icon.png", u.origin + "/favicon.ico");
  }
  return list;
}

/* Ícone com versão para o tema escuro (iconDark): a imagem guarda as duas e o
   comum/tema.js troca conforme o tema, inclusive quando ele muda. */
function marcaIconeEscuro(g, img) {
  if (!g.iconDark) return;
  img.setAttribute("data-claro", new URL(g.icon, CATALOGO_RAIZ).href);
  img.setAttribute("data-escuro", new URL(g.iconDark, CATALOGO_RAIZ).href);
  const want = window.jogosTema && jogosTema.escuro() ? img.getAttribute("data-escuro") : img.getAttribute("data-claro");
  if (img.src !== want) img.src = want;          // só troca se precisar (trocar dispara outro onload)
}
