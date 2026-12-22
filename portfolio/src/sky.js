// The air over the sea, shared by the sky layer (stars.js draws it), the water (ocean.js reflects it and fades into it)
// and the boat's light (voyage.js). There are no clouds in it: it is thick, dusty, pink-beige haze with a pale sun behind,
// and its colours were read off Neel's reference photograph row by row, from the horizon up.
//
// Directions are in the world of the hero: the camera at rest looks along +z, screen right is -x, y is up.
// The sun's azimuth (uSun.x, radians, positive to the left) is set by the page so the sun sits beside the planet.

// how far the sky layer reaches past the screen (fractions of its width and height), as in style.css .sky
export const SKY_PAD = { l: 0.1, r: 0.5, t: 0.2 };
export const SUN_EL = 0.15;                       // the sun's elevation (rad)

// [height above the horizon in screen heights, colour]
const ROWS = [
  [0, '6c726d'], [0.012, '7b7d77'], [0.028, '96918b'], [0.05, 'aea7a1'], [0.085, 'beb6af'], [0.15, 'cfc1bc'],
  [0.23, 'd9cac6'], [0.32, 'd6c5bd'], [0.42, 'cbbaad'], [0.55, 'b9ab9b'], [0.9, '978b80'],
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
float sunAngle(vec3 d){ return acos(clamp(dot(d, sunDir()), -1.0, 1.0)); }
vec3 air(vec3 d){
  float s = 1.1 * max(d.y, 0.0) / max(length(d.xz), 1e-3), az = atan(d.x, d.z);
  // the haze lies in long, barely visible banks
  s = max(0.0, s + (airNoise(vec2(az * 3.0, s * 9.0)) - 0.5) * 0.09 * smoothstep(0.0, 0.2, s) + (airNoise(vec2(az * 5.0 + 9.0, 2.0)) - 0.5) * 0.016);
  vec3 c = ${vec(ROWS[0][1])};
  ${ROWS.slice(1).map(([s, h], i) => `c = mix(c, ${vec(h)}, smoothstep(${ROWS[i][0].toFixed(3)}, ${s.toFixed(3)}, s));`).join('\n  ')}
  float a = sunAngle(d);
  c *= mix(1.0, 0.8, smoothstep(0.35, 1.7, a));                                  // darker away from the sun
  c = mix(c, vec3(1.0, 0.955, 0.91), 0.24 * exp(-a * 9.0) + 0.12 * exp(-a * 2.6)); // its glow through the haze
  return c;
}`;
