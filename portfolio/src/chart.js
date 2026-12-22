// The hero planet (rendered in planet.js). main.js sizes and places the figure so the planet sinks into the haze at the
// horizon, and tells it where that horizon is.

import { createPlanet } from './planet.js';

export const ACROSS = 5.2; // the figure's width, in planet radii: the rings (2.34 radii out) just fit

export function buildChart(fig) {
  fig.innerHTML = '<canvas class="planet-gl"></canvas>';
  const planet = createPlanet(fig.querySelector('.planet-gl'));
  if (!planet) fig.classList.add('no-gl');
  let air;
  const draw = () => planet?.draw(ACROSS, air);
  new ResizeObserver(draw).observe(fig);
  // air: the horizon below the planet's centre (planet radii), and a planet radius in screen heights
  return { place(a) { if (String(a) !== String(air)) { air = a; draw(); } } };
}
