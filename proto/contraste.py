#!/usr/bin/env python3
"""Varredura de contraste (estática) do Jogos do Dia.

    python3 proto/contraste.py

Analisa os pares `color` x `background` declarados no CSS de cada página/jogo,
resolve as variáveis (--*) num mapa global e calcula o contraste WCAG. Lista os
pares abaixo de 1,6 e os hex fora de variável.

Limites (é estático, não abre o navegador): não acompanha fundo herdado, degradês,
imagens nem `color-mix(...)`; por isso é uma lista de suspeitos, não um veredito.
"""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GAMES = ["sanduba", "5pila", "eclipse", "novelo", "mondrian", "cordel", "brigadeiro", "cruzadinha", "cortado", "geranio", "cofre", "almanaque"]
HTMLS = ["index.html"] + [f"{g}/index.html" for g in GAMES]
CSS = ["index.html", "comum/cabecalho.css", "comum/minimal.css"]
LIMIAR = 1.6

HEX_OK = {  # cores de marca/acento que não devem acender o alerta de "fora de variável"
    "#e2433f", "#d93a37", "#f6d77a", "#f7cdc6", "#3c2220",  # gerânio
    "#3aa566", "#2f8a50", "#74d69c", "#3fa24c",             # recorde / feito
    "#f2b705", "#2a1e00", "#d99a00",                        # dica
    "#e5484d",                                              # perigo
    "#7cc4ef", "#5fb4e6", "#dff1fc", "#17303f", "#0f5d8c", "#a9dcfa",  # gelo
    "#a8790a",                                              # gold (ranking)
    "#8a5636", "#4f2c18", "#2b170b",                        # brigadeiro (gradiente)
}

def ler_tudo() -> str:
    texto = ""
    for f in CSS:
        texto += (ROOT / f).read_text(encoding="utf-8") + "\n"
    return texto

def parse_cor(v: str):
    v = v.strip().lower()
    m = re.fullmatch(r"#([0-9a-f]{3})", v)
    if m: return tuple(int(c * 2, 16) for c in m.group(1))
    m = re.fullmatch(r"#([0-9a-f]{6})", v)
    if m: return tuple(int(m.group(1)[i:i+2], 16) for i in (0, 2, 4))
    m = re.fullmatch(r"rgba?\(([^)]+)\)", v)
    if m:
        p = [x.strip() for x in m.group(1).split(",")]
        try:
            if len(p) >= 3:
                return tuple(max(0, min(255, round(float(p[i])))) for i in range(3))
        except ValueError:
            return None
    return None

def lum(c):
    def ch(x):
        x /= 255
        return x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(x) for x in c)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def contraste(a, b):
    la, lb = lum(a), lum(b)
    if la < lb: la, lb = lb, la
    return (la + 0.05) / (lb + 0.05)

def resolve(val, vars_, prof=0):
    val = val.strip()
    if prof > 6 or not val:
        return None
    m = re.fullmatch(r"var\((--[\w-]+)\)", val)
    if m and m.group(1) in vars_:
        return resolve(vars_[m.group(1)], vars_, prof + 1)
    m = re.fullmatch(r"var\((--[\w-]+)\s*,\s*(.+)\)", val)
    if m:
        if m.group(1) in vars_:
            return resolve(vars_[m.group(1)], vars_, prof + 1)
        return resolve(m.group(2), vars_, prof + 1)
    if re.search(r"color-mix|gradient|url\(|transparent|currentcolor|inherit", val):
        return None
    return parse_cor(val)

def regras(texto: str):
    """gera (arquivo_indef, seletor, corpo) — aproxima blocos de regra."""
    for f in CSS:
        t = (ROOT / f).read_text(encoding="utf-8")
        for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", t):
            sel = re.sub(r"\s+", " ", m.group(1)).strip()
            yield f, sel, m.group(2)

def main():
    texto = ler_tudo()
    # mapa global de variáveis (última definição vence; aproxima claro/escuro)
    vars_ = dict(re.findall(r"(--[\w-]+)\s*:\s*([^;{}]+);", texto))

    print("== pares color x background (contraste < %.1f) ==" % LIMIAR)
    vistos = set()
    n = 0
    for f, sel, corpo in regras(texto):
        c = re.search(r"(?:^|;)\s*color\s*:\s*([^;]+)", corpo)
        bg = re.search(r"(?:^|;)\s*(?:background-color|background)\s*:\s*([^;]+)", corpo)
        if not c or not bg:
            continue
        cc, cb = resolve(c.group(1), vars_), resolve(bg.group(1), vars_)
        if cc is None or cb is None:
            continue
        key = (cc, cb)
        if key in vistos:
            continue
        vistos.add(key)
        k = contraste(cc, cb)
        if k < LIMIAR:
            n += 1
            print(f"  {k:.2f}  cor={c.group(1).strip():22} fundo={bg.group(1).strip():28} {sel[:70]}")
    if not n:
        print("  ✓ nenhum par abaixo do limiar (no que dá para resolver estaticamente)")

    print("\n== cores hex fora de variável (fora da lista de marca) ==")
    for f in CSS:
        t = (ROOT / f).read_text(encoding="utf-8")
        hexs = sorted({h.lower() for h in re.findall(r"#[0-9a-fA-F]{3,8}\b", t)} - HEX_OK)
        if hexs:
            print(f"  {f}: {', '.join(hexs)}")

if __name__ == "__main__":
    main()
