// Almanaque — gera desafios.json a partir de pistas.json.  Uso: node almanaque/gerador.mjs [dias]
// O ano do dia segue o nível (segunda = 1 … domingo = 7): de segunda a quinta só anos com bastante coisa conhecida
// (de 1950 a 1880 em diante, descendo na semana); sexta de 1800 em diante; sábado e domingo podem cair antes de 1800
// (só os anos do banco, que são escolhidos a dedo). Anos novos primeiro; quando acabam, um ano pode voltar depois de
// VOLTA dias (escolha do dono, 20/12/2026), só com pistas que ainda não saíram nele — inclusive a última, que passa a ser
// a mais conhecida das que sobraram.
// Pistas por nível: 6 6 6 5 5 4 4, um chute por pista (a última pista abre o último chute). Ver escolhe(), igual na página (jogo livre).
// Dias já publicados (PUBLICADOS) não mudam; os seguintes são refeitos a cada execução.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const EPOCA = [2026, 11, 14];                       // desafio #1 = segunda, 14/12/2026
const PISTAS = [6, 6, 6, 5, 5, 4, 4];
const DESDE = [1950, 1930, 1900, 1880, 1800, 1500, 1500];
const VOLTA = +(process.env.VOLTA || 240);                                   // um ano só volta depois de ~8 meses, com pistas que ainda não saíram
const PUBLICADOS = 7;                                // dias que já foram ao ar e não mudam (#7 = 20/12/2026)

const banco = JSON.parse(fs.readFileSync(path.join(AQUI, "pistas.json"), "utf8"));
delete banco._;
const anos = Object.keys(banco).map(Number).sort((a, b) => a - b);

const arq = path.join(AQUI, "desafios.json");
const velho = fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq, "utf8")) : { dias: [] };
const total = +(process.argv[2] || 760);

// sorteio com semente fixa (mesmo resultado a cada execução)
let semente = 20261214;
const rnd = () => ((semente = (semente * 1103515245 + 12345) % 2147483648) / 2147483648);

function nivel(n) {   // n = 1 é a data da época
  const d = new Date(EPOCA[0], EPOCA[1], EPOCA[2] + n - 1);
  return ((d.getDay() + 6) % 7) + 1;                // segunda 1 … domingo 7
}
// Escolhe n pistas de um ano (lista da mais difícil para a mais conhecida). A última é sempre a mais conhecida do ano.
// As outras saem de posições-alvo: nos níveis 1–3, as mais fáceis; no 4–5, espalhadas a partir da 2ª; no 6–7, a partir da 1ª.
// Variedade: no máximo 2 pistas da mesma categoria (perto do alvo, a mais próxima que não estoura) e, se der, sem duas seguidas iguais.
function escolhe(lista, n, l) {
  const k = lista.length, cat = i => lista[i][0], fim = k - 1, m = n - 1;
  const ini = l <= 3 ? Math.max(0, fim - m) : l <= 5 ? Math.min(1, fim - m) : 0;
  const alvo = Array.from({ length: m }, (_, i) => m === 1 ? fim - 1 : Math.round(ini + i * (fim - 1 - ini) / (m - 1)));
  const usado = new Set([fim]), conta = { [cat(fim)]: 1 };
  for (const a of alvo) {
    let melhor = -1;
    for (const teto of [2, 3, 99]) {
      for (let d = 0; d < fim && melhor < 0; d++)
        for (const i of [a - d, a + d]) if (i >= 0 && i < fim && !usado.has(i) && (conta[cat(i)] || 0) < teto) { melhor = i; break; }
      if (melhor >= 0) break;
    }
    usado.add(melhor); conta[cat(melhor)] = (conta[cat(melhor)] || 0) + 1;
  }
  const idx = [...usado].sort((a, b) => a - b);
  // duas seguidas da mesma categoria: faz a troca mais curta (fora a última pista) que diminua os pares, até não dar mais
  const ruim = v => v.reduce((s, x, i) => s + (i && cat(x) === cat(v[i - 1]) ? 1 : 0), 0);
  for (let volta = 0; volta < 10 && ruim(idx); volta++) {
    let melhor = null;
    for (let a = 0; a < idx.length - 1; a++) for (let b = a + 1; b < idx.length - 1; b++) {
      const v = idx.slice(); [v[a], v[b]] = [v[b], v[a]];
      if (ruim(v) < ruim(idx) && (!melhor || b - a < melhor[1] - melhor[0])) melhor = [a, b];
    }
    if (!melhor) break;
    [idx[melhor[0]], idx[melhor[1]]] = [idx[melhor[1]], idx[melhor[0]]];
  }
  return { pistas: idx.map(i => lista[i].slice(0, 2)), extras: lista.filter((_, i) => !usado.has(i)).map(p => p.slice(0, 2)) };
}

