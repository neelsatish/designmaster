#!/usr/bin/env python3
"""Design rules: named, versioned style files made by the Design rule builder (see the vault).

  python scripts/rule.py init                              create ./designmaster/ (rules live in designmaster/rules/)
  python scripts/rule.py swatches                          write designmaster/quiz.html: the quiz directions, drawn live
  python scripts/rule.py new "<Name>" [--base-style S] [--test]   start <slug>/v1/RULE.md (a draft); --test marks a trial rule
  python scripts/rule.py test <slug> [--off]               mark a rule as a test (never applied unless named), or clear it
  python scripts/rule.py list                              every rule with its current version and status
  python scripts/rule.py path <slug>                       print the current RULE.md path
  python scripts/rule.py check <slug>                      required tokens, contrast, TODOs, edits to a locked version
  python scripts/rule.py preview <slug> [--headline H] [--lead L]   build the six-screen preview.html
  python scripts/rule.py prompt <slug>                     print an image-model prompt for the six-screen mockup sheet
  python scripts/rule.py lock <slug>                       check, then lock the current version
  python scripts/rule.py bump <slug>                       copy the current version to a new draft (v2, v3, ...)

Use --root DIR to point at a designmaster folder other than ./designmaster. Standard library only."""
import argparse, datetime, hashlib, json, re, shutil, sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from contrast import ratio  # noqa: E402

TEMPLATE = SKILL / "vault" / "Templates" / "Design rule.md"
PREVIEW = SKILL / "assets" / "rule-preview.html"
REQUIRED = ["bg", "surface", "raised", "border", "ink", "ink-2", "accent", "accent-hover", "on-accent", "success",
            "danger", "font-display", "font-text", "font-mono", "radius-sm", "radius", "radius-lg", "border-w",
            "shadow", "ease-out", "dur-1", "dur-2", "dur-3"]
GENERIC_FONTS = {"system-ui", "sans-serif", "serif", "monospace", "ui-monospace", "ui-sans-serif", "ui-serif", "georgia",
                 "arial", "helvetica", "times new roman", "courier", "courier new", "segoe ui", "cantarell", "menlo",
                 "consolas", "-apple-system", "blinkmacsystemfont", "inherit"}
README = """# designmaster

Design rules made with the design-master skill. Each folder in `rules/` is one named rule:

- `rule.json`: the name, the versions and which one is current
- `v1/RULE.md`: the rule itself (tokens, typography, colour, layout, motion, components, voice, bans, references)
- `v1/references/`: the reference images and the values pulled from reference pages
- `v1/preview.html` or a mockup image: the six-screen preview

A locked version is never edited. Changes go into a new version (`rule.py bump`).
To use a rule, say "use <rule name>" in any design prompt.
"""

TEST_LINE = "> **TEST RULE.** Made to try out the skill. Never apply it to any other work unless the person names it in that request."
today = lambda: datetime.date.today().isoformat()
slugify = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "rule"
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


class Rules:
    def __init__(self, root):
        self.root = Path(root)
        self.dir = self.root / "rules"

    def meta_path(self, slug):
        return self.dir / slug / "rule.json"

    def load(self, slug):
        p = self.meta_path(slug)
        if not p.exists():
            # allow the rule's name instead of its slug
            alt = self.meta_path(slugify(slug))
            if not alt.exists():
                sys.exit(f"No rule '{slug}' in {self.dir}. Run: rule.py list")
            p = alt
        return json.loads(p.read_text(encoding="utf-8"))

    def save(self, m):
        self.meta_path(m["slug"]).write_text(json.dumps(m, indent=2) + "\n", encoding="utf-8")

    def vdir(self, m, v=None):
        return self.dir / m["slug"] / f"v{v or m['current']}"

    def cur(self, m):
        return next(x for x in m["versions"] if x["v"] == m["current"])


def tokens(rule_md):
    m = re.search(r"^## Tokens\s*$.*?```css\n(.*?)```", rule_md, re.S | re.M)
    if not m:
        return None, {}
    block = m.group(1)
    return block, dict((k, v.strip()) for k, v in re.findall(r"--([\w-]+)\s*:\s*([^;]+);", block))


def first_family(stack):
    f = stack.split(",")[0].strip().strip("'\"")
    return None if f.lower() in GENERIC_FONTS or f.upper() == "TODO" else f


