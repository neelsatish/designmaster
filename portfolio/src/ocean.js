// The sea: real, moving swells (three.js + WebGL2).
// - The surface is a sum of 192 waves following a wind-sea spectrum, in three bands: long swells, chop and ripples. Each band
//   repeats over its own square of water, so its waves are summed once a frame into a small texture (height, sideways pull,
//   slope) and the three squares are laid over each other at different sizes and angles. The sideways pull is what sharpens
//   the crests and flattens the troughs.
// - The mesh is a fan of rings round the camera, fine near and coarse far, pushed up and sideways by those textures, so
//   near swells hide the ones behind them.
// - Each pixel reflects the haze (sky.js) by the water's own slope, over a dark navy body colour, with the sun glinting
//   where a facet faces it. Detail too small to see becomes roughness, so the far water stays calm instead of sparkling.
import * as THREE from 'three';
import { SKY } from './sky.js';

const N = 64, G = 9.81;
// size of the square (m), its turn (rad), wavelengths (m), steepness, choppiness
const BANDS = [
  { L: 173, turn: 0.0, from: 13, to: 80, slope: 0.205, chop: 1.5, seed: 7 },
  { L: 31, turn: 0.55, from: 1.7, to: 13, slope: 0.165, chop: 1.2, seed: 21 },
  { L: 5.3, turn: -0.75, from: 0.11, to: 1.7, slope: 0.2, chop: 0.7, seed: 40 },
];
const WIND = -2.0;   // the swells roll in from the upper left, a little across the view

