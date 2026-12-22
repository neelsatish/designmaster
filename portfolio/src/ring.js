// The laptop's screen: the ring of cards the page lands on (src/formation), with "Ready?" in the middle. It is laid out
// by the same code as the page's ring, on the same background, so falling into the screen lands on the thing it showed.
import { areas, projects } from './data.js';
import { deal } from './formation/deck.js';
import { getLayout, poseFor } from './formation/poses.ts';

const W = 1440, H = 900, BAR = 64;   // the page as a 1440 x 900 window shows it: the header above, the caption below
const imgs = new Map();

export function drawRing(x, sw, sh, onImage) {
  const deck = deal(areas, projects), L = getLayout(W, H - BAR * 2, deck.length), k = sw / W;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = '#141414'; x.fillRect(0, 0, sw, sh);
  for (const [i, { src }] of deck.entries()) {
    let img = imgs.get(src);
    if (!img) { img = new Image(); imgs.set(src, img); img.onload = onImage; img.src = src; }
    if (!img.complete || !img.naturalWidth) continue;
    const p = poseFor('flat', i, L, 0), w = L.cardW * p.s, h = L.cardH * p.s;
    x.setTransform(k, 0, 0, k, sw / 2 + p.x * k, sh / 2 + p.y * k); x.rotate((p.rz * Math.PI) / 180);
    x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 6 * p.s); x.save(); x.clip();
    x.drawImage(img, -w / 2, -h / 2, w, h); x.restore();
  }
  x.setTransform(k, 0, 0, k, sw / 2, sh / 2 + L.flatCY * k);
  x.fillStyle = '#e4e0d2'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.letterSpacing = '-5px'; x.font = '400 150px "Newsreader Variable", Georgia, serif';
  x.fillText('Ready?', 0, 6);
  x.setTransform(1, 0, 0, 1, 0, 0);
}