def check(rules, m, quiet=False):
    errs, warns = [], []
    path = rules.vdir(m) / "RULE.md"
    text = path.read_text(encoding="utf-8")
    block, t = tokens(text)
    if block is None:
        errs.append("no ```css block under '## Tokens'")
    for k in REQUIRED:
        if k not in t:
            errs.append(f"token --{k} missing")
        elif "TODO" in t[k]:
            errs.append(f"token --{k} is still TODO")
    hexes = {k: v for k, v in t.items() if re.fullmatch(r"#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?", v)}
    for fg, bgs, need in (("ink", ("bg", "surface", "raised"), 4.5), ("ink-2", ("bg", "surface"), 4.5),
                          ("on-accent", ("accent",), 4.5), ("accent", ("bg",), 3.0), ("danger", ("surface",), 4.5)):
        for bg in bgs:
            if fg in hexes and bg in hexes:
                r = ratio(hexes[fg], hexes[bg])
                if r < need:
                    errs.append(f"--{fg} on --{bg} is {r:.2f}:1, needs {need}:1")
            elif fg in t and bg in t and "TODO" not in t[fg] + t[bg]:
                warns.append(f"--{fg} / --{bg} not plain hex, contrast not checked")
    todos = len(re.findall(r"\bTODO\b", text))
    if todos:
        errs.append(f"{todos} TODO left in RULE.md")
    for section in ("Typography", "Colour", "Layout and spacing", "Shape and depth", "Motion", "Components", "Never (hard bans)", "References"):
        sm = re.search(r"^## " + re.escape(section) + r"\s*$(.*?)(?=^## |\Z)", text, re.S | re.M)
        if not sm or len(sm.group(1).strip()) < 40:
            errs.append(f"section '{section}' missing or too thin")
    refs = len(re.findall(r"^### R\d+", text, re.M))
    if refs < 3:
        warns.append(f"{refs} references recorded (aim for 3-5 or more)")
    v = rules.cur(m)
    if v["status"] == "locked" and v.get("sha256") and v["sha256"] != sha(path):
        errs.append(f"v{v['v']} is locked but RULE.md changed since: undo the edit, or run `rule.py bump {m['slug']}` and edit the new version")
    if not quiet:
        for w in warns:
            print("WARN ", w)
        for e in errs:
            print("ERROR", e)
        print(f"{m['name']} v{m['current']} ({v['status']}): {len(errs)} errors, {len(warns)} warnings")
    return errs


def cmd_init(rules):
    rules.dir.mkdir(parents=True, exist_ok=True)
    readme = rules.root / "README.md"
    if not readme.exists():
        readme.write_text(README, encoding="utf-8")
    print(f"Ready: {rules.root.resolve()}")


def cmd_new(rules, name, base, test=False):
    cmd_init(rules)
    slug = slugify(name)
    if rules.meta_path(slug).exists():
        sys.exit(f"Rule '{slug}' already exists. Use `rule.py bump {slug}` for a new version.")
    v1 = rules.dir / slug / "v1"
    (v1 / "references").mkdir(parents=True)
    body = TEMPLATE.read_text(encoding="utf-8")
    body = body[body.find("\n---", 4) + 4:].lstrip("\n")  # drop the vault frontmatter
    body = re.sub(r"\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]", r"\1", body)  # wikilinks -> plain text
    body = body.replace("{{NAME}}", name).replace("{{VERSION}}", "1").replace("{{DATE}}", today()).replace("{{BASE_STYLE}}", base or "TODO")
    (v1 / "RULE.md").write_text(body, encoding="utf-8")
    if test:
        body = body.replace("**Status:**", TEST_LINE + "\n\n**Status:**", 1)
        (v1 / "RULE.md").write_text(body, encoding="utf-8")
    rules.save({"name": name, "slug": slug, "created": today(), "base_style": base, "current": 1, "test": test,
                "versions": [{"v": 1, "status": "draft", "created": today()}]})
    print(v1 / "RULE.md")


def cmd_list(rules):
    if not rules.dir.exists():
        print("No designmaster/rules folder yet. Run: rule.py init"); return
    rows = 0
    for p in sorted(rules.dir.glob("*/rule.json")):
        m = json.loads(p.read_text(encoding="utf-8"))
        v = next(x for x in m["versions"] if x["v"] == m["current"])
        print(f"{m['slug']:24} {m['name']:28} v{m['current']}  {v['status']}{'  TEST' if m.get('test') else ''}  base: {m.get('base_style') or '-'}")
        rows += 1
    if not rows:
        print("No rules yet. Start one with the Design rule builder.")


