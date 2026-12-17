// Wood-and-moss pieces, one per section, each a whole object generated in ChatGPT to match the hero driftwood
// (round 2 prompts: Seerey\chatgpt-wood-prompts-v2.md). Each has its own spot in the layout (<figure data-wood>),
// so nothing is cut off, faded or hidden behind text. Until a piece's file exists the spot shows a labelled outline.
const files = import.meta.glob('./assets/wood/*.webp', { eager: true, import: 'default' });

export function initDecor() {
  for (const fig of document.querySelectorAll('[data-wood]')) {
    const src = files[`./assets/wood/${fig.dataset.wood}.webp`];
    if (!src) continue;
    const img = new Image();
    img.src = src; img.alt = ''; img.decoding = 'async';
    fig.replaceChildren(img);
    fig.classList.add('has-wood');
  }
}
