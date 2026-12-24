"""Écrit conception/GUIDE_MONTAGE.md à partir de conception/projet/build_it.tab.txt.
Usage : python robot-reel/outils/guide.py"""
import json
from pathlib import Path

ici = Path(__file__).resolve().parent.parent / "conception"
d = json.loads((ici / "projet" / "build_it.tab.txt").read_text(encoding="utf8"))
# Les deux cotes calculées du guide : le tube du cou et la tige de l'antenne.
COTES = {"{neck_tube.top - neck_tube.bottom as length}": "76 mm", "{antenna.top - antenna.bottom as length}": "48.5 mm"}
def texte(t):
    for formule, valeur in COTES.items(): t = t.replace(formule, valeur)
    return t.strip()
def bloc(etape, n=None):
    s = f"### {f'{n}. ' if n else ''}{texte(etape['title'])}\n\n"
    if etape.get("note"): s += "\n".join(f"- {l}" for l in texte(etape["note"]).split("\n")) + "\n\n"
    return s

md = """# Guide de montage du vrai robot

> **Ce robot n’a jamais été construit.** Faites vérifier le câblage, les fusibles et la batterie par quelqu’un
> de qualifié avant de brancher quoi que ce soit. Lire d’abord [SPECIFICATIONS.md](SPECIFICATIONS.md).

Copie lisible, en anglais comme l’original, du guide animé du modèle 3D. Fichier généré par
`python robot-reel/outils/guide.py` : modifier `projet/build_it.tab.txt`, pas cette page.

## À acheter, en plus des composants des spécifications

| Quantité | Article | Note |
| --- | --- | --- |
"""
for a in d["buy"]:
    note = " ".join(texte(a.get("note", "")).split("\n"))
    if a.get("size"): note = f"{' × '.join(a['size'])}. {note}"
    md += f"| {a.get('count', '—')} | {a['name']} | {note.strip()} |\n"
md += "\n## Outils\n\n" + "\n".join(f"- {o}" for o in d["tools"]) + "\n\n## Avant de commencer\n\n" + "".join(bloc(e) for e in d["before"])
md += "## Fabriquer les pièces\n\nLe reste des pièces s’imprime en 3D.\n\n"
for a in d["buy"]:
    if a.get("step"): md += bloc(a["step"])
for m in d["making"]:
    noms = ", ".join(p.replace(".part", "") for p in m["parts"])
    for e in m.get("steps", []):
        if e.get("title") or e.get("note"): md += bloc({"title": e.get("title", noms), "note": e.get("note", "")}).replace("\n\n", f"\n\nPièces : `{noms}`\n\n", 1)
md += "## Assembler, câbler, essayer\n\n" + "".join(bloc(e, i) for i, e in enumerate(d["steps"], 1))
reste = [l for l in md.split("\n") if "{" in l]
assert not reste, f"formule non traduite : {reste}"
(ici / "GUIDE_MONTAGE.md").write_text(md.rstrip() + "\n", encoding="utf8", newline="\n")
print(len(d["steps"]), "étapes")
