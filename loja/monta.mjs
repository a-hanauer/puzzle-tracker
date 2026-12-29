// Monta a versão da App Store em dist-loja/ (não vai para o git). Uso: node loja/monta.mjs
// A versão da web não muda: tudo o que é diferente na loja está aqui, em trocas sobre uma cópia dos arquivos.
// Diferenças (29/12/2026, escolha do dono): só os jogos da casa; sem adicionar jogo pelo link; sem nomes de jogos de terceiros.
// O que a pessoa já tem salvo (jogos adicionados, histórico dos de fora) continua guardado: só não aparece.
// Cada troca confere que achou o trecho; se o código mudou, para com erro em vez de sair incompleta.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), ".."), SAIDA = join(RAIZ, "dist-loja");
const JOGOS = ["5pila", "almanaque", "brigadeiro", "cofre", "cordel", "cortado", "cruzadinha", "eclipse", "geranio", "mondrian", "novelo", "sanduba"];
const FORA = ["termo", "spotle", "betweenle", "word500", "foximax", "linkedin"];
// ferramentas de geração não vão para o app
const NAO = [/gerador.*\.mjs$/, /\.py$/, /\/temas.*\.mjs$/, /comum\/(acervo|banco|selecao)\.mjs$/, /almanaque\/banco\//, /\.cache/,
  /geranio\/(comuns\.mjs|base\.json|uso\.json|verbetes\.json|bloqueadas\.txt|nomes-proprios\.txt|vocabulos-.*\.txt)$/, /cordel\/(alternativas|respostas)\.json$/];

rmSync(SAIDA, { recursive: true, force: true });
mkdirSync(SAIDA);
const copia = p => cpSync(join(RAIZ, p), join(SAIDA, p), { recursive: true, filter: f => !NAO.some(r => r.test(relative(RAIZ, f))) });
["index.html", "nuvem.js", "comum", ...JOGOS, ...readdirSync(RAIZ).filter(f => f.endsWith(".png"))].forEach(copia);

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

// conferência: nenhum endereço nem nome de jogo de fora no que a pessoa vê (comentários do código não contam)
const semComentario = t => t.replace(/<!--[\s\S]*?-->/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[\s;,{}])\/\/.*$/gm, "$1");
const NOMES = /term\.ooo|spotle|betweenle|word500|foximax|linkedin|wordle/i;
let bytes = 0;
(function anda(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f), s = statSync(p);
    if (s.isDirectory()) { anda(p); continue; }
    bytes += s.size;
    if (!/\.(html|js|mjs|css)$/.test(f)) continue;
    const m = semComentario(readFileSync(p, "utf8")).match(NOMES);
    if (/Mondrian|MONDRIAN/.test(semComentario(readFileSync(p, "utf8")))) throw new Error(`${relative(SAIDA, p)}: ainda cita Mondrian`);
    if (m) throw new Error(`${relative(SAIDA, p)}: ainda cita "${m[0]}"`);
  }
})(SAIDA);
console.log(`dist-loja pronta: ${JOGOS.length} jogos, ${(bytes / 1048576).toFixed(1)} MB`);
