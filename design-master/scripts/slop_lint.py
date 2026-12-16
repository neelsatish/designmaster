#!/usr/bin/env python3
"""Lint built UI for AI-slop tells and basic accessibility and motion hygiene.

  python scripts/slop_lint.py <file or folder> [...]

Reads .html .css .js .jsx .ts .tsx .vue .svelte .astro. ERROR lines must be fixed; WARN lines need a look.
Exit 1 when there is any ERROR. Standard library only. Rules are listed in vault/00 Process/AI slop tells.md."""
import re, sys
from pathlib import Path

EXT = {".html", ".htm", ".css", ".js", ".jsx", ".ts", ".tsx", ".vue", ".svelte", ".astro", ".mdx"}
SKIP_DIRS = {"node_modules", ".git", "dist", "build", ".next", "out", "coverage", "vendor"}
SLOP_WORDS = ["unlock", "unleash", "seamless", "seamlessly", "elevate", "empower", "supercharge", "revolutionary",
              "revolutionize", "cutting-edge", "game-changer", "game-changing", "next-level", "world-class",
              "best-in-class", "state-of-the-art", "synergy", "leverage", "delve", "tapestry", "effortless",
              "effortlessly", "transformative", "holistic", "unparalleled", "reimagine", "harness the power"]
STOCK = ["in today's fast-paced", "the future of", "say goodbye to", "whether you're", "join thousands",
         "trusted by teams worldwide", "look no further", "at your fingertips", "in just a few clicks", "made simple"]
PLACEHOLDER = re.compile(r"lorem ipsum|\[company name\]|\[your [a-z ]+\]|your company here|acme corp|john doe|jane doe", re.I)
GRADIENT = re.compile(r"#667eea|#764ba2|#6366f1[^;]*#a855f7|#8b5cf6[^;]*#3b82f6|from-(indigo|purple|violet)-\d00\s+(via-\S+\s+)?to-(purple|pink|blue|violet|indigo)-\d00", re.I)
EMOJI = re.compile("[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F000-\U0001F2FF]")
MOTION = re.compile(r"@keyframes|animation\s*:|transition\s*:|\btransition-|\banimate-|gsap\.|motion\.|useSpring|requestAnimationFrame")
REDUCED = re.compile(r"prefers-reduced-motion|motion-reduce:|motion-safe:|reducedMotion|useReducedMotion|matchMedia\([^)]*reduce", re.I)

def files(args):
    for a in args:
        p = Path(a)
        if p.is_file():
            yield p
        elif p.is_dir():
            for f in p.rglob("*"):
                if f.suffix in EXT and f.is_file() and not (set(f.parts) & SKIP_DIRS):
                    yield f

def visible_text(src):
    src = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", src, flags=re.S | re.I)
    src = re.sub(r"<!--.*?-->", " ", src, flags=re.S)
    return re.sub(r"<[^>]+>", " ", src)

def lint(paths):
    out = []
    corpus = ""
    for f in paths:
        src = f.read_text(encoding="utf-8", errors="ignore")
        corpus += src
        lines = src.splitlines()
        def hit(level, rx, msg, flags=0):
            for i, line in enumerate(lines, 1):
                if re.search(rx, line, flags):
                    out.append((level, f"{f}:{i}", msg))
        hit("ERROR", GRADIENT, "default AI purple/blue gradient: use the brand or a vault palette")
        hit("ERROR", PLACEHOLDER, "placeholder copy left in")
        hit("ERROR", r"transition\s*:\s*all\b|\btransition-all\b", "transition: all - name the properties")
        hit("ERROR", r"user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?![.\d])", "zoom disabled in viewport meta")
        hit("WARN", r"font-size\s*:\s*(\d|1[01])px", "text under 12px")
        hit("WARN", r"@keyframes[^{]*\{[^}]*\b(width|height|top|left|margin)\s*:", "keyframes animate layout properties; use transform")
        hit("WARN", r"transition(-property)?\s*:[^;]*\b(width|height|top|left|margin)\b", "transition on a layout property; use transform")
        hit("WARN", r"z-index\s*:\s*\d{4,}", "z-index 1000+: use a z-index scale")
        hit("WARN", r"<div[^>]*\bon[cC]lick=", "clickable div: use <button> or <a>")
        for i, line in enumerate(lines, 1):
            if EMOJI.search(line) and re.search(r"<(button|h[1-6]|li|a|span|div|p)\b|icon|label|title", line, re.I):
                out.append(("ERROR", f"{f}:{i}", "emoji used in UI: use an icon set (Lucide, Phosphor) or remove"))
            if re.search(r"<img\b(?![^>]*\balt=)", line, re.I):
                out.append(("ERROR", f"{f}:{i}", "<img> without alt"))
            if re.search(r"outline\s*:\s*(none|0)\b", line) and not re.search(r"focus-visible", src):
                out.append(("ERROR", f"{f}:{i}", "outline removed with no :focus-visible style anywhere"))
        text = visible_text(src).lower() if f.suffix in (".html", ".htm", ".vue", ".svelte", ".astro", ".jsx", ".tsx", ".mdx") else ""
        for w in SLOP_WORDS:
            n = len(re.findall(r"(?<![a-z-])" + re.escape(w) + r"(?![a-z-])", text))
            if n:
                out.append(("ERROR", str(f), f"slop word '{w}' x{n}: write the fact it stands in for"))
        for s in STOCK:
            if s in text:
                out.append(("WARN", str(f), f"stock line '{s}...'"))
        if f.suffix in (".html", ".htm") and "<head" in src.lower():
            if "name=\"viewport\"" not in src and "name='viewport'" not in src:
                out.append(("ERROR", str(f), "no viewport meta"))
            if not re.search(r"<html[^>]*\blang=", src, re.I):
                out.append(("WARN", str(f), "<html> has no lang"))
            if len(re.findall(r"<h1\b", src, re.I)) != 1:
                out.append(("WARN", str(f), f"{len(re.findall(r'<h1', src, re.I))} <h1> elements (want exactly 1)"))
    # project-wide checks
    if MOTION.search(corpus) and not REDUCED.search(corpus):
        out.append(("ERROR", "project", "motion found but no reduced-motion handling (see vault Reduced motion)"))
    fams = re.findall(r"font-family\s*:\s*([^;}{]+)", corpus)
    if fams and all(re.match(r"\s*[\"']?inter\b", x, re.I) for x in fams):
        out.append(("WARN", "project", "Inter is the only typeface: was it chosen, or defaulted? (vault Font pairings)"))
    fade_ups = len(re.findall(r"(fade-?up|fadeInUp|data-aos|whileInView|reveal-on-scroll)", corpus))
    if fade_ups > 3:
        out.append(("WARN", "project", f"{fade_ups} scroll reveals: motion belongs to the hero, one moment and the response layer"))
    return out

if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    fs = list(files(sys.argv[1:]))
    res = lint(fs)
    for level, where, msg in res:
        print(f"{level:5} {where}  {msg}")
    errs = sum(1 for r in res if r[0] == "ERROR")
    print(f"{len(fs)} files, {errs} errors, {len(res) - errs} warnings")
    sys.exit(1 if errs else 0)
