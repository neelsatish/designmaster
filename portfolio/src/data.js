// Every galaxy is one area of design. Every piece below is a placeholder to replace.
// Colours: `hue` tints the galaxy arms and the card accent; `core` is the bulge colour.

export const galaxies = [
  { id: 'interfaces', name: 'Interfaces', line: 'Screens, apps and the systems behind them.', hue: '#cfd8ff', core: '#fff6e8', arms: 2, curl: 1.9, seed: 11 },
  { id: 'brands', name: 'Brands', line: 'Identities, marks and the rules that keep them consistent.', hue: '#ff7a3d', core: '#ffe2c4', arms: 3, curl: 1.4, seed: 23 },
  { id: 'motion', name: 'Motion', line: 'Things that move: transitions, titles, loops.', hue: '#46e0cf', core: '#e8fffb', arms: 4, curl: 1.1, seed: 37 },
  { id: 'games', name: 'Games', line: 'Game screens, sprites and the parts in between.', hue: '#c8f24a', core: '#fbffe6', arms: 2, curl: 2.6, seed: 51 },
];

// Placeholders only: Neel picks the real designed pieces later.
// Each one: id, galaxy, title, kind, line, did[], stack[], repo (or null), art key (see art.js), draft.
const slot = (galaxy, n, kind, art) => ({
  id: `${galaxy}-${n}`,
  galaxy,
  title: kind,
  kind: 'Placeholder',
  line: 'Placeholder. One line on what this piece is and who it was for.',
  did: ['Placeholder: what you designed.', 'Placeholder: the one decision worth noticing.'],
  stack: ['Tool used'],
  repo: null,
  art,
  draft: true,
});

export const projects = [
  slot('interfaces', 1, 'App screen', 'ui'),
  slot('interfaces', 2, 'Dashboard', 'dash'),
  slot('brands', 1, 'Identity', 'mark'),
  slot('brands', 2, 'Poster', 'poster'),
  slot('motion', 1, 'Title sequence', 'timeline'),
  slot('motion', 2, 'Loop', 'orbit'),
  slot('games', 1, 'Game screen', 'arcade'),
  slot('games', 2, 'Sprite sheet', 'sprites'),
];

export const byGalaxy = (id) => projects.filter((p) => p.galaxy === id);
