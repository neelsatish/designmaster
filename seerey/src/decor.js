// Wood-and-moss pieces down the page, generated in ChatGPT to match the hero driftwood (cut-outs on transparent
// backgrounds). Each piece is placed against a section edge and may hang past it, so the pieces read as one
// trail of driftwood from the hero to the footer. Add a piece by dropping its file in assets/wood/ and a line below.
//   at:    the section it hangs from;  y: offset from that section's top, as a fraction of the piece's height
//   side:  'left' | 'right';  w: width in px at desktop (scaled down on phones);  over: px past the page edge
const files = import.meta.glob('./assets/wood/*.webp', { eager: true, import: 'default' });
const PIECES = [
  // filled in once the generated pieces arrive, e.g.
  // { file: 'wood-2-right-descent.webp', at: '#story', y: -0.25, side: 'right', w: 420, over: 60 },
];

export function initDecor(layer) {
  function place() {
    layer.replaceChildren();
    const W = document.documentElement.clientWidth, k = W < 760 ? 0.48 : Math.min(1, W / 1440);
    for (const p of PIECES) {
      const src = files[`./assets/wood/${p.file}`];
      const sec = document.querySelector(p.at);
      if (!src || !sec) continue;
      const img = new Image();
      img.src = src; img.alt = ''; img.decoding = 'async';
      const w = p.w * k;
      img.style.width = `${w}px`;
      img.style[p.side] = `${-(p.over ?? 0) * k}px`;
      img.onload = () => { img.style.top = `${sec.getBoundingClientRect().top + scrollY + p.y * w * img.naturalHeight / img.naturalWidth}px`; };
      layer.append(img);
    }
  }
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(place, 150); });
  place();
}
