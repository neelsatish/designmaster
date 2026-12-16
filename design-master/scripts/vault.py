#!/usr/bin/env python3
"""Query the design-master Obsidian vault.

  python scripts/vault.py match "<brief>"            rank product types and styles for a brief
  python scripts/vault.py pack  "<brief>" [options]  print a context pack: every note the build needs
  python scripts/vault.py note  "<name>[#Heading]"   print one note or one section of it
  python scripts/vault.py search "<terms>"           rank all notes by relevance
  python scripts/vault.py list [--type style]        list notes, optionally by type

pack options: --style NAME, --product NAME, --video, --max-chars N (default 60000),
              --rule SLUG [--rules-root DIR]  put a saved design rule first; it wins over the style
Standard library only.
"""
import argparse, re, sys
from pathlib import Path

VAULT = Path(__file__).resolve().parent.parent / "vault"
LINK = re.compile(r"\[\[([^\]|#]+)(?:#([^\]|]+))?(?:\|[^\]]+)?\]\]")
VIDEO_WORDS = ("video", "remotion", "explainer", "reel", "short", "shorts", "trailer", "title sequence", "animation", "animated", "motion graphic", "youtube", "tiktok")


def parse(path):
    text = path.read_text(encoding="utf-8")
    meta, body = {}, text
    if text.startswith("---\n"):
        end = text.find("\n---", 4)
        if end != -1:
            for line in text[4:end].splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    v = v.strip()
                    if v.startswith("[") and v.endswith("]"):
                        v = [x.strip() for x in v[1:-1].split(",") if x.strip()]
                    meta[k.strip()] = v
            body = text[end + 4:].lstrip("\n")
    return meta, body


class Vault:
    def __init__(self, root=VAULT):
        self.notes = {}
        self.alias = {}
        for p in sorted(root.rglob("*.md")):
            if ".obsidian" in p.parts:
                continue
            meta, body = parse(p)
            n = {"name": p.stem, "path": p, "meta": meta, "body": body, "folder": p.parent.name}
            self.notes[p.stem] = n
            for key in [p.stem] + list(meta.get("aliases") or []):
                self.alias[key.lower()] = p.stem

    def get(self, name):
        key = self.alias.get(name.strip().lower())
        if key:
            return self.notes[key]
        # loose match: unique prefix or containment
        hits = [k for k in self.notes if name.lower() in k.lower()]
        return self.notes[hits[0]] if len(hits) == 1 else None

    def by_type(self, t):
        return [n for n in self.notes.values() if n["meta"].get("type") == t]

    @staticmethod
    def section(body, heading):
        m = re.search(r"^#{2,3} " + re.escape(heading) + r"\s*$", body, re.M)
        if not m:
            return None
        rest = body[m.end():]
        nxt = re.search(r"^#{1,2} ", rest, re.M)
        return (m.group(0) + rest[: nxt.start() if nxt else len(rest)]).strip()

    def links(self, note):
        return [(a.strip(), (h or "").strip() or None) for a, h in LINK.findall(note["body"])]


def has_phrase(text, phrase):
    phrase = phrase.lower().strip()
    return bool(phrase) and re.search(r"(?<![a-z0-9])" + re.escape(phrase) + r"(?:s|es)?(?![a-z0-9])", text) is not None


def words(text):
    return set(re.findall(r"[a-z0-9][a-z0-9\-]+", text.lower()))


def score(note, brief):
    """Return (score, reasons) for how well a note fits a brief."""
    b = brief.lower()
    bw = words(b)
    m = note["meta"]
    s, why = 0.0, []
    for name in [note["name"]] + list(m.get("aliases") or []):
        if has_phrase(b, name):
            s += 8; why.append(f"named '{name}'")
    for kw in m.get("keywords") or []:
        if has_phrase(b, kw):
            s += 3; why.append(kw)
    for bf in m.get("best_for") or []:
        overlap = words(bf) & bw - {"and", "for", "the", "apps", "app", "pages", "page", "sites", "site"}
        if overlap:
            s += 2 * len(overlap); why.append("fits " + bf)
    for av in m.get("avoid_for") or []:
        overlap = words(av) & bw - {"and", "for", "the", "apps", "app", "anything", "pages", "page"}
        if overlap:
            s -= 4 * len(overlap); why.append("avoid: " + av)
    body_hits = len(words(note["body"]) & bw)
    s += min(body_hits * 0.15, 3)
    return s, why


