import * as THREE from 'three';

// A pixel-art black hole for the sky. The gas is drawn each frame into a small render target (one texel = one
// art pixel, about 2 CSS px on screen), then shown on a plane in the 3D scene with nearest filtering, so it
// zooms as chunky pixels during the jump. Colours snap to 7-step ramps per band with ordered dithering between
// steps (the 8-bit look); the disc spins faster inside than outside (differential rotation).
// Units: the horizon radius RH = 1. The plane spans EX by EY horizon radii either side of the centre.
export const EX = 4.4, EY = 3.4;
export const PX = 2; // CSS px per art pixel at rest

const quadVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const gasFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uRes;
#define TAU 6.2831853
const vec2 EXT = vec2(${EX.toFixed(2)}, ${EY.toFixed(2)});
const float TILT = 0.2, R0 = 1.55, R1 = 3.55, SHADOW = 0.93;

// The four stripes plus a white-hot ramp; 5 keys each, dark to light (read as 7 steps).
const vec3 PAL[25] = vec3[25](
  vec3(0.047,0.086,0.149), vec3(0.086,0.161,0.290), vec3(0.173,0.310,0.486), vec3(0.290,0.447,0.659), vec3(0.525,0.663,0.847), // navy
  vec3(0.180,0.133,0.063), vec3(0.478,0.361,0.173), vec3(0.835,0.675,0.400), vec3(0.941,0.831,0.604), vec3(1.000,0.949,0.831), // gold
  vec3(0.180,0.063,0.024), vec3(0.541,0.212,0.094), vec3(0.894,0.400,0.204), vec3(0.965,0.588,0.369), vec3(1.000,0.812,0.682), // orange
  vec3(0.141,0.024,0.047), vec3(0.416,0.063,0.125), vec3(0.796,0.137,0.212), vec3(0.914,0.337,0.416), vec3(1.000,0.690,0.722), // red
  vec3(0.835,0.675,0.400), vec3(0.941,0.831,0.604), vec3(0.965,0.925,0.847), vec3(1.000,0.973,0.918), vec3(1.000,1.000,1.000)  // hot
);
// ramp b at level l (0..6), snapped to whole steps
vec3 ramp(int b, float l){
  float s = clamp(floor(l), 0.0, 6.0) / 6.0 * 4.0;
  int i = int(floor(s)); float f = s - float(i);
  return mix(PAL[b*5 + i], PAL[b*5 + min(i + 1, 4)], f);
}
float bayer(vec2 p){
  const float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.y * 4 + q.x] + 0.5) / 16.0;
}
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// value noise, periodic in x with period per (so the gas wraps round the disc without a seam)
float pn(vec2 p, float per){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float x0 = mod(i.x, per), x1 = mod(i.x + 1.0, per);
  float a = hash(vec2(x0, i.y)), b = hash(vec2(x1, i.y)), c = hash(vec2(x0, i.y + 1.0)), d = hash(vec2(x1, i.y + 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p, float per){
  float v = 0.0, a = 0.5;
  for (int o = 0; o < 5; o++) { v += a * pn(p, per); p *= 2.03; per *= 2.0; a *= 0.5; }
  return v;
}
float n2(vec2 p){ // plain (non-periodic) fbm for the jets
  float v = 0.0, a = 0.5;
  for (int o = 0; o < 4; o++) { v += a * pn(p, 1e4); p *= 2.07; a *= 0.5; }
  return v;
}

// The gas at disc angle a, disc radius r: returns colour and coverage (0 = a gap)
vec4 gas(float a, float r, float dith){
  float t = (r - R0) / (R1 - R0);
  float turns = a / TAU - uTime * 0.05 * pow(R0 / r, 1.5);      // spin: inner gas laps the outer gas
  float warp = fbm(vec2(turns * 10.0, r * 2.2), 10.0);
  float u = turns + (warp - 0.5) * 0.06;
  float n = fbm(vec2(u * 28.0, r * 5.5), 28.0);
  float fil = 1.0 - abs(2.0 * fbm(vec2(u * 56.0, r * 11.0 + 7.0), 56.0) - 1.0); // thin bright filaments
  float edge = (n - 0.5) * 0.18;                                    // ragged band edges
  float tt = t + edge;
  if (tt < -0.02 || tt > 1.03) return vec4(0.0);
  int b; float base;
  if (tt < 0.14) { b = 4; base = 4.2; }
  else if (tt < 0.3) { b = 1; base = 4.4; }
  else if (tt < 0.47) { b = 3; base = 3.6; }
  else if (tt < 0.64) { b = 2; base = 3.6; }
  else if (tt < 0.8) { b = 1; base = 3.2; }
  else { b = 0; base = 3.4; }
  float dop = -cos(a);                                              // the side coming at us is brighter
  float l = base + (n - 0.5) * 5.0 + fil * fil * 2.2 + dop * 1.2 - smoothstep(0.75, 1.03, tt) * 1.5 + (dith - 0.5) * 1.1;
  if (tt > 0.55 && n < 0.3 && dith > 0.25) return vec4(ramp(b, 0.0), 1.0); // dark lanes in the outer gas
  if (fil > 0.97 && n > 0.55) return vec4(ramp(4, 6.0), 1.0);          // embers
  return vec4(ramp(b, l), 1.0);
}

void main(){
  vec2 cell = floor(vUv * uRes);
  vec2 q = ((cell + 0.5) / uRes * 2.0 - 1.0) * EXT;
  float dith = bayer(cell);
  float len = length(q);
  vec4 col = vec4(0.0);

  // flat disc (near half drawn last, over the hole)
  float dr = length(vec2(q.x, q.y / TILT));
  float da = atan(q.y / TILT, q.x);
  vec4 disc = (dr > R0 * 0.9 && dr < R1 * 1.12) ? gas(da, dr, dith) : vec4(0.0);

  // outer wisps round the disc: dithered, thinning outward
  float wr = length(vec2(q.x, q.y / (TILT * 1.15)));
  if (wr > R1 * 0.95 && wr < R1 * 1.2) {
    float w = fbm(vec2((atan(q.y / (TILT * 1.15), q.x) / TAU - uTime * 0.012) * 24.0, wr * 4.0), 24.0);
    float k = smoothstep(R1 * 1.2, R1 * 0.97, wr);
    if (w * k > 0.3 + dith * 0.22) col = vec4(ramp(0, 1.0 + w * 5.0 * k), 1.0);
  }

  // jets: a white-hot core with wisps flowing out along it (up-right long, down-left short)
  vec2 jd = normalize(vec2(0.34, 1.0));
  float along = dot(q, jd), perp = abs(q.x * jd.y - q.y * jd.x);
  float alen = abs(along);
  float jl = along > 0.0 ? EXT.y * 1.02 : 2.1;
  bool core = false;
  vec4 jet = vec4(0.0); // wisps: rgb, strength
  if (alen > 0.9 && alen < jl) {
    float fade = 1.0 - smoothstep(jl * 0.55, jl, alen);
    float wid = 0.1 + alen * 0.2;
    float flow = n2(vec2(perp * 9.0 * sign(along) + q.x * 0.0, alen * 3.0 - uTime * 0.9 * sign(along)) + 3.0);
    float dens = pow(max(0.0, 1.0 - perp / wid), 1.4) * fade * (along > 0.0 ? 1.0 : 0.55);
    if (perp < 0.012 + alen * 0.003 && fade > dith * 0.7) { core = true; }
    else if (perp < wid && flow * dens > 0.16 + dith * 0.2) {
      float l = flow * dens * 12.0;
      int b = perp < wid * 0.25 ? 1 : (perp < wid * 0.5 ? 2 : (perp < wid * 0.75 ? 3 : 0));
      jet = vec4(ramp(b, l), flow * dens);
    }
  }

  // back half of the flat disc
  if (disc.a > 0.0 && q.y > 0.0) col = disc;

  // lensed image of the far disc: an arc over the hole, thickest on top
  vec2 qa = q / vec2(1.03, 0.93);
  float ra = length(qa), pa = atan(qa.y, qa.x);
  if (q.y > -0.06) {
    float top = max(0.0, sin(pa));
    float a1 = 1.1 + 0.9 * (0.1 + 0.9 * pow(top, 1.2)); // thin at the sides, thick on top
    if (ra > 1.06 && ra < a1 * 1.05) {
      float ta = (ra - 1.06) / (a1 - 1.06);
      vec4 g = gas(pa, R0 + ta * (R1 - R0), dith);
      if (g.a > 0.0) col = g;
    }
  } else if (ra > 0.98 && ra < 1.14) {                               // the thin secondary image under the hole
    vec4 g = gas(pa + 3.14159, R0 + (ra - 0.98) / 0.16 * 0.8, dith);
    if (g.a > 0.0) col = vec4(g.rgb * 0.85, 1.0);
  }

  // jet wisps: over empty sky, and over the arc where they are dense (the jet leans toward us)
  if (jet.a > 0.0 && (col.a == 0.0 || jet.a > 0.34 + dith * 0.16)) col = vec4(jet.rgb, 1.0);

  // horizon and photon ring
  if (len < SHADOW) col = vec4(0.0, 0.0, 0.0, 1.0);
  else if (len < SHADOW + 0.06) {
    float f = pn(vec2((atan(q.y, q.x) / TAU + uTime * 0.25) * 40.0, 1.0), 40.0);
    col = vec4(ramp(4, 3.5 + f * 3.0 + (dith - 0.5)), 1.0);
  }
  if (core) col = vec4(ramp(4, 3.0 + n2(vec2(alen * 4.0 - uTime * 2.0, 1.0)) * 4.0 + (dith - 0.5)), 1.0); // knots run up the core

  // near half of the flat disc, over everything
  if (disc.a > 0.0 && q.y <= 0.0) col = disc;

  gl_FragColor = col;
}`;

const showVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const showFrag = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uTex; uniform float uFade; uniform float uDpr;
float bayer(vec2 p){
  const float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.y * 4 + q.x] + 0.5) / 16.0;
}
void main(){
  vec4 c = texture2D(uTex, vUv);
  if (c.a < 0.5) discard;
  if (bayer(floor(gl_FragCoord.xy / (2.0 * uDpr))) > uFade) discard; // fades out in dithered steps
  gl_FragColor = vec4(c.rgb, 1.0);
}`;

export function makeBlackHole() {
  const target = new THREE.WebGLRenderTarget(4, 4, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false });
  const gasMat = new THREE.ShaderMaterial({
    vertexShader: quadVert, fragmentShader: gasFrag,
    uniforms: { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(4, 4) } },
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gasMat);
  quad.frustumCulled = false;
  const gasScene = new THREE.Scene();
  gasScene.add(quad);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const showMat = new THREE.ShaderMaterial({
    vertexShader: showVert, fragmentShader: showFrag,
    uniforms: { uTex: { value: target.texture }, uFade: { value: 1 }, uDpr: { value: 1 } },
    transparent: true, depthWrite: false, // in the transparent pass, so the order (stars, hole, galaxies) holds
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2 * EX, 2 * EY), showMat);
  plane.renderOrder = -1; // after the far stars, before the (additive) galaxies

  return {
    plane, target, gasMat, showMat,
    /** art pixels across the plane */
    resize(nx, ny, dpr) {
      nx = Math.max(16, Math.round(nx)); ny = Math.max(16, Math.round(ny));
      if (target.width !== nx || target.height !== ny) target.setSize(nx, ny);
      gasMat.uniforms.uRes.value.set(nx, ny);
      showMat.uniforms.uDpr.value = dpr;
    },
    draw(renderer, time) {
      gasMat.uniforms.uTime.value = time;
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.render(gasScene, ortho);
      renderer.setRenderTarget(prev);
    },
  };
}
