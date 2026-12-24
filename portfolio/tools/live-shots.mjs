// Takes the pictures of the pieces that are whole pages (public/live/): the wide still shown until the page runs, three portrait
// cards each (public/formation/), and the prints that land on the table (public/deck/). Their own controls are hidden.
// Run `npx vite --port 5199` in portfolio/, then `node tools/live-shots.mjs [room] [pins] [mercury]`.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const pub = new URL('../public/', import.meta.url), want = process.argv.slice(2);
const HIDE = { room: '#ui>*,#os,#tag{visibility:hidden!important}#ui{background:none!important}', pins: 'nav,#hint{display:none!important}', mercury: '#p{display:none!important}' };
// each moment sets the page up (in the page), then draws it settled
const room = (scene, id) => `rScene('${scene}');${id ? `rVisit('${id}');` : ''}for(let i=0;i<60;i++)rTick(.05);${id ? `while(!rBig())await new Promise((r)=>setTimeout(r,100));for(let i=0;i<20;i++)rTick(.05)` : ''}`;
const pins = (f, o = '') => `pinGo('${f}');pinSet({${o}});for(let i=0;i<4;i++)pinTick(i<2?3:.4)`;
const merc = (...v) => `[${v}].forEach((x,i)=>mSet(i,x));for(let i=0;i<90;i++)mTick(.03)`;
const ID = { room: 'interfaces-2', pins: 'interfaces-3', mercury: 'interfaces-4' };
const SHOTS = {
  room: { still: room('Evening'), cards: [room('Evening', 'living'), room('Party', 'bedroom'), room('Sunset', 'kitchen')], prints: [room('Party'), room('Morning', 'study')] },
  pins: { still: pins('clock'), cards: [pins('clock'), pins('weather', 'hour:15'), pins('music', 'play:1')], prints: [pins('weather', 'hour:9')] },
  mercury: { still: merc(0.72, 0, 0.5, 0, 0.35, 0), cards: [merc(0.72, 0, 0.5, 0, 0, 0), merc(0, 0.8, 0, 0.3, 0, 0.7), merc(0.3, 0, 1, 0, 0.6, 0)], prints: [merc(0.4, 0.7, 0.8, 0, 0.3, 0.6)] },
};
const CLOCK = `{const D=Date;window.Date=class extends D{constructor(...a){super(...(a.length?a:[2026,0,1,10,24,38]))}}}`;
const browser = await chromium.launch();
async function shoot(key, w, h, moment, file, scale) {
  const page = await browser.newPage({ viewport: { width: w, height: h + (key === 'room' && h > w ? 216 : 0) }, deviceScaleFactor: scale, reducedMotion: 'reduce' });
  await page.addInitScript(CLOCK);
  await page.goto(`http://localhost:5199/live/${key}.html?step`); await page.waitForFunction('window.ready'); await page.addStyleTag({ content: HIDE[key] });
  if (key === 'mercury' && !file.startsWith('live')) await page.addStyleTag({ content: '.l{display:none!important}' });
  await page.evaluate(`(async()=>{${moment}})()`);
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: w, height: h }, timeout: 90000 });
  const out = await page.evaluate(async ([b, W, H]) => {
    const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode();
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, W, H);
    return c.toDataURL('image/webp', 0.88);
  }, [png.toString('base64'), w * (file.startsWith('live') ? scale : 1), h * (file.startsWith('live') ? scale : 1)]);
  writeFileSync(new URL(file, pub), Buffer.from(out.split(',')[1], 'base64')); console.log(file); await page.close();
}
for (const key of want.length ? want : Object.keys(SHOTS)) {
  const s = SHOTS[key];
  await shoot(key, 1200, 750, s.still, `live/${key}.webp`, 1.5);
  for (const [i, m] of s.cards.entries()) await shoot(key, 480, 643, m, `formation/${ID[key]}-${i + 1}.webp`, 2);
  for (const [i, m] of s.prints.entries()) await shoot(key, 780, 520, m, `deck/${key}-${'ab'[i]}.webp`, 2);
}
await browser.close();
