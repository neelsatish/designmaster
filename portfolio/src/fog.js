// The fog on the water (three.js + WebGL2): banks that drift with the wind, thick at the sea and torn into wisps above it.
// - Each pixel's ray is walked through a 46 m deep layer of air over the sea, adding up the fog it meets. The fog's shape is
//   a small tiling 3D noise, read at two sizes that slide past each other, so the banks change as they drift.
// - Fog that the sun reaches takes the paler haze above; fog with more fog between it and the sun takes the grey at the
//   horizon. Both colours come from sky.js.
// - It is worked out at a quarter of the size (fog has no sharp edges) in two halves, split at the boat: one is laid behind
//   the boat and one in front, so the boat sits in the fog rather than under a sheet of it.
import * as THREE from 'three';
import { SKY } from './sky.js';

// value noise in four sizes, on a cube that repeats in every direction
function noiseTexture(n = 48) {
  const out = new Float32Array(n * n * n);
  let a = 7; const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (const [cells, amp] of [[3, 0.5], [6, 0.27], [12, 0.15], [24, 0.08]]) {
    const g = Float32Array.from({ length: cells ** 3 }, rnd), lo = [], hi = [], f = [];
    for (let i = 0; i < n; i++) { const x = (i / n) * cells, k = Math.floor(x), t = x - k; lo.push(k); hi.push((k + 1) % cells); f.push(t * t * (3 - 2 * t)); }
    for (let z = 0, p = 0; z < n; z++) for (let y = 0; y < n; y++) {
      const z0 = lo[z] * cells, z1 = hi[z] * cells, r00 = (z0 + lo[y]) * cells, r01 = (z0 + hi[y]) * cells, r10 = (z1 + lo[y]) * cells, r11 = (z1 + hi[y]) * cells, fy = f[y], fz = f[z];
      const row = (x) => { const u = g[r00 + x] + (g[r01 + x] - g[r00 + x]) * fy, v = g[r10 + x] + (g[r11 + x] - g[r10 + x]) * fy; return u + (v - u) * fz; };
      for (let x = 0; x < n; x++, p++) { const u = row(lo[x]); out[p] += amp * (u + (row(hi[x]) - u) * f[x]); }
    }
  }
  const t = new THREE.Data3DTexture(Uint8Array.from(out, (v) => Math.round(v * 255)), n, n, n);
  t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

const VERT = 'in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }';
const march = (steps) => `precision highp float; precision highp sampler3D;
layout(location = 0) out vec4 oFar; layout(location = 1) out vec4 oNear;
uniform vec2 uLow, uSun; uniform float uPP, uTime, uSplit; uniform vec3 uCam, uRight, uUp, uBack; uniform sampler3D tN;
const float F = 1.1, TOP = 46.0;
${SKY}
// far: how coarse the walk is there; the small noise is let go before the steps skip over it
float fog(vec3 p, float far){
  float n = texture(tN, (p + vec3(uTime * 1.5, 0.0, uTime * 0.6)) * vec3(0.0031, 0.0085, 0.0031)).r * 0.62
          + texture(tN, (p + vec3(uTime * 2.6, -uTime * 0.25, -uTime * 0.5)) * vec3(0.0127, 0.026, 0.0127)).r * 0.38 * (1.0 - far) + 0.19 * far;
  float h = p.y / TOP;
  return smoothstep(0.47, 0.62, n + 0.09 - 0.24 * h) * exp(-h * 2.0) * (1.0 - smoothstep(0.75, 1.0, h));
}
void main(){
  vec2 uv = gl_FragCoord.xy / uLow; float asp = uLow.x / uLow.y;
  vec3 rd = normalize(uRight * ((uv.x - 0.5) * asp / F) + uUp * ((uv.y - uPP) / F) - uBack);
  float t1 = rd.y > 0.0 ? (TOP - uCam.y) / max(rd.y, 1e-4) : uCam.y / max(-rd.y, 1e-4);
  t1 = min(t1, 1500.0);
  oFar = oNear = vec4(0.0);
  if (t1 < 8.0) return;
  vec3 flatDir = normalize(vec3(rd.x, 0.0, rd.z));
  vec3 dark = air(normalize(flatDir + vec3(0.0, 0.045, 0.0))), pale = air(normalize(flatDir + vec3(0.0, 0.2, 0.0)));
  pale = mix(pale, vec3(0.88, 0.975, 1.0), 0.35 * exp(-sunAngle(rd) * 4.0));
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float t = 8.0, k = pow(1500.0 / t, 1.0 / float(${steps})), T = 1.0;
  vec4 near = vec4(0.0), far = vec4(0.0);
  for (int i = 0; i < ${steps}; i++) {
    if (t >= t1) break;
    float dt = min(t * (k - 1.0), t1 - t), m = t + dt * j; vec3 p = uCam + rd * m;
    float away = smoothstep(120.0, 500.0, m), d = fog(p, away) * smoothstep(12.0, 70.0, m);
    if (d > 0.003) {
      float lit = exp(-2.2 * fog(p + sunDir() * 16.0 + vec3(0.0, 5.0, 0.0), away));
      float a = 1.0 - exp(-d * dt * 0.02);
      vec4 s = vec4(mix(dark, pale, lit * 0.75 + 0.25 * p.y / TOP) * a, a);
      if (m < uSplit) near += s * (1.0 - near.a); else far += s * (1.0 - far.a);
    }
    t += dt;
  }
  oFar = far; oNear = near * 0.62;                       // the boat may fade, but never be lost
}`;
// laid over the picture, softened by a few reads round each point so the coarse grid never shows
const LAY = `precision highp float;
out vec4 o; uniform vec2 uRes, uLow; uniform sampler2D tFog;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes, e = 1.0 / uLow;
  o = vec4(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) o += texture(tFog, uv + e * 1.6 * vec2(x, y)) / 9.0;
}`;

export function createFog(renderer, uni, tri) {
  const rt = new THREE.WebGLRenderTarget(2, 2, { count: 2, depthBuffer: false });
  const low = { value: new THREE.Vector2(2, 2) }, split = { value: 100 }, noise = noiseTexture();
  const mat = (frag, uniforms, extra) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra });
  const walk = new THREE.Mesh(tri, mat(march(30), { ...uni, uLow: low, uSplit: split, tN: { value: noise } }));
  walk.frustumCulled = false;
  const scene = new THREE.Scene(), eye = new THREE.Camera(); scene.add(walk);
  const layer = (i, order) => {
    const m = new THREE.Mesh(tri, mat(LAY, { uRes: uni.uRes, uLow: low, tFog: { value: rt.textures[i] } }, {
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    }));
    m.frustumCulled = false; m.renderOrder = order; return m;
  };
  const layers = [layer(0, 1), layer(1, 3)];   // the sea is drawn at 0 and the boat at 2 (voyage.js)
  return {
    layers, noise,
    size(w, h) { low.value.set(Math.max(2, Math.round(w / 4)), Math.max(2, Math.round(h / 4))); rt.setSize(low.value.x, low.value.y); },
    // work it out for this moment; the boat stands `d` metres away
    update(d) { split.value = d; renderer.setRenderTarget(rt); renderer.render(scene, eye); renderer.setRenderTarget(null); },
  };
}
