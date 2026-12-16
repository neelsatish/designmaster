#!/usr/bin/env node
// Screenshot a page at 1440, 768 and 390 wide for the design gate, and report sideways overflow
// and console errors.  Usage: node scripts/shoot.mjs <file.html | URL> [outDir=shots] [--full]
// Needs Playwright (npm i -D playwright, or a global install). Exit 1 on overflow or page errors.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const [target, outArg, ...rest] = process.argv.slice(2);
if (!target) { console.error("usage: node scripts/shoot.mjs <file.html | URL> [outDir] [--full]"); process.exit(2); }
const out = outArg && !outArg.startsWith("--") ? outArg : "shots";
const full = [outArg, ...rest].includes("--full");
let chromium;
try { ({ chromium } = await import("playwright")); }
catch {
  try { ({ chromium } = createRequire(resolve(process.cwd(), "x.js"))("playwright")); }   // project install
  catch { try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch {} } // global install (NODE_PATH)
}
if (!chromium) { console.error("Playwright not found. Install it (npm i -D playwright) or check the layout by reading the code."); process.exit(2); }

const url = /^https?:/.test(target) ? target : pathToFileURL(resolve(target)).href;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
let bad = 0;
for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => m.type() === "error" && errors.push(m.text()));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500); // let the entrance finish
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const file = `${out}/${w}.png`;
  await page.screenshot({ path: file, fullPage: full });
  console.log(`${w}px  ${file}${overflow > 0 ? `  OVERFLOW ${overflow}px sideways` : ""}${errors.length ? `  ERRORS: ${errors.join(" | ")}` : ""}`);
  if (overflow > 0 || errors.length) bad++;
  await page.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