def cmd_preview(rules, m, headline, lead):
    text = (rules.vdir(m) / "RULE.md").read_text(encoding="utf-8")
    block, t = tokens(text)
    missing = [k for k in REQUIRED if k not in t or "TODO" in t[k]]
    if missing:
        sys.exit("Fill these tokens first: " + ", ".join("--" + k for k in missing))
    fams = [f for f in (first_family(t["font-display"]), first_family(t["font-text"]), first_family(t["font-mono"])) if f]
    fams = list(dict.fromkeys(fams))
    link = ""
    if fams:
        q = "&".join("family=" + f.replace(" ", "+") + ":wght@400;500;600;700" for f in fams)
        link = (f'<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
                f'<link href="https://fonts.googleapis.com/css2?{q}&display=swap" rel="stylesheet">')
    ess = re.search(r"^\*\*Essence:\*\*\s*(.+)$", text, re.M)
    v = rules.cur(m)
    html = PREVIEW.read_text(encoding="utf-8")
    for k, val in {"{{TOKENS}}": ":root {\n" + block.split("{", 1)[1].rsplit("}", 1)[0].strip("\n") + "\n}" if "{" in block else block,
                   "{{FONT_LINK}}": link, "{{RULE_NAME}}": m["name"], "{{VERSION_LABEL}}": f"v{v['v']} {v['status']}",
                   "{{ESSENCE}}": ess.group(1).strip() if ess else "", "{{HEADLINE}}": headline, "{{LEAD}}": lead,
                   "{{EASE}}": t["ease-out"], "{{DUR}}": f"{t['dur-1']} / {t['dur-2']} / {t['dur-3']}"}.items():
        html = html.replace(k, val)
    out = rules.vdir(m) / "preview.html"
    out.write_text(html, encoding="utf-8")
    print(out)


def section(text, name, limit=600):
    """A section as plain prose for prompts: no markdown, no code, cut at a sentence end."""
    sm = re.search(r"^## " + re.escape(name) + r"\s*$(.*?)(?=^## |\Z)", text, re.S | re.M)
    if not sm:
        return ""
    t = re.sub(r"```.*?```", " ", sm.group(1), flags=re.S)
    t = re.sub(r"`([^`]*)`", r"\1", t)
    t = re.sub(r"\*\*|__|^\s*[-*]\s+|^\s*\d+\.\s+", "", t, flags=re.M)
    t = re.sub(r"--([\w-]+)", lambda m: (f"{m.group(1)} {TOK[m.group(1)]}" if re.fullmatch(r"#[0-9a-fA-F]{3,6}", TOK.get(m.group(1), "")) else m.group(1).replace("-", " ")), t)
    t = re.sub(r"\s+", " ", t).strip()
    if len(t) > limit:
        cut = t[:limit]
        end = max(cut.rfind(". "), cut.rfind("; "))
        t = cut[: end + 1] if end > limit // 3 else cut.rsplit(" ", 1)[0] + "."
    return t


TOK = {}


