#!/usr/bin/env node
// See a page the way a visitor does: scroll it at desktop and phone width and save what is on screen.
//
//   node shoot.mjs <file.html | URL> [outDir=shots] [options]
//     --widths 1440,390   viewport widths
//     --frames N          also save N frames in a row from page load, to judge motion
//     --every MS          time between those frames (default 150)
//     --reduced           emulate prefers-reduced-motion
//     --dpr N             device scale factor (default 1; use 2 for images a person will see)
//
// Exits 1 on sideways overflow, page errors or failed requests. Needs Playwright.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const MAX_SCREENS = 14;
const args = process.argv.slice(2);
const opt = { widths: "1440,390", frames: "0", every: "150", dpr: "1" };
const pos = [];
let reduced = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--reduced") reduced = true;
  else if (args[i].startsWith("--")) {
    const key = args[i].slice(2);
    if (!(key in opt) || args[i + 1] === undefined) { console.error(`bad option ${args[i]}`); process.exit(2); }
    opt[key] = args[++i];
  } else pos.push(args[i]);
}
const [target, out = "shots"] = pos;
if (!target) { console.error("usage: node shoot.mjs <file.html | URL> [outDir] [--widths 1440,390] [--frames N] [--every MS] [--reduced] [--dpr N]"); process.exit(2); }

let chromium;
for (const from of [import.meta.url, resolve(process.cwd(), "x.js")]) {
  try { ({ chromium } = createRequire(from)("playwright")); break; } catch {}
}
if (!chromium) { console.error("Playwright not found: npm i -D playwright"); process.exit(2); }

const url = /^https?:/.test(target) ? target : pathToFileURL(resolve(target)).href;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let bad = false;

for (const width of opt.widths.split(",").map(Number)) {
  const height = width < 600 ? 844 : 900;
  const page = await browser.newPage({
    viewport: { width, height }, deviceScaleFactor: +opt.dpr,
    hasTouch: width < 600, reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const problems = new Set();
  page.on("pageerror", e => problems.add(`error: ${e.message}`));
  page.on("console", m => m.type() === "error" && problems.add(`console: ${m.text()}`));
  page.on("requestfailed", r => problems.add(`failed: ${r.url()} (${r.failure()?.errorText})`));
  page.on("response", r => r.status() >= 400 && problems.add(`${r.status()}: ${r.url()}`));

  const tag = `${out}/${width}${reduced ? "-reduced" : ""}`;
  await page.goto(url, { waitUntil: "domcontentloaded" });
  for (let i = 0; i < +opt.frames; i++) {
    await page.screenshot({ path: `${tag}-frame${String(i).padStart(2, "0")}.png` });
    await page.waitForTimeout(+opt.every);
  }
  await page.waitForLoadState("load");
  await page.waitForTimeout(1500);

  let saved = 0, y = 0, total = 0;
  for (; saved < MAX_SCREENS; saved++) {
    await page.evaluate(top => scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${tag}-${String(saved).padStart(2, "0")}.png` });
    total = await page.evaluate(() => document.documentElement.scrollHeight);
    if (y + height >= total) { saved++; break; }
    y = Math.min(y + height, total - height);
  }
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 0) problems.add(`overflow: ${over}px sideways`);
  const cut = y + height < total ? ` (stopped at ${y + height} of ${total}px)` : "";
  console.log(`${width}px: ${saved} screens in ${tag}-*.png${cut}`);
  for (const p of problems) console.log(`  ${p}`);
  if (problems.size) bad = true;
  await page.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
