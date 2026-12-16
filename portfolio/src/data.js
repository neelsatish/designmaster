// The four areas of work, catalogued like a star chart. Every piece is a placeholder to replace.
// `accent` is the area's stripe colour (see the tokens in style.css); `code` is its catalogue number.

export const areas = [
  { id: 'interfaces', code: 'NS-01', name: 'Interfaces', line: 'Screens, apps and the systems behind them.', accent: 'var(--navy-hi)' },
  { id: 'brands', code: 'NS-02', name: 'Brands', line: 'Identities, marks and the rules that keep them consistent.', accent: 'var(--gold)' },
  { id: 'motion', code: 'NS-03', name: 'Motion', line: 'Things that move: transitions, titles, loops.', accent: 'var(--orange)' },
  { id: 'games', code: 'NS-04', name: 'Games', line: 'Game screens, sprites and the parts in between.', accent: 'var(--red-hi)' },
];

// Placeholders only: Neel picks the real designed pieces later.
// Each one: id, area, code, title, kind, line, did[], stack[], repo (or null), art key (see art.js), draft.
const slot = (area, n, kind, art) => ({
  id: `${area}-${n}`,
  area,
  code: `${areas.find((a) => a.id === area).code}.${n}`,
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

export const byArea = (id) => projects.filter((p) => p.area === id);
