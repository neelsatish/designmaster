// The air over the sea, shared by the sky layer (stars.js draws it), the water (ocean.js reflects it and fades into it)
// and the boat's light (voyage.js). There are no clouds in it: it is thick, cold blue haze before sunrise with a pale sun behind,
// and its colours were read off Neel's reference photograph row by row, from the horizon up.
//
// Directions are in the world of the hero: the camera at rest looks along +z, screen right is -x, y is up.
// The sun's azimuth (uSun.x, radians, positive to the left) is set by the page so the sun sits beside the planet.

// how far the sky layer reaches past the screen (fractions of its width and height); main.js sizes .sky by it.
// The way in to the lighthouse (table.html) turns left as well as right, and a phone's screen is narrow for the same turn
export const SKY_PAD = { l: document.body.classList.contains('one-page') ? (matchMedia('(max-width: 880px)').matches ? 0.9 : 0.35) : 0.1, r: 0.5, t: 0.2 };
export const SUN_EL = 0.15;                       // the sun's elevation (rad)

// [height above the horizon in screen heights, colour]
const ROWS = [
  [0, '6a8da4'], [0.02, '7296ac'], [0.05, '7da1b7'], [0.09, '8bafc3'], [0.15, '9bbfd1'], [0.23, 'a5cbde'],
  [0.33, 'a6d1e5'], [0.45, '9ecbe0'], [0.6, '8fbdd2'], [0.9, '7aa9c0'],
];
const vec = (h) => `vec3(${[0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4)).join(', ')})`;

// GLSL: needs `uniform vec2 uSun;` (azimuth, elevation) declared before it.
// air(d): the haze in direction d, without the sun's disc. Display colours, 0..1.
export const SKY = `
float airNoise(vec2 x){
  vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453);
  return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}
vec3 sunDir(){ return vec3(sin(uSun.x) * cos(uSun.y), sin(uSun.y), cos(uSun.x) * cos(uSun.y)); }
float sunAngle(vec3 d){ vec3 s = sunDir(); return atan(length(cross(d, s)), dot(d, s)); }   // (acos is too coarse for a disc this small)
vec3 air(vec3 d){
  float s = 1.1 * max(d.y, 0.0) / max(length(d.xz), 1e-3), az = atan(d.x, d.z);
  // the haze lies in long, barely visible banks
  s = max(0.0, s + (airNoise(vec2(az * 3.0, s * 9.0)) - 0.5) * 0.09 * smoothstep(0.0, 0.2, s) + (airNoise(vec2(az * 5.0 + 9.0, 2.0)) - 0.5) * 0.016);
  vec3 c = ${vec(ROWS[0][1])};
  ${ROWS.slice(1).map(([s, h], i) => `c = mix(c, ${vec(h)}, smoothstep(${ROWS[i][0].toFixed(3)}, ${s.toFixed(3)}, s));`).join('\n  ')}
  float a = sunAngle(d);
  c *= mix(1.0, 0.8, smoothstep(0.1, 1.2, a));                                  // darker away from the sun
  c = mix(c, vec3(0.88, 0.975, 1.0), 0.3 * exp(-a * 7.0) + 0.2 * exp(-a * 2.6)); // its glow through the haze
  return c;
}`;
