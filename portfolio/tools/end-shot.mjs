// Takes the picture at the end of the page (public/sky/sea.webp) from the hero itself: the same sea, haze and planet, with
// the horizon high and no words. Run after changing the hero: `npx vite preview --port 5200`, then `node tools/end-shot.mjs`.
// It writes a PNG; convert it with: python3 -c "from PIL import Image; Image.open('/tmp/sea.png').convert('RGB').save('public/sky/sea.webp', quality=86, method=6)"
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 999 }, deviceScaleFactor: 1.5 });
await page.goto(`${process.argv[2] || 'http://localhost:5200'}/?snap`);
await page.addStyleTag({ content: '.hero{grid-template-rows:30svh auto!important} .hero,.bar,.hero-wrap::after{opacity:0!important}' });
await page.setViewportSize({ width: 1600, height: 1000 });   // a change of size makes the page measure the horizon again
await page.waitForTimeout(14000);
await page.screenshot({ path: '/tmp/sea.png' });
await browser.close();
