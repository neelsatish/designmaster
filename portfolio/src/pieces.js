// The four effect pieces, each a WebGL2 fragment shader drawn at 16:10:
// - glyphs:  an ASCII icon set. Four lit 3D icons rebuilt from text glyphs, with colour fringing and scanlines.
// - moss:    an organic style study. Moss on driftwood on warm beige, lit by a point light that follows the cursor.
// - kiln:    a light title loop. A furnace glow in the stripe colours, beams that run up the sides, embers.
// - horizon: a game title screen. A black hole that bends the stars behind it, with a photon ring and infalling dust.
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
const vec3 NAVY = vec3(0.176, 0.247, 0.561), NAVYHI = vec3(0.561, 0.639, 0.941), GOLD = vec3(0.949, 0.702, 0.239);
const vec3 ORNG = vec3(0.925, 0.416, 0.173), RED = vec3(0.780, 0.208, 0.176), REDHI = vec3(0.941, 0.439, 0.365), INK = vec3(0.949, 0.914, 0.839);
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
  mat3 R = rot(t, (k == 2 ? 1.1 : 0.5) + 0.25 * sin(t * 0.7));
  float d = 0.0;
  for (int i = 0; i < 44; i++) {
    vec3 p = R * (ro + rd * d);
    float s = map(p, k);
    if (s < 0.002) {
      vec2 e = vec2(0.003, 0.0);
      vec3 n = normalize(vec3(map(p + e.xyy, k) - map(p - e.xyy, k), map(p + e.yxy, k) - map(p - e.yxy, k), map(p + e.yyx, k) - map(p - e.yyx, k)));
      vec3 l = normalize(R * vec3(0.55, 0.65, 0.6)), v = normalize(R * -rd);
      float dif = max(dot(n, l), 0.0), spec = pow(max(dot(reflect(-l, n), v), 0.0), 18.0);
      return 0.14 + 0.72 * dif + 0.5 * spec;
    }
    d += s; if (d > 5.0) break;
  }
  return 0.0;
}
void main(){
  vec2 fc = gl_FragCoord.xy;
  float cs = max(5.0, floor(uRes.y / mix(34.0, 17.0, uBand)));  // glyph cell, in px (bigger inside a band)
  vec2 cid = floor(fc / cs), inC = fract(fc / cs);
  // now and then a row slips sideways, like a bad signal
  float slip = step(0.965, h21(vec2(cid.y, floor(uTime * 3.0)))) * (h21(cid.yy + floor(uTime * 3.0)) - 0.5) * 6.0;
  vec2 cc = (cid + vec2(slip, 0.0) + 0.5) * cs;
  float phone = step(uRes.x / uRes.y, 3.2) * uBand;       // a band on a phone: room for two icons only
  float x0 = uRes.x * mix(0.3, 0.62, phone) * uBand;     // in a band, leave room for the label on the left
  float nI = mix(4.0, 2.0, phone);
  float w4 = (uRes.x - x0) / nI;
  int k = int(clamp(floor((cc.x - x0) / w4), 0.0, nI - 1.0));
  vec2 ic = vec2(x0 + (float(k) + 0.5) * w4, uRes.y * 0.5);
  float sc = min(w4 * 0.86, uRes.y * 0.62);
  float spin = uTime * 0.6 + float(k) * 1.4 + (uMouse.x - 0.5) * 2.0 * uHover;
  float lum = pow(shade((cc - ic) / sc, k, spin), 0.8);
  vec3 tint = mix(k == 0 ? NAVYHI : k == 1 ? GOLD : k == 2 ? ORNG : REDHI, INK, uBand);
  // glyph by brightness, from the atlas: " .:-=+*#%@"
  float g = floor(clamp(lum, 0.0, 0.999) * 10.0);
  float gx = (g + inC.x) / 10.0;
  float m = texture(uTex, vec2(gx, inC.y)).r;
  float fr = 0.004 * (1.0 - uBand);                       // colour fringing (none inside a band: plain white)
  float mr = texture(uTex, vec2(gx + fr, inC.y)).r, mb = texture(uTex, vec2(gx - fr, inC.y)).r;
  vec3 col = vec3(mr, m, mb) * mix(tint, INK, smoothstep(0.65, 1.1, lum)) * (0.8 + 1.0 * lum);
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

/* ---------- kiln: light title loop ---------- */
const KILN = HEAD + `
// distance to a "U" of light: a bar along the floor that turns up both sides
float uPath(vec2 q, float W, float r, out float along){
  q.x = abs(q.x);
  // the bar along the floor
  float bx = clamp(q.x, 0.0, W - r);
  float d = length(q - vec2(bx, 0.0)); along = bx;
  // the rounded corner
  vec2 c = vec2(W - r, r);
  float ang = clamp(atan(q.x - c.x, c.y - q.y), 0.0, 1.5708);
  float d2 = length(q - (c + r * vec2(sin(ang), -cos(ang))));
  if (d2 < d) { d = d2; along = W - r + ang * r; }
  // the wall, flaring out as it rises
  float y = max(q.y - r, 0.0);
  float d3 = length(vec2(q.x - W - 0.05 * pow(y, 1.4), q.y - r - y));
  if (d3 < d) { d = d3; along = W - r + 1.5708 * r + y; }
  return d;
}
void main(){
  vec2 fc = gl_FragCoord.xy, uv = fc / uRes;
  float asp = uRes.x / uRes.y, t = uTime;
  vec2 p = vec2((uv.x - 0.5) * asp, uv.y - 0.2);
  float W = 0.47 * asp, r = 0.1;
  float along, d = uPath(p, W, r, along);
  float up = max(p.y - r, 0.0);
  float fade = exp(-up * 3.2) * (0.75 + 0.25 * smoothstep(W, 0.0, abs(p.x)));
  float flow = 0.75 + 0.25 * sin(along * 26.0 - t * 2.4) * sin(along * 7.0 + t * 0.9);
  float breath = 0.88 + 0.12 * sin(t * 1.3);
  float I = (exp(-d * 260.0) * 1.3 + exp(-d * 40.0) * 0.5 + exp(-d * 9.0) * 0.2) * fade * flow * breath;
  // thin chromatic copies just outside the main line
  float d2, d3, a2; d2 = uPath(p + vec2(0.0, 0.012), W + 0.01, r, a2); d3 = uPath(p - vec2(0.0, 0.016), W - 0.012, r, a2);
  vec3 col = vec3(0.0);
  col += GOLD * exp(-d2 * 420.0) * 0.5 * fade + RED * exp(-d3 * 380.0) * 0.6 * fade;
  // the heat ramp: red at the edges of the glow, orange, then gold, then near-white in the core
  vec3 ramp = mix(RED * 0.7, ORNG, smoothstep(0.05, 0.35, I));
  ramp = mix(ramp, GOLD, smoothstep(0.35, 0.8, I));
  ramp = mix(ramp, INK, smoothstep(0.8, 1.5, I));
  col += ramp * I;
  // floor glow and the haze it throws up into the room
  float room = smoothstep(W + 0.1, 0.0, abs(p.x)) * exp(-max(p.y, 0.0) * 4.5) * smoothstep(-0.12, 0.0, p.y);
  col += mix(RED, ORNG, 0.4) * room * 0.18 * breath;
  col += RED * exp(-abs(p.y) * 14.0) * 0.12 * smoothstep(W + 0.2, 0.0, abs(p.x));
  // embers: a dot grid that flickers inside the glow
  float cs = max(4.0, uRes.y / 120.0);
  vec2 gc = floor(fc / cs), gf = fract(fc / cs) - 0.5;
  float heat = room * smoothstep(0.35, 0.7, fbm(gc * 0.08 + vec2(0.0, -t * 0.6)));
  col += ORNG * smoothstep(0.32, 0.1, length(gf)) * heat * 0.5;
  // the title, lit from below
  vec4 tx = texture(uTex, uv) * uText;
  float lift = smoothstep(0.0, 1.0, (sin(t * 0.8) * 0.5 + 0.5));
  vec3 tcol = mix(INK * 0.55, INK, smoothstep(0.75, 0.55, uv.y)) * (0.8 + 0.2 * lift);
  col = mix(col, tcol, tx.r);
  col += GOLD * texture(uTex, uv + vec2(0.0, 0.006)).r * 0.08 * uText;
  col *= 1.0 - 0.5 * pow(length((uv - vec2(0.5, 0.35)) * vec2(1.0, 1.2)), 2.0);
  col += grain(fc) * 0.035;
  o = vec4(col, 1.0);
}`;

/* ---------- horizon: game title screen ---------- */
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
// the accretion disc's light at disc radius d (in hole radii) and angle a: hot inside, streaked, turning
vec3 discLight(float d, float a, float side){
  float t = uTime;
  // crisp inner and outer edges, and ringlets, so the disc reads as a defined shape
  float band = smoothstep(1.5, 1.56, d) * smoothstep(3.7, 3.55, d);
  float rings = 0.72 + 0.28 * sin(d * 22.0) * sin(d * 7.0 + 1.0);
  float gap = 1.0 - 0.75 * exp(-pow((d - 2.6) / 0.05, 2.0));           // one dark gap, like a ring division
  float streak = (0.7 + 0.3 * fbm(vec2(a * 4.0 - t * 1.4 / d, d * 6.0))) * rings * gap;
  float dop = 0.45 + 0.55 * smoothstep(-1.0, 1.0, side);          // the side turning toward us is brighter
  float heat = smoothstep(3.6, 1.6, d);
  vec3 c = mix(RED, ORNG, smoothstep(0.0, 0.5, heat));
  c = mix(c, GOLD, smoothstep(0.4, 0.8, heat * dop));
  c = mix(c, INK, smoothstep(0.75, 1.0, heat * dop));
  return c * band * streak * dop * 1.6;
}
void main(){
  vec2 fc = gl_FragCoord.xy, uv = fc / uRes;
  float asp = uRes.x / uRes.y, t = uTime;
  // centre: right of the title on the page, far right inside a band
  float Rs = mix(0.15, 0.42, uBand);
  // in a band the hole is big and runs off the right edge
  vec2 cen = vec2(mix(0.6, 1.0 - Rs * 0.35 / asp, uBand), 0.5);
  vec2 p = (uv - cen) * vec2(asp, 1.0);
  vec2 c = (uMouse - 0.5) * vec2(0.06, 0.04) * (1.0 - uBand);
  vec2 v = p - c; float r = length(v);
  vec2 n = v / Rs;                                                  // in hole radii
  float rn = length(n);

  // the sky behind, pulled around the hole (lensing); in a band there is no sky, the band shows through
  vec2 q = p + v / max(r, 1e-3) * (Rs * Rs * 1.6) / max(r, Rs * 0.5);
  vec3 sky = vec3(0.02, 0.025, 0.06) + NAVY * 0.12 * fbm(q * 2.5 + 3.0) * smoothstep(1.2, 0.2, length(q)) + stars(q + 2.0);
  vec3 col = sky * (1.0 - uBand);

  // the disc, tilted almost edge-on. Its direct image: a thin ellipse through the hole
  float k = mix(0.2, 0.3, uBand);                                   // how open the disc looks (0 is edge-on)
  vec2 dn = vec2(n.x, n.y / k);
  float dd = length(dn), da = atan(dn.y, dn.x);
  float near = smoothstep(0.01, -0.01, n.y);
  vec3 front = discLight(dd, da, -n.x) * near;                      // the near half, in front of the hole
  vec3 back = discLight(dd, da, -n.x) * (1.0 - near);               // the far half, hidden by the hole
  // the far half seen again over the top of the hole (and faintly under it), bent by gravity into an arc
  float arcR = 1.0 + 0.55 * exp(-pow(n.x / 1.6, 2.0));
  float arcBand = smoothstep(arcR - 0.02, arcR + 0.04, rn) * smoothstep(arcR + 0.42, arcR + 0.3, rn);
  float top = smoothstep(-0.25, 0.35, n.y / max(rn, 1e-3));
  vec3 arc = discLight(1.6 + (rn - 1.0) * 2.0, atan(n.y, n.x) * 2.0, -n.x) * arcBand * (top + 0.25 * (1.0 - top));

  float shadow = smoothstep(1.03, 0.97, rn);                        // the hole itself
  float ring = exp(-pow((rn - 1.05) / 0.03, 2.0));                  // photon ring
  vec3 light = arc + back * (1.0 - shadow) + ring * mix(GOLD, INK, 0.5) * 1.2;
  col = col * (1.0 - shadow) + light;
  col += front;                                                     // the near disc crosses in front of the shadow
  // a faint glow round it all
  float glow = exp(-max(rn - 1.0, 0.0) * 2.4) * 0.12;
  col += mix(ORNG, GOLD, 0.5) * glow * (1.0 - shadow);

  // infalling dust: streaks that spiral in and vanish at the ring
  for (int i = 0; i < 24; i++) {
    float fi = float(i), life = fract(t * 0.12 + h21(vec2(fi, 1.0)));
    float rad = mix(0.75, Rs * 1.05, pow(life, 1.4)), ang = h21(vec2(fi, 2.0)) * 6.283 + life * 2.6;
    vec2 pos = c + rad * vec2(cos(ang), sin(ang) * 0.5);
    vec2 tang = normalize(vec2(-sin(ang), cos(ang) * 0.5));
    vec2 dd2 = p - pos; float al = dot(dd2, tang), of = dot(dd2, vec2(-tang.y, tang.x));
    float streak = exp(-of * of * 9e4) * exp(-al * al * 900.0);
    col += mix(INK, GOLD, h21(vec2(fi, 4.0))) * streak * smoothstep(0.0, 0.2, life) * smoothstep(1.0, 0.85, life) * 0.7;
  }

  if (uBand > 0.5) {
    // inside a band: light adds on top of the band colour, and the hole darkens it
    float a = clamp(max(max(col.r, col.g), col.b) * 1.1 + shadow * 0.92, 0.0, 1.0);
    o = vec4(col, a);
    return;
  }
  // the title and a blinking prompt
  vec4 tx = texture(uTex, uv) * uText;
  col = mix(col, INK, tx.r);
  col = mix(col, GOLD, tx.g * step(0.5, fract(t * 0.8)));
  col *= 1.0 - 0.4 * pow(length(uv - 0.5) * 1.3, 2.0);
  col *= 0.94 + 0.06 * sin(fc.y * 1.4);
  col += grain(fc) * 0.03;
  o = vec4(col, 1.0);
}`;

/* ---------- textures ---------- */
const W = 1600, H = 1000; // every piece is 16:10; text textures are drawn at this size
function glyphAtlas() {
  const c = document.createElement('canvas'); c.width = 640; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 640, 64);
  x.fillStyle = '#fff'; x.font = '600 52px "JetBrains Mono Variable", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  [...' .:-=+*#%@'].forEach((ch, i) => x.fillText(ch, i * 64 + 32, 34));
  return c;
}
function kilnText() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#f00'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '600 64px "Archivo Variable", sans-serif';
  x.letterSpacing = '64px';
  x.fillText('KILN', W / 2 + 32, H * 0.42);
  x.font = '500 20px "JetBrains Mono Variable", monospace'; x.letterSpacing = '6px';
  x.fillStyle = '#800'; x.fillText('A LIGHT STUDY  ·  LOOP 12 S', W / 2 + 3, H * 0.52);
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
let mossImg = null;
function loadMoss() {
  if (!mossImg) mossImg = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = mossUrl; });
  return mossImg;
}

const DEFS = {
  glyphs: { frag: GLYPHS, tex: async () => glyphAtlas(), t: 2.2 },
  moss: { frag: MOSS, tex: loadMoss, t: 0, imgAsp: 1344 / 756 },
  kiln: { frag: KILN, tex: async () => kilnText(), t: 3.0 },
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
function texture(gl, src) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
async function prepare(gl, key) {
  const d = DEFS[key];
  await document.fonts?.ready;
  const src = await d.tex();
  const pr = program(gl, d.frag);
  gl.useProgram(pr); quad(gl, pr);
  gl.activeTexture(gl.TEXTURE0); texture(gl, src);
  const U = (n) => gl.getUniformLocation(pr, n);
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
