// The four effect pieces, each a WebGL2 fragment shader drawn at 16:10:
// - glyphs:  an ASCII icon set. Four lit, detailed 3D icons turning under a fixed light, rebuilt from a 16-step glyph ramp.
// - moss:    an organic style study. Moss on driftwood on warm beige, lit by a point light that follows the cursor.
// - sun:     a retro sunset loop. A striped sun behind a ridge, over a perspective grid that rolls toward you.
// - horizon: a game title screen. A pixel-art black hole in black and white, off the right edge.
// Each card is a small widget that runs its piece live while it is on screen; clicking it expands it into the
// project page, which runs it full size. Reduced motion shows a still frame (it moves only under the cursor).

import mossUrl from './pieces/moss.webp';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const HEAD = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse; uniform float uHover; uniform float uText; uniform float uBand; // 1 when drawn inside a band
uniform sampler2D uTex;
const vec3 NAVY = vec3(0.173, 0.298, 0.486), NAVYHI = vec3(0.561, 0.690, 0.878), GOLD = vec3(0.831, 0.675, 0.392);
const vec3 ORNG = vec3(0.894, 0.392, 0.204), RED = vec3(0.800, 0.141, 0.204), REDHI = vec3(0.941, 0.416, 0.447), INK = vec3(0.949, 0.914, 0.839);
float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p + n * 19.0)); }
float vn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
float grain(vec2 fc){ return h21(fc + fract(uTime) * 91.0) - 0.5; }
`;

/* ---------- glyphs: ASCII icon set ---------- */
const GLYPHS = HEAD + `
mat3 rot(float a, float b){ float ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
  return mat3(ca, 0.0, -sa, 0.0, 1.0, 0.0, sa, 0.0, ca) * mat3(1.0, 0.0, 0.0, 0.0, cb, sb, 0.0, -sb, cb); }