def rank(vault, brief, notes, product=None):
    out = []
    for n in notes:
        s, why = score(n, brief)
        if product and n["meta"].get("type") == "style":
            listed = product["meta"].get("styles") or []
            if n["name"] in listed:
                bonus = 6 - listed.index(n["name"]) * 1.5
                s += bonus; why.append(f"listed for {product['name']}")
        out.append((s, n, why))
    out.sort(key=lambda x: (-x[0], x[1]["name"]))
    return out


def knobs(n):
    m = n["meta"]
    return f"energy {m.get('energy','?')}, motion {m.get('motion','?')}, density {m.get('density','?')}, {m.get('mode','?')}"


def cmd_match(v, brief, top=5):
    prods = rank(v, brief, v.by_type("product"))
    print("PRODUCT TYPES")
    for s, n, why in prods[:3]:
        print(f"  {s:5.1f}  {n['name']}  ({', '.join(why[:4]) or 'weak match'})")
    product = prods[0][1] if prods and prods[0][0] > 0 else None
    print("\nSTYLES" + (f" (boosted by product: {product['name']})" if product else ""))
    for s, n, why in rank(v, brief, v.by_type("style"), product)[:top]:
        print(f"  {s:5.1f}  {n['name']}  [{knobs(n)}]  ({', '.join(why[:4]) or 'weak match'})")


