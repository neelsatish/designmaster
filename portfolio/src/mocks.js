// Mocks: a helix scroll gallery and a closing orb of tiles, ported to plain CSS 3D from the React components Neel sent
// (helix-scroll-gallery, closing-tiles-sphere). The tiles are his pieces: live-shader stills for the real ones, stripe
// cards for the placeholders.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/playfair-display/wght-italic.css';
import './mocks.css';
import './showcase.css';
import { helix, orb, tiles } from './showcase.js';

const site = { href: (p) => `./index.html#${p.id}` };
tiles().then((list) => { helix(document.querySelector('.helix-wrap'), list, site); orb(document.querySelector('.orb'), list, site); });
