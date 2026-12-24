// The sixteen cards of the ring, in order: two or three views of each finished piece ([id, view]; the pictures are
// public/formation/<id>-<view>.webp) and the cover of the one not made yet, so that no two views of a piece sit side by side.
const RING = [
  ['interfaces-2', 1], ['brands-1', 1], ['interfaces-3', 1], ['motion-1', 1], ['interfaces-4', 1], ['games-1', 1], ['interfaces-1', 2], ['interfaces-2', 2],
  ['brands-1', 2], ['interfaces-3', 2], ['motion-1', 2], ['interfaces-2', 3], ['games-1', 2], ['interfaces-4', 3], ['brands-2', 1], ['interfaces-3', 3],
];
export const deal = (projects) => RING.map(([id, n]) => ({ p: projects.find((p) => p.id === id), src: `./formation/${id}-${n}.webp` }));