float sdTorus(vec3 p, vec2 t){ return length(vec2(length(p.xz) - t.x, p.y)) - t.y; }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float map(vec3 p, int k){
  if (k == 0) {                                          // ringed planet
    vec3 r = p; float c = cos(0.45), s = sin(0.45); r.xy = mat2(c, -s, s, c) * r.xy;
    return min(length(p) - 0.5, sdTorus(r * vec3(1.0, 3.0, 1.0), vec2(0.82, 0.05)) / 3.0);
  }
  if (k == 1) { vec3 q = abs(p); return (q.x + q.y + q.z - 0.78) * 0.57735; }   // octahedron
  if (k == 2) return sdTorus(p, vec2(0.52, 0.2));        // ring
  return sdBox(p, vec3(0.4)) - 0.06;                     // rounded cube
}
float shade(vec2 q, int k, float t){
  vec3 ro = vec3(0.0, 0.0, 2.6), rd = normalize(vec3(q, -1.9));
  // each icon spins steadily about a fixed, slightly tilted axis; the light stays put, so the shading moves over it
  mat3 R = rot(t, k == 2 ? 1.05 : k == 0 ? 0.35 : 0.42);
  float d = 0.0;
  for (int i = 0; i < 56; i++) {
    vec3 p = R * (ro + rd * d);
    float s = map(p, k);
    if (s < 0.002) {
      vec2 e = vec2(0.003, 0.0);
      vec3 n = normalize(vec3(map(p + e.xyy, k) - map(p - e.xyy, k), map(p + e.yxy, k) - map(p - e.yxy, k), map(p + e.yyx, k) - map(p - e.yyx, k)));
      vec3 l = normalize(R * vec3(0.55, 0.65, 0.6)), v = normalize(R * -rd);
      float dif = max(dot(n, l), 0.0), spec = pow(max(dot(reflect(-l, n), v), 0.0), 24.0);
      float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
      // surface detail, fixed to each icon, so you can see it turn
      float det = 1.0;
      if (k == 0) {
        if (length(p) < 0.52) det = 0.72 + 0.28 * sin(p.y * 30.0 + 2.0 * sin(p.x * 5.0 + p.z * 4.0));   // cloud bands
        else det = 0.6 + 0.4 * step(0.5, fract(length(p.xz) * 14.0));                                  // ring gaps
      } else if (k == 1) {
        vec3 a = abs(p);
        float edge = min(min(abs(a.x - a.y), abs(a.y - a.z)), abs(a.z - a.x));
        det = 0.55 + 0.45 * smoothstep(0.0, 0.06, edge);                                               // dark facet edges
      } else if (k == 2) {
        det = 0.7 + 0.3 * smoothstep(-0.2, 0.6, sin(atan(p.z, p.x) * 18.0));                           // ridges round the ring
      } else {
        vec3 g = abs(fract(p * 3.0 + 0.5) - 0.5);
        float line = min(min(max(g.x, g.y), max(g.y, g.z)), max(g.z, g.x));
        det = 0.6 + 0.4 * smoothstep(0.03, 0.08, min(min(g.x, g.y), g.z) + step(0.42, abs(p.x)) * step(0.42, abs(p.y)));  // panel grid
      }
      return (0.12 + 0.75 * dif) * det + 0.55 * spec + 0.25 * rim;
    }
    d += s; if (d > 5.0) break;
  }
  return 0.0;
}
void main(){
  vec2 fc = gl_FragCoord.xy;
  float cs = max(4.0, floor(uRes.y / mix(52.0, 24.0, uBand)));  // glyph cell, in px (bigger inside a band)
  vec2 cid = floor(fc / cs), inC = fract(fc / cs);
  // now and then a row slips sideways, like a bad signal
  float slip = step(0.988, h21(vec2(cid.y, floor(uTime * 3.0)))) * (h21(cid.yy + floor(uTime * 3.0)) - 0.5) * 6.0;
  vec2 cc = (cid + vec2(slip, 0.0) + 0.5) * cs;
  float phone = step(uRes.x / uRes.y, 3.2) * uBand;       // a band on a phone: room for two icons only
  float x0 = uRes.x * mix(0.3, 0.62, phone) * uBand;     // in a band, leave room for the label on the left
  float nI = mix(4.0, 2.0, phone);
  float w4 = (uRes.x - x0) / nI;
  int k = int(clamp(floor((cc.x - x0) / w4), 0.0, nI - 1.0));
  vec2 ic = vec2(x0 + (float(k) + 0.5) * w4, uRes.y * 0.5);
  float sc = min(w4 * 0.86, uRes.y * 0.62);
  float spin = uTime * 0.7 + float(k) * 1.4 + (uMouse.x - 0.5) * 1.5 * uHover;
  float sh = clamp(shade((cc - ic) / sc, k, spin), 0.0, 1.0);
  float lum = sh > 0.001 ? pow(sh, 0.85) : 0.0;           // no pow(0): some GPUs return NaN
  vec3 tint = mix(k == 0 ? NAVYHI : k == 1 ? GOLD : k == 2 ? ORNG : REDHI, INK, uBand);
  // glyph by brightness, from a 16-step ramp in the atlas
  float g = lum > 0.0 ? 1.0 + floor(min(lum, 0.999) * 15.0) : 0.0;
  float gx = (g + inC.x) / 16.0;
  float m = texture(uTex, vec2(gx, inC.y)).r;
  float fr = 0.0025 * (1.0 - uBand);                       // colour fringing (none inside a band: plain white)
  float mr = texture(uTex, vec2(gx + fr, inC.y)).r, mb = texture(uTex, vec2(gx - fr, inC.y)).r;
  float on = step(0.5, g);                                  // empty cells stay empty
  vec3 col = vec3(mr, m, mb) * on * mix(tint, INK, smoothstep(0.65, 1.1, lum)) * (0.8 + 1.0 * lum);
  // a soft bloom behind the lit cells, so the icon reads from a distance
  col += tint * lum * 0.12;
  col *= 0.86 + 0.14 * sin(fc.y * 1.6);                   // scanlines
  vec2 uv = fc / uRes;
  col *= 1.0 - 0.45 * pow(length(uv - 0.5) * 1.25, 2.0);  // vignette
  col += vec3(0.024, 0.026, 0.04) + grain(fc) * 0.035;
  o = vec4(col, 1.0);
}`;

/* ---------- moss: organic style study ---------- */
const MOSS = HEAD + `
uniform float uImgAsp;
float L(vec2 t){ vec4 c = texture(uTex, t); return dot(c.rgb, vec3(0.3, 0.55, 0.15)) * c.a; }
void main(){
  vec2 fc = gl_FragCoord.xy, uv = fc / uRes;
  float asp = uRes.x / uRes.y;
  // warm paper backdrop, lighter where the light is
  vec2 lp = uMouse;                                        // the light, in uv
  vec3 bg = mix(vec3(0.89, 0.85, 0.78), vec3(0.74, 0.69, 0.61), smoothstep(0.0, 1.3, length((uv - lp) * vec2(asp, 1.0))));
  bg *= 0.96 + 0.04 * fbm(uv * vec2(asp, 1.0) * 3.0);
  // the subject: fills the width, drifts a little against the cursor
  vec2 par = (uMouse - 0.5) * vec2(-0.012, -0.008);
  float s = 1.04;
  vec2 tuv = vec2((uv.x - 0.5) / s + 0.5, (uv.y - 0.5) * (uImgAsp / asp) / s + 0.52) + par;
  float inside = step(0.0, tuv.y) * step(tuv.y, 1.0) * step(0.0, tuv.x) * step(tuv.x, 1.0);
  // cast shadow, away from the light, soft
  vec2 away = normalize((uv - lp) * vec2(asp, 1.0) + 1e-4) * vec2(1.0 / asp, 1.0) * 0.05;
  float sh = 0.0;
  for (int i = 0; i < 12; i++) { vec2 j = (h22(vec2(float(i), 3.0)) - 0.5) * 0.03; sh += texture(uTex, tuv - away + j).a; }
  bg *= 1.0 - 0.32 * sh / 12.0;
  vec4 c = texture(uTex, tuv) * inside;
  // relief from brightness, lit by the point light
  vec2 e = vec2(1.5 / 1344.0, 1.5 / 756.0);
  float dx = L(tuv + vec2(e.x, 0.0)) - L(tuv - vec2(e.x, 0.0)), dy = L(tuv + vec2(0.0, e.y)) - L(tuv - vec2(0.0, e.y));
  vec3 n = normalize(vec3(-dx * 6.0, -dy * 6.0, 1.0));
  vec3 l = normalize(vec3((lp - uv) * vec2(asp, 1.0), 0.55));
  float dif = max(dot(n, l), 0.0), spec = pow(max(dot(reflect(-l, n), vec3(0.0, 0.0, 1.0)), 0.0), 20.0);
  float fall = 0.75 + 0.45 * exp(-dot((uv - lp) * vec2(asp, 1.0), (uv - lp) * vec2(asp, 1.0)) * 1.6);
  vec3 lit = c.rgb * (0.45 + 0.75 * dif) * fall * vec3(1.0, 0.96, 0.88) + spec * 0.18 * vec3(1.0, 0.95, 0.85);
  vec3 col = mix(bg, lit, c.a);
  col += grain(fc) * 0.03;
  o = vec4(col, 1.0);
}`;

/* ---------- nightdrive: retro sunset grid ---------- */
// A striped sun sinking behind a ridge, over a perspective grid that rolls toward you. Stripe colours only:
// the sun runs gold to red, the ground is navy, the grid is gold. The cursor steers the road a little.
const SUN = HEAD + `
float gridAA(float v, float w){ float d = abs(fract(v - 0.5) - 0.5) / max(fwidth(v), 1e-4); return 1.0 - smoothstep(w * 0.5, w * 0.5 + 1.0, d); }
float ridge(float x){                          // mountain silhouette height above the horizon
  float r = 0.0, a = 0.5, f = 1.3;
  for (int i = 0; i < 4; i++){ r += a * abs(sin(x * f + float(i) * 1.7) + 0.6 * sin(x * f * 2.3 + float(i))); a *= 0.5; f *= 2.1; }
  return r;
}
void main(){
  vec2 fc = gl_FragCoord.xy, uv = fc / uRes;
  float asp = uRes.x / uRes.y, t = uTime;
  float hz = mix(0.4, 0.42, uBand);                        // the horizon
  vec2 p = vec2(uv.x * asp, uv.y);
  float R = mix(0.3, 0.44, uBand);
  vec2 sc = vec2(mix(asp * 0.64, asp - 1.05, uBand), hz + R * 0.42);
  vec4 c = vec4(0.0);                                      // premultiplied colour, over the band or the sky

  if (uv.y > hz) {
    // the page has its own sky: navy at the top, warm at the horizon, with a few stars
    if (uBand < 0.5) {
      vec3 sky = mix(vec3(0.85, 0.32, 0.2) * 0.5, vec3(0.03, 0.04, 0.09), smoothstep(hz, 1.0, uv.y));
      vec2 g = floor(fc / 3.0);
      sky += INK * step(0.997, h21(g)) * smoothstep(hz + 0.15, 1.0, uv.y) * (0.6 + 0.4 * sin(t * 2.0 + h21(g + 1.0) * 30.0));
      c = vec4(sky, 1.0);
    }
    // the sun's glow
    float d = length(p - sc);
    float halo = exp(-max(d - R, 0.0) * 6.0) * 0.35 * smoothstep(R * 1.6, R, d);
    c.rgb += ORNG * halo; c.a = max(c.a, halo * 0.6);
    // the sun: gold at the top to red at the bottom, cut by stripes that widen toward the horizon and drift down
    if (d < R) {
      float y = (p.y - (sc.y - R)) / (2.0 * R);            // 0 bottom .. 1 top
      vec3 sun = mix(RED, GOLD, smoothstep(0.05, 0.85, y));
      float band = (sc.y - p.y) / R;                       // >0 in the lower half
      float gaps = 0.0;
      if (band > -0.6) {                                   // from just above the middle down
        float f = fract(band * 6.0 + t * 0.35);
        gaps = step(f, clamp(0.06 + (band + 0.6) * 0.32, 0.0, 0.7));
      }
      float edge = smoothstep(R, R - 1.5 / uRes.y, d);
      float a = edge * (1.0 - gaps);
      c = mix(c, vec4(sun, 1.0), a);
    }
    // the ridge, in front of the sun
    float rh = hz + ridge(p.x * 2.2 + 3.0) * mix(0.07, 0.09, uBand) * smoothstep(0.0, 0.6, abs(p.x - sc.x) * 0.9 + 0.25);
    if (uv.y < rh) {
      float rim = exp(-(rh - uv.y) * uRes.y / 2.0);
      vec3 m = mix(NAVY * 0.35, GOLD, rim * 0.8);
      c = vec4(m, 1.0);
    }
  } else {
    // the ground: a navy floor and a gold grid in perspective that rolls toward the viewer
    float dy = hz - uv.y;
    float z = 0.35 / max(dy, 1e-3);
    float steer = (uMouse.x - 0.5) * 0.6 * (1.0 - uBand);
    float gx = (p.x - sc.x - steer) * z * 2.4;
    float gz = z * 1.2 + t * 1.6;
    float l = max(gridAA(gx, 1.2), gridAA(gz, 1.2));
    float fade = smoothstep(0.0, 0.12, dy);                // lines melt into the horizon haze
    vec3 floorc = mix(NAVY * 0.25, NAVY * 0.55, smoothstep(0.0, hz, dy));
    vec3 col = floorc + GOLD * l * fade * 0.9 + ORNG * exp(-dy * 30.0) * 0.5;
    // the sun's reflection on the floor
    col += ORNG * 0.25 * exp(-abs(p.x - sc.x) * 3.0) * exp(-dy * 6.0);
    c = vec4(col, 1.0);
  }

  if (uBand > 0.5) { o = c; return; }
  vec3 col = c.rgb;
  // the title and the subtitle, on the sky
  vec4 tx = texture(uTex, uv) * uText;
  col = mix(col, INK, tx.r);
  col = mix(col, GOLD, tx.g);
  col *= 1.0 - 0.25 * pow(length(uv - 0.5) * 1.1, 2.0);
  o = vec4(col, 1.0);
}`;

/* ---------- horizon: game title screen ---------- */
// A pixel-art black hole, black and white: built in code to the structure of Neel's reference (thin photon ring,
// lensed arc pouring into a wispy plume, the disc in front, a lower ring), then sampled once per art pixel and
// dithered to one bit. Inside a band only the hole is filled black; the light lies over the band colour.
const HORIZON = HEAD + `
vec3 stars(vec2 q){
  vec3 c = vec3(0.0);
  for (int l = 0; l < 2; l++) {
    float sc = l == 0 ? 40.0 : 90.0;
    vec2 g = floor(q * sc), f = fract(q * sc);
    float h = h21(g + float(l) * 7.0);
    if (h > (l == 0 ? 0.86 : 0.75)) {
      vec2 sp = h22(g) * 0.8 + 0.1;
      float tw = 0.7 + 0.3 * sin(uTime * (1.0 + h * 3.0) + h * 40.0);
      c += mix(NAVYHI, INK, h) * exp(-pow(length(f - sp) * sc, 2.0) * 0.9) * tw * (l == 0 ? 1.0 : 0.6);
    }
  }
  return c;
}
// Matched to Neel's reference, measured in units of the thin photon ring's radius (1.0):
// - a thin, crisp photon ring (r 1.0) with the hole's dark inside a larger shadow (r 1.4);
// - a thick, streaky lensed arc over the top-left (r 1.4 to 1.95) that pours down into the disc;
// - the disc crossing in front of the shadow's lower part, its top edge sharp, fanning out to the lower left
//   into a long, wispy, turbulent plume;
// - a thick lensed ring underneath (r 1.28 to 1.5), behind the disc.
float wisps(vec2 p, float t){                  // streaky, turbulent texture; x runs along the flow
  vec2 w = vec2(fbm(p * vec2(0.6, 2.0) + vec2(t * 0.05, 0.0)), fbm(p * vec2(0.6, 2.0) + 7.3));
  return fbm(p + (w - 0.5) * vec2(1.2, 0.5));
}
float bayer(vec2 p){
  const float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.y * 4 + q.x] + 0.5) / 16.0;
}
void main(){
  // pixel art: the scene is sampled once per art pixel (about 3 CSS px), then dithered to black and white
  float P = max(2.0, floor(uRes.y / mix(230.0, 66.0, uBand)));
  vec2 cell = floor(gl_FragCoord.xy / P);
  vec2 fc = (cell + 0.5) * P, uv = fc / uRes;
  float asp = uRes.x / uRes.y, t = uTime;
  // scale and place: the thin ring is 0.3 of the height on the page, 0.42 inside a band; the hole runs off the right
  float U = mix(0.3, 0.36, uBand);
  vec2 cen = mix(vec2(asp * 0.9, 0.62), vec2(asp - U * 1.25, 0.5), uBand);
  vec2 c = (uMouse - 0.5) * vec2(0.04, 0.03) * (1.0 - uBand);
  vec2 n = (vec2(uv.x * asp, uv.y) - cen - c) / U;          // in ring radii, y up
  float r = length(n), a = atan(n.y, n.x);                 // a: 0 right, pi/2 top, pi left

  // stars (page only), a little bent near the hole
  vec2 q = vec2(uv.x * asp, uv.y) + n / max(r * r, 1.0) * 0.02;
  vec3 col = stars(q * 1.4 + 2.0) * (1.0 - uBand) * 0.8 + vec3(0.012, 0.012, 0.018) * (1.0 - uBand);

  // the shadow
  float shadow = smoothstep(1.43, 1.38, r);

  // the lower lensed ring, behind the disc
  float lowA = smoothstep(-0.05, -0.35, n.y / max(r, 1e-3));
  float lowR = smoothstep(1.26, 1.31, r) * smoothstep(1.52, 1.44, r);
  float lowT = 0.75 + 0.25 * fbm(vec2(a * 10.0 - t * 0.2, r * 30.0));
  float lower = lowR * lowA * lowT * (0.75 + 0.25 * smoothstep(1.3, 1.42, r));

  // the arc over the top: thick, brightest on its inner edge, streaked along its length; it widens where it meets the disc
  float a2 = a < 0.0 ? a + 6.283 : a;                     // 0..2pi, so the arc runs on past the left side
  float aa = clamp((a2 - 1.2) / (3.55 - 1.2), 0.0, 1.0);    // 0 near the top, 1 where it pours into the disc (lower left)
  float outer = 1.9 + 0.35 * smoothstep(0.6, 1.0, aa);
  float arcR = smoothstep(1.38, 1.43, r) * smoothstep(outer, outer - 0.45, r);
  float arcA = smoothstep(0.55, 1.35, a2) * smoothstep(3.95, 3.45, a2);
  float arcT = wisps(vec2(a2 * 6.0 - t * 0.12, r * 7.0), t);
  float arcInner = exp(-(r - 1.4) * 2.2);
  float arc = arcR * arcA * (0.35 + 0.75 * arcT) * (0.45 + 0.75 * arcInner);

  // the disc and its plume: a band below a sharp top edge, fanning out to the lower left
  float x = n.x;
  float droop = 1.0;                      // inside a band the plume stays flatter, so it fits
  float top = -0.18 + 0.11 * x + 0.2 * droop * min(x + 1.4, 0.0);
  float yc = -0.46 + 0.1 * x + 0.3 * droop * min(x + 1.2, 0.0);
  float hw = 0.27 + 0.3 * droop * max(-x - 1.2, 0.0);
  float across = (n.y - yc) / hw;                          // -1 bottom .. 1 top
  float crisp = mix(0.015, 0.25, smoothstep(-1.4, -3.5, x)); // the top edge is sharp near the hole, soft far out
  float body = smoothstep(top + crisp, top - crisp, n.y) * smoothstep(-1.25, -0.5, across);
  float reach = smoothstep(-4.6, -1.6, x) * smoothstep(1.9, 1.2, x);
  float plumeT = wisps(vec2(x * 1.3 + t * 0.08, across * 2.8 + x * 0.5), t) * 0.6 + wisps(vec2(x * 4.0 - t * 0.1, across * 6.0) + 5.0, t) * 0.4;
  float blot = smoothstep(0.62, 0.45, fbm(vec2(x * 2.2, across * 3.0) + 11.0));   // darker clumps
  float lit = 0.45 + 0.55 * smoothstep(-0.6, 0.9, across);                         // brighter toward its top edge
  float hot = exp(-pow((x + 0.9) / 0.9, 2.0)) * 0.5;                              // where the arc pours in
  float disc = body * reach * (0.3 + 0.8 * plumeT) * (0.55 + 0.45 * blot) * (lit + hot);
  // fine streaks along the disc near the hole
  disc *= 0.88 + 0.12 * sin(n.y * 70.0 + x * 5.0 + fbm(vec2(x * 3.0, n.y * 14.0)) * 9.0);

  // the thin photon ring
  float ring = exp(-pow((r - 1.0) / 0.006, 2.0)) * 0.9;

  // compose: shadow over the sky, lower ring and arc around it, the disc in front, the thin ring on top
  vec3 W = mix(INK, vec3(1.0), 0.4);
  col = col * (1.0 - shadow);
  col += W * lower * (1.0 - smoothstep(0.0, 0.6, disc));
  col += W * arc;
  col = mix(col, W * disc * 1.15, clamp(body * reach * 0.92, 0.0, 1.0));
  col += W * ring * (1.0 - clamp(body * reach, 0.0, 1.0) * 0.6);
  col = min(col, vec3(1.2));

  // one bit per art pixel: white where the light beats the ordered dither, black in the hole, else nothing
  float l = clamp(max(max(col.r, col.g), col.b) * mix(1.1, 1.6, uBand), 0.0, 1.0);
  float on = step(bayer(cell), l * 1.2 - 0.05);
  // the hole: the shadow's whole disc, and the dark under the disc inside the lower ring, filled black
  float hole = step(r, 1.41);
  if (uBand > 0.5) {
    o = on > 0.5 ? vec4(vec3(0.96), 1.0) : hole > 0.5 ? vec4(0.0, 0.0, 0.0, 1.0) : vec4(0.0);
    return;
  }
  vec3 c2 = on > 0.5 ? vec3(0.96) : vec3(0.0);
  // the title and a blinking prompt
  vec4 tx = texture(uTex, gl_FragCoord.xy / uRes) * uText;
  c2 = mix(c2, INK, tx.r);
  c2 = mix(c2, GOLD, tx.g * step(0.5, fract(t * 0.8)));
  o = vec4(c2, 1.0);
}`;

/* ---------- textures ---------- */
const W = 1600, H = 1000; // every piece is 16:10; text textures are drawn at this size
function glyphAtlas() {
  const ramp = " .'`,:;-=+*ox#%@";                       // 16 steps, dark to bright
  const c = document.createElement('canvas'); c.width = 64 * ramp.length; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, 64);
  x.fillStyle = '#fff'; x.font = '700 50px "JetBrains Mono Variable", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  [...ramp].forEach((ch, i) => x.fillText(ch, i * 64 + 32, 34));
  return c;
}
function sunText() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  x.textBaseline = 'alphabetic'; x.fillStyle = '#f00';
  x.font = '800 112px "Archivo Variable", sans-serif'; x.fontStretch = 'expanded';
  x.fillText('NIGHTDRIVE', 110, 250);
  x.font = '500 22px "JetBrains Mono Variable", monospace'; x.letterSpacing = '4px'; x.fillStyle = '#0f0';
  x.fillText('A SUNSET LOOP  ·  12 S', 114, 310);
  return c;
}
function horizonText() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  x.textBaseline = 'alphabetic'; x.fillStyle = '#f00';
  x.font = '800 104px "Archivo Variable", sans-serif'; x.fontStretch = 'expanded';
  x.fillText('EVENT', 110, 330); x.fillText('HORIZON', 110, 440);
  x.font = '500 22px "JetBrains Mono Variable", monospace'; x.letterSpacing = '4px'; x.fillStyle = '#a00';
  x.fillText('A GAME ABOUT FALLING SLOWLY', 114, 500);
  x.fillStyle = '#0f0'; x.font = '600 26px "JetBrains Mono Variable", monospace'; x.letterSpacing = '6px';
  x.fillText('PRESS START', 114, 840);
  return c;
}
const imgs = {};
const load = (url) => imgs[url] ??= new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
const loadMoss = () => load(mossUrl);

