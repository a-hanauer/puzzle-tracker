// Almanaque — gera desafios.json a partir de pistas.json.  Uso: node almanaque/gerador.mjs [dias]
// O ano do dia segue o nível (segunda = 1 … domingo = 7): de segunda a quinta só anos com bastante coisa conhecida
// (de 1950 a 1880 em diante, descendo na semana); sexta de 1800 em diante; sábado e domingo podem cair antes de 1800
// (só os anos do banco, que são escolhidos a dedo). Um ano não volta (com o banco de 136 anos, dá até o #130, 22/04/2027).
// Pistas por nível: 6 6 6 5 5 4 4, um chute por pista (a última pista abre o último chute). Ver escolhe(), igual na página (jogo livre).
// Dias já publicados (PUBLICADOS) não mudam; os seguintes são refeitos a cada execução.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const EPOCA = [2026, 11, 14];                       // desafio #1 = segunda, 14/12/2026
const PISTAS = [6, 6, 6, 5, 5, 4, 4];
const DESDE = [1950, 1930, 1900, 1880, 1800, 1500, 1500];
const SEM_VOLTA = Infinity;                       // um ano não volta (o banco dá ~130 dias assim; ver o fim de abril de 2027)
const PUBLICADOS = 1;                                // dias que já foram ao ar e não mudam (o banco foi refeito em 14/12/2026)

const banco = JSON.parse(fs.readFileSync(path.join(AQUI, "pistas.json"), "utf8"));
delete banco._;
const anos = Object.keys(banco).map(Number).sort((a, b) => a - b);

const arq = path.join(AQUI, "desafios.json");
const velho = fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq, "utf8")) : { dias: [] };
const total = +(process.argv[2] || 60);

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

const dias = velho.dias.slice(0, Math.min(PUBLICADOS, total));
for (let n = dias.length + 1; n <= total; n++) {
  const l = nivel(n), N = PISTAS[l - 1];
  const recentes = new Set(dias.slice(-SEM_VOLTA).map(d => d.ano));
  const ontem = dias.at(-1)?.ano;
  let cand = anos.filter(a => a >= DESDE[l - 1] && !recentes.has(a) && banco[a].length >= N && (l >= 6 || a >= 1800));
  // nada de dois dias seguidos na mesma década
  const fora = cand.filter(a => !ontem || Math.floor(a / 10) !== Math.floor(ontem / 10));
  if (fora.length) cand = fora;
  // fim de semana: dá preferência aos anos antigos (antes de 1900), que são poucos e mais difíceis
  if (l >= 6) { const velhos = cand.filter(a => a < 1900); if (velhos.length && rnd() < .6) cand = velhos; }
  if (!cand.length) throw new Error(`dia ${n}: sem ano disponível (nível ${l})`);
  const ano = cand[Math.floor(rnd() * cand.length)];
  dias.push({ n, l, ano, ...escolhe(banco[ano], N, l) });
}

fs.writeFileSync(arq, JSON.stringify({ epoca: EPOCA, dias }, null, 0).replace(/\},\{/g, "},\n{") + "\n");
const porNivel = {};
for (const d of dias) (porNivel[d.l] ??= []).push(d.ano);
console.log(`${dias.length} dias`);
for (const l of Object.keys(porNivel)) console.log(`nível ${l}: ${porNivel[l].join(" ")}`);
