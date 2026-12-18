// The hero voyage (three.js): one camera over a calm sea at sunset, driven by the scroll.
// - The sea, the mist and the planet's glow are one full-screen shader: each pixel's ray comes from the real camera, so the
//   water moves under it as it travels. It reflects and hazes the sky photograph (sky.js), so the far water melts into the
//   sky with no line. The sky itself, and the planet, are drawn behind (stars.js, chart.js) and shifted by main.js when the
//   camera turns, so they keep their place in the world.
// - A small fishing boat floats far out in the sun's path of light, bobbing, with a dim reflection and foam round the hull.
//   A laptop showing the work sits on top of its funnel, its back to the sun. The boat is lit by the sunset sky (image-based
//   light) and the low sun behind it.
// - Light shafts: the bright sky round the sun, with the boat and the planet cut out, is smeared toward the sun (screen-space
//   light scattering), so the boat's funnel, mast and rigging cut beams out of the haze.
// - Scrolling flies the camera out to the boat, against the light, then into the laptop's screen, which fills the view.
// Boat model: "Stylized fishing boat" by trivial.cat (https://sketchfab.com/3d-models/stylized-fishing-boat-eb459efb50d643a2b5112806e5530bef),
// CC-BY 4.0; its water was removed and it was compressed for the web (portfolio/public/models/fishing-boat.json: the GLB, base64-encoded).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SKY, SKY_URL, ENV_URL, SUN_U } from './sky.js';

const F = 1.1;            // focal length, in screen heights (the same as the old hero)
const EYE = 3.0;          // the camera's height at rest (m)
const BOAT_D = 120;       // how far out the boat floats at rest (m)
const SNAP = /[?&]snap\b/.test(location.search); // test hook: follow the scroll without easing
const S = 4.5;            // model units to metres: the boat is about 9 m long
const WATERLINE = -0.66;  // the model's waterline (model units)
const HEADING = Math.PI / 2 - 0.2; // the boat lies nearly side-on, its open deck (and the desk) toward us

const VERT = `in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `precision highp float;
out vec4 o;
uniform vec2 uRes;      // render target size (px)
uniform float uTime;
uniform vec2 uMouse;    // 0..1, y up, smoothed
uniform float uShatter; // 0..1, how broken the glass is (rises while the cursor moves)
uniform float uHz;      // the horizon at rest (0..1 from the bottom): sky features are placed in these "rest" screen coordinates
uniform float uPP;      // where the camera's axis meets the screen (0..1 from the bottom); uHz at rest, 0.5 at the end
uniform vec3 uPlanet;   // planet centre (rest screen, 0..1, y up) and radius (screen heights)
uniform float uRib;     // where the ribbon falls (0..1 across)
uniform vec3 uCam, uRight, uUp, uBack; // the camera
uniform vec4 uBoat;     // boat centre (x, z, m), heading (rad), length (m)
uniform float uBottom;  // how much the last stretch of sea darkens into the page
uniform sampler2D uSky; // the sunset photograph (sky.js)
uniform vec2 uSun;      // the sun's azimuth and elevation (rad)
const vec3 NAVY = vec3(0.173, 0.298, 0.486), GOLD = vec3(0.831, 0.675, 0.392);
const vec3 ORNG = vec3(0.894, 0.392, 0.204), RED = vec3(0.800, 0.141, 0.204), INK = vec3(0.949, 0.914, 0.839);
const vec3 BG = vec3(0.078, 0.078, 0.078);   // Zen Linen background, #141414
const vec3 GLOW = vec3(1.0, 0.84, 0.68);     // the planet's light through the mist
const vec3 SUNC = vec3(1.0, 0.8, 0.52);      // the low sun
vec3 gHz;                                    // the sky just above the horizon, in this pixel's direction
const float F = 1.1;                         // focal length, in screen heights
${SKY}

float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p + n * 19.0)); }
float vn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * vn(p); p = p * 2.07 + 1.7; a *= 0.5; } return s; }

// ---- the sea's height (m) at world point q (m): long, slow swells rolling in (with a cross swell that lifts and
// flattens them in sets), and a soft ruffle the wind lays down in patches: glassy slicks between rougher stretches
float swell(vec2 q, float t){
  float set = 0.75 + 0.25 * sin(dot(q, vec2(0.02, 0.012)) - t * 0.12);   // swells come in sets
  return set * (1.3 * sin(dot(q, vec2(0.1, 0.995)) * 0.085 - t * 0.42)
              + 0.6 * sin(dot(q, vec2(-0.3, 0.95)) * 0.14 - t * 0.55 + 1.3))
       + 0.35 * sin(dot(q, vec2(0.62, 0.78)) * 0.21 - t * 0.7 + 2.1);
}
float wind(vec2 q, float t){   // 0 glassy .. 1 ruffled, in broad drifting patches
  return smoothstep(0.25, 0.65, fbm(q * vec2(0.012, 0.02) + vec2(t * 0.012, 0.0)));
}
float seaH(vec2 q, float t, float detail){
  float c = fbm(q * vec2(0.22, 0.34) + vec2(t * 0.06, -t * 0.2)) * 0.75 + fbm(q * vec2(0.6, 0.9) - vec2(t * 0.1, t * 0.3)) * 0.25;
  return swell(q, t) + detail * (0.1 + 0.3 * wind(q, t)) * (c - 0.47);
}

