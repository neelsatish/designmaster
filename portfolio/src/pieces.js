// The four effect pieces, each a WebGL2 fragment shader drawn at 16:10:
// - glyphs:  an ASCII icon set. Four lit, detailed 3D icons turning under a fixed light, rebuilt from a 16-step glyph ramp.
// - moss:    an organic style study. Moss on driftwood on warm beige, lit by a point light that follows the cursor.
// - prism:   a light study. A turning glass prism splits a white beam into a spectrum with diffraction fringes.
// - horizon: a game title screen. The Cinder deck's ray-traced black hole, in black and white, off the right edge.
// Each card is a small widget that runs its piece live while it is on screen; clicking it expands it into the
// project page, which runs it full size. Reduced motion shows a still frame (it moves only under the cursor).

import '@fontsource-variable/jetbrains-mono/wght.css';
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
  float cs = max(4.0, floor(uRes.y / mix(64.0, 24.0, uBand)));  // glyph cell, in px (bigger inside a band)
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
  if (uBand < 0.5 && uRes.x / uRes.y < 1.45) {             // a squarer picture: two rows of two, larger
    vec2 q = clamp(floor(cc / uRes * 2.0), 0.0, 1.0);
    k = int(q.x + (1.0 - q.y) * 2.0);
    ic = (q * 0.44 + 0.28) * uRes; sc = min(uRes.x * 0.4, uRes.y * 0.43);
  }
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
  vec3 col = vec3(mr, m, mb) * on * mix(tint, INK, smoothstep(0.65, 1.1, lum)) * (1.15 + 1.25 * lum);
  // a soft bloom behind the lit cells, so the icon reads from a distance
  col += tint * lum * 0.34;
  // and the light each icon throws on the tube behind it
  col += tint * 0.13 * exp(-3.2 * dot(cc - ic, cc - ic) / (sc * sc)) * (1.0 - uBand);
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
  float k = asp / uImgAsp;                                 // the photograph covers the frame, whatever its shape
  vec2 tuv = vec2((uv.x - 0.5) * min(k, 1.0) / s + 0.5, (uv.y - 0.5) / max(k, 1.0) / s + 0.52) + par;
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

