#!/usr/bin/env node
// See an app screen at the sizes its window really has, and find text that doesn't fit.
//
//   node shoot-window.mjs <file.html | URL> [outDir=shots] [options]
//     --sizes 1104x721,1440x900   window sizes (default 1280x800,1440x900)
//     --dark                      emulate prefers-color-scheme: dark
//     --dpr N                     device scale factor (default 1; use 2 for images a person will see)
//
// Exits 1 on cut-off text, text under 11px, sideways overflow or page errors. Needs Playwright.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const usage = "usage: node shoot-window.mjs <file.html | URL> [outDir] [--sizes 1280x800,1440x900] [--dark] [--dpr N]";
const args = process.argv.slice(2);
const opt = { sizes: "1280x800,1440x900", dpr: "1" };
const pos = [];
let dark = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--dark") dark = true;
  else if (args[i].startsWith("--")) {
    const key = args[i].slice(2);
    if (!(key in opt) || args[i + 1] === undefined) { console.error(`bad option ${args[i]}\n${usage}`); process.exit(2); }
    opt[key] = args[++i];
  } else pos.push(args[i]);
}
const [target, out = "shots"] = pos;
const sizes = opt.sizes.split(",").map(s => s.split("x").map(Number));
if (!target || sizes.some(s => s.length !== 2 || s.some(n => !(n > 0)))) { console.error(usage); process.exit(2); }

let chromium;
for (const from of [import.meta.url, resolve(process.cwd(), "x.js")]) {
  try { ({ chromium } = createRequire(from)("playwright")); break; } catch {}
}
if (!chromium) { console.error("Playwright not found: npm i -D playwright"); process.exit(2); }

// Runs in the page. Looks only at elements that hold text themselves.
function textProblems() {
  const found = [];
  for (const el of document.querySelectorAll("body *")) {
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join(" ").trim();
    if (!own || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const style = getComputedStyle(el), name = JSON.stringify(own.slice(0, 40));
    if (parseFloat(style.fontSize) < 11) found.push(`${style.fontSize} text: ${name}`);
    const hides = v => v === "hidden" || v === "clip";
    if ((hides(style.overflowX) && el.scrollWidth > el.clientWidth + 1) || (hides(style.overflowY) && el.scrollHeight > el.clientHeight + 1)) found.push(`cut off: ${name}`);
  }
  const over = document.documentElement.scrollWidth - innerWidth;
  if (over > 0) found.push(`overflow: ${over}px sideways`);
  return found;
}

const url = /^https?:/.test(target) ? target : pathToFileURL(resolve(target)).href;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let bad = false;
for (const [width, height] of sizes) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: +opt.dpr, colorScheme: dark ? "dark" : "light" });
  const problems = new Set();
  page.on("pageerror", e => problems.add(`error: ${e.message}`));
  page.on("console", m => m.type() === "error" && problems.add(`console: ${m.text()}`));
  await page.goto(url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const file = `${out}/${width}x${height}${dark ? "-dark" : ""}.png`;
  await page.screenshot({ path: file });
  for (const p of await page.evaluate(textProblems)) problems.add(p);
  const tall = await page.evaluate(() => document.documentElement.scrollHeight);
  console.log(`${file}${tall > height ? ` (page is ${tall}px tall, so ${tall - height}px is below the window)` : ""}`);
  for (const p of problems) console.log(`  ${p}`);
  if (problems.size) bad = true;
  await page.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
