#!/usr/bin/env python3
"""Named, versioned design rules, kept in designmaster/rules/<slug>/.

  rule.py list                    every rule, its current version and status
  rule.py new "<Name>" [--test]   start v1 as a draft; --test marks a trial rule
  rule.py path <rule>             where the current RULE.md is
  rule.py check <rule>            contrast, unfinished parts, edits to a locked version
  rule.py lock <rule>             check, then freeze the current version
  rule.py bump <rule>             copy the current version into a new draft
  rule.py test <rule> [--off]     mark or unmark a rule as a trial

<rule> is a slug or a name. --root DIR points at a folder other than ./designmaster.
Standard library only."""
import argparse, datetime, hashlib, json, re, shutil, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from contrast import ratio  # noqa: E402

TEMPLATE = """# {name}

**Status:** draft v1 · **Created:** {date}

**Essence:** TODO: two sentences someone could build from without seeing anything else.

## Tokens
```css
:root {{
  --bg: TODO;
  --surface: TODO;
  --ink: TODO;
  --ink-2: TODO;
  --accent: TODO;
  --on-accent: TODO;
}}
```

TODO: the rest of the rule, under whatever headings suit it.

## Never
TODO

## References
TODO

## Changelog
- v1 ({date}): created.
"""
TEST_BANNER = "> **TEST RULE.** A trial. Use it only when the person names it in that request."
# (text, ground, minimum ratio): checked when a rule defines both
PAIRS = [("ink", "bg", 4.5), ("ink", "surface", 4.5), ("ink", "raised", 4.5), ("ink-2", "bg", 4.5),
         ("ink-2", "surface", 4.5), ("on-accent", "accent", 4.5), ("accent", "bg", 3.0), ("danger", "surface", 4.5)]
HEX = re.compile(r"#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})")


def today():
    return datetime.date.today().isoformat()


