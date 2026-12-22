// The sixteen cards of the ring, in order: three views of each real piece (moments.js) and one cover for each piece not
// made yet, dealt so that no two views of one piece sit side by side. The laptop's screen shows the same ring (ring.js).
import { MOMENTS } from './moments.js';

export function deal(areas, projects) {
  const decks = areas.map((a) => projects.filter((p) => p.area === a.id)
    .flatMap((p) => Array.from({ length: p.piece ? MOMENTS[p.piece].length : 1 }, (_, i) => ({ p, src: `./formation/${p.id}-${i + 1}.webp` }))));
  const most = Math.max(...decks.map((d) => d.length));
  const all = Array.from({ length: most }, (_, r) => decks.flatMap((d, i) => d[(r + i) % most] ?? [])).flat();
  return [...all.slice(1), all[0]];   // turned by one, so the card in front on arrival is a finished piece
}
