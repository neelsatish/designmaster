// Draws the pictures the deck needs from the live pieces (public/deck/): six landscape prints, and the contact sheet of twelve
// moments of Prism that lies under the magnifying glass.
// Run `npx vite --port 5199` in portfolio/, then `node tools/deck-prints.mjs [http://localhost:5199]`.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:5199', out = new URL('../public/deck/', import.meta.url);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage();
await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
await page.goto(`${base}/blank`);
const files = await page.evaluate(async () => {
  const { still } = await import('/src/pieces.js');
  const img = async (key, w, h, o) => { const i = new Image(); i.src = await still(key, w, h, { text: false, ...o }); await i.decode(); return i; };
  const cv = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d')]; };
  const res = [];
  // [name, piece, moment, crop: centre x, centre y, height], cut to 3:2
  for (const [name, key, o, [cx, cy, ch]] of [
    ['moss-a', 'moss', { t: 2, mouse: [0.75, 0.75] }, [0.5, 0.48, 0.9]], ['moss-b', 'moss', { t: 5, mouse: [0.3, 0.3] }, [0.6, 0.6, 0.4]],
    ['glyphs-a', 'glyphs', { t: 6.4 }, [0.5, 0.5, 0.62]], ['prism-a', 'prism', { t: 11, mouse: [0.3, 0.75] }, [0.56, 0.5, 0.92]],
    ['horizon-a', 'horizon', { t: 9 }, [0.62, 0.5, 0.96]], ['horizon-b', 'horizon', { t: 21 }, [0.68, 0.36, 0.5]],
  ]) {
    const W = 780, H = 520, k = 2, h = Math.round(H * k / ch), w = Math.round(h * 1.6), i = await img(key, w, h, o), [c, x] = cv(W, H);   // drawn at twice the size, then reduced
    x.imageSmoothingQuality = 'high'; x.drawImage(i, Math.max(0, Math.min(w - W * k, cx * w - W * k / 2)), Math.max(0, Math.min(h - H * k, cy * h - H * k / 2)), W * k, H * k, 0, 0, W, H);
    res.push([name, c.toDataURL('image/webp', 0.86)]);
  }
  // the contact sheet: three rows of four on black photographic paper
  const fw = 560, fh = 350, gap = 26, m = 70, [c, x] = cv(m * 2 + fw * 4 + gap * 3, m * 2 + fh * 3 + gap * 2);
  x.fillStyle = '#0c0c0d'; x.fillRect(0, 0, c.width, c.height);
  for (let k = 0; k < 12; k++) {
    const a = k / 11, i = await img('prism', fw * 1.5, fh * 1.5, { t: 3 + k * 2.6, mouse: [0.12 + 0.5 * a, 0.9 - 0.75 * Math.abs(Math.sin(k * 1.1))] });
    x.drawImage(i, m + (k % 4) * (fw + gap), m + Math.floor(k / 4) * (fh + gap), fw, fh);
  }
  res.push(['sheet', c.toDataURL('image/webp', 0.86)]);
  return res;
});
for (const [n, u] of files) { if (u.length < 4000) throw new Error(`Blank: ${n}`); writeFileSync(new URL(`${n}.webp`, out), Buffer.from(u.split(',')[1], 'base64')); }
console.log(files.map(([n, u]) => `${n} ${Math.round(u.length * 0.75 / 1024)}K`).join(', '));
await browser.close();
