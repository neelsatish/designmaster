// The hero's PS1 look, shared by every canvas in it (the sky, the planet, the sea and the boat):
// - a low resolution, about 300 lines, blown up with hard pixel edges (CSS image-rendering: pixelated);
// - 15-bit colour (5 bits a channel) with the console's 4x4 ordered dither;
// - models whose corners snap to the pixel grid (they shiver as they move) and whose textures are mapped without
//   perspective correction (they swim and bend across big polygons), on small textures with no filtering.

// how many screen px make one PS1 pixel: about 300 lines, but at least about 190 pixels across on a phone
export function psxScale() {
  const w = innerWidth || 1280, h = innerHeight || 800;
  return Math.max(1, Math.min(Math.round(h / 300), Math.floor(w / 190)));
}

// GLSL: psx(colour, gl_FragCoord.xy) → the colour dithered down to 5 bits a channel
export const PSX = `
float bayer4(vec2 p){
  ivec2 i = ivec2(mod(p, 4.0));
  int m = i.y * 4 + i.x;
  int b = m == 0 ? 0 : m == 1 ? 8 : m == 2 ? 2 : m == 3 ? 10 : m == 4 ? 12 : m == 5 ? 4 : m == 6 ? 14 : m == 7 ? 6
        : m == 8 ? 3 : m == 9 ? 11 : m == 10 ? 1 : m == 11 ? 9 : m == 12 ? 15 : m == 13 ? 7 : m == 14 ? 13 : 5;
  return (float(b) + 0.5) / 16.0 - 0.5;
}
vec3 psx(vec3 c, vec2 fc){
  c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 1.18);          // a little more colour, as the console's output had
  return floor(clamp(c, 0.0, 1.0) * 31.0 + 0.5 + bayer4(fc)) / 31.0;
}
`;
// (the three.js parts, for the boat and the laptop, are in psx3.js, so this file stays free of three.js)

// Size a canvas to whole PS1 pixels: its buffer is the parent's size / k, rounded up, and it is shown at exactly k times
// that (overhanging its parent by less than one PS1 pixel), so every pixel is k by k and none is stretched.
// Returns [buffer width, buffer height, shown width, shown height] (shown in CSS px).
export function fitPixels(canvas, k = psxScale()) {
  const p = canvas.parentElement, w = p.clientWidth, h = p.clientHeight;
  const bw = Math.max(1, Math.ceil(w / k)), bh = Math.max(1, Math.ceil(h / k));
  canvas.style.width = `${bw * k}px`; canvas.style.height = `${bh * k}px`;
  return [bw, bh, bw * k, bh * k];
}
