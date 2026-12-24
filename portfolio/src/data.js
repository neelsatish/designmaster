// The four areas of work, catalogued like a star chart. The pieces come in three sorts: whole pages
// (`page`, in public/live/), live shaders (`piece`, in pieces.js) and ones not made yet (slot, under a cover).
// `accent` is the area's stripe colour (see the tokens in style.css); `code` is its catalogue number.

export const areas = [
  { id: 'interfaces', code: 'NS-01', name: 'Interfaces', line: 'Screens, apps and the systems behind them.', accent: 'var(--navy-hi)' },
  { id: 'brands', code: 'NS-02', name: 'Brands', line: 'Identities, marks and the rules that keep them consistent.', accent: 'var(--gold)' },
  { id: 'motion', code: 'NS-03', name: 'Motion', line: 'Things that move: transitions, titles, loops.', accent: 'var(--orange)' },
  { id: 'games', code: 'NS-04', name: 'Games', line: 'Game screens, sprites and the parts in between.', accent: 'var(--red-hi)' },
];

// A piece that isn't made yet.
// Each one: id, area, code, title, kind, line, did[], stack[], repo (or null), glow (the light it throws on the page), how (for a page: how to use it), art: its cover (see covers.js), draft.
const slot = (area, n, kind, art, glow) => ({
  glow,
  id: `${area}-${n}`,
  area,
  code: `${areas.find((a) => a.id === area).code}.${n}`,
  title: kind,
  kind: 'Placeholder',
  line: 'Not made yet. The cover comes off when the real piece is ready.',
  did: [],
  stack: [],
  repo: null,
  art,
  draft: true,
  style: ['Placeholder'], tech: [], colours: [{ interfaces: 'navy', brands: 'gold', motion: 'orange', games: 'red' }[area]],
});

// A real piece: a live shader (see pieces.js) instead of a wireframe.
const piece = (area, n, o) => ({ id: `${area}-${n}`, area, code: `${areas.find((a) => a.id === area).code}.${n}`, repo: null, draft: false, ...o });

export const projects = [
  piece('interfaces', 2, {
    title: 'Room', glow: '#a8602c', kind: 'Home app', page: 'room',
    line: 'A home app that is a photoreal house, cut open. Tap a room to fly in, touch a lamp to turn it on, and drag a window to move the day.',
    how: 'Tap a room to go in. Drag a lamp up or down to dim it, sideways to change its colour.',
    did: ['Rendered four rooms once for every light and every time of day, each picture with only that light on.', 'The page adds those pictures up live, so any lamp can take any brightness or colour and the light still falls the way it should.', 'A scene changes the whole house at once: Film, Party, Asleep.'],
    stack: ['Blender', 'WebGL shader', 'Claude'],
    style: ['Photoreal'], tech: ['3D render', 'Relighting', 'Shader'], colours: ['orange', 'gold'],
  }),
  piece('interfaces', 3, {
    title: 'Pin wall', glow: '#c23a1c', kind: 'Smart display', page: 'pins',
    line: 'A clock, the weather, a timer and a music screen, all pushed out of a wall of thousands of pins.',
    how: 'Push the pins, or drag to change the hour and the timer.',
    did: ['Every pin moves on its own spring, so the wall gives way under your hand and settles again.', 'One screen turns into the next in a wave that starts at the button you pressed.', 'The music screen dances to a loop made on the spot.'],
    stack: ['three.js', 'Claude'],
    style: ['Bold'], tech: ['3D, live', 'Sound'], colours: ['red', 'navy', 'gold'],
  }),
  piece('interfaces', 4, {
    title: 'Mercury', glow: '#8f86ad', kind: 'Sound mixer', page: 'mercury',
    line: 'A mixer for rain, sea, fire, wind, crickets and a singing bowl, made of liquid metal. Closer to the middle is louder.',
    how: 'Drag a drop towards the middle to hear it. It has sound.',
    did: ['Drops merge as they meet, so the mix is one shape you can read at a glance.', 'The metal and the ground take on the colour of whatever is loudest.', 'No recordings: every sound is made in the page.'],
    stack: ['WebGL shader', 'Web Audio', 'Claude'],
    style: ['Minimal'], tech: ['Shader', 'Sound'], colours: ['navy', 'orange'],
  }),
  piece('interfaces', 1, {
    title: 'Glyph icons', glow: '#34598f', kind: 'Icon set', piece: 'glyphs',
    line: 'Four 3D icons drawn entirely in text characters: a ringed planet, a crystal, a ring and a cube, each in one stripe colour.',
    did: ['Lit each icon in 3D, then rebuilt it from ten glyphs chosen by brightness.', 'Added colour fringing, scanlines and the odd slipped row, so it reads like a signal, not a font.', 'Move the cursor over it to turn the icons.'],
    stack: ['WebGL shader', 'Unicorn Studio (reference)', 'Claude'],
    style: ['Retro stripe', 'Pixel'], tech: ['Shader', 'Text glyphs'], colours: ['navy', 'gold', 'orange', 'red'],
  }),
  piece('brands', 1, {
    title: 'Moss and driftwood', glow: '#8d8055', kind: 'Style study', piece: 'moss',
    line: 'An organic style: warm beige paper, weathered wood and living moss, lit like a studio still life.',
    did: ['Generated the subject with AI, then lit it live: a point light that follows the cursor, with relief from the image itself.', 'A soft shadow falls away from the light, and the subject drifts slightly against the cursor.', 'A second style next to the stripes, to show range.'],
    stack: ['WebGL shader', 'Unicorn Studio (image and reference)', 'Claude'],
    style: ['Organic'], tech: ['Shader', 'AI image', 'Relighting'], colours: ['gold'],
  }),
  piece('motion', 1, {
    title: 'Prism', glow: '#5a4a8c', kind: 'Light study', piece: 'prism',
    line: 'A glass prism turning slowly in a white beam, splitting it into a spectrum that fans out with diffraction fringes.',
    did: ['Traced the beam into the glass and out of the far face, where each colour bends by a different amount.', 'Fine fringes run across and along the fan, and the glass edges carry a chromatic fringe of their own.', 'On the full page the cursor moves the beam, and the spectrum swings with it.'],
    stack: ['WebGL shader', 'Unicorn Studio (reference)', 'Claude'],
    style: ['Minimal'], tech: ['Shader', 'Ray tracing'], colours: ['navy', 'gold', 'orange', 'red'],
  }),
  piece('games', 1, {
    title: 'Event Horizon', glow: '#6f6c66', kind: 'Title screen', piece: 'horizon',
    line: 'The title screen for a game about falling slowly into a black hole.',
    did: ['Bent the star field around the hole, so the sky behind it is lensed.', 'A photon ring that is brighter on the side turning toward you, a thin disc, and dust spiralling in.', 'The hole leans toward the cursor, and the prompt blinks.'],
    stack: ['WebGL shader', 'Unicorn Studio (reference)', 'Claude'],
    style: ['Space', 'Monochrome'], tech: ['Shader', 'Ray tracing'], colours: ['red'],
  }),
  slot('brands', 2, 'Poster', 'poster', '#d4ac64'),
];

// catalogue numbers, in order: 001, 002 ...
projects.forEach((p, i) => { p.num = String(i + 1).padStart(3, '0'); });

export const byArea = (id) => projects.filter((p) => p.area === id);
