#!/usr/bin/env python3
"""Fama das pistas do Almanaque: mede, para cada artigo da Wikipédia, quanto ele é lido no Brasil e quanto importa no mundo.

- pt: visitas do artigo na Wikipédia em português nos últimos 60 dias (prop=pageviews) → popularidade no Brasil.
- links: em quantas Wikipédias (línguas) o assunto tem artigo (Wikidata, sitelinks) → importância no mundo.
- fama = log10(pt + 10) + log10(links + 1). Serve para ordenar as pistas de um ano (a última = a mais conhecida).

Uso:
  python3 almanaque/fama.py anos 1532 1549 …        baixa as páginas de ano (en, pt) para .cache-wiki/
  python3 almanaque/fama.py candidatos 1964 …       lista os assuntos ligados na seção de acontecimentos, por fama
  python3 almanaque/fama.py pistas                  mede a fama de cada pista do banco (campo "w" = artigo na pt)
Tudo o que vem da rede fica em .cache-wiki/ (fora do site). Acessos devagar, com identificação genérica.
"""
import json, math, os, re, subprocess, sys, time, urllib.parse

AQUI = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(AQUI, ".cache-wiki")
os.makedirs(CACHE, exist_ok=True)
UA = "AlmanaqueDados/1.0 (hobby puzzle data check)"
MEMO = os.path.join(CACHE, "fama.json")
memo = json.load(open(MEMO, encoding="utf-8")) if os.path.exists(MEMO) else {}

def baixa(url):
    for espera in (20, 60, 180, 300):
        time.sleep(espera)
        out = subprocess.run(["curl", "-s", "-m", "60", "-A", UA, url], capture_output=True, text=True).stdout
        try:
            d = json.loads(out)
            if "error" not in d and any(k in d for k in ("query", "parse", "entities")):
                return d
        except Exception:
            pass
    return None

def pagina(lang, ano):
    arq = os.path.join(CACHE, f"{lang}-{ano}.txt")
    if os.path.exists(arq) and os.path.getsize(arq) > 200:
        return open(arq, encoding="utf-8").read()
    d = baixa(f"https://{lang}.wikipedia.org/w/api.php?action=parse&format=json&redirects=1&prop=wikitext&page={ano}")
    txt = (d or {}).get("parse", {}).get("wikitext", {}).get("*", "")
    if txt:
        open(arq, "w", encoding="utf-8").write(txt)
    return txt

def grupos(xs, n=50):
    for i in range(0, len(xs), n):
        yield xs[i:i + n]