def cmd_prompt(rules, m):
    text = (rules.vdir(m) / "RULE.md").read_text(encoding="utf-8")
    _, t = tokens(text)
    TOK.update(t)
    ess = re.search(r"^\*\*Essence:\*\*\s*(.+)$", text, re.M)
    names = {"bg": "background", "surface": "panels", "raised": "raised panels", "ink": "text", "ink-2": "muted text", "accent": "accent", "border": "lines"}
    col = ", ".join(f"{names[k]} {t[k]}" for k in names if k in t)
    std = set(REQUIRED)
    extra = ", ".join(f"{k} {v}" for k, v in t.items() if k not in std and re.fullmatch(r"#[0-9a-fA-F]{3,6}", v))
    if extra:
        col += f"; also: {extra}"
    print(f"""A presentation sheet of six UI mockups for a design system called "{m['name']}", arranged in a 3x2 grid on a {t.get('bg', 'neutral')} background, 16:9, crisp and high resolution, flat front-on screenshots, no devices except the phone, no people. Each panel is labelled in small monospace text: 01 Landing, 02 Dashboard, 03 Card, 04 Form, 05 Mobile, 06 Motion.
Style: {ess.group(1).strip() if ess else ''}
Exact colours: {col}.
Colour use: {section(text, 'Colour', 500)}
Typography: headings in {first_family(t.get('font-display', '')) or 'the display face'}, body in {first_family(t.get('font-text', '')) or 'the text face'}, numbers in {first_family(t.get('font-mono', '')) or 'a monospace'}. {section(text, 'Typography', 400)}
Shape and depth: corner radius {t.get('radius', '?')}, borders {t.get('border-w', '?')}, shadow {t.get('shadow', 'none')}. {section(text, 'Shape and depth', 450)}
Imagery: {section(text, 'Imagery and icons', 300)}
Per screen: {section(text, 'Mockup set notes', 600)}
Screens: 01 a landing hero with headline, lead, primary and secondary button and a hero visual; 02 an app dashboard with sidebar, three stat tiles, a bar chart and a short table; 03 one product card with image, title, price and button; 04 a sign-up form with labels, one field showing an error, a checkbox and a submit button; 05 a phone screen with header, list and bottom tab bar; 06 three frames of a headline entrance animation side by side with a toggle switch.
Avoid: {section(text, 'Never (hard bans)', 500)} Also avoid lorem ipsum, gibberish text, emoji icons, purple-blue gradients, and inconsistent styles between panels.""")


def cmd_lock(rules, m):
    if check(rules, m):
        sys.exit("Not locked: fix the errors above first.")
    v = rules.cur(m)
    if v["status"] == "locked":
        print(f"{m['name']} v{v['v']} is already locked."); return
    path = rules.vdir(m) / "RULE.md"
    text = path.read_text(encoding="utf-8")
    text = re.sub(r"\*\*Status:\*\* draft v(\d+)", rf"**Status:** locked v\1 ({today()})", text, count=1)
    path.write_text(text, encoding="utf-8")
    v.update(status="locked", locked=today(), sha256=sha(path))
    rules.save(m)
    print(f"Locked {m['name']} v{v['v']}. Say 'use {m['name']}' in any design prompt.")


def cmd_test(rules, m, on):
    """Flag a rule as a test. The flag lives in rule.json (and a banner in the draft RULE.md), so a locked version is not edited."""
    m["test"] = on
    rules.save(m)
    p = rules.vdir(m) / "RULE.md"
    if rules.cur(m)["status"] == "draft":
        text = p.read_text(encoding="utf-8").replace(TEST_LINE + "\n\n", "")
        if on:
            text = text.replace("**Status:**", TEST_LINE + "\n\n**Status:**", 1)
        p.write_text(text, encoding="utf-8")
    print(f"{m['name']}: test {'on' if on else 'off'}" + (" (never applied unless named)" if on else ""))


def cmd_bump(rules, m):
    old = rules.vdir(m)
    n = max(x["v"] for x in m["versions"]) + 1
    new = rules.vdir(m, n)
    shutil.copytree(old, new, ignore=shutil.ignore_patterns("preview.html", "*.png", "*.jpg", "*.webp"), dirs_exist_ok=False)
    for f in (old / "references").glob("*"):
        if f.is_file() and not (new / "references" / f.name).exists():
            shutil.copy2(f, new / "references" / f.name)
    p = new / "RULE.md"
    text = p.read_text(encoding="utf-8")
    text = re.sub(r"\*\*Status:\*\* \w+ v\d+[^·]*", f"**Status:** draft v{n} ", text, count=1)
    text = text.rstrip() + f"\n- v{n} ({today()}): started from v{m['current']}. TODO: say what changed.\n"
    p.write_text(text, encoding="utf-8")
    m["versions"].append({"v": n, "status": "draft", "created": today(), "from": m["current"]})
    m["current"] = n
    rules.save(m)
    print(p)


