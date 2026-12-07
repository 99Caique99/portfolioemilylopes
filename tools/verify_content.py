#!/usr/bin/env python3
"""Verifica o index.html redesenhado contra content-inventory.json.
Uso: python3 tools/verify_content.py [raiz]  → sai com código 1 se houver divergência."""
import json, sys
from collections import Counter
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from extract_content import extract

# Únicos acréscimos aprovados (rótulos invisíveis de botões só de ícone, aprovados em 02/12/2026)
ARIA_LABELS_APROVADOS = {"Foto anterior", "Próxima foto", "Fechar", "Copiar", "Voltar ao topo", "Pausar"}

def main(raiz="."):
    raiz = Path(raiz)
    inv = json.loads((raiz / "content-inventory.json").read_text(encoding="utf-8"))
    novo = extract(raiz)
    erros = []

    def cmp(nome, a, b):
        if a != b: erros.append(f"[{nome}] esperado {a!r}\n{' ' * (len(nome) + 3)}obtido   {b!r}")

    cmp("title", inv["title"], novo["title"])

    def por_secao(lista, chave):
        out = {}
        for item in lista: out.setdefault(item["section"], []).append(chave(item))
        return out

    t_inv = {s: Counter(v) for s, v in por_secao(inv["texts"], lambda x: x["text"]).items()}
    t_novo = {s: Counter(v) for s, v in por_secao(novo["texts"], lambda x: x["text"]).items()}
    for s in sorted(set(t_inv) | set(t_novo), key=str):
        a, b = t_inv.get(s, Counter()), t_novo.get(s, Counter())
        for txt in sorted(set(a) | set(b)):
            if a[txt] != b[txt]:
                erros.append(f"[texto · {s}] {txt!r}: original {a[txt]}×, novo {b[txt]}×")

    i_inv = por_secao(inv["images"], lambda x: (x["src"], x["alt"]))
    i_novo = por_secao(novo["images"], lambda x: (x["src"], x["alt"]))
    for s in sorted(set(i_inv) | set(i_novo), key=str):
        cmp(f"imagens · {s}", i_inv.get(s), i_novo.get(s))
    cmp("vídeos", [v["src"] for v in inv["videos"]], [v["src"] for v in novo["videos"]])

    l_inv = Counter((l["section"], l["href"], l["text"]) for l in inv["links"])
    l_novo = Counter((l["section"], l["href"], l["text"]) for l in novo["links"])
    for k in sorted(set(l_inv) | set(l_novo), key=str):
        if l_inv[k] != l_novo[k]:
            erros.append(f"[link] {k}: original {l_inv[k]}×, novo {l_novo[k]}×")

    cmp("âncoras", inv["anchor_ids"], novo["anchor_ids"])
    cmp("frases da digitação", inv["typing_phrases"], novo["typing_phrases"])
    cmp("palavras do letreiro", inv["marquee_words"], novo["marquee_words"])
    faltando = Counter(inv["aria_labels"]) - Counter(novo["aria_labels"])
    extras = set(novo["aria_labels"]) - set(inv["aria_labels"]) - ARIA_LABELS_APROVADOS
    if faltando: erros.append(f"[aria-label] removidos: {dict(faltando)}")
    if extras: erros.append(f"[aria-label] novos não aprovados: {sorted(extras)}")

    n_img = len(novo["images"]); n_vid = len(novo["videos"])
    print(f"Textos: {len(novo['texts'])}/{len(inv['texts'])} · Imagens: {n_img}/{len(inv['images'])} · "
          f"Vídeos: {n_vid}/{len(inv['videos'])} · Links: {len(novo['links'])}/{len(inv['links'])} · "
          f"Âncoras: {len(novo['anchor_ids'])}/5 · Frases: {len(novo['typing_phrases'])}/4 · Letreiro: {len(novo['marquee_words'])}/7")
    if erros:
        print(f"\n{len(erros)} divergência(s):"); [print(" ✗", e) for e in erros]; return 1
    print("\n✓ Zero divergências: conteúdo idêntico ao inventário.")
    return 0

if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