def mede(lang, titulos):
    """titulos (na língua lang) → {titulo: {"pt": visitas, "links": n, "ptw": título na pt}}"""
    falta = [t for t in dict.fromkeys(titulos) if f"{lang}:{t}" not in memo]
    for g in grupos(falta, 50):
        d = baixa(f"https://{lang}.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops&ppprop=wikibase_item&titles=" + urllib.parse.quote("|".join(g)))
        if not d:
            continue
        q = d.get("query", {}); ida = {t: t for t in g}
        for k in ("normalized", "redirects"):
            for r in q.get(k, []):
                for t, v in list(ida.items()):
                    if v == r["from"]:
                        ida[t] = r["to"]
        qid = {p["title"]: p.get("pageprops", {}).get("wikibase_item") for p in q.get("pages", {}).values()}
        ids = [i for i in qid.values() if i]
        info = {}
        for g2 in grupos(ids, 50):
            w = baixa("https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=sitelinks&ids=" + "|".join(g2)) or {}
            for i, e in w.get("entities", {}).items():
                sl = e.get("sitelinks", {})
                info[i] = (len(sl), sl.get("ptwiki", {}).get("title"))
        if ids and not info:
            continue   # Wikidata não respondeu: tenta na próxima vez, sem guardar zero
        for t in g:
            i = qid.get(ida[t])
            n, ptw = info.get(i, (0, None))
            if lang == "pt" and not ptw and i is None and ida[t] in qid:
                ptw = None
            memo[f"{lang}:{t}"] = {"links": n, "ptw": ptw if lang != "pt" else (ptw or (ida[t] if i else None)), "qid": i}
        json.dump(memo, open(MEMO, "w", encoding="utf-8"), ensure_ascii=False)
    pts = [memo[f"{lang}:{t}"]["ptw"] for t in titulos if memo.get(f"{lang}:{t}", {}).get("ptw")]
    falta = [t for t in dict.fromkeys(pts) if f"pv:{t}" not in memo]
    for g in grupos(falta, 10):
        d = baixa("https://pt.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageviews&pvipdays=60&titles=" + urllib.parse.quote("|".join(g)))
        if not d:
            continue
        q = d.get("query", {}); volta = {}
        for k in ("normalized", "redirects"):
            for r in q.get(k, []):
                volta[r["to"]] = r["from"]
        for p in q.get("pages", {}).values():
            if "pageviews" not in p:
                continue   # a API devolve as visitas aos poucos (pvipcontinue): o que faltou vem na próxima rodada
            v = sum(x or 0 for x in p["pageviews"].values())
            t = p["title"]
            while t in volta and t not in g:
                t = volta[t]
            memo[f"pv:{t}"] = v
        json.dump(memo, open(MEMO, "w", encoding="utf-8"), ensure_ascii=False)
    out = {}
    for t in titulos:
        m = memo.get(f"{lang}:{t}", {})
        pv = memo.get(f"pv:{m.get('ptw')}", 0) if m.get("ptw") else 0
        out[t] = {"pt": pv, "links": m.get("links", 0), "ptw": m.get("ptw"), "fama": round(math.log10(pv + 10) + math.log10(m.get("links", 0) + 1), 2)}
    return out

SECAO = {"en": r"==\s*Events\s*==(.*?)\n==\s*(Births|Deaths)", "pt": r"==\s*(Eventos|Acontecimentos)\s*==(.*?)\n==\s*Nascimentos"}

def links_eventos(lang, ano):
    txt = pagina(lang, ano)
    m = re.search(SECAO[lang], txt, re.S)
    corpo = m.group(m.lastindex if lang == "pt" else 1) if m else ""
    ls = re.findall(r"\[\[([^\]|#]+)", corpo)
    return [l.strip() for l in ls if not re.match(r"^(\d|January|February|March|April|May|June|July|August|September|October|November|December|File:|Image:|Ficheiro:|Arquivo:|Categoria:|Category:)", l.strip())]

if __name__ == "__main__":
    cmd, args = sys.argv[1], sys.argv[2:]
    if cmd == "anos":
        for a in args:
            print(a, len(pagina("en", a)), len(pagina("pt", a)))
    elif cmd == "candidatos":
        todos = {}
        for a in args:
            todos[a] = links_eventos("en", a)
        freq = {}
        for ls in todos.values():
            for l in set(ls):
                freq[l] = freq.get(l, 0) + 1
        for a in args:
            ls = [l for l in dict.fromkeys(todos[a]) if freq[l] <= max(2, len(args) // 20)]
            m = mede("en", ls)
            top = sorted(ls, key=lambda t: -m[t]["fama"])[:40]
            print(f"== {a}")
            for t in top:
                print(f"  {m[t]['fama']:5.2f}  pt {m[t]['pt']:>7}  ln {m[t]['links']:>3}  {t}  →  {m[t]['ptw']}")
    elif cmd == "pistas":
        banco = json.load(open(os.path.join(AQUI, "pistas.json"), encoding="utf-8"))
        ws = [p[3] for a, l in banco.items() if a != "_" for p in l if len(p) > 3 and p[3]]
        m = mede("pt", ws)
        json.dump(m, open(os.path.join(CACHE, "fama-pistas.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
        for a, l in banco.items():
            if a == "_":
                continue
            print(f"== {a}")
            for p in l:
                f = m.get(p[3], {}) if len(p) > 3 else {}
                print(f"  {f.get('fama', 0):5.2f}  pt {f.get('pt', 0):>7}  ln {f.get('links', 0):>3}  [{p[0]}] {p[1]}  ({p[3] if len(p) > 3 else '-'})")