/* ---------- prism: light study ---------- */
// A glass prism that turns slowly. A white beam comes in from the left, bends inside the glass and leaves the far face
// split into a spectrum that fans out, with fine diffraction fringes running across it. The glass edges carry a little
// chromatic fringe of their own. The cursor moves the beam's source up and down.
const PRISM = HEAD + `
float sdTri(vec2 p, float r){                  // equilateral triangle, point up, circumradius about 2r/sqrt3
  const float k = sqrt(3.0);
  p.x = abs(p.x) - r; p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}
vec3 spec(float w){                            // 0 red .. 1 violet
  w = clamp(w, 0.0, 1.0) * 0.82;
  vec3 c = clamp(vec3(abs(w * 6.0 - 3.0) - 1.0, 2.0 - abs(w * 6.0 - 2.0), 2.0 - abs(w * 6.0 - 4.0)), 0.0, 1.0);
  return c * c * (3.0 - 2.0 * c);
}
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
mat2 rot2(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// the scene behind and around the glass: the beam, its reflection and the spectrum (globals set in main)
vec2 gC, gE, gX, gIn, gOut, gDin; float gPx, gT;
vec3 lightAt(vec2 p, float outside){
  float bd = seg(p, gE - gDin * 4.0, gE);
  vec3 col = vec3(1.0) * (exp(-bd / (gPx * 2.2)) * 0.95 + exp(-bd * 40.0) * 0.18);
  vec2 dr = reflect(gDin, gIn);
  col += vec3(1.0) * exp(-seg(p, gE, gE + dr * 3.0) / (gPx * 1.8)) * 0.3 * exp(-length(p - gE) * 2.0);
  vec2 v = p - gX; float dist = length(v);
  float base = atan(gOut.y, gOut.x) - 0.35, spread = mix(0.75, 0.6, uBand);
  float w = (base + spread * 0.5 - atan(v.y, v.x)) / spread;
  float inFan = smoothstep(-0.12, 0.1, w) * smoothstep(1.12, 0.9, w) * step(0.0, dot(v, gOut) + 0.01) * outside;
  float fringes = 0.8 + 0.2 * sin(w * 46.0 + sin(dist * 6.0 - gT * 1.5) * 1.5);
  col += spec(w) * inFan * (fringes * exp(-dist * mix(0.9, 0.55, uBand)) * smoothstep(0.0, 0.04, dist) * 1.1 + exp(-dist * 10.0) * 0.6);
  col += spec(w + 0.08 * sin(gT * 0.4)) * inFan * 0.12 * smoothstep(0.1, 0.6, dist) * (0.6 + 0.4 * vn(p * 6.0 + gT * 0.2));
  return col;
}
// liquid glass: a rounded triangle whose surface swells and drifts a little
float glass(vec2 lp, float S, float t){
  float wob = (vn(lp * 6.0 + vec2(t * 0.4, -t * 0.3)) - 0.5) * S * 0.035;   // a slow swell across the surface
  return sdTri(lp, S * 0.9) - S * 0.1 + wob;
}
void main(){
  vec2 fc = gl_FragCoord.xy, uv = fc / uRes;
  float asp = uRes.x / uRes.y, t = uTime, px = 1.0 / uRes.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  vec2 C = mix(vec2(asp * 0.46, 0.52), vec2(asp < 4.0 ? asp - 0.95 : asp * 0.5, 0.5), uBand);
  float S = mix(0.2, 0.3, uBand);
  float ang = 0.62 + 0.12 * sin(t * 0.35);
  mat2 R = rot2(ang), Ri = rot2(-ang);
  vec2 lp = R * (p - C);
  float hgt = S * sqrt(3.0), my = -S / sqrt(3.0) + hgt * 0.5;
  gC = C; gE = C + Ri * vec2(-S * 0.5, my); gX = C + Ri * vec2(S * 0.5, my);
  gIn = Ri * vec2(-0.866, 0.5); gOut = Ri * vec2(0.866, 0.5);
  gDin = normalize(vec2(1.0, -0.5 + (uMouse.y - 0.5) * 0.4 * (1.0 - uBand))); gPx = px; gT = t;

  float d = glass(lp, S, t);
  float inside = smoothstep(px * 1.5, -px * 1.5, d);
  vec2 bend2 = vec2(0.0);
  vec3 col = lightAt(p, step(0.0, d));
  if (inside > 0.0) {
    // the surface normal from the field; thick glass bends what is behind it most near the edge
    vec2 e = vec2(0.002, 0.0);
    vec2 n = normalize(vec2(glass(lp + e.xy, S, t) - glass(lp - e.xy, S, t), glass(lp + e.yx, S, t) - glass(lp - e.yx, S, t)));
    vec2 ns = Ri * n;
    float depth = clamp(-d / (S * 0.45), 0.0, 1.0);                    // 0 at the rim, 1 deep inside
    float bendAmt = (1.0 - depth) * (1.0 - depth) * S * 0.45;
    bend2 = -ns * bendAmt;
    vec3 seen;                                                         // the scene through the glass, split by colour
    seen.r = lightAt(p - ns * bendAmt * 0.92, 1.0).r;
    seen.g = lightAt(p - ns * bendAmt, 1.0).g;
    seen.b = lightAt(p - ns * bendAmt * 1.08, 1.0).b;
    // the beam inside the glass, softened
    seen += vec3(1.0) * exp(-seg(p, gE, gX) / (px * 5.0)) * 0.45;
    // specular: a bright rim where the edge faces the light (upper left), a softer one opposite, and a gloss streak
    vec2 L = normalize(vec2(-0.6, 0.8));
    float rimW = exp(d / (px * 3.0 + S * 0.03));
    float spec1 = pow(max(dot(ns, L), 0.0), 3.0) * rimW;
    float spec2 = pow(max(dot(ns, -L), 0.0), 2.0) * rimW * 0.35;
    float streak = smoothstep(0.02, 0.0, abs(dot(p - C, vec2(0.8, 0.6)) - S * 0.25 - 0.02 * sin(t * 0.7))) * smoothstep(0.4, 1.0, depth) * 0.25;
    float fres = exp(d / (px * 1.6)) * 0.85;                           // a crisp bright edge all round
    vec3 g = seen + vec3(1.0) * (spec1 * 0.9 + spec2 + streak + fres);
    g += spec(fract(dot(ns, L) * 0.6 + t * 0.05)) * rimW * 0.18;         // a thin oily rainbow along the rim
    g += vec3(1.0) * (0.02 + 0.03 * (1.0 - depth));                    // the body: nearly clear, lighter toward the rim
    col = mix(col, g, inside);
  }
  // a soft shadow and caustic just outside the glass, on the side away from the light
  col += vec3(1.0) * exp(-max(d, 0.0) / (S * 0.06)) * step(0.0, d) * 0.06;

  if (uBand > 0.5) {
    float l = max(max(col.r, col.g), col.b);
    float a2 = clamp(max(l, inside * 0.1), 0.0, 1.0);
    o = vec4(min(col, vec3(a2)), a2);
    return;
  }
  vec3 bg = mix(vec3(0.02, 0.025, 0.05), vec3(0.05, 0.04, 0.07), uv.y);
  // the stars, also bent by the glass
  vec2 sp = fc + bend2 * uRes.y;
  bg += vec3(1.0) * step(0.996, h21(floor(sp / 2.0))) * 0.35;
  col += bg;
  vec4 tx = texture(uTex, uv) * uText;
  col = mix(col, INK, tx.r);
  col = mix(col, GOLD, tx.g);
  col += grain(fc) * 0.02;
  o = vec4(col, 1.0);
}`;

