// Renders the sixteen portrait cards that Formation shows (public/formation/*.webp).
// Real pieces give three views each (moments.js), drawn by their own shaders; placeholders give one stripe card each.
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
  await Promise.all(['archivo/wdth.css', 'jetbrains-mono/index.css'].map((f) => import(`/node_modules/@fontsource-variable/${f}`)));
  await Promise.all(['800 40px "Archivo Variable"', '500 20px "JetBrains Mono Variable"'].map((f) => document.fonts.load(f)));
  const HEX = { interfaces: '#2c4c7c', brands: '#d4ac64', motion: '#e46434', games: '#cc2434' };
  const placeholder = (p) => {
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
    x.fillStyle = '#262626'; x.fillRect(0, 0, W, H);
    Object.values(HEX).forEach((s, i) => { x.fillStyle = s; x.globalAlpha = s === HEX[p.area] ? 1 : 0.22; x.fillRect(0, H * 0.56 + i * H * 0.11, W, H * 0.11 + 1); });
    x.globalAlpha = 1; x.fillStyle = '#e4e0d2'; x.font = '800 62px "Archivo Variable"';
    p.title.split(' ').forEach((w, i) => x.fillText(w, 36, 100 + i * 64));
    x.fillStyle = '#a9a59b'; x.font = '500 24px "JetBrains Mono Variable"'; x.fillText('Placeholder', 36, H * 0.5);
    return c.toDataURL('image/webp', 0.9);
  };
  const view = async (key, { crop: [cx, cy, ch], ...m }) => {
    const h = Math.round(H / ch), w = Math.round(h * 1.6), img = new Image();
    img.src = await still(key, w, h, { ...m, text: false }); await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
    c.getContext('2d').drawImage(img, Math.min(w - W, Math.max(0, cx * w - W / 2)), Math.min(h - H, Math.max(0, cy * h - H / 2)), W, H, 0, 0, W, H);
    return c.toDataURL('image/webp', 0.88);
  };
  const res = [];
  for (const p of projects) {
    if (!p.piece) { res.push([`${p.id}-1`, placeholder(p)]); continue; }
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
