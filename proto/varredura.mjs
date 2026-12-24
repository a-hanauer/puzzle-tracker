// Varreduras estáticas do Jogos do Dia.
//   node proto/varredura.mjs
// Sai com código 1 se houver violação (IDs duplicados, fonte < 11px, <img> sem alt,
// target=_blank sem rel, botão só-ícone sem aria-label). As demais são informativas.
import { readFileSync } from "node:fs";

const GAMES = ["sanduba", "5pila", "eclipse", "novelo", "mondrian", "cordel", "brigadeiro", "cruzadinha", "cortado", "geranio", "cofre", "almanaque"];
const HTMLS = ["index.html", ...GAMES.map((g) => `${g}/index.html`)];
const CSS = ["index.html", "comum/cabecalho.css", "comum/minimal.css"];
const TEXTO = (f) => readFileSync(f, "utf8");

let ruim = 0;
const seco = (s) => s.replace(/\s+/g, " ").trim();
const erro = (msg) => { console.log("  ✗ " + msg); ruim++; };
const info = (msg) => console.log("  · " + msg);

const num = (s) => parseFloat(s.replace(/^\./, "0."));
const fontPx = (v) => {
  v = v.trim();
  const px = v.match(/^-?\d+(?:\.\d+)?px$/);
  const rem = v.match(/^-?\.?\d+(?:\.\d+)?rem$/);
  if (px) return num(v.slice(0, -2));
  if (rem) return num(v.slice(0, -3)) * 16;
  return null;
};

console.log("\n=== 1. IDs duplicados ===");
let r1 = 0;
for (const f of HTMLS) {
  const ids = [...TEXTO(f).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]).filter((v) => !v.includes("${"));   // ${…} é template (o id gerado é único)
  const dup = [...new Set(ids.filter((v, i, a) => a.indexOf(v) !== i))];
  if (dup.length) { r1++; erro(`${f}: ${dup.join(", ")}`); }
}
if (!r1) console.log("  ✓ nenhum");

console.log("\n=== 2. <img> sem alt ===");
let r2 = 0;
for (const f of HTMLS) {
  const sem = [...TEXTO(f).matchAll(/<img\b[^>]*>/g)].map((m) => m[0]).filter((i) => !/ alt=/.test(i));
  if (sem.length) { r2++; erro(`${f}: ${sem.length} sem alt`); }
}
if (!r2) console.log("  ✓ nenhum");

console.log("\n=== 3. target=\"_blank\" sem rel ===");
let r3 = 0;
for (const f of HTMLS) {
  const bad = [...TEXTO(f).matchAll(/target="_blank"[^>]*>/g)].filter((m) => !/rel=/.test(m[0]));
  if (bad.length) { r3++; erro(`${f}: ${bad.length}`); }
}
if (!r3) console.log("  ✓ nenhum");

console.log("\n=== 4. fonte < 11px (.69rem) ===");
const FILES_FONTE = [...new Set([...CSS, ...HTMLS])];
let r4 = 0;
for (const f of FILES_FONTE) {
  const t = TEXTO(f);
  for (const m of t.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = seco(m[1]).split("\n")[0].slice(0, 90);
    for (const fm of m[2].matchAll(/font-size:\s*([^;]+)/g)) {
      const n = fontPx(fm[1]);
      if (n != null && n < 11) { r4++; erro(`${fm[1].trim()} → ${sel}  [${f}]`); }
    }
  }
  for (const m of t.matchAll(/style="[^"]*font-size:\s*([^;"}]+)/g)) {
    const n = fontPx(m[1]);
    if (n != null && n < 11) { r4++; erro(`${m[1].trim()} → (inline)  [${f}]`); }
  }
}
if (!r4) console.log("  ✓ nenhum");
console.log("  (exceção permitida: iniciais dentro de bolinhas — .amg i, .av, .av2)");

console.log("\n=== 5. botões só-ícone sem aria-label ===");
let r5 = 0;
for (const f of HTMLS) {
  const btns = [...TEXTO(f).matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map((m) => m[0]);
  const so = btns.filter((b) => /<svg/.test(b) && !/aria-label=/.test(b) && !/title=/.test(b) && !/[A-Za-zÀ-ÿ]/.test(b.replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, "")));
  if (so.length) { r5++; erro(`${f}: ${so.length}`); }
}
if (!r5) console.log("  ✓ nenhum");

console.log("\n=== 6. dívida de especificidade ===");
for (const f of CSS) {
  const t = TEXTO(f);
  info(`${f}: ${(t.match(/!important/g) || []).length} !important · ${(t.match(/:not\(#_\)/g) || []).length} :not(#_)`);
}

console.log("\n=== 7. cores hex (fora de variável) ===");
for (const f of CSS) {
  const hex = new Set(TEXTO(f).match(/#[0-9a-fA-F]{3,8}\b/g) || []);
  info(`${f}: ${hex.size} valores hex`);
}

console.log("\n=== 8. style=\" inline ===");
for (const f of HTMLS) {
  const n = (TEXTO(f).match(/ style="/g) || []).length;
  if (n) info(`${f}: ${n}`);
}

console.log("\n=== 9. títulos (h1/h2) ===");
for (const f of HTMLS) {
  const t = TEXTO(f);
  const h1 = (t.match(/<h1[\s>]/g) || []).length, h2 = (t.match(/<h2[\s>]/g) || []).length;
  info(`${f}: h1=${h1} h2=${h2}`);
}

console.log(`\n${ruim ? "✗ " + ruim + " violações" : "✓ tudo certo"}`);
process.exit(ruim ? 1 : 0);