def slugify(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "rule"


def digest(path):
    # Line endings are normalised so a Windows checkout doesn't look like an edit.
    return hashlib.sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest()


class Rule:
    def __init__(self, folder):
        self.folder = folder
        self.meta = json.loads((folder / "rule.json").read_text(encoding="utf-8"))

    @property
    def current(self):
        return next(v for v in self.meta["versions"] if v["v"] == self.meta["current"])

    @property
    def path(self):
        return self.folder / f"v{self.meta['current']}" / "RULE.md"

    def save(self):
        (self.folder / "rule.json").write_text(json.dumps(self.meta, indent=2) + "\n", encoding="utf-8")

    def label(self):
        return f"{self.meta['name']} v{self.meta['current']} ({self.current['status']})"


def find(rules, name):
    folder = rules / slugify(name)
    if not (folder / "rule.json").exists():
        sys.exit(f"No rule '{name}' in {rules}. Run: rule.py list")
    return Rule(folder)


def check(rule):
    text = rule.path.read_text(encoding="utf-8")
    problems = []
    block = re.search(r"^## Tokens\s*$.*?```css\n(.*?)```", text, re.S | re.M)
    tokens = {k: v.strip() for k, v in re.findall(r"--([\w-]+)\s*:\s*([^;]+);", block.group(1))} if block else {}
    if not tokens:
        problems.append("no css block with tokens under '## Tokens'")
    for fg, bg, need in PAIRS:
        a, b = tokens.get(fg, ""), tokens.get(bg, "")
        if HEX.fullmatch(a) and HEX.fullmatch(b):
            if ratio(a, b) < need:
                problems.append(f"--{fg} on --{bg} is {ratio(a, b):.2f}:1, needs {need}:1")
        elif a and b and "TODO" not in a + b:
            print(f"note: --{fg} on --{bg} isn't plain hex, so its contrast wasn't checked")
    todos = len(re.findall(r"\bTODO\b", text))
    if todos:
        problems.append(f"{todos} TODO left")
    if not re.search(r"^## Never", text, re.M):
        problems.append("no 'Never' section: the dislikes have to be written down")
    locked = rule.current.get("sha256")
    if rule.current["status"] == "locked" and locked and locked != digest(rule.path):
        problems.append(f"this version is locked but was edited: undo that, or run `rule.py bump {rule.meta['slug']}`")
    for p in problems:
        print("fix:", p)
    print(f"{rule.label()}: {'ok' if not problems else f'{len(problems)} to fix'}")
    return not problems


def new(rules, name, test):
    folder = rules / slugify(name)
    if folder.exists():
        sys.exit(f"'{folder.name}' already exists. For a new version: rule.py bump {folder.name}")
    (folder / "v1" / "references").mkdir(parents=True)
    text = TEMPLATE.format(name=name, date=today())
    if test:
        text = text.replace("**Status:**", TEST_BANNER + "\n\n**Status:**", 1)
    (folder / "v1" / "RULE.md").write_text(text, encoding="utf-8")
    meta = {"name": name, "slug": folder.name, "created": today(), "current": 1,
            "versions": [{"v": 1, "status": "draft", "created": today()}], "test": test}
    (folder / "rule.json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(folder / "v1" / "RULE.md")


def lock(rule):
    if rule.current["status"] == "locked":
        sys.exit(f"{rule.label()} is already locked.")
    if not check(rule):
        sys.exit(1)
    n = rule.meta["current"]
    text = rule.path.read_text(encoding="utf-8")
    rule.path.write_text(text.replace(f"draft v{n}", f"locked v{n} ({today()})", 1), encoding="utf-8")
    rule.current.update(status="locked", locked=today(), sha256=digest(rule.path))
    rule.save()
    print(f"Locked {rule.meta['name']} v{n}.")


def bump(rule):
    old, n = rule.meta["current"], max(v["v"] for v in rule.meta["versions"]) + 1
    if rule.current["status"] != "locked":
        sys.exit(f"{rule.label()} is still a draft: edit it directly.")
    source, target = rule.path.parent, rule.folder / f"v{n}"
    target.mkdir()
    shutil.copy2(source / "RULE.md", target / "RULE.md")
    if (source / "references").exists():
        shutil.copytree(source / "references", target / "references")
    rule.meta["versions"].append({"v": n, "status": "draft", "created": today(), "from": old})
    rule.meta["current"] = n
    text = rule.path.read_text(encoding="utf-8")
    text = re.sub(r"\*\*Status:\*\* locked v\d+(?: \([\d-]+\))?", f"**Status:** draft v{n}", text, count=1)
    rule.path.write_text(text.rstrip() + f"\n- v{n} ({today()}): from v{old}. TODO: what changed.\n", encoding="utf-8")
    rule.save()
    print(rule.path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", default="designmaster")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    p = sub.add_parser("new"); p.add_argument("name"); p.add_argument("--test", action="store_true")
    for cmd in ("path", "check", "lock", "bump"):
        sub.add_parser(cmd).add_argument("rule")
    p = sub.add_parser("test"); p.add_argument("rule"); p.add_argument("--off", action="store_true")
    a = ap.parse_args()
    rules = Path(a.root) / "rules"

    if a.cmd == "list":
        found = [Rule(p.parent) for p in sorted(rules.glob("*/rule.json"))]
        for r in found:
            print(f"{r.meta['slug']}: {r.label()}{'  TEST' if r.meta.get('test') else ''}")
        if not found:
            print(f"No rules in {rules}.")
    elif a.cmd == "new":
        new(rules, a.name, a.test)
    else:
        rule = find(rules, a.rule)
        if a.cmd == "path":
            print(rule.path)
        elif a.cmd == "check":
            sys.exit(0 if check(rule) else 1)
        elif a.cmd == "lock":
            lock(rule)
        elif a.cmd == "bump":
            bump(rule)
        elif a.cmd == "test":
            rule.meta["test"] = not a.off
            rule.save()
            print(f"{rule.meta['name']}: {'test rule' if rule.meta['test'] else 'normal rule'}")


if __name__ == "__main__":
    main()
