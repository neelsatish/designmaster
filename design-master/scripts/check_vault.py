#!/usr/bin/env python3
"""Check the vault: broken wikilinks and heading links, missing frontmatter, notes not reachable
from Home, style notes missing fields, and recipe notes that drifted from their asset files.
Exit code 1 on any error. Standard library only."""
import re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from vault import Vault, VAULT

STYLE_FIELDS = ["aliases", "keywords", "best_for", "avoid_for", "mode", "energy", "motion", "density"]
v = Vault()
errors, warns = [], []

for n in v.notes.values():
    if not n["meta"].get("type"):
        errors.append(f"{n['name']}: no 'type' in frontmatter")
    if n["meta"].get("type") not in ("template", "index") and not n["meta"].get("keywords"):
        errors.append(f"{n['name']}: no keywords (vault.py cannot find it)")
    for target, head in v.links(n):
        t = v.notes.get(v.alias.get(target.lower(), ""), None)
        if not t:
            errors.append(f"{n['name']}: broken link [[{target}]]")
        elif head and Vault.section(t["body"], head) is None:
            errors.append(f"{n['name']}: [[{target}#{head}]] has no such heading")
    if n["meta"].get("type") == "style" and n["folder"] != "Templates":
        for f in STYLE_FIELDS:
            if f not in n["meta"]:
                errors.append(f"{n['name']}: style missing '{f}'")
    if n["meta"].get("type") == "product":
        for s in n["meta"].get("styles") or []:
            if s not in v.notes:
                errors.append(f"{n['name']}: lists unknown style '{s}'")
    src = n["meta"].get("source")
    if src:
        asset = VAULT.parent / src
        m = re.search(r"```[a-z]*\n(.*?)\n```", n["body"], re.S)
        if not asset.exists():
            errors.append(f"{n['name']}: source {src} missing")
        elif not m or m.group(1).rstrip() != asset.read_text(encoding="utf-8").rstrip():
            errors.append(f"{n['name']}: code block differs from {src} (rerun scripts/build_home.py --recipes)")

# every note name hard-coded in vault.py must exist exactly (no fuzzy fallback)
for name in set(re.findall(r'\(\d, "([^"]+)", None\)', (Path(__file__).parent / "vault.py").read_text(encoding="utf-8"))):
    if name not in v.notes:
        errors.append(f"vault.py pack asks for '{name}', which is not a note")

# reachability from Home
home = v.notes.get("Home")
if home:
    seen, stack = {"Home"}, ["Home"]
    while stack:
        for target, _ in v.links(v.notes[stack.pop()]):
            k = v.alias.get(target.lower())
            if k and k not in seen:
                seen.add(k); stack.append(k)
    for name in v.notes:
        if name not in seen:
            warns.append(f"{name}: not reachable from Home (run scripts/build_home.py)")
else:
    errors.append("Home.md missing")

for w in warns:
    print("WARN ", w)
for e in errors:
    print("ERROR", e)
print(f"{len(v.notes)} notes, {len(errors)} errors, {len(warns)} warnings")
sys.exit(1 if errors else 0)