def cmd_swatches(rules):
    sys.path.insert(0, str(SKILL / "scripts"))
    from vault import Vault
    vlt = Vault()
    groups = [("Clean and modern", ["Swiss Minimal", "SaaS Clean", "Editorial Magazine", "Luxury Minimal"]),
              ("Warm and natural", ["Paper and Ink", "Organic Natural", "Japanese Minimal", "Hand-Drawn Sketch"]),
              ("Dark and technical", ["Monochrome Dark", "Terminal CLI", "Cyberpunk HUD", "Cosmic Sci-Fi"]),
              ("Expressive", ["Neo-Brutalism", "Playful Toy", "Gen Z Maximal", "Pixel Arcade", "Vaporwave Y2K", "Retro Futurism"])]
    def tok(name):
        n = vlt.get(name)
        m = re.search(r"```css\n:root \{ (.*?) \}", n["body"], re.S)
        d = dict(re.findall(r"--([\w-]+):\s*([^;]+);", m.group(1) if m else ""))
        hexes = [v for v in d.values() if re.fullmatch(r"#[0-9a-fA-F]{3,6}", v.strip())]
        bg = d.get("bg") or d.get("paper") or (hexes[0] if hexes else "#ffffff")
        ink = d.get("ink") or d.get("text") or "#111111"
        if ratio(ink, bg) < 4.5:
            ink = "#111111" if ratio("#111111", bg) > ratio("#f5f5f5", bg) else "#f5f5f5"
        acc = d.get("accent") or d.get("brand") or next((v for k, v in d.items() if v.startswith("#") and k not in ("bg", "ink", "paper", "text", "surface", "muted")), "#888888")
        rad = d.get("radius", "8px")
        return bg, ink, acc, rad, n["body"].split("\n\n")[1][:160]
    cards = []
    for title, names in groups:
        cards.append(f"<h2>{title}</h2><div class=row>")
        for nm in names:
            bg, ink, acc, rad, ess = tok(nm)
            cards.append(f'<article style="background:{bg};color:{ink};border-radius:{rad}"><h3>{nm}</h3><p>{ess}</p>'
                         f'<span class=btn style="background:{acc};border-radius:{rad}"></span></article>')
        cards.append("</div>")
    html = ("<!doctype html><html lang=en><head><meta charset=utf-8><meta name=viewport content='width=device-width, initial-scale=1'>"
            "<title>Style quiz: directions</title><style>body{margin:0;padding:40px 24px;font:15px/1.5 system-ui,sans-serif;background:#f4f4f2;color:#111}"
            "h1{margin:0 0 4px}h2{margin:36px 0 12px;font-size:18px}.row{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}"
            "article{padding:20px;min-height:170px;border:1px solid rgba(0,0,0,.12);display:flex;flex-direction:column;gap:8px}"
            "article h3{margin:0;font-size:19px}article p{margin:0;font-size:13px;opacity:.85;flex:1}.btn{width:96px;height:28px;display:block}"
            "</style></head><body><h1>Style quiz: the directions</h1><p>Pick the ones that feel closest. Each card is drawn in that style's own colours.</p>"
            + "".join(cards) + "</body></html>")
    rules.root.mkdir(parents=True, exist_ok=True)
    out = rules.root / "quiz.html"
    out.write_text(html, encoding="utf-8")
    print(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", default="designmaster")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("init"); sub.add_parser("list"); sub.add_parser("swatches")
    n = sub.add_parser("new"); n.add_argument("name"); n.add_argument("--base-style"); n.add_argument("--test", action="store_true")
    t = sub.add_parser("test"); t.add_argument("slug"); t.add_argument("--off", action="store_true")
    for c in ("path", "check", "prompt", "lock", "bump"):
        sub.add_parser(c).add_argument("slug")
    p = sub.add_parser("preview"); p.add_argument("slug")
    p.add_argument("--headline", default="Invoices for small studios")
    p.add_argument("--lead", default="Send a quote, get paid, and see what is late. One screen, no spreadsheets.")
    a = ap.parse_args()
    r = Rules(a.root)
    if a.cmd == "init": cmd_init(r)
    elif a.cmd == "list": cmd_list(r)
    elif a.cmd == "swatches": cmd_swatches(r)
    elif a.cmd == "new": cmd_new(r, a.name, a.base_style, a.test)
    else:
        m = r.load(a.slug)
        if a.cmd == "path": print(r.vdir(m) / "RULE.md")
        elif a.cmd == "check": sys.exit(1 if check(r, m) else 0)
        elif a.cmd == "preview": cmd_preview(r, m, a.headline, a.lead)
        elif a.cmd == "prompt": cmd_prompt(r, m)
        elif a.cmd == "lock": cmd_lock(r, m)
        elif a.cmd == "bump": cmd_bump(r, m)
        elif a.cmd == "test": cmd_test(r, m, not a.off)


if __name__ == "__main__":
    main()
