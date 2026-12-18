// The sky over the sea, shared by the sky layer (stars.js draws it), the sea (which reflects and hazes it) and the boat's
// light. It is a photograph: Poly Haven's "Belfast Sunset (Pure Sky)" by Dimitrios Savva and Jarod Guest (CC0), a
// 180-degree strip around the setting sun (public/sky/sunset.webp, from 3 degrees below the horizon to 62 above), plus a
// small full panorama for reflections (public/sky/sunset-env.jpg). Built by portfolio/tools/skyprep.py.
//
// Directions are in the world of the hero: the camera at rest looks along +z, screen right is -x, y is up.
// The sun's azimuth (uSun.x, radians, positive to the left) is set by the page so the sun sits beside the planet.

export const SKY_URL = './sky/sunset.webp';
export const ENV_URL = './sky/sunset-env.jpg';
export const SKY_LEFT = (130 * Math.PI) / 180;   // the strip runs from 130 degrees left of the sun...
export const SKY_SPAN = Math.PI;                 // ...across 180 degrees
export const SKY_LOW = (-3 * Math.PI) / 180;     // and from 3 degrees below the horizon
export const SKY_HIGH = (62 * Math.PI) / 180;    // to 62 above
export const SUN_U = 0.6426;                     // the sun's place across the full panorama (0..1)
// how far the sky layer reaches past the screen (fractions of its width and height), as in style.css .sky
export const SKY_PAD = { l: 0.1, r: 0.5, t: 0.2 };
export const SUN_EL = 0.055;                      // the sun's elevation (rad): just above the sea, behind the glow

// GLSL: needs `uniform sampler2D uSky; uniform vec2 uSun;` (uSun = sun azimuth, elevation) declared before it.
// photo(d, lod): the photograph in direction d (display colour, 0..1), graded down a little to sit in the dark page.
export const SKY = `
const float SKY_LEFT = ${SKY_LEFT.toFixed(6)}, SKY_SPAN = ${SKY_SPAN.toFixed(6)}, SKY_LOW = ${SKY_LOW.toFixed(6)}, SKY_RANGE = ${(SKY_HIGH - SKY_LOW).toFixed(6)};
vec3 photo(vec3 d, float lod){
  float a = atan(abs(d.x) < 1e-6 ? 1e-6 : d.x, d.z) - uSun.x;   // (some GPUs get atan(0, z) wrong: a seam straight ahead)
  a = mod(a + 3.14159265, 6.2831853) - 3.14159265;        // azimuth from the sun, positive to the left
  float el = asin(clamp(d.y, -1.0, 1.0));
  vec2 uv = vec2((SKY_LEFT - a) / SKY_SPAN, (max(el, 0.0015) - SKY_LOW) / SKY_RANGE);
  vec3 c = textureLod(uSky, uv, lod).rgb;
  // grade: a touch darker and cooler overhead, so the page's dark sections meet it
  return c * mix(0.93, 0.62, smoothstep(0.02, 0.7, el)) * mix(vec3(1.0), vec3(0.92, 0.95, 1.04), smoothstep(0.05, 0.6, el));
}
vec3 sunDir(){ return vec3(sin(uSun.x) * cos(uSun.y), sin(uSun.y), cos(uSun.x) * cos(uSun.y)); }
// the old misty gradient, used until the photograph arrives (s: height above the horizon in screen heights)
vec3 skyC(float s){
  vec3 HZ = vec3(0.64, 0.69, 0.75), MID = vec3(0.35, 0.41, 0.49), TOP = vec3(0.11, 0.14, 0.19);
  vec3 c = mix(HZ, MID, smoothstep(0.0, 0.24, s));
  return mix(c, TOP, smoothstep(0.2, 0.8, s));
}`;
