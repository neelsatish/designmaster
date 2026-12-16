// Every area of design is one planet round the black hole (src/sky/layout.js places them).
// Every piece below is a placeholder to replace. `hue` is the area's stripe colour (labels, card accent, focus ring).

export const galaxies = [
  { id: 'interfaces', name: 'Interfaces', line: 'Screens, apps and the systems behind them.', hue: '#86a9d8' },
  { id: 'brands', name: 'Brands', line: 'Identities, marks and the rules that keep them consistent.', hue: '#d5ac66' },
  { id: 'motion', name: 'Motion', line: 'Things that move: transitions, titles, loops.', hue: '#e46634' },
  { id: 'games', name: 'Games', line: 'Game screens, sprites and the parts in between.', hue: '#e9566a' },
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
