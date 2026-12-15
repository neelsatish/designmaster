#!/usr/bin/env python3
"""WCAG 2.x contrast checks.

  python scripts/contrast.py "#5c4132" "#f7f1e7"        one pair
  python scripts/contrast.py --css page.html            text tokens vs ground tokens found in :root
  python scripts/contrast.py --palettes                 every palette in the vault (ink and muted on ground and surface)

AA: 4.5 body, 3.0 large text and UI parts. Exit 1 when a checked pair fails AA. Standard library only."""
import re, sys
from pathlib import Path

def rgb(h):
    h = h.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

def lum(h):
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (f(c) for c in rgb(h))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def ratio(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)

def verdict(r, need=4.5):
    return "PASS" if r >= need else ("LARGE-ONLY" if r >= 3 else "FAIL")

TEXT = ("ink", "text", "fg", "foreground", "muted", "ink-2", "text-muted", "on-accent", "on-primary")
GROUND = ("bg", "background", "surface", "raised", "paper", "panel", "tile", "card")

def check_css(path):
    src = Path(path).read_text(encoding="utf-8")
    vars_ = dict(re.findall(r"--([\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\b", src))
    texts = {k: v for k, v in vars_.items() if any(k == t or k.startswith(t + "-") or k.endswith("-" + t) for t in TEXT)}
    grounds = {k: v for k, v in vars_.items() if any(k == g or k.startswith(g + "-") or k.endswith("-" + g) for g in GROUND)}
    bad = 0
    for tk, tv in texts.items():
        pairs = [("accent", vars_["accent"])] if tk.startswith("on-") and "accent" in vars_ else grounds.items()
        for gk, gv in pairs:
            r = ratio(tv, gv); v = verdict(r); bad += v == "FAIL"
            print(f"{v:10} {r:5.2f}  --{tk} {tv} on --{gk} {gv}")
    if not texts:
        print("No text/ground hex tokens found; pass pairs directly.")
    return bad

def check_palettes():
    p = Path(__file__).resolve().parent.parent / "vault" / "60 Palettes" / "Palettes.md"
    bad = 0
    for name, line in re.findall(r"^## (.+)\n`([^`]+)`", p.read_text(encoding="utf-8"), re.M):
        g, s, ink, muted, acc = [x.strip() for x in line.split("/")]
        for label, fg in (("ink", ink), ("muted", muted)):
            for gl, bg in (("ground", g), ("surface", s)):
                r = ratio(fg, bg); v = verdict(r); bad += v == "FAIL" or (label == "ink" and v != "PASS")
                if v != "PASS":
                    print(f"{v:10} {r:5.2f}  {name}: {label} {fg} on {gl} {bg}")
    print(f"palettes checked, {bad} failing pairs")
    return bad

if __name__ == "__main__":
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    if a[0] == "--css":
        sys.exit(1 if check_css(a[1]) else 0)
    if a[0] == "--palettes":
        sys.exit(1 if check_palettes() else 0)
    r = ratio(a[0], a[1])
    print(f"{r:.2f}:1  body {verdict(r)}  large/UI {'PASS' if r >= 3 else 'FAIL'}")
    sys.exit(0 if r >= 4.5 else 1)
