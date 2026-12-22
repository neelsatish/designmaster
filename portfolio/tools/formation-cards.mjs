// Renders the twelve portrait cards of finished pieces that Formation shows (public/formation/*.webp).
// Three views of each (moments.js), drawn by its own shader. The four covers' cards come from tools/covers-web.py.
// Run `npx vite --port 5199` in portfolio/, then `node tools/formation-cards.mjs [http://localhost:5199]`.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:5199', out = new URL('../public/formation/', import.meta.url);
mkdirSync(out, { recursive: true });
const W = 480, H = 643;
const browser = await chromium.launch();
const page = await browser.newPage();
// a bare page: the site's own pages also draw stills on the one shared canvas, and the two would overwrite each other
await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
await page.goto(`${base}/blank`);
const files = await page.evaluate(async ([W, H]) => {
  const [{ still }, { projects }, { MOMENTS }] = await Promise.all(['pieces', 'data', 'formation/moments'].map((m) => import(`/src/${m}.js`)));
  const view = async (key, { crop: [cx, cy, ch], ...m }) => {
    const h = Math.round(H / ch), w = Math.round(h * 1.6), img = new Image();
    img.src = await still(key, w, h, { ...m, text: false }); await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
    c.getContext('2d').drawImage(img, Math.min(w - W, Math.max(0, cx * w - W / 2)), Math.min(h - H, Math.max(0, cy * h - H / 2)), W, H, 0, 0, W, H);
    return c.toDataURL('image/webp', 0.88);
  };
  const res = [];
  for (const p of projects) {
    if (!p.piece) continue;   // its card is a render of its cover (tools/covers-web.py)
    for (const [i, m] of MOMENTS[p.piece].entries()) res.push([`${p.id}-${i + 1}`, await view(p.piece, m)]);
  }
  return res;
}, [W, H]);
const empty = files.filter(([, url]) => url.length < 4000).map(([name]) => name);
if (empty.length) throw new Error(`Blank cards: ${empty}`);
for (const [name, url] of files) writeFileSync(new URL(`${name}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
if (process.argv[3]) {   // also save the whole 16:10 pictures, to choose crops from
  for (const k of ['glyphs', 'moss', 'prism', 'horizon']) {
    const url = await page.evaluate(async (k) => (await import('/src/pieces.js')).still(k, 960, 600, { text: false }), k);
    writeFileSync(`${process.argv[3]}/${k}.webp`, Buffer.from(url.split(',')[1], 'base64'));
  }
}
console.log(files.map((f) => f[0]).join(' '));
await browser.close();