def cmd_pack(v, brief, style=None, product=None, video=False, max_chars=60000, rule=None, rules_root="designmaster"):
    b = brief.lower()
    rule_text, rule_label = None, None
    if rule:
        import json
        rd = Path(rules_root) / "rules"
        meta = next((json.loads(m.read_text(encoding="utf-8")) for m in rd.glob("*/rule.json")
                     if rule.lower() in (m.parent.name, json.loads(m.read_text(encoding="utf-8"))["name"].lower())), None)
        if not meta:
            sys.exit(f"No design rule '{rule}' in {rd}. Run: rule.py list")
        # builds use the newest locked version; a draft is used only when nothing is locked yet
        locked = [x for x in meta["versions"] if x["status"] == "locked"]
        cur = max(locked, key=lambda x: x["v"]) if locked else next(x for x in meta["versions"] if x["v"] == meta["current"])
        rule_text = (rd / meta["slug"] / f"v{cur['v']}" / "RULE.md").read_text(encoding="utf-8")
        rule_label = f"{meta['name']} v{cur['v']} ({cur['status']}{', not locked yet' if not locked else ''})"
        if meta.get("test"):
            rule_label += ", TEST rule: use only because it was named in this request"
        if not style and meta.get("base_style"):
            style = meta["base_style"]
    prod = v.get(product) if product else None
    if product and not prod:
        sys.exit(f"No product note named '{product}'.")
    if not prod:
        ranked = rank(v, brief, v.by_type("product"))
        prod = ranked[0][1] if ranked and ranked[0][0] > 0 else v.get("SaaS landing page")
    st = v.get(style) if style else None
    if style and not st:
        sys.exit(f"No style note named '{style}'.")
    if not st:
        st = rank(v, brief, v.by_type("style"), prod)[0][1]
    video = video or prod["name"] == "Video and motion piece" or any(has_phrase(b, w) for w in VIDEO_WORDS)
    motion_level = int(st["meta"].get("motion", 5))

    # (priority, name, heading) - lower priority number is kept first when over budget
    want = [(0, "One-shot loop", None), (0, prod["name"], None), (0, st["name"], None),
            (1, "Lessons log", None), (1, "Neel house rules", None), (1, "AI slop tells", None),
            (1, "Design gate", None), (1, "Copy that sounds human", None), (1, "Design tokens", None),
            (1, "Design brief", None), (2, "Brief intake", None), (2, "Choosing a style", None)]
    for name, head in v.links(st):
        if name in ("Palettes", "Font pairings"):
            want.append((0, name, head))
    want += [(2, "Motion principles", None), (2, "Easing and duration", None), (2, "Micro-interactions", None),
             (3, "Entrances and page load", None), (3, "Typography", None), (3, "Layout composition", None),
             (3, "Spacing and grid", None), (3, "Contrast and accessibility", None), (4, "Reduced motion", None)]
    if motion_level >= 6:
        want += [(3, "Kinetic type motion", None), (3, "Scroll-driven motion", None), (4, "GSAP recipes", None)]
    if video:
        want += [(0, "Motion graphics for video", None), (1, "Remotion video", None), (2, "OpenCodeVideo - motion lessons", None)]
    for note in (st, prod):
        for name, head in v.links(note):
            t = (v.get(name) or {}).get("meta", {}).get("type")
            if t in ("component", "foundation", "motion", "house", "recipe"):
                want.append((4, name, head))
    if not video:
        want.append((5, "tokens.css starter", None))
        want.append((5, "motion.css layer", None))

    seen, parts, omitted, total = set(), [], [], 0
    for pri, name, head in sorted(want, key=lambda x: x[0]):
        key = (name, head)
        if key in seen or (name, None) in seen:
            continue
        seen.add(key)
        n = v.get(name)
        if not n:
            continue
        text = Vault.section(n["body"], head) if head else n["body"]
        if not text:
            continue
        label = f"{n['name']}#{head}" if head else n["name"]
        chunk = f"\n<!-- note: {label} -->\n{text.strip()}\n"
        if total + len(chunk) > max_chars and pri > 0:
            omitted.append(label); continue
        parts.append(chunk); total += len(chunk)

    if rule_text:
        parts.insert(0, f"\n<!-- design rule: {rule_label}. It wins over every note below where they differ. -->\n{rule_text.strip()}\n")
    print(f"# Context pack\n\nBrief: {brief}\nRule: {rule_label or 'none'}\nProduct: {prod['name']}\nStyle: {st['name']} ({knobs(st)})"
          f"\nVideo: {'yes' if video else 'no'}\nNotes: {len(parts)}, {total} chars")
    print("".join(parts))
    if omitted:
        print(f"\n<!-- over budget, not included (read with `vault.py note`): {', '.join(omitted)} -->")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    m = sub.add_parser("match"); m.add_argument("brief"); m.add_argument("--top", type=int, default=5)
    p = sub.add_parser("pack"); p.add_argument("brief"); p.add_argument("--style"); p.add_argument("--product")
    p.add_argument("--video", action="store_true"); p.add_argument("--max-chars", type=int, default=60000)
    p.add_argument("--rule"); p.add_argument("--rules-root", default="designmaster")
    n = sub.add_parser("note"); n.add_argument("name")
    s = sub.add_parser("search"); s.add_argument("terms"); s.add_argument("--top", type=int, default=10)
    l = sub.add_parser("list"); l.add_argument("--type")
    a = ap.parse_args()
    v = Vault()
    if a.cmd == "match":
        cmd_match(v, a.brief, a.top)
    elif a.cmd == "pack":
        cmd_pack(v, a.brief, a.style, a.product, a.video, a.max_chars, a.rule, a.rules_root)
    elif a.cmd == "note":
        name, _, head = a.name.partition("#")
        note = v.get(name)
        if not note:
            sys.exit(f"No note named '{name}'. Try: vault.py search \"{name}\"")
        text = Vault.section(note["body"], head) if head else note["body"]
        if text is None:
            sys.exit(f"No heading '{head}' in {note['name']}.")
        print(text)
    elif a.cmd == "search":
        for sc, note, why in rank(v, a.terms, v.notes.values())[: a.top]:
            if sc > 0:
                print(f"{sc:5.1f}  {note['name']}  ({note['meta'].get('type','?')})  {', '.join(why[:3])}")
    elif a.cmd == "list":
        for note in sorted(v.notes.values(), key=lambda x: (x["folder"], x["name"])):
            if not a.type or note["meta"].get("type") == a.type:
                print(f"{note['folder']:16} {note['name']}")


if __name__ == "__main__":
    main()
