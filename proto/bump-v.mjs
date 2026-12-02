// Sobe o cache-busting do Jogos do Dia.
//   node proto/bump-v.mjs                  -> sobe TODOS os ?v= de todos os HTML + o CACHE do sw.js
//   node proto/bump-v.mjs comum/tema.js    -> sobe só o ?v= de comum/tema.js (e o sw.js, sempre)
// Regra do projeto (CLAUDE.md): mudou algo em comum/, subir o ?v= dos scripts/estilos em todos os HTML.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const alvos = process.argv.slice(2).filter((a) => a !== "--dry-run").map((a) => a.split("/").pop());   // só o basename
const DRY = process.argv.includes("--dry-run");

function htmls() {
  const out = [];
  // raiz + uma pasta por jogo (toda subpasta com index.html, exceto comum/)
  for (const nome of readdirSync(".")) {
    if (nome === "comum") continue;
    try {
      if (statSync(nome).isDirectory() && readFileSync(join(nome, "index.html"), "utf8")) out.push(join(nome, "index.html"));
    } catch {}
  }
  out.push("index.html");
  return out;
}

const ARQUIVOS = htmls();
let mudou = 0;

for (const f of ARQUIVOS) {
  let t = readFileSync(f, "utf8");
  const novo = t.replace(/([\w./-]+)\?v=(\d+)/g, (m, arq, num) => {
    if (alvos.length && !alvos.includes(arq.split("/").pop())) return m;
    mudou++;
    return `${arq}?v=${+num + 1}`;
  });
  if (novo !== t) { if (!DRY) writeFileSync(f, novo); console.log(`${f}: ?v= subidos`); }
}

// service worker: sempre sobe a versão do cache
const sw = "sw.js";
let s = readFileSync(sw, "utf8");
s = s.replace(/const CACHE = "jogos-do-dia-v(\d+)"/, (m, n) => `const CACHE = "jogos-do-dia-v${+n + 1}"`);
if (!DRY) writeFileSync(sw, s);
console.log(`${sw}: CACHE v${(/jogos-do-dia-v(\d+)/.exec(s) || [])[1]}${DRY ? " (dry-run)" : ""}`);

console.log(`\n${mudou} referência(s) atualizada(s)${DRY ? " (simulado)" : ""}.${DRY ? "" : " Revise com git diff antes de publicar."}`);