/* ---------- horizon: game title screen ---------- */
// The Cinder deck's ray-traced black hole (sBH), in black and white. Each pixel's light ray leaves an orbiting camera
// and is bent step by step by the extra pull -1.5 h^2 x / r^5, which traces Schwarzschild light paths; it collects the
// disc each time it crosses the plane y = 0, so the far side arches over the top and under the bottom for real.
// Keplerian spin, Doppler beaming and gravitational redshift set the brightness. Units: horizon r = 1.
// Inside a band the disc's light lies over the band colour and only the hole is black; the page adds lensed stars.
const HORIZON = HEAD + `
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float fbm3(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 3; i++){ s += a * vn(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
float hot(float x){ return pow(clamp(x, 0.0, 1.0), 1.3); }   // the Cinder ramp's brightness, without its colour
float stars3(vec3 d){
  vec3 q = d * 70.0; vec3 g = floor(q), f = fract(q) - 0.5;
  float r = h21(g.xy + g.z * 17.31);
  vec3 o3 = vec3(h21(g.xy + 3.1 + g.z), h21(g.yz + 7.7), h21(g.zx + 1.9)) - 0.5;
  float l = length(f - o3 * 0.6);
  return step(0.93, r) * smoothstep(0.16, 0.0, l) * (0.6 + 0.4 * sin(uTime * 1.5 + r * 60.0));
}
void main(){
  vec2 fc = gl_FragCoord.xy, uv = fc / uRes;
  float asp = uRes.x / uRes.y, T = uTime;
  // framing: the hole sits right of the title on the page, and big and clipped by the right edge in a band
  vec2 hc = mix(vec2(asp * 0.8, 0.52), vec2(asp - 0.62, 0.48), uBand);
  float zoom = mix(0.72, 0.32, uBand);
  vec2 p = (vec2(uv.x * asp, uv.y) - hc) * zoom;
  p += (uMouse - 0.5) * 0.02 * (1.0 - uBand);

  float cam = T * 0.07 + 2.2;
  float el = 0.13 + 0.05 * sin(T * 0.05);
  vec3 ro = vec3(sin(cam) * cos(el), sin(el), cos(cam) * cos(el)) * 29.0;
  vec3 f = normalize(-ro), rr = normalize(cross(vec3(0, 1, 0), f)), uu = cross(f, rr);
  p = rot(0.08 * sin(T * 0.04)) * p;
  vec3 vel = normalize(f * 2.0 + p.x * rr + p.y * uu), pos = ro;
  vec3 hcr = cross(pos, vel); float h2 = dot(hcr, hcr);
  float L = 0.0, al = 0.0, rmin = 1e3; bool hole = false;
  for (int i = 0; i < 110; i++) {
    float r2 = dot(pos, pos), r = sqrt(r2);
    rmin = min(rmin, r);
    if (r < 1.0) { hole = true; break; }
    if (r > 42.0) break;
    float dt = clamp(r * 0.07 - 0.02, 0.04, 1.4);
    vec3 prev = pos;
    vel += -1.5 * h2 * pos / (r2 * r2 * r) * dt;
    pos += vel * dt;
    if (prev.y * pos.y < 0.0) {
      vec3 hp = mix(prev, pos, prev.y / (prev.y - pos.y));
      float dr = length(hp.xz);
      if (dr > 2.4 && dr < 14.0) {
        float w = 2.4 / pow(dr, 1.5);                 // spun up from the deck's 1.3
        float ph = atan(hp.z, hp.x) - T * w; vec2 cs = vec2(cos(ph), sin(ph));
        float n = fbm(cs * 2.2 + vec2(dr * 1.6, dr * 0.4)) * 0.6 + fbm3(cs * 5.0 + vec2(dr * 4.5, 0.0)) * 0.4;
        float rings = 0.82 + 0.18 * sin(dr * 11.0 + n * 5.0);
        float temp = pow(3.0 / dr, 1.2);
        vec3 vd = normalize(vec3(-hp.z, 0.0, hp.x));
        float beta = sqrt(0.5 / dr);
        float D = sqrt(1.0 - beta * beta) / (1.0 - beta * dot(vd, -normalize(vel)));
        float g = sqrt(max(1.0 - 1.0 / dr, 0.0));
        float edge = smoothstep(2.4, 3.3, dr) * smoothstep(14.0, 7.0, dr);
        float I = temp * rings * (0.15 + n * 1.1) * pow(D * g, 3.4) * edge * 1.25;
        float dl = hot(0.25 + temp * D * g * 0.7) * I * 2.1;
        float da = clamp(I * 1.1, 0.0, 1.0);
        L += (1.0 - al) * dl; al += (1.0 - al) * da;
        if (al > 0.97) break;
      }
    }
  }
  // glow: rays that skim the photon sphere (r 1.5) light up, a sharp ring with a soft haze around it
  float ring = hole ? 0.0 : exp(-max(rmin - 1.5, 0.0) * 9.0) * 0.9 + exp(-max(rmin - 1.5, 0.0) * 1.6) * 0.22;
  L += (1.0 - al) * ring;
  // a faint haze off the bright, approaching side of the disc
  L += 0.18 * exp(-length(p - vec2(-0.06, 0.0)) * 5.0) * (hole ? 0.0 : 1.0);
  L = min(L, 1.3);
  if (uBand > 0.5) {
    // the disc's light over the band; the hole (and the dark it leaves) black
    // the dark just outside the shadow, where little light comes back, belongs to the hole too
    float near = smoothstep(4.2, 2.2, rmin);
    float a2 = hole ? 1.0 : clamp(max(max(al, L), near), 0.0, 1.0);
    o = vec4(vec3(min(L, a2)), a2);
    return;
  }
  vec3 col = vec3(L);
  if (!hole) col += (1.0 - al) * vec3(stars3(normalize(vel)) * 1.1 + stars3(normalize(vel).yzx * 2.3) * 0.6);
  col *= 1.0 - 0.5 * smoothstep(0.5, 1.3, length((uv - 0.5) * vec2(asp * 0.8, 1.0)));
  vec4 tx = texture(uTex, uv) * uText;
  col = mix(col, INK, tx.r);
  col = mix(col, GOLD, tx.g * step(0.5, fract(T * 0.8)));
  col += grain(fc) * 0.02;
  o = vec4(col, 1.0);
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
function prismText() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  x.textBaseline = 'alphabetic'; x.fillStyle = '#f00';
  x.font = '600 88px "Unbounded Variable", sans-serif';
  x.fillText('PRISM', 110, 820);
  x.font = '600 23px "Manrope Variable", sans-serif'; x.letterSpacing = '4px'; x.fillStyle = '#0f0';
  x.fillText('A STUDY IN DIFFRACTION', 114, 880);
  return c;
}
function horizonText() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  x.textBaseline = 'alphabetic'; x.fillStyle = '#f00';
  x.font = '600 88px "Unbounded Variable", sans-serif';
  x.fillText('EVENT', 110, 330); x.fillText('HORIZON', 110, 440);
  x.font = '600 23px "Manrope Variable", sans-serif'; x.letterSpacing = '4px'; x.fillStyle = '#a00';
  x.fillText('A GAME ABOUT FALLING SLOWLY', 114, 500);
  x.fillStyle = '#0f0'; x.font = '700 26px "Manrope Variable", sans-serif'; x.letterSpacing = '6px';
  x.fillText('PRESS START', 114, 840);
  return c;
}
const imgs = {};
const load = (url) => imgs[url] ??= new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
const loadMoss = () => load(mossUrl);

// the pictures drawn with type wait for their fonts (a canvas doesn't)
const fonts = (...f) => Promise.all(f.map((x) => document.fonts.load(x)));
const titleFonts = () => fonts('600 88px "Unbounded Variable"', '600 23px "Manrope Variable"');
const DEFS = {
  glyphs: { frag: GLYPHS, tex: () => fonts('700 50px "JetBrains Mono Variable"').then(glyphAtlas), t: 2.2 },
  moss: { frag: MOSS, tex: loadMoss, t: 0, imgAsp: 1344 / 756 },
  prism: { frag: PRISM, tex: () => titleFonts().then(prismText), t: 4.0 },
  horizon: { frag: HORIZON, tex: () => titleFonts().then(horizonText), t: 5.5, res: 0.75 },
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
export async function still(key, w, h, { t = DEFS[key].t, mouse = rest(key, t), text = true } = {}) {
  if (!shared) {
    const c = document.createElement('canvas');
    shared = { c, gl: c.getContext('webgl2', { preserveDrawingBuffer: true }) };
  }
  const { c, gl } = shared;
  if (!gl) return null;
  c.width = w; c.height = h;
  const u = await prepare(gl, key);
  gl.viewport(0, 0, w, h);
  gl.uniform2f(u.res, w, h); gl.uniform1f(u.time, t); gl.uniform1f(u.text, text ? 1 : 0);
  gl.uniform2f(u.mouse, ...mouse); gl.uniform1f(u.hover, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return c.toDataURL('image/webp', 0.9);
}

/* ---------- live, on the project page ---------- */
export function live(canvas, key, { text = true, band = false } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false });
  if (!gl) return { stop() {}, active() {}, ready: Promise.resolve(false), set() {}, point() {}, get: () => ({}) };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let u = null, raf = 0, stopped = false, last = 0, hover = 0, over = false, on = true;
  // time runs as clock x speed so the piece page can slow, pause or reset it
  let clock = DEFS[key].t, speed = 1, paused = reduce, follow = true;
  const mouse = [...rest(key, 0)], target = [...mouse];
  const move = (e) => {
    if (!follow) return;
    const r = canvas.getBoundingClientRect();
    target[0] = (e.clientX - r.left) / r.width; target[1] = 1 - (e.clientY - r.top) / r.height; over = true;
  };
  const leave = () => { over = false; };
  canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerleave', leave);
  const kick = () => { if (u && !raf && !stopped) raf = requestAnimationFrame(frame); };
  function frame(now) {
    raf = 0;
    if (stopped) return;
    const dpr = Math.min(devicePixelRatio || 1, 2) * (DEFS[key].res || 1);   // heavy pieces draw smaller
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (!paused) clock += dt * speed;
    const t = clock;
    if (!over) [target[0], target[1]] = rest(key, t);
    mouse[0] += (target[0] - mouse[0]) * 0.08; mouse[1] += (target[1] - mouse[1]) * 0.08;
    hover += ((over ? 1 : 0) - hover) * 0.06;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform1f(u.time, t);
    gl.uniform2f(u.mouse, mouse[0], mouse[1]); gl.uniform1f(u.hover, hover);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const settling = Math.abs(target[0] - mouse[0]) + Math.abs(target[1] - mouse[1]) > 0.002;
    if (on && (!paused || over || settling)) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  const begin = () => prepare(gl, key).then((x) => {
    u = x; gl.uniform1f(u.text, text ? 1 : 0); gl.uniform1f(u.band, band ? 1 : 0);
    if (!stopped) raf = requestAnimationFrame(frame);
    return true;
  });
  const ready = begin();
  // a phone drops the graphics of a page left in the background: set the piece up again when they come back
  canvas.addEventListener('webglcontextlost', (e) => { if (!stopped) { e.preventDefault(); u = null; } });
  canvas.addEventListener('webglcontextrestored', () => { if (!stopped) begin(); });
  canvas.addEventListener('pointerenter', kick);
  return {
    ready,
    // run only while on screen
    active(v) { on = v; if (v) kick(); else last = 0; },
    // speed (0.25..2), paused, follow (cursor steers the light), reset
    set(o = {}) {
      if (o.speed != null) speed = o.speed;
      if (o.paused != null) paused = o.paused;
      if (o.follow != null) { follow = o.follow; if (!follow) over = false; }
      if (o.reset) { clock = DEFS[key].t; over = false; mouse.splice(0, 2, ...rest(key, clock)); }
      kick();
    },
    // look at a spot (0..1, y up), as if the cursor were there
    point(x, y) { target[0] = x; target[1] = y; over = true; kick(); },
    get: () => ({ speed, paused, follow }),
    stop() {
      stopped = true; cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('pointerenter', kick);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