// the ribbon falls out of the sky into the sea, turning over as it falls. x of its centre at height y:
float ribX(float y, float asp){
  float t = uTime;
  return uRib * asp + 0.06 * sin(y * 4.0 + t * 0.5) + 0.02 * sin(y * 11.0 - t * 0.8) - (y - uHz) * 0.12;
}
// colour (premultiplied) and coverage of the ribbon at screen point p (x in 0..asp, y 0..1)
vec4 ribbon(vec2 p, float asp){
  float t = uTime;
  float tw = sin(p.y * 6.5 - t * 0.6 + 0.8);                 // twist
  float w = 0.05 * (0.16 + 0.84 * abs(tw));                  // apparent half width
  float d = (p.x - ribX(p.y, asp)) / w;                      // -1..1 across the ribbon
  if (abs(d) > 1.0) return vec4(0.0);
  float u = tw > 0.0 ? d : -d;                               // the stripe order flips when it turns over
  float k = (u + 1.0) * 2.0;                                 // 0..4: four stripes
  int i = int(clamp(floor(k), 0.0, 3.0));
  vec3 c = i == 0 ? NAVY * 1.5 : i == 1 ? GOLD : i == 2 ? ORNG : RED;
  float gap = smoothstep(0.0, 0.07, fract(k)) * smoothstep(1.0, 0.93, fract(k));
  float face = 0.4 + 0.6 * abs(tw);                          // edge-on parts are darker
  float lit = 0.8 + 0.3 * cos(p.y * 6.5 - t * 0.6 + 0.8) * tw; // light rolls along the fold
  float sheen = pow(max(0.0, 1.0 - abs(d + 0.35)), 8.0) * 0.4 * abs(tw);
  vec3 col = c * face * lit * (0.5 + 0.5 * gap) + INK * sheen;
  col = mix(col, gHz, 0.18 + 0.6 * exp(-max(p.y - uHz, 0.0) * 9.0)); // seen through the mist, which swallows it near the water
  float a = smoothstep(1.0, 0.85, abs(d));
  return vec4(col * a, a);
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  float asp = uRes.x / uRes.y;
  vec2 uv = fc / uRes;
  float t = uTime;

  // ---- glass shatter round the cursor: cells near it slide apart; their edges catch the light
  vec2 sp = uv * vec2(asp, 1.0);
  vec2 mp = uMouse * vec2(asp, 1.0);
  float near = exp(-pow(length(sp - mp) / 0.2, 2.0)) * uShatter;
  vec2 g = floor(sp * 10.0), f = fract(sp * 10.0);
  float f1 = 9.0, f2 = 9.0; vec2 cell = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o2 = vec2(x, y), pt = o2 + h22(g + o2);
    float dd = length(pt - f);
    if (dd < f1) { f2 = f1; f1 = dd; cell = g + o2; } else if (dd < f2) f2 = dd;
  }
  vec2 shard = (h22(cell + 3.0) - 0.5) * 0.05 * near;
  float crack = (1.0 - smoothstep(0.0, 0.04, f2 - f1)) * near;
  uv += shard;

  vec2 par = (uMouse - 0.5) * vec2(0.03, 0.012);            // parallax
  // this pixel's ray, from the camera
  vec3 cd = vec3((uv.x * asp - asp * 0.5) / F + par.x * 0.5, (uv.y - uPP) / F, 1.0);
  vec3 rd = normalize(uRight * cd.x + uUp * cd.y - uBack * cd.z);
  // where that ray sat on screen with the camera at rest (looking along +z; screen right is -x): the sky is laid out there
  float fz = max(rd.z, 1e-3);
  vec2 p = vec2(asp * 0.5 - F * rd.x / fz, uHz + F * rd.y / fz);
  vec4 col = vec4(0.0);                                      // premultiplied
  vec2 pc = vec2(uPlanet.x * asp - par.x * 0.6, uPlanet.y);  // the planet, as seen from here
  float R = uPlanet.z;
  vec3 Ls = sunDir();
  float sx = asp * 0.5 - F * Ls.x / max(Ls.z, 1e-3);          // the sun, across the rest screen
  gHz = photo(normalize(vec3(rd.x, 0.006, rd.z)), 4.0);

  if (rd.y > 0.0) {
    // ---- sky: a veil of mist (the sky's own colour, thicker at the horizon) over the photograph and the planet,
    // the planet's glow, the ribbon. The sky layer below draws the same photograph, so the veil only shows on the planet.
    float s = p.y - uHz;
    float veil = 0.24 + 0.24 * smoothstep(0.3, 0.0, s) + 0.42 * exp(-s * 20.0);
    col = vec4(photo(rd, 3.0) * veil, veil);
    float d = length(p - pc);
    float halo = (exp(-max(d - R, 0.0) / (R * 0.25)) * 0.08 + exp(-max(d - R, 0.0) / (R * 1.6)) * 0.06) * smoothstep(R * 0.85, R * 1.1, d);
    col.rgb += GLOW * halo;
    vec4 rb = ribbon(p + vec2(par.x, 0.0), asp);
    col = rb + col * (1.0 - rb.a);
    // now and then a meteor, high up
    float k = floor(t / 7.0), lt = fract(t / 7.0) * 7.0;
    vec2 m0 = vec2((0.25 + 0.6 * h21(vec2(k, 1.0))) * asp, uHz + 0.45 + 0.3 * (1.0 - uHz) * h21(vec2(k, 2.0)));
    vec2 dir = normalize(vec2(-0.9, -0.42)), head = m0 + dir * lt * 0.9;
    vec2 rel = p - head; float along = -dot(rel, dir), off = abs(dot(rel, vec2(-dir.y, dir.x)));
    float life = smoothstep(0.0, 0.1, lt) * smoothstep(0.7, 0.35, lt);
    float trail = smoothstep(0.22, 0.0, along) * step(0.0, along) * exp(-off * off * 2.0e5) * life;
    col += vec4(INK, 1.0) * trail * 0.7 * (1.0 - col.a);
  } else {
    // ---- sea: trace the ray down to the water
    float depth = max(uHz - p.y, 0.0);                        // 0 at the horizon (rest screen)
    float dist = uCam.y / -rd.y;
    vec2 q = uCam.xz + rd.xz * dist;
    float detail = exp(-dist / 55.0);
    float h = seaH(q, t, detail);
    float e = 0.06 + dist * 0.004;
    vec3 n = normalize(vec3(-(seaH(q + vec2(e, 0.0), t, detail) - h) / e, 1.0, -(seaH(q + vec2(0.0, e), t, detail) - h) / e));
    float cv = clamp(dot(n, -rd), 0.0, 1.0);
    float fr = 0.02 + 0.98 * pow(1.0 - cv, 5.0);
    vec3 rf = reflect(rd, n);
    vec3 rfc = normalize(vec3(rf.x, max(rf.y, 0.004), rf.z));
    vec3 sea = mix(vec3(0.07, 0.085, 0.12), photo(rfc, 2.5) * 0.92, fr);
    sea += vec3(0.06, 0.09, 0.11) * clamp(h * 0.4 + 0.4, 0.0, 1.0) * (1.0 - fr);  // light through the crests
    // the low sun on the water: sharp glints, a broad sheen, and a soft column of its light
    float gg = max(dot(rf, Ls), 0.0);
    sea += SUNC * (pow(gg, 900.0) * 2.2 + pow(gg, 90.0) * 0.16 + pow(gg, 12.0) * 0.05);
    float colw = exp(-pow((p.x - sx) / (0.025 + depth * 0.35), 2.0)) * exp(-depth * 2.5);
    sea += SUNC * colw * 0.07;
    // the glassy slicks hold a smoother, paler sky; thin streaks of foam lie along the wind in the rough patches
    float wd = wind(q, t);
    sea = mix(sea, photo(normalize(vec3(rd.x, 0.05, rd.z)), 4.0) * 0.85, (1.0 - wd) * fr * 0.25);
    sea += vec3(0.75, 0.8, 0.85) * smoothstep(0.78, 0.95, vn(q * vec2(0.6, 0.08) + vec2(0.0, t * 0.05))) * wd * smoothstep(0.2, 0.9, h) * detail * 0.07;
    // round the boat: a shadow under the hull and a ring of foam where it rocks
    vec2 bq = q - uBoat.xy; float ch = cos(uBoat.z), sh = sin(uBoat.z);
    bq = vec2(ch * bq.x - sh * bq.y, sh * bq.x + ch * bq.y) / vec2(uBoat.w * 0.3, uBoat.w * 0.5);
    float be = length(bq);
    sea *= 1.0 - 0.35 * smoothstep(1.3, 0.8, be);
    float foam = exp(-pow((be - 1.0 - 0.04 * sin(t * 1.7)) * 5.0, 2.0)) * (0.55 + 0.45 * vn(bq * 6.0 + t * 0.8));
    sea += vec3(0.8, 0.84, 0.88) * foam * 0.22;
    // the ribbon's reflection, broken by the waves
    float wob = n.x * (0.05 + depth * 0.2);
    vec4 rr = ribbon(vec2(p.x + par.x + wob, 2.0 * uHz - p.y), asp);
    sea = mix(sea, rr.rgb / max(rr.a, 1e-3) * 0.55, rr.a * 0.6 * exp(-depth * 4.0) * fr);

    // haze over the far water, melting into the sky's own colour at the horizon (no line)
    sea = mix(sea, gHz, 1.0 - exp(-dist * 0.0105));
    // the last stretch of sea darkens into the page
    sea = mix(sea, BG, smoothstep(0.16, 0.0, uv.y) * uBottom);
    col = vec4(sea, 1.0);
  }

  // ---- mist: thin, drifting along the horizon
  float fy = p.y - uHz;
  float band = exp(-pow(fy / 0.025, 2.0)) + 0.5 * exp(-pow((fy - 0.04) / 0.05, 2.0));
  float fogN = fbm(vec2(p.x * 1.4 - t * 0.03 + par.x * 3.0, fy * 6.0)) * 0.7 + fbm(vec2(p.x * 3.2 + t * 0.05, fy * 10.0 + 4.0)) * 0.3;
  float fog = smoothstep(0.3, 0.8, fogN) * band * 0.45;
  col = col * (1.0 - fog) + vec4(gHz, 1.0) * fog;

  // ---- shards: bright cracks, a faint sheen on each moved cell
  float sa = clamp(crack * 0.7 + near * 0.08 * h21(cell), 0.0, 1.0);
  col = col * (1.0 - sa) + vec4(INK, 1.0) * sa;

  // ---- film grain
  col.rgb += (h21(fc + fract(t * 7.31) * 113.0) - 0.5) * 0.03 * col.a;
  o = col;
}`;

// ---- the boat's world: same swell as the shader's, so the boat rides the water it sits in
const srgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// the laptop's screen: what Neel is working on (the four stripes and the work), drawn once
function screenTexture() {
  const c = document.createElement('canvas'); c.width = 1280; c.height = 800;
  const x = c.getContext('2d');
  x.fillStyle = '#141414'; x.fillRect(0, 0, 1280, 800);
  const cols = ['#2c4c7c', '#d4ac64', '#e46434', '#cc2434'];
  cols.forEach((k, i) => { x.fillStyle = k; x.beginPath(); x.roundRect(64, 300 + i * 92, 1152, 76, 30); x.fill(); });
  cols.forEach((k, i) => { x.fillStyle = '#e4e0d2'; x.beginPath(); x.roundRect(78, 312 + i * 92, 250, 52, 16); x.fill(); });
  x.fillStyle = '#e4e0d2'; x.font = '800 64px "Archivo Variable", Arial, sans-serif';
  x.fillText('Selected work', 64, 150);
  x.fillStyle = '#a9a59b'; x.font = 'italic 500 44px "Playfair Display Variable", Georgia, serif';
  x.fillText('every piece, on a spiral.', 64, 220);
  x.fillStyle = '#8e8a83'; x.font = '500 22px "JetBrains Mono Variable", monospace';
  x.fillText('NS-01   NS-02   NS-03   NS-04', 64, 90);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// a laptop, in metres, sitting on y = 0 and centred on its footprint; it faces +z and its screen is returned for the camera
function laptopSet() {
  const g = new THREE.Group(); g.name = 'laptop';
  const alu = new THREE.MeshStandardMaterial({ color: srgb(0.78, 0.79, 0.81), metalness: 0.85, roughness: 0.32 });
  const dark = new THREE.MeshStandardMaterial({ color: srgb(0.05, 0.05, 0.055), roughness: 0.5 });
  const laptop = new THREE.Group(); laptop.position.set(0, 0, 0.02); g.add(laptop);
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.31, 0.014, 0.215, 3, 0.006), alu);
  base.position.y = 0.007; laptop.add(base);
  // keys: a dark well with a grid of keys, and a trackpad
  const well = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.001, 0.105), dark); well.position.set(0, 0.0145, -0.03); laptop.add(well);
  const keyGeo = new THREE.BoxGeometry(0.0155, 0.002, 0.0155), keyMat = new THREE.MeshStandardMaterial({ color: srgb(0.09, 0.09, 0.1), roughness: 0.6 });
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, 15 * 6); let ki = 0; const m = new THREE.Matrix4();
  for (let r = 0; r < 6; r++) for (let k = 0; k < 15; k++) { m.makeTranslation(-0.126 + k * 0.018, 0.0155, -0.075 + r * 0.018); keys.setMatrixAt(ki++, m); }
  laptop.add(keys);
  const pad = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.001, 0.065, 2, 0.0004), new THREE.MeshStandardMaterial({ color: srgb(0.7, 0.71, 0.73), metalness: 0.6, roughness: 0.25 }));
  pad.position.set(0, 0.0145, 0.06); laptop.add(pad);
  // the lid, hinged at the back, tipped back 108 degrees from closed
  const hinge = new THREE.Group(); hinge.position.set(0, 0.014, -0.105); hinge.rotation.x = -0.31; laptop.add(hinge);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.31, 0.205, 0.008, 3, 0.004), alu); lid.position.set(0, 0.1025, -0.004); hinge.add(lid);
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.195), dark); bezel.position.set(0, 0.1025, 0.0002); hinge.add(bezel);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.285, 0.178), new THREE.MeshBasicMaterial({ map: screenTexture(), toneMapped: false }));
  screen.position.set(0, 0.106, 0.0006); hinge.add(screen);
  return { group: g, screen };
}

// ---- volumetric light: the bright sky round the sun, with the boat (and the planet) cut out of it, smeared toward the
// sun (screen-space light scattering, after GPU Gems 3, ch. 13), so the mast, the rigging and the laptop cast shafts
const RAY_SRC = `precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uHz, uPP; uniform vec3 uPlanet, uRight, uUp, uBack;
uniform sampler2D uSky; uniform vec2 uSun; uniform float uTime;
const float F = 1.1;
${SKY}
float h11(float x){ return fract(sin(x * 127.1) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); return mix(h11(i), h11(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; float asp = uRes.x / uRes.y;
  vec3 cd = vec3((uv.x * asp - asp * 0.5) / F, (uv.y - uPP) / F, 1.0);
  vec3 rd = normalize(uRight * cd.x + uUp * cd.y - uBack * cd.z);
  float fz = max(rd.z, 1e-3);
  vec2 p = vec2(asp * 0.5 - F * rd.x / fz, uHz + F * rd.y / fz);
  vec3 c = photo(rd, 3.0); float lum = dot(c, vec3(0.3, 0.5, 0.2));
  float g = max(dot(rd, sunDir()), 0.0);
  float src = smoothstep(0.7, 0.98, lum) * 0.25 + pow(g, 1500.0) + pow(g, 80.0) * 0.5 + pow(g, 14.0) * 0.12;
  // the glow breaks into beams where unseen clouds low on the horizon cut it (they drift slowly); smeared toward the
  // sun below, they become shafts fanning out over the sky and the water
  vec3 Ls = sunDir(); vec2 sp = vec2(asp * 0.5 - F * Ls.x / Ls.z, uHz + F * Ls.y / Ls.z);
  float ang = atan(p.y - sp.y, p.x - sp.x);
  float beams = n1(ang * 7.0 + uTime * 0.03) * 0.65 + n1(ang * 17.0 - uTime * 0.02 + 7.0) * 0.35;
  src *= mix(1.0, 0.28 + smoothstep(0.25, 0.8, beams) * 1.25, smoothstep(0.004, 0.04, length(p - sp)));
  src *= smoothstep(-0.004, 0.012, rd.y);                                        // the sea hides the sun's lower glow
  src *= 0.15 + 0.85 * smoothstep(uPlanet.z * 0.9, uPlanet.z * 1.12, length(p - uPlanet.xy * vec2(asp, 1.0))); // the planet stands in front of it
  o = vec4(vec3(src), 1.0);
}`;
const RAY_BLUR = `precision highp float;
out vec4 o;
uniform vec2 uRes; uniform sampler2D tSrc; uniform vec2 uLight; uniform float uAmt;
float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 d = (uv - uLight) * (0.92 / 64.0);
  vec2 c = uv - d * h21(gl_FragCoord.xy);
  vec3 acc = vec3(0.0); float w = 1.0;
  for (int i = 0; i < 64; i++) { acc += texture(tSrc, c).rgb * w; w *= 0.975; c -= d; }
  o = vec4(acc * (uAmt / 64.0), 1.0);
}`;
const RAY_ADD = `precision highp float;
out vec4 o;
uniform vec2 uRes; uniform sampler2D tRays;
void main(){
  vec3 r = texture(tRays, gl_FragCoord.xy / uRes).rgb;
  r = r / (1.0 + r * 0.8) * vec3(1.0, 0.8, 0.56);           // a soft ceiling, so the glow never burns out the sky
  o = vec4(r, clamp(max(r.r, max(r.g, r.b)), 0.0, 1.0));
}`;

export async function createVoyage(canvas, { onView } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true }); } catch { return null; }
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;

  // the sea and the sky's haze: one triangle over the screen
  const uni = {
    uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uShatter: { value: 0 }, uHz: { value: 0.6 }, uPP: { value: 0.6 }, uPlanet: { value: new THREE.Vector3(0.7, 0.8, 0.08) },
    uRib: { value: 0.3 }, uCam: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() },
    uBack: { value: new THREE.Vector3() }, uBoat: { value: new THREE.Vector4(0, BOAT_D, 0, 9) }, uBottom: { value: 1 },
    uSky: { value: null }, uSun: { value: new THREE.Vector2(-0.3, 0.03) },
  };
  // the sunset photograph (a flat horizon colour until it arrives); raw display values, so no colour conversion
  const flatSky = new THREE.DataTexture(new Uint8Array([210, 190, 175, 255]), 1, 1); flatSky.needsUpdate = true;
  uni.uSky.value = flatSky;
  const skyTex = new THREE.TextureLoader().loadAsync(new URL(SKY_URL, document.baseURI).href).then((t) => {
    t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4;
    uni.uSky.value = t; return t;
  }).catch((e) => console.error('sky', e));
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const seaMat = new THREE.RawShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uni, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const backdrop = new THREE.Scene(); const sea = new THREE.Mesh(tri, seaMat); sea.frustumCulled = false; backdrop.add(sea);
  const flat = new THREE.Camera();
  // light shafts: a source pass (bright sky, boat in black) and a blur toward the sun, both at half size, then added on
  const occRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: true });
  const rayRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false });
  const half = { value: new THREE.Vector2(1, 1) };
  const pass = (frag, u, extra = {}) => { const sc = new THREE.Scene(), m = new THREE.Mesh(tri, new THREE.RawShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: u, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, ...extra })); m.frustumCulled = false; sc.add(m); return sc; };
  const srcScene = pass(RAY_SRC, { ...uni, uRes: half });
  const rayUni = { uRes: half, tSrc: { value: occRT.texture }, uLight: { value: new THREE.Vector2(0.8, 0.6) }, uAmt: { value: 0 } };
  const blurScene = pass(RAY_BLUR, rayUni);
  const addScene = pass(RAY_ADD, { uRes: uni.uRes, tRays: { value: rayRT.texture } }, {
    transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
  });
  // each part of the boat, with a black stand-in that keeps its cut-out texture (nets, rigging) for the shafts pass
  const occluders = [];
  const shadowOf = (mt) => new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, map: mt.map || null, alphaTest: mt.map ? 0.5 : 0, clippingPlanes: mt.clippingPlanes, side: mt.side });

  // the world: the low sun behind the boat, the sunset sky all round (image-based light), haze toward the horizon
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(srgb(0.7, 0.62, 0.53), 0.0047);
  scene.add(new THREE.HemisphereLight(srgb(0.7, 0.66, 0.74), srgb(0.08, 0.09, 0.12), 0.7));
  const sun = new THREE.DirectionalLight(srgb(1.0, 0.74, 0.46), 3.2); scene.add(sun, sun.target);
  // the sky to reflect and be lit by: the full sunset panorama turned to match, with dark sea below the horizon
  const envUni = { uEnv: { value: flatSky }, uAz: { value: -0.3 } };
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: envUni,
    vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uEnv; uniform float uAz; varying vec3 vd;
void main(){
  float a = atan(vd.x, vd.z) - uAz, el = asin(clamp(vd.y, -1.0, 1.0));
  vec3 c = texture2D(uEnv, vec2(fract(${SUN_U} - a / 6.2831853), 0.5 + max(el, 0.004) / 3.14159265)).rgb;
  c = el > 0.0 ? c : mix(c * 0.45, vec3(0.05, 0.06, 0.08), smoothstep(0.0, -0.35, el));
  gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
}`,
  })));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const buildEnv = () => { scene.environment?.dispose(); scene.environment = pmrem.fromScene(envScene, 0.015).texture; };
  buildEnv();
  new THREE.TextureLoader().loadAsync(new URL(ENV_URL, document.baseURI).href).then((t) => {
    t.colorSpace = THREE.NoColorSpace; envUni.uEnv.value = t; buildEnv(); kick();
  }).catch((e) => console.error('env', e));

  // the boat (with its reflection) and the desk on its deck
  const boat = new THREE.Group(); scene.add(boat);
  const mirror = new THREE.Group(); scene.add(mirror);
  const above = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)], below = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)];
  const desk = laptopSet();
  const wave = { value: 0 };   // time, for the reflection's ripple
  let model = null;
  // The model is a GLB, base64-encoded inside a .json file: the artifact host serves .json but not .glb, and its page
  // policy blocks fetching data: URLs and WebAssembly decoders. So the GLB is decoded here and parsed whole (its
  // geometry is quantized, not meshopt-compressed), and its textures load through image elements (TextureLoader), not fetch.
  const imgTextures = (parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'img_textures' }; };
  const loaded = fetch(new URL('./models/fishing-boat.json', document.baseURI).href).then((r) => r.json())
    .then(({ glb }) => {
      const bin = atob(glb), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new GLTFLoader().register(imgTextures).parseAsync(bytes.buffer, '');
    }).then((g) => {
    model = g.scene;
    model.traverse((o) => {
      if (!o.isMesh) return;
      const mt = o.material;
      mt.transparent = false; mt.alphaTest = 0.5; mt.depthWrite = true; mt.clippingPlanes = above; mt.envMapIntensity = 1.0;
    });
    const inner = new THREE.Group(); inner.scale.setScalar(S); inner.position.y = -WATERLINE * S; inner.add(model);
    // the laptop on top of the funnel (a flat octagon 0.64 m across at model y 0.807); aimSun() turns it
    desk.group.scale.setScalar(1.2 / S); desk.group.position.set(0.4265, 0.807, -0.164);
    desk.group.traverse((o) => { if (o.isMesh) o.material.clippingPlanes = above; });
    model.add(desk.group);
    model.traverse((o) => { if (o.isMesh) occluders.push([o, o.material, shadowOf(o.material)]); });
    boat.add(inner);
    // the reflection: the same boat upside down under the water line, faint and dark
    const ref = inner.clone(true);
    ref.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      Object.assign(o.material, { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, clippingPlanes: below, alphaTest: 0 });
      if (o.material.color) o.material.color.multiplyScalar(0.6);
      // the reflection fades out with depth below the water line
      o.material.onBeforeCompile = (sh) => {
        sh.uniforms.uWave = wave;
        // ...and ripples sideways, more the deeper it goes
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vRefY;\nuniform float uWave;')
          .replace('#include <project_vertex>', `vec4 lpos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
lpos = instanceMatrix * lpos;
#endif
vec4 wpos = modelMatrix * lpos;
vRefY = wpos.y;
wpos.x += sin(wpos.y * 2.3 + uWave * 1.6) * 0.06 * min(-wpos.y, 4.0) + sin(wpos.y * 7.0 - uWave * 2.4) * 0.02 * min(-wpos.y, 4.0);
vec4 mvPosition = viewMatrix * wpos;
gl_Position = projectionMatrix * mvPosition;`);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRefY;')
          .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= smoothstep(-3.5, 0.0, vRefY);');
      };
    });
    mirror.add(ref);
    refDesk = ref.getObjectByName('laptop');
    faceAway();
  }).catch((e) => console.error('boat', e));

  // ---- layout, camera, scroll
  const cam = new THREE.PerspectiveCamera(50, 1, 0.05, 2000);
  let W = 1, H = 1, hz = 0.6, boatX = 0.7, progress = 0, target = 0, rest = { x: 0, z: BOAT_D };
  const mouse = [0.5, 0.5], mTarget = [0.5, 0.5];
  let shatter = 0, energy = 0, last = null;
  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
    if (last) energy = Math.min(1, energy + Math.hypot(x - last[0], y - last[1]) * 6);
    last = [x, y]; mTarget[0] = x; mTarget[1] = y;
  });
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 1.25);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w === W && h === H && renderer.getPixelRatio() === dpr) return;
    W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    uni.uRes.value.set(Math.round(w * dpr), Math.round(h * dpr));
    const hw = Math.max(1, Math.round(w * dpr / 2)), hh = Math.max(1, Math.round(h * dpr / 2));
    occRT.setSize(hw, hh); rayRT.setSize(hw, hh); half.value.set(hw, hh);
  }
  // an off-axis camera: the axis meets the screen at height pp (0..1 from the bottom), focal length F screen heights
  function project(pp) {
    const asp = W / H, n = cam.near, k = n / F;
    cam.projectionMatrix.makePerspective(-asp * 0.5 * k, asp * 0.5 * k, (1 - pp) * k, -pp * k, n, cam.far);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  // where the boat floats at rest: out in the glint path, at screen x boatX
  function restBoat() {
    const asp = W / H, cx = (boatX * asp - asp * 0.5) / F;
    rest = { x: -cx * BOAT_D, z: BOAT_D };
  }
  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const qRest = new THREE.Quaternion(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), mtx = new THREE.Matrix4();
  const look = (from, to, out) => out.setFromRotationMatrix(mtx.lookAt(from, to, up));
  qRest.setFromRotationMatrix(mtx.lookAt(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 1), up));
  const screenPos = new THREE.Vector3(), screenN = new THREE.Vector3(), p1 = new THREE.Vector3(), aim = new THREE.Vector3();

  function placeCamera(time) {
    // the boat rides the swell
    const bx = rest.x, bz = rest.z;
    boat.position.set(bx, 0.12 * Math.sin(time * 0.9), bz);
    boat.rotation.set(0.02 * Math.sin(time * 0.9 + 1.0), HEADING, 0.035 * Math.sin(time * 0.7));
    mirror.position.set(bx, -boat.position.y, bz); mirror.rotation.set(-boat.rotation.x, boat.rotation.y, -boat.rotation.z); mirror.scale.set(1, -1, 1);
    uni.uBoat.value.set(bx, bz, HEADING, 9);
    scene.updateMatrixWorld(true);
    desk.screen.getWorldPosition(screenPos);
    screenN.set(0, 0, 1).transformDirection(desk.screen.matrixWorld);

    const t = progress;
    const a = smooth(0.0, 0.5, t), b = smooth(0.45, 1.0, t);
    // stage 1: fly out over the water toward the boat, turning a little to face the desk
    const startDist = 22;
    p1.set(screenPos.x + screenN.x * startDist, 3.2, screenPos.z + screenN.z * startDist);
    cam.position.set(mix(0, p1.x, a), mix(EYE, p1.y, a), mix(0, p1.z, a));
    aim.copy(screenPos); aim.y = cam.position.y;
    look(cam.position, aim, qA);
    cam.quaternion.copy(qRest).slerp(qA, a);
    let pp = hz;
    if (b > 0) {
      // stage 2: drop toward the desk and into the screen, which fills the view at the end
      const asp = W / H, endDist = (0.285 / asp) * F * 1.02;
      const d = Math.exp(mix(Math.log(startDist), Math.log(endDist), b));
      v.copy(p1).sub(screenPos).normalize();
      const dirN = v.clone().lerp(screenN, smooth(0.0, 0.7, b)).normalize();
      cam.position.copy(screenPos).addScaledVector(dirN, d);
      if (b < 1) cam.position.y = Math.max(cam.position.y, 0.4);
      look(cam.position, screenPos, qB);
      cam.quaternion.copy(qA).slerp(qB, smooth(0.0, 0.5, b));
      pp = mix(hz, 0.5, smooth(0.0, 0.6, b));
    }
    project(pp);
    cam.updateMatrixWorld(true);
    const e = cam.matrixWorld.elements;
    uni.uRight.value.set(e[0], e[1], e[2]); uni.uUp.value.set(e[4], e[5], e[6]); uni.uBack.value.set(e[8], e[9], e[10]);
    uni.uCam.value.copy(cam.position); uni.uPP.value = pp;
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    sunOnScreen(pp);
    uni.uBottom.value = 1 - smooth(0.0, 0.3, t);
    // tell the page where the horizon and the sky moved to (in px), so the stars and the planet follow
    const f = new THREE.Vector3(-e[8], -e[9], -e[10]);
    const pitch = Math.asin(Math.max(-1, Math.min(1, -f.y)));
    const yaw = Math.atan2(-f.x, f.z);
    onView?.({ dy: -Math.tan(pitch) * F * H - (pp - hz) * H, dx: -Math.tan(yaw) * F * H, progress: t });
  }

  // the light comes from the sun in the photograph (a little higher, so the deck still catches it)
  const sunD = new THREE.Vector3();
  function aimSun() {
    const [az, el] = [uni.uSun.value.x, uni.uSun.value.y];
    sunD.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const d = new THREE.Vector3(sunD.x, Math.max(sunD.y, 0.12), sunD.z).normalize();
    sun.position.copy(d).multiplyScalar(100).add(new THREE.Vector3(rest.x, 0, rest.z)); sun.target.position.set(rest.x, 0, rest.z);
    envUni.uAz.value = az; buildEnv();
    faceAway();
  }
  // the laptop turns its back to the sun, so the camera flies in against the light and the boat cuts shafts from it
  const nW = new THREE.Vector3(); let refDesk = null;
  function faceAway() {
    if (!model) return;
    boat.rotation.set(0, HEADING, 0); scene.updateMatrixWorld(true);
    nW.set(0, 0, 1).transformDirection(desk.screen.matrixWorld);
    const want = Math.atan2(-sunD.x, -sunD.z), have = Math.atan2(nW.x, nW.z);
    desk.group.rotation.y += Math.atan2(Math.sin(want - have), Math.cos(want - have));
    if (refDesk) refDesk.rotation.y = desk.group.rotation.y;
  }
  // where the sun is on screen now (0..1, y up), and how much it faces us
  const sv = new THREE.Vector3();
  function sunOnScreen(pp) {
    sv.copy(sunD).transformDirection(cam.matrixWorldInverse);
    const z = -sv.z, asp = W / H;
    if (z <= 0.02) { rayUni.uAmt.value = 0; return; }
    rayUni.uLight.value.set((sv.x / z * F + asp * 0.5) / asp, sv.y / z * F + pp);
    rayUni.uAmt.value = 2.4 * smooth(0.02, 0.4, z);
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, t0 = performance.now(), visible = true;
  function frame(now) {
    raf = 0;
    size();
    const time = reduce ? 4 : (now - t0) / 1000;
    progress += (target - progress) * (reduce || SNAP ? 1 : 0.12);
    mouse[0] += (mTarget[0] - mouse[0]) * 0.06; mouse[1] += (mTarget[1] - mouse[1]) * 0.06;
    shatter += (energy - shatter) * 0.12; energy *= 0.94;
    uni.uTime.value = time; wave.value = time; uni.uMouse.value.set(mouse[0], mouse[1]); uni.uShatter.value = reduce ? 0 : shatter * (1 - progress);
    placeCamera(time);
    renderer.clear();
    renderer.render(backdrop, flat);
    renderer.render(scene, cam);
    if (rayUni.uAmt.value > 0) {
      // shafts: the bright sky with the boat in black, smeared toward the sun, added on top
      renderer.setRenderTarget(occRT); renderer.setClearColor(0x000000, 1); renderer.clear();
      renderer.render(srcScene, flat);
      mirror.visible = false; for (const o of occluders) o[0].material = o[2];
      renderer.render(scene, cam);
      mirror.visible = true; for (const o of occluders) o[0].material = o[1];
      renderer.setRenderTarget(rayRT); renderer.render(blurScene, flat);
      renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0);
      renderer.render(addScene, flat);
    }
    const moving = Math.abs(target - progress) > 1e-4;
    if (visible && !document.hidden && (!reduce || moving)) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', kick);
  loaded.then(kick);
  kick();
  return {
    loaded,
    // horizon (0..1 from the bottom); planet centre (0..1, y up) and radius (screen heights); ribbon x; boat x (0..1)
    // and the sun's azimuth and elevation (rad)
    place(h, pl, rx, bxs, sn) { hz = h; uni.uHz.value = h; uni.uPlanet.value.set(...pl); uni.uRib.value = rx; boatX = bxs; uni.uSun.value.set(...sn); size(); restBoat(); aimSun(); kick(); },
    // scroll progress through the voyage, 0..1
    scroll(p) { target = Math.min(1, Math.max(0, p)); kick(); },
  };
}
