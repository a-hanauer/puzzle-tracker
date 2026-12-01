// Engrenagem — gerador dos desafios (node cofre/gerador.mjs [dias])
//
// Desde 27/11/2026 (v: 2): símbolos. A anéis, A símbolos, n raios; em cada raio da solução, um símbolo de cada (cada raio
// é uma permutação sorteada). O anel de dentro é fixo. O desafio só entra se tiver solução única e se sair só por dedução
// (motor.mjs) com o "conflito" — nunca chute. Nível = dia da semana (segunda = 1): mais anéis (3 → 5), mais raios (6 → 10)
// e mais rodadas de dedução (anéis que só se acham depois de outros). Tabela em NIVEL (refeita em 01/12/2026).
// O #1 (27/11/2026) saiu de manhã no modo de contas e foi refeito no mesmo dia, a pedido do dono.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contaSolucoes, certos, cadeia, valor } from "./motor.mjs";
import { mantidos } from "../comum/selecao.mjs";

const DIR = dirname(fileURLToPath(import.meta.url));
export const EPOCH = [2026, 10, 27];               // #1 = sexta, 27/11/2026
// nível: [anéis (= símbolos), raios]
// 01/12/2026 (pedido do dono: o nível 1 estava fácil demais): o antigo nível 3 (4 × 6) virou o 1. Valem a partir do #6 (02/12/2026);
// os já publicados não mudam. 3º campo: "porta única" — no começo, só um disco se acha olhando o eixo (nos outros, mais de
// uma posição cabe), o que pede varrer todos os discos antes de achar a entrada. Antes: 3×6, 3×8, 4×6, 4×8, 4×10, 5×8, 5×10.
const NIVEL = { 1: [4, 6], 2: [4, 8], 3: [4, 10], 4: [5, 8], 5: [5, 10], 6: [5, 10, 1], 7: [5, 12, 1] };

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// quantos discos se acham só com o eixo (o 1º passo da cadeia)
function portasIniciais(P) {
  const A = P.nums.length, n = P.n; let k = 0;
  for (let a = 1; a < A; a++) {
    let c = 0;
    for (let r = 0; r < n && c < 2; r++) { let bom = true; for (let j = 0; j < n && bom; j++) if (valor(P, a, r, j) === valor(P, 0, 0, j)) bom = false; if (bom) c++; }
    if (c === 1) k++;
  }
  return k;
}

export function candidato(l, rand) {
  const [A, n, unica] = NIVEL[l];
  for (let t = 0; t < 50000; t++) {
    const nums = [...Array(A)].map(() => []);
    for (let j = 0; j < n; j++) {
      const p = [...Array(A).keys()];
      for (let i = A - 1; i > 0; i--) { const k = Math.floor(rand() * (i + 1)); [p[i], p[k]] = [p[k], p[i]]; }
      p.forEach((s, a) => nums[a].push(s));
    }
    // todo anel usa todos os símbolos (nada de anel monótono)
    if (nums.some(a => new Set(a).size < A)) continue;
    const P = { n, nums };
    if (contaSolucoes(P) !== 1) continue;
    const c = cadeia(P);
    if (!c) continue;
    if (unica && portasIniciais(P) !== 1) continue;
    P.r = c.map(o => o.a).join("");   // ordem em que os anéis se acham
    // posição de partida: eixo parado, nenhum outro anel no lugar e poucos raios já certos
    let ini = null;
    for (let k = 0; k < 80 && !ini; k++) {
      const c = nums.map((_, a) => a === 0 ? 0 : 1 + Math.floor(rand() * (n - 1)));
      if (certos(P, c) <= Math.floor(n / 4)) ini = c;
    }
    if (!ini) continue;
    return { v: 2, l, n, nums: nums.map(a => a.join("")), ini, r: P.r };
  }
  throw new Error("não saiu desafio para o nível " + l);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const DIAS = +(process.argv[2] || 400), rand = rng(20261127 + 2);
  const nivelDe = k => (new Date(EPOCH[0], EPOCH[1], EPOCH[2] + k).getDay() + 6) % 7 + 1;
  // os da versão de contas (sem v: 2) não ficam: o #1 foi refeito
  // os da versão de contas (sem v: 2) não ficam: o #1 foi refeito. Desde 27/11 à tarde todos pedem a cadeia (o #1 já a tinha)
  const out = process.env.NOVO ? [] : mantidos(DIR, EPOCH).filter(p => p.v === 2);
  const vistos = new Set(out.map(p => p.nums.join("|")));
  for (let k = out.length; k < DIAS; k++) {
    let p; do { p = candidato(nivelDe(k), rand); } while (vistos.has(p.nums.join("|")));
    vistos.add(p.nums.join("|")); out.push(p);
  }
  const livre = [];
  for (let l = 1; l <= 7; l++) for (let i = 0; i < 40; i++) livre.push(candidato(l, rand));
  writeFileSync(join(DIR, "desafios.json"), JSON.stringify({ epoch: EPOCH, puzzles: out }));
  writeFileSync(join(DIR, "livre.json"), JSON.stringify({ puzzles: livre }));
  console.log(out.slice(0, 7).map((p, i) => `#${i + 1} nível ${p.l}: ${p.nums.length} anéis × ${p.n} raios · ordem ${p.r}`).join("\n"));
}