const dias = velho.dias.slice(0, Math.min(PUBLICADOS, total)).map(d => ({ n: d.n, l: d.l, ano: d.ano, pistas: d.pistas }));
const saiu = {}, ultimo = {};                        // por ano: textos já usados como pista; último dia em que saiu
const marca = d => { (saiu[d.ano] ??= new Set()); d.pistas.forEach(p => saiu[d.ano].add(p[1])); ultimo[d.ano] = d.n; };
dias.forEach(marca);
const sobra = a => banco[a].filter(p => !saiu[a]?.has(p[1]));
let voltas = 0;
for (let n = dias.length + 1; n <= total; n++) {
  const l = nivel(n), N = PISTAS[l - 1];
  const ontem = dias.at(-1)?.ano;
  const pode = a => a >= DESDE[l - 1] && (l >= 6 || a >= 1800) && sobra(a).length >= N;
  let cand = anos.filter(a => pode(a) && !(a in ultimo));
  if (!cand.length) {                                // acabaram os anos novos desta faixa: volta o que saiu há mais tempo
    const velhos = anos.filter(a => pode(a) && n - ultimo[a] >= VOLTA).sort((a, b) => ultimo[a] - ultimo[b]);
    cand = velhos.slice(0, 12);
    if (cand.length) voltas++;
  }
  // nada de dois dias seguidos na mesma década
  const fora = cand.filter(a => !ontem || Math.floor(a / 10) !== Math.floor(ontem / 10));
  if (fora.length) cand = fora;
  // cada nível prefere os anos que os níveis mais fáceis não podem usar (guarda os recentes para segunda e terça);
  // o fim de semana fica com os anteriores a 1880 quando houver
  const teto = l >= 6 ? 1880 : l === 5 ? 1880 : DESDE[l - 2];
  if (l > 1) { const so = cand.filter(a => a < teto); if (so.length) cand = so; }
  if (!cand.length) {                                // o banco acabou: grava até aqui e avisa (é hora de pôr anos e pistas)
    const d = new Date(EPOCA[0], EPOCA[1], EPOCA[2] + n - 1);
    console.log(`AVISO: o banco acaba no #${n - 1}; o #${n} (${d.toLocaleDateString("pt-BR")}, nível ${l}) não tem ano com ${N} pistas novas`);
    break;
  }
  const ano = cand[Math.floor(rnd() * cand.length)];
  const d = { n, l, ano, pistas: escolhe(sobra(ano), N, l).pistas };
  dias.push(d); marca(d);
}

fs.writeFileSync(arq, JSON.stringify({ epoca: EPOCA, dias }, null, 0).replace(/\},\{/g, "},\n{") + "\n");
const porNivel = {};
for (const d of dias) (porNivel[d.l] ??= []).push(d.ano);
console.log(`${dias.length} dias, ${voltas} com ano repetido`);
for (const l of Object.keys(porNivel)) console.log(`nível ${l}: ${porNivel[l].join(" ")}`);
