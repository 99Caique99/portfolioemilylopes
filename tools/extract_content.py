#!/usr/bin/env python3
"""Extrai o conteúdo congelado (textos, mídias, links, âncoras, strings de JS)
de index.html + scripts. Usado para gerar content-inventory.json e para verificar
o redesign contra ele (ver verify_content.py)."""
import json, re, sys
from html.parser import HTMLParser
from pathlib import Path

VOID = {"area","base","br","col","embed","hr","img","input","link","meta","source","track","wbr"}
SKIP_TEXT = {"script","style","noscript","svg","title","template"}

def norm(s):
    return re.sub(r"\s+", " ", s).strip()

class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []          # (tag, hidden, section, skip)
        self.title = ""
        self.in_title = False
        self.texts = []          # {section, text}
        self.images, self.videos, self.links, self.ids = [], [], [], []
        self.aria_labels, self.metas, self.scripts = [], [], []
        self.cur_link = None

    def _state(self):
        return self.stack[-1] if self.stack else ("root", False, None, False)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        _, hidden, section, skip = self._state()
        cls = (a.get("class") or "").split()
        hidden = hidden or a.get("aria-hidden") == "true" or "ornamento" in cls
        skip = skip or tag in SKIP_TEXT or "skip-link" in cls
        if (tag in ("section","header","footer","nav") or a.get("id") == "navegacao-mobile") and a.get("id"):
            section = a["id"]
        elif tag == "footer":
            section = "rodape"
        elif tag == "header":
            section = "cabecalho"
        if a.get("id"): self.ids.append(a["id"])
        if a.get("aria-label") and not hidden: self.aria_labels.append(a["aria-label"])
        if tag == "title": self.in_title = True
        if tag == "img":
            self.images.append({"section": section, "src": a.get("src") or a.get("data-src"), "alt": a.get("alt")})
        if tag == "video":
            self.videos.append({"section": section, "src": a.get("src") or a.get("data-src")})
        if tag == "source" and self.stack and self.stack[-1][0] == "video":
            self.videos[-1]["src"] = self.videos[-1]["src"] or a.get("src") or a.get("data-src")
        if tag == "a" and not ("skip-link" in cls):
            self.cur_link = {"section": section, "href": a.get("href"), "target": a.get("target"), "text": ""}
            self.links.append(self.cur_link)
        if tag == "meta": self.metas.append(a)
        if tag == "script" and a.get("src"): self.scripts.append(a["src"])
        if tag not in VOID:
            self.stack.append((tag, hidden, section, skip))

    def handle_endtag(self, tag):
        if tag == "title": self.in_title = False
        if tag == "a" and self.cur_link is not None:
            self.cur_link["text"] = norm(self.cur_link["text"]); self.cur_link = None
        for i in range(len(self.stack)-1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]; break

    def handle_data(self, data):
        if self.in_title:
            self.title += data; return
        tag, hidden, section, skip = self._state()
        if skip or hidden: return
        t = norm(data)
        if not t: return
        self.texts.append({"section": section, "text": t})
        if self.cur_link is not None: self.cur_link["text"] += " " + t

def js_arrays(src):
    """Arrays de strings no JS: frases da digitação e palavras do letreiro."""
    out = {}
    for name in ("frases", "palavrasLetreiro"):
        m = re.search(name + r"\s*=\s*\[([^\]]*)\]", src)
        if m:
            out[name] = re.findall(r"'([^']*)'|\"([^\"]*)\"", m.group(1))
            out[name] = [x or y for x, y in out[name]]
    return out

def extract(root):
    root = Path(root)
    html = (root/"index.html").read_text(encoding="utf-8")
    p = P(); p.feed(html)
    # scripts por src e módulos locais carregados com import('./...'), seguindo os imports locais
    fila = list(p.scripts) + re.findall(r"import\(\s*['\"]\./([^'\"]+)['\"]\s*\)", html)
    vistos, arr = [], {}
    while fila:
        s = fila.pop(0).lstrip("./")
        f = root / s
        if s in vistos or not f.exists(): continue
        vistos.append(s)
        src = f.read_text(encoding="utf-8")
        base = Path(s).parent
        fila += [str(base / m) for m in re.findall(r"(?:import\(|from)\s*['\"]\./([^'\"]+)['\"]", src)]
        for nome, vals in js_arrays(src).items():
            # a mesma lista definida em mais de um arquivo precisa ser idêntica
            if nome in arr and arr[nome] != vals: arr[nome] = ["<<listas diferentes em %s>>" % s]
            else: arr.setdefault(nome, vals)
    return {
        "title": norm(p.title),
        "texts": p.texts,
        "images": p.images,
        "videos": p.videos,
        "links": [l for l in p.links],
        "anchor_ids": [i for i in ("inicio","secao-sobre","secao-social-media","secao-portfolio","secao-contato") if i in p.ids],
        "aria_labels": p.aria_labels,
        "typing_phrases": arr.get("frases", []),
        "marquee_words": arr.get("palavrasLetreiro", []),
    }

if __name__ == "__main__":
    print(json.dumps(extract(sys.argv[1] if len(sys.argv) > 1 else "."), ensure_ascii=False, indent=2))