const DEFS = {
  glyphs: { frag: GLYPHS, tex: async () => glyphAtlas(), t: 2.2 },
  moss: { frag: MOSS, tex: loadMoss, t: 0, imgAsp: 1344 / 756 },
  sun: { frag: SUN, tex: async () => sunText(), t: 4.0 },
  horizon: { frag: HORIZON, tex: async () => horizonText(), t: 5.5 },
};
export const pieceKeys = Object.keys(DEFS);

/* ---------- GL plumbing ---------- */
function program(gl, frag) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(pr);
  return pr;
}
function quad(gl, pr) {
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
}
function texture(gl, src, mip = false) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);           // the picture is drawn well below its size inside a band
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
async function prepare(gl, key) {
  const d = DEFS[key];
  await document.fonts?.ready;
  const [src, img] = await Promise.all([d.tex(), d.img?.()]);
  const pr = program(gl, d.frag);
  gl.useProgram(pr); quad(gl, pr);
  const U = (n) => gl.getUniformLocation(pr, n);
  if (img) { gl.activeTexture(gl.TEXTURE1); texture(gl, img, true); gl.uniform1i(U('uImg'), 1); }
  gl.activeTexture(gl.TEXTURE0); texture(gl, src);
  gl.uniform1i(U('uTex'), 0);
  if (d.imgAsp) gl.uniform1f(U('uImgAsp'), d.imgAsp);
  gl.uniform1f(U('uText'), 1); gl.uniform1f(U('uBand'), 0);
  return { res: U('uRes'), time: U('uTime'), mouse: U('uMouse'), hover: U('uHover'), text: U('uText'), band: U('uBand') };
}
// where each piece's cursor sits when nobody is pointing at it (the moss light drifts on its own)
const rest = (key, t) => key === 'moss' ? [0.72 + 0.12 * Math.sin(t * 0.35), 0.78 + 0.08 * Math.cos(t * 0.27)] : [0.5, 0.5];

