// Almanaque — gera desafios.json a partir de pistas.json.  Uso: node almanaque/gerador.mjs [dias]
// O ano do dia segue o nível (segunda = 1 … domingo = 7): de segunda a quinta só anos com bastante coisa conhecida
// (de 1950 a 1880 em diante, descendo na semana); sexta de 1800 em diante; sábado e domingo podem cair antes de 1800
// (só os anos do banco, que são escolhidos a dedo). Um ano não volta antes de 60 dias.
// Pistas por nível: 6 6 6 5 5 4 4, um chute por pista (a última pista abre o último chute). As pistas vêm do banco em ordem (da mais difícil
// para a mais fácil): nos dias fáceis as mais fáceis; nos difíceis, espalhadas a partir das mais difíceis.
// Dias já publicados não mudam: o arquivo existente é mantido e só se acrescentam dias novos.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const EPOCA = [2026, 11, 14];                       // desafio #1 = segunda, 14/12/2026
const PISTAS = [6, 6, 6, 5, 5, 4, 4];
const DESDE = [1950, 1930, 1900, 1880, 1800, 1500, 1500];
const SEM_VOLTA = 60;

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
function escolhe(lista, N, l) {
  const k = lista.length;
  let idx;
  if (l <= 3) idx = Array.from({ length: N }, (_, i) => k - N + i);
  else {
    const ini = l <= 5 ? 1 : 0;
    idx = Array.from({ length: N }, (_, i) => Math.round(ini + i * (k - 1 - ini) / (N - 1)));
  }
  const usadas = new Set(idx);
  return {
    pistas: idx.map(i => lista[i].slice(0, 2)),
    extras: lista.filter((_, i) => !usadas.has(i)).map(p => p.slice(0, 2)),
  };
}

const dias = velho.dias.slice(0, total);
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