function random(seed) { let a = seed * 0x9e3779b1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// N waves for a band: k (whole turns across the square, so it tiles), amplitude (m), phase, speed (rad/s)
function waves(b) {
  const rnd = random(b.seed), out = [];
  for (let i = 0; i < N; i++) {
    const lam = b.from * (b.to / b.from) ** ((i + rnd()) / N), spread = (rnd() + rnd() + rnd() - 1.5) * (b.L > 100 ? 0.85 : 1.5);
    const a = WIND - b.turn + spread, m = b.L / lam;
    const nx = Math.round(Math.cos(a) * m), nz = Math.round(Math.sin(a) * m), n = Math.hypot(nx, nz) || 1;
    const k = (n * 2 * Math.PI) / b.L;
    out.push({ nx: nx || (nz ? 0 : 1), nz, k, amp: ((b.slope * Math.SQRT2) / Math.sqrt(N) / k) * (0.6 + 0.8 * rnd()), ph: rnd() * 6.2832, w: Math.sqrt(G * k) });
  }
  return out;
}

const SUM = `precision highp float;
layout(location = 0) out vec4 oD; layout(location = 1) out vec4 oS;
uniform vec4 uW[${N}];      // whole turns x, z; amplitude; phase now
uniform float uSize, uL, uChop;
void main(){
  vec2 q = gl_FragCoord.xy / uSize;
  vec3 d = vec3(0.0); vec2 s = vec2(0.0);
  for (int i = 0; i < ${N}; i++) {
    vec4 w = uW[i]; float p = 6.2831853 * dot(w.xy, q) - w.w, c = cos(p), n = sin(p), l = length(w.xy);
    d += vec3(-w.x / l * n * uChop, c, -w.y / l * n * uChop) * w.z;
    s -= w.xy * (6.2831853 / uL) * w.z * n;
  }
  oD = vec4(d, 1.0); oS = vec4(s, dot(s, s), 1.0);
}`;

const COMMON = `
uniform sampler2D uD0, uD1, uD2, uS0, uS1, uS2;
vec2 turn(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, -s * p.x + c * p.y); }`;
const at = (i, p) => `turn(${p}, ${BANDS[i].turn.toFixed(3)}) / ${BANDS[i].L.toFixed(1)}`;
const back = (i, v) => `turn(${v}, ${(-BANDS[i].turn).toFixed(3)})`;

const VERT = `precision highp float; precision highp sampler2D;
in vec3 position;           // x: across the fan (-1..1), y: 0 near .. 1 far
uniform mat4 viewMatrix, projectionMatrix;
uniform vec3 uCam; uniform float uFace, uHalf, uStep; uniform vec4 uBoat; uniform vec3 uLean;
out vec2 vQ; out vec3 vP; out float vH;
${COMMON}
void main(){
  float a = uFace + position.x * uHalf, r = 0.8 * pow(9000.0, position.y), gap = r * uStep;
  vec2 q = uCam.xz + vec2(sin(a), cos(a)) * r;
  // read each band no finer than the rings can carry
  vec4 d0 = textureLod(uD0, ${at(0, 'q')}, log2(max(gap * ${(256 / BANDS[0].L).toFixed(3)}, 1.0)));
  vec4 d1 = textureLod(uD1, ${at(1, 'q')}, log2(max(gap * ${(256 / BANDS[1].L).toFixed(3)}, 1.0)));
  vec4 d2 = textureLod(uD2, ${at(2, 'q')}, log2(max(gap * ${(256 / BANDS[2].L).toFixed(3)}, 1.0)));
  d0 *= mix(0.4, 1.0, smoothstep(10.0, 55.0, length(q - uBoat.xy)));    // lower swells round the boat, so none hides it
  vec3 d = vec3(${back(0, 'd0.xz')}, 0.0).xzy + vec3(0.0, d0.y, 0.0);
  d += vec3(${back(1, 'd1.xz')}, 0.0).xzy + vec3(0.0, d1.y, 0.0);
  d += vec3(${back(2, 'd2.xz')}, 0.0).xzy + vec3(0.0, d2.y, 0.0);
  // the hull presses the water flat round it, so nothing washes over the deck
  vec2 b = q - uBoat.xy; float calm = smoothstep(uBoat.w * 0.45, uBoat.w * 1.5, length(b));
  d = mix(vec3(0.0, uLean.x + dot(b, uLean.yz) * exp(-dot(b, b) * 0.01), 0.0), d, calm);
  vec3 P = vec3(q.x + d.x, d.y, q.y + d.z);
  vQ = q; vP = P; vH = d.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`;

const FRAG = `precision highp float; precision highp sampler2D;
in vec2 vQ; in vec3 vP; in float vH; out vec4 o;
uniform vec3 uCam; uniform vec2 uSun; uniform vec4 uBoat; uniform float uTime; uniform vec2 uRes; uniform float uBottom;
${COMMON}
//ISLE

${SKY}
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
void main(){
  vec3 s0 = texture(uS0, ${at(0, 'vQ')}).xyz, s1 = texture(uS1, ${at(1, 'vQ')}).xyz, s2 = texture(uS2, ${at(2, 'vQ')}).xyz;
  // the wind lies in patches: rougher here, glassier there
  float gust = 0.55 + 0.8 * airNoise(vQ * vec2(0.011, 0.017) + vec2(uTime * 0.02, 0.0));
  vec2 sl = ${back(0, 's0.xy')} + ${back(1, 's1.xy')} * mix(0.75, 1.1, gust) + ${back(2, 's2.xy')} * gust;
  float var = max(0.0, s0.z - dot(s0.xy, s0.xy)) + max(0.0, s1.z - dot(s1.xy, s1.xy)) + max(0.0, s2.z - dot(s2.xy, s2.xy)) * gust * gust;
  vec3 V = uCam - vP; float dist = length(V); V /= dist;
  float calm = smoothstep(uBoat.w * 0.3, uBoat.w * 1.2, length(vQ - uBoat.xy));
  sl *= mix(0.35, 1.0, calm);
  vec3 n = normalize(vec3(-sl.x, 1.0, -sl.y));
  float nv = max(dot(n, V), 0.02), rough = sqrt(var);
  float fr = 0.02 + 0.98 * pow(1.0 - nv, 5.0 * exp(-2.2 * rough)) / (1.0 + 18.0 * pow(rough, 1.5));
  vec3 r = reflect(-V, n); r.y = abs(r.y) + rough * 0.35; r = normalize(r);
  vec3 sky = lin(air(r));
  float hull = 1.0 - 0.75 * exp(-pow(length((vQ - uBoat.xy) - normalize(uCam.xz - uBoat.xy) * uBoat.w * 0.35) / (uBoat.w * 0.55), 2.0));
  // dark navy water; a little light comes through the thin tops of the swells
  vec3 body = vec3(0.0050, 0.0115, 0.0205) + vec3(0.009, 0.022, 0.034) * smoothstep(-0.6, 2.2, vH) * (0.5 + 0.5 * max(dot(-V.xz, normalize(sunDir().xz)), 0.0));
  vec3 c = body + sky * vec3(0.35, 0.41, 0.47) * fr * hull;
  // the sun on the facets that face it
  vec3 h = normalize(V + sunDir()); float m2 = 0.0012 + var * 0.8, nh = max(dot(n, h), 0.02), t2 = (1.0 - nh * nh) / (nh * nh);
  float gl = exp(-t2 / m2) / (m2 * nh * nh * nh * nh);
  c += vec3(1.0, 0.86, 0.72) * min(gl * 0.0026, 1.1) * hull * (0.35 + 0.65 * fr);
  //SHORE
  // haze: thin near, swallowing everything by the horizon; it drifts in banks
  float bank = 0.75 + 0.5 * airNoise(vP.xz * 0.0045 + uTime * 0.012);
  float fog = 1.0 - exp(-pow(dist * 0.0017 * bank, 1.25));
  vec3 far = air(normalize(vec3(-V.x, 0.002, -V.z)));
  vec3 col = mix(pow(c, vec3(1.0 / 2.2)), far, fog);
  col *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.3, gl_FragCoord.y / uRes.y)) * uBottom;
  o = vec4(col, 1.0);
}`;

// round an island (lighthouse.js): surf along the rock, the lamp's own glitter on the water, and the beam lighting what it crosses
const ISLE = `uniform sampler2D tShore; uniform vec2 uIsle, uLampDir; uniform vec3 uLampAt; uniform float uLampOn, uHasShore;`;
const SHORE = `
  vec2 fromIsle = vQ - uBoat.xy, il = vec2(uIsle.x * fromIsle.x - uIsle.y * fromIsle.y, uIsle.y * fromIsle.x + uIsle.x * fromIsle.y);
  vec2 su = vec2(il.x, il.y) / 128.0 + 0.5;
  if (uHasShore > 0.0 && all(greaterThan(su, vec2(0.0))) && all(lessThan(su, vec2(1.0)))) {
    float off = (1.0 - texture(tShore, su).r) * 16.0;                                  // metres from the rock
    float n = airNoise(vQ * 0.9 + uTime * 0.12) * 0.55 + airNoise(vQ * 2.7 - uTime * 0.2) * 0.3 + airNoise(vQ * 7.0) * 0.15;
    float surge = 0.5 + 0.5 * sin(uTime * 0.75 + airNoise(vQ * 0.08) * 9.0), reach = 1.1 + 2.6 * surge * airNoise(vQ * 0.16 + 3.0);
    float foam = smoothstep(reach, 0.0, off) * smoothstep(0.40, 0.66, n + 0.22 * smoothstep(0.9, 0.0, off));
    float lace = smoothstep(9.0, 2.0, off) * smoothstep(0.56, 0.60, n) * smoothstep(0.66, 0.61, n) * 0.30;          // what is left of it, drifting off
    c = mix(c, vec3(0.38, 0.47, 0.53), clamp(foam * 0.72 + lace, 0.0, 0.75) * uHasShore);
  }
  if (uLampOn > 0.0) {
    vec3 toL = uLampAt - vP; float dl = length(toL); toL /= dl;
    vec2 away = (vP.xz - uLampAt.xz) / max(length(vP.xz - uLampAt.xz), 1e-3);
    float turn = 1.0 - abs(dot(away, uLampDir)), lit = exp(-turn * 900.0) + 0.25 * exp(-turn * 90.0);
    vec3 hl = normalize(V + toL); float mh = 0.004 + var * 0.8, nl = max(dot(n, hl), 0.02), tl = (1.0 - nl * nl) / (nl * nl);
    float gll = exp(-tl / mh) / (mh * nl * nl * nl * nl);
    c += uLampOn * (vec3(1.0, 0.86, 0.62) * min(gll * 0.00065, 0.7) * (0.35 + 2.6 * lit) + vec3(0.80, 0.92, 1.0) * lit * exp(-dl / 170.0) * smoothstep(20.0, 60.0, dl) * (0.012 + 0.11 * pow(max(dot(n, toL), 0.0), 1.5)));
  }`;

export function createOcean(renderer, uni, { phone = false, island = false } = {}) {
  const SIZE = 256, quad = new THREE.BufferGeometry();
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const eye = new THREE.Camera();
  const bands = BANDS.map((b) => {
    const w = waves(b), W = w.map((x) => new THREE.Vector4(x.nx, x.nz, x.amp, x.ph));
    const rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
    rt.textures.forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; });
    rt.textures[1].anisotropy = 8;
    const m = new THREE.Mesh(quad, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SUM, uniforms: { uW: { value: W }, uSize: { value: SIZE }, uL: { value: b.L }, uChop: { value: b.chop } } }));
    m.frustumCulled = false; const sc = new THREE.Scene(); sc.add(m);
    return { b, w, W, rt, sc };
  });
  const cols = phone ? 200 : 460, rows = phone ? 300 : 480, pos = new Float32Array((cols + 1) * (rows + 1) * 3), idx = new Uint32Array(cols * rows * 6);
  for (let j = 0, p = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { pos[p++] = (i / cols) * 2 - 1; pos[p++] = j / rows; pos[p++] = 0; }
  for (let j = 0, p = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, c = a + cols + 1; idx.set([a, a + 1, c, a + 1, c + 1, c], p); p += 6; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const own = { uFace: { value: 0 }, uHalf: { value: 1.1 }, uStep: { value: Math.log(9000) / rows }, uLean: { value: new THREE.Vector3() }, uHasShore: { value: 0 } };
  bands.forEach(({ rt }, i) => { own[`uD${i}`] = { value: rt.textures[0] }; own[`uS${i}`] = { value: rt.textures[1] }; });
  const mesh = new THREE.Mesh(geo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG.replace('//ISLE', island ? ISLE : '').replace('//SHORE', island ? SHORE : ''), uniforms: { ...uni, ...own }, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  return {
    mesh, uniforms: own,
    island(on) { own.uHasShore.value = on; },
    // sum the waves for this moment
    update(t) {
      for (const { w, W, rt, sc } of bands) {
        w.forEach((x, i) => { W[i].w = (x.ph + x.w * t) % 6.283185307; });
        renderer.setRenderTarget(rt); renderer.render(sc, eye);
      }
      renderer.setRenderTarget(null);
    },
    // the long swells' height and slope at a place (what a boat feels)
    swell(x, z, t) {
      const { b, w } = bands[0], out = [0, 0, 0];
      for (const v of w) { const p = (6.283185307 * (v.nx * x + v.nz * z)) / b.L - v.ph - v.w * t, s = Math.sin(p); out[0] += v.amp * Math.cos(p); out[1] -= (v.nx * 6.283185307 / b.L) * v.amp * s; out[2] -= (v.nz * 6.283185307 / b.L) * v.amp * s; }
      return out;
    },
  };
}
