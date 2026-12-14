#!/usr/bin/env python3
"""Segunda conferência do Almanaque: para as pistas que a página do ano não cita (confere.py), busca o assunto
primeiro o resumo do artigo indicado no banco (4º campo) e, se não achar o ano lá, busca o assunto na Wikipédia (pt e en)
e procura o ano no resumo dos 3 primeiros artigos. Uso: python3 almanaque/confere.py | python3 almanaque/confere2.py"""
import json, re, subprocess, sys, time, urllib.parse

def api(lang, **q):
    q.update(format="json")
    url = f"https://{lang}.wikipedia.org/w/api.php?" + urllib.parse.urlencode(q)
    for espera in (0, 3, 10):
        time.sleep(espera)
        out = subprocess.run(["curl", "-s", "-m", "30", "-A", "almanaque-confere/1.0", url], capture_output=True, text=True).stdout
        try: return json.loads(out)
        except Exception: pass
    return {}

def resumo(lang, busca):
    r = api(lang, action="query", generator="search", gsrsearch=busca, gsrlimit=3, prop="extracts", exintro=1, explaintext=1, exlimit=3)
    return [(p.get("title", ""), p.get("extract", "")) for p in (r.get("query", {}).get("pages", {}) or {}).values()]

import os
AQUI = os.path.dirname(os.path.abspath(__file__))
ARTIGO = {p[1]: p[3] for a, l in json.load(open(os.path.join(AQUI, "pistas.json"), encoding="utf-8")).items() if a != "_" for p in l if len(p) > 3}

def artigo(titulo):
    r = api("pt", action="query", titles=titulo, redirects=1, prop="extracts", exintro=1, explaintext=1)
    return [(p.get("title", ""), p.get("extract", "")) for p in (r.get("query", {}).get("pages", {}) or {}).values()]

ok = rev = 0
for linha in sys.stdin:
    m = re.match(r"(\d+) · não achei /(.+?)/ · (.+)", linha.strip())
    if not m: continue
    ano, chave, frase = m.groups()
    termo = chave.split("|")[0]
    achou = None
    if frase in ARTIGO:
        for titulo, ext in artigo(ARTIGO[frase]):
            if ano in ext: achou = f"pt:{titulo}"
    for lang, busca in [] if achou else (("pt", re.sub(r"[“”]", "", frase)), ("en", termo + " " + ano)):
        for titulo, ext in resumo(lang, busca):
            if ano in ext: achou = f"{lang}:{titulo}"; break
        if achou: break
        time.sleep(1)
    if achou: ok += 1; print(f"ok   {ano} · {frase}  [{achou}]")
    else: rev += 1; print(f"VER  {ano} · {frase}")
print(f"\n{ok} confirmadas no artigo do assunto, {rev} para revisar à mão")
