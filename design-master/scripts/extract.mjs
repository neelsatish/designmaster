#!/usr/bin/env node
// Pull real design values from a reference webpage for a design rule.
// Usage: node scripts/extract.mjs <url> [outDir=reference]
// Writes outDir/1440.png, outDir/390.png and outDir/values.json, and prints a short summary:
// background and text colours weighted by area and text length, font families and sizes,
// heading sizes, radii, shadows, content width and section spacing. Needs Playwright.
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const [target, outArg] = process.argv.slice(2);
if (!target) { console.error("usage: node scripts/extract.mjs <url> [outDir]"); process.exit(2); }
const out = outArg || "reference";
let chromium;
try { ({ chromium } = await import("playwright")); }
catch {
  try { ({ chromium } = createRequire(resolve(process.cwd(), "x.js"))("playwright")); }
  catch { try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch {} }
}
if (!chromium) { console.error("Playwright not found (npm i -D playwright). Read the page another way and mark values (est.)."); process.exit(2); }
const url = /^https?:/.test(target) ? target : pathToFileURL(resolve(target)).href;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(url, { waitUntil: "networkidle", timeout: 45000 }).catch(() => page.goto(url, { waitUntil: "load" }));
await page.waitForTimeout(1200);
await page.screenshot({ path: `${out}/1440.png` });

const values = await page.evaluate(() => {
  const hex = c => {
    const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
    if (!m || (m[4] !== undefined && +m[4] < 0.5)) return null;
    return "#" + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, "0")).join("");
  };
  const add = (map, k, w) => { if (k) map[k] = (map[k] || 0) + w; };
  const bgs = {}, inks = {}, fonts = {}, sizes = {}, radii = {}, shadows = {};
  const heads = [];
  const els = [document.body, ...document.querySelectorAll("body *")].slice(0, 4000);
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.top > 6000 || r.right <= 0 || r.left >= innerWidth) continue;
    const s = getComputedStyle(el);
    if (s.visibility === "hidden" || s.display === "none") continue;
    add(bgs, hex(s.backgroundColor), Math.min(r.width * r.height, 1440 * 900) / 1e4);
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(" ");
    if (own.length > 1) {
      add(inks, hex(s.color), own.length);
      add(fonts, s.fontFamily.split(",")[0].replace(/["']/g, "").trim(), own.length);
      add(sizes, s.fontSize + " / " + s.fontWeight + " / lh " + s.lineHeight, own.length);
    }
    if (/^H[1-3]$/.test(el.tagName)) heads.push({ tag: el.tagName, text: el.textContent.trim().slice(0, 60), size: s.fontSize, weight: s.fontWeight, tracking: s.letterSpacing, family: s.fontFamily.split(",")[0].replace(/["']/g, "") });
    if (s.borderRadius !== "0px") add(radii, s.borderRadius, 1);
    if (s.boxShadow !== "none") add(shadows, s.boxShadow, 1);
  }
  const top = (m, n) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, w]) => ({ value: k, weight: Math.round(w) }));
  const widths = [...document.querySelectorAll("main *, body > * *")].map(e => e.getBoundingClientRect().width).filter(w => w > 600 && w < 1400);
  const sections = [...document.querySelectorAll("section, main > *")].slice(0, 12).map(e => {
    const s = getComputedStyle(e); return s.paddingTop + " / " + s.paddingBottom; });
  return {
    url: location.href, title: document.title,
    backgrounds: top(bgs, 6), text_colours: top(inks, 5), font_families: top(fonts, 4), text_styles: top(sizes, 8),
    headings: heads.slice(0, 8), radii: top(radii, 5), shadows: top(shadows, 3),
    content_width_px: widths.length ? Math.round(widths.sort((a, b) => b - a)[Math.floor(widths.length * 0.2)]) : null,
    section_padding: [...new Set(sections)].slice(0, 5),
  };
});
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/390.png` });
await browser.close();
writeFileSync(`${out}/values.json`, JSON.stringify(values, null, 2));
const f = a => a.map(x => x.value).join(", ");
console.log(`${values.title}\nbackgrounds: ${f(values.backgrounds)}\ntext: ${f(values.text_colours)}\nfonts: ${f(values.font_families)}`
  + `\nheadings: ${values.headings.slice(0, 3).map(h => `${h.tag} ${h.size}/${h.weight} ${h.family}`).join("; ")}`
  + `\nradii: ${f(values.radii)}\ncontent width: ${values.content_width_px}px\nsaved: ${out}/values.json, ${out}/1440.png, ${out}/390.png`);