/* ---------- still frames for the cards (one shared canvas) ---------- */
let shared = null;
export async function still(key, w, h) {
  if (!shared) {
    const c = document.createElement('canvas');
    shared = { c, gl: c.getContext('webgl2', { preserveDrawingBuffer: true }) };
  }
  const { c, gl } = shared;
  if (!gl) return null;
  c.width = w; c.height = h;
  const u = await prepare(gl, key);
  gl.viewport(0, 0, w, h);
  gl.uniform2f(u.res, w, h); gl.uniform1f(u.time, DEFS[key].t);
  gl.uniform2f(u.mouse, ...rest(key, DEFS[key].t)); gl.uniform1f(u.hover, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return c.toDataURL('image/webp', 0.9);
}

/* ---------- live, on the project page ---------- */
export function live(canvas, key, { text = true, band = false } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false });
  if (!gl) return { stop() {} };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let u = null, raf = 0, stopped = false, t0 = performance.now(), hover = 0, over = false, on = true;
  const mouse = [...rest(key, 0)], target = [...mouse];
  const move = (e) => {
    const r = canvas.getBoundingClientRect();
    target[0] = (e.clientX - r.left) / r.width; target[1] = 1 - (e.clientY - r.top) / r.height; over = true;
  };
  const leave = () => { over = false; };
  canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerleave', leave);
  function frame(now) {
    raf = 0;
    if (stopped) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
    const t = reduce ? DEFS[key].t : DEFS[key].t + (now - t0) / 1000;
    if (!over) [target[0], target[1]] = rest(key, t);
    mouse[0] += (target[0] - mouse[0]) * 0.08; mouse[1] += (target[1] - mouse[1]) * 0.08;
    hover += ((over ? 1 : 0) - hover) * 0.06;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform1f(u.time, t);
    gl.uniform2f(u.mouse, mouse[0], mouse[1]); gl.uniform1f(u.hover, hover);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (on && (!reduce || over)) raf = requestAnimationFrame(frame);
  }
  prepare(gl, key).then((x) => { u = x; gl.uniform1f(u.text, text ? 1 : 0); gl.uniform1f(u.band, band ? 1 : 0); if (!stopped) raf = requestAnimationFrame(frame); });
  if (reduce) canvas.addEventListener('pointerenter', () => { if (u && !raf) raf = requestAnimationFrame(frame); });
  return {
    // run only while on screen
    active(v) { on = v; if (v && u && !raf && !stopped) raf = requestAnimationFrame(frame); },
    stop() {
      stopped = true; cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerleave', leave);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
