#!/usr/bin/env python3
"""Junta o banco do Almanaque (banco/*.txt, o que se edita à mão) em pistas.json (o que o gerador e a página leem).

Linha do banco: categoria | texto | chave (regex sem acento, conferida na página do ano) | artigo na Wikipédia em português.
"# 1964" abre um ano; dentro do ano a ordem é da mais difícil para a mais conhecida (a última é a mais óbvia).
Uso: python3 almanaque/banco.py
"""
import glob, json, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
CATS = {"Brasil", "Mundo", "Ciência", "Cultura", "Música", "Esporte", "Curiosidade"}
banco, ano, erros = {}, None, []
for arq in sorted(glob.glob(os.path.join(AQUI, "banco", "*.txt"))):
    for n, linha in enumerate(open(arq, encoding="utf-8"), 1):
        linha = linha.strip()
        m = re.match(r"^# (\d{4})$", linha)
        if m:
            ano = m.group(1)
            if ano in banco:
                erros.append(f"{arq}:{n} ano repetido {ano}")
            banco[ano] = []
            continue
        if not linha or linha.startswith("#"):
            continue
        partes = [p.strip() for p in linha.split(" | ")]
        if len(partes) != 4 or ano is None or partes[0] not in CATS or not all(partes):
            erros.append(f"{arq}:{n} linha mal formada: {linha}")
            continue
        try:
            re.compile(partes[2])
        except re.error as e:
            erros.append(f"{arq}:{n} chave inválida: {e}")
        banco[ano].append(partes)
textos = {}
for a, ps in banco.items():
    minimo = 4 if int(a) < 1800 else 5 if int(a) < 1880 else 6   # o maior N de pistas dos dias em que o ano pode sair
    if len(ps) < minimo:
        erros.append(f"{a}: só {len(ps)} pistas (mínimo {minimo})")
    for p in ps:
        if p[1] in textos:
            erros.append(f"{a}: texto repetido de {textos[p[1]]}: {p[1]}")
        textos[p[1]] = a
        if re.search(r"\b1[5-9]\d\d\b|\b20[0-2]\d\b", re.sub(r"“[^”]*”", "", p[1])):
            erros.append(f"{a}: o texto tem um ano: {p[1]}")
if erros:
    print("\n".join(erros)); sys.exit(1)
saida = {"_": "Gerado por banco.py a partir de banco/*.txt — não editar aqui. Para cada ano, pistas da mais difícil para a mais "
         "conhecida: [categoria, texto, chave de conferência (regex sem acento), artigo na Wikipédia em português]"}
saida.update(dict(sorted(banco.items())))
with open(os.path.join(AQUI, "pistas.json"), "w", encoding="utf-8") as f:
    f.write("{\n" + ",\n".join(f"  {json.dumps(k, ensure_ascii=False)}: " + (json.dumps(v, ensure_ascii=False) if k == "_" else
            "[\n" + ",\n".join("    " + json.dumps(p, ensure_ascii=False) for p in v) + "\n  ]") for k, v in saida.items()) + "\n}\n")
print(f"{len(banco)} anos, {sum(len(v) for v in banco.values())} pistas")
