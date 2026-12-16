// The hero planet (rendered in planet.js), with nothing drawn over it. Each of the four ring bands is one
// area of work; hovering an area in the legend lights its band. main.js sizes and places the figure so the
// planet sinks behind the horizon.

import { createPlanet } from './planet.js';

export const ACROSS = 5.2; // the figure's width, in planet radii: the rings (2.34 radii out) just fit

export function buildChart(fig, areas) {
  fig.innerHTML = '<canvas class="planet-gl"></canvas>';
  const planet = createPlanet(fig.querySelector('.planet-gl'));
  if (!planet) fig.classList.add('no-gl');
  const draw = () => planet?.draw(ACROSS);
  draw();
  new ResizeObserver(draw).observe(fig);
  return { light(i) { planet?.highlight(i, ACROSS); }, areas };
}
