// @ts-check
// Where things sit in the sky, as shares of the frame (wide / tall screens). Shared by the pixel scene
// (blackhole.js) and the page (the planet buttons, and the CSS sky when WebGL2 is missing).
export const isWide = (/** @type {number} */ w, /** @type {number} */ h) => w / h > 1.05;
export const HOLE = { wide: [0.64, 0.45, 0.15], tall: [0.5, 0.31, 0.13] }; // x, y, horizon radius (share of the short side)
// Tall screens: the planets sit round the hole in the top half, clear of the intro text at the bottom.
export const PLANET_AT = {
  interfaces: { wide: [0.36, 0.24, 0.058], tall: [0.2, 0.12, 0.07] },
  brands: { wide: [0.9, 0.2, 0.046], tall: [0.78, 0.5, 0.06] },
  motion: { wide: [0.46, 0.78, 0.05], tall: [0.22, 0.48, 0.058] },
  games: { wide: [0.88, 0.76, 0.04], tall: [0.8, 0.11, 0.05] },
};
