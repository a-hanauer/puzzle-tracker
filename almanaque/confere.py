#!/usr/bin/env python3
"""Confere o banco do Almanaque (pistas.json) contra as páginas de cada ano na Wikipédia (en e pt).

Para cada pista, a chave (regex, sem acento) tem de aparecer no texto da página do ano em pelo menos uma das duas
línguas. Não prova que o fato está certo, mas pega o erro mais grave: um fato posto no ano errado.
As páginas ficam guardadas em .cache-wiki/ (fora do site). Uso: python3 almanaque/confere.py [ano …]
"""
import json, os, re, subprocess, sys, time, unicodedata, urllib.parse

AQUI = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(AQUI, ".cache-wiki")
os.makedirs(CACHE, exist_ok=True)

def sem_acento(s):
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")

def pagina(lang, ano):
    arq = os.path.join(CACHE, f"{lang}-{ano}.txt")
    if os.path.exists(arq) and os.path.getsize(arq) > 200:
        return open(arq, encoding="utf-8").read()
    url = f"https://{lang}.wikipedia.org/w/api.php?action=parse&format=json&redirects=1&prop=wikitext&page={urllib.parse.quote(str(ano))}"
    txt = ""
    for espera in (0, 3, 10, 30):   # a Wikipédia limita acessos seguidos: tenta de novo, mais devagar
        time.sleep(espera)
        out = subprocess.run(["curl", "-s", "-m", "30", "-A", "almanaque-confere/1.0", url], capture_output=True, text=True).stdout
        try:
            txt = json.loads(out)["parse"]["wikitext"]["*"]
            break
        except Exception:
            txt = ""
    if txt:
        open(arq, "w", encoding="utf-8").write(txt)
    time.sleep(1)
    return txt

banco = json.load(open(os.path.join(AQUI, "pistas.json"), encoding="utf-8"))
anos = sys.argv[1:] or [k for k in banco if k != "_"]
falhas = 0
for ano in anos:
    texto = sem_acento(pagina("en", ano) + "\n" + pagina("pt", ano))
    if len(texto) < 500:
        print(f"{ano}: páginas vazias (rede?)"); falhas += 1; continue
    for cat, frase, chave, *_ in banco[ano]:
        if not re.search(sem_acento(chave), texto):
            falhas += 1
            print(f"{ano} · não achei /{chave}/ · {frase}")
print(f"\n{len(anos)} anos, {sum(len(banco[a]) for a in anos)} pistas, {falhas} a revisar")
