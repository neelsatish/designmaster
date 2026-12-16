#!/usr/bin/env python3
"""Rebuild vault/Home.md from the folders, and (with --recipes) the recipe notes from assets/.
Run after adding notes. Standard library only."""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
V = ROOT / "vault"
SECTIONS = [("00 Process", "Process: how a one-shot works"), ("10 Styles", "Styles"), ("20 Products", "Product types"),
            ("30 Foundations", "Foundations"), ("40 Motion", "Motion"), ("50 Components", "Components"),
            ("60 Palettes", "Palettes"), ("70 Type", "Type"), ("80 Recipes", "Recipes (code)"),
            ("90 House style", "House style (Neel's own work)")]

def home():
    out = ["---", "type: index", "keywords: [home, index, map, start]", "tags: [index]", "---", "# Home", "",
           "The design-master vault. Open this folder in Obsidian as a vault. The skill reads it through "
           "`scripts/vault.py`; people read it through the graph and these links.", "",
           "**Start here:** [[One-shot loop]] -> [[Brief intake]] -> [[Choosing a style]] -> [[Design gate]].", ""]
    for d, title in SECTIONS:
        names = sorted(p.stem for p in (V / d).glob("*.md"))
        out += [f"## {title}", " · ".join(f"[[{n}]]" for n in names), ""]
    out += ["## Templates", "[[Design brief]] · [[Style note]] · [[Lesson]] · [[Design rule]]", "",
            "## Adding to the vault",
            "- A new style: copy [[Style note]] into `10 Styles`, fill every field (the frontmatter drives matching), "
            "link a palette heading and a font heading, then run `python scripts/check_vault.py`.",
            "- A new lesson: add a numbered line to [[Lessons log]].",
            "- Re-run `python scripts/build_home.py` so this page lists the new note."]
    (V / "Home.md").write_text("\n".join(out) + "\n", encoding="utf-8")

def recipes():
    for p in (V / "80 Recipes").glob("*.md"):
        text = p.read_text(encoding="utf-8")
        m = re.search(r"^source: (.+)$", text, re.M)
        if not m:
            continue
        code = (ROOT / m.group(1).strip()).read_text(encoding="utf-8").rstrip()
        new = re.sub(r"(```[a-z]*\n).*?(\n```)", lambda mm: mm.group(1) + code + mm.group(2), text, count=1, flags=re.S)
        p.write_text(new, encoding="utf-8")

if __name__ == "__main__":
    home()
    if "--recipes" in sys.argv:
        recipes()
    print("Home.md rebuilt" + (" and recipes synced" if "--recipes" in sys.argv else ""))
