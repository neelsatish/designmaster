import * as THREE from 'three';

// A pixel-art black hole for the sky. The gas is drawn each frame into a small render target (one texel = one
// art pixel, about 2 CSS px on screen), then shown on a plane in the 3D scene with nearest filtering, so it
// zooms as chunky pixels during the jump. Colours snap to 7-step ramps per band with ordered dithering between
// steps (the 8-bit look); the disc spins faster inside than outside (differential rotation).
// Units: the horizon radius RH = 1. The plane covers the screen (setRect), so the hole's light and the dust
// clouds it lights reach the whole sky; the hole can sit past the edge of the screen.
export const PX = 2; // CSS px per art pixel at rest

const quadVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const gasFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uRes;
uniform vec4 uNdc;  // the hole's centre in NDC (xy) and NDC per horizon radius (zw)
uniform vec4 uRect; // the plane in horizon radii from the hole's centre: left, right, bottom, top
#define TAU 6.2831853
const float R0 = 1.55, R1 = 3.55, SHADOW = 1.0; // gas radii (for colour and spin), horizon

// Three 9-step ramps, dark to light: fire (the hot gas), indigo (the cool outer gas, rims),
// haze (purple to pink: the dust and the light it scatters).
const vec3 PAL[27] = vec3[27](
  vec3(0.102,0.024,0.071), vec3(0.290,0.047,0.133), vec3(0.494,0.086,0.196), vec3(0.722,0.157,0.227), vec3(0.878,0.306,0.204),
  vec3(0.961,0.510,0.227), vec3(0.984,0.698,0.306), vec3(1.000,0.863,0.557), vec3(1.000,0.969,0.886),
  vec3(0.039,0.039,0.125), vec3(0.071,0.086,0.251), vec3(0.110,0.141,0.408), vec3(0.149,0.227,0.588), vec3(0.208,0.329,0.737),
  vec3(0.298,0.455,0.855), vec3(0.431,0.596,0.933), vec3(0.612,0.737,0.973), vec3(0.831,0.894,1.000),
  vec3(0.051,0.031,0.094), vec3(0.090,0.055,0.173), vec3(0.133,0.078,0.259), vec3(0.192,0.110,0.353), vec3(0.271,0.141,0.478),
  vec3(0.369,0.184,0.549), vec3(0.502,0.251,0.604), vec3(0.659,0.337,0.620), vec3(0.824,0.478,0.651)
);
const int FIRE = 0, INDIGO = 1, HAZE = 2;
vec3 ramp(int b, float l){ return PAL[b * 9 + int(clamp(floor(l), 0.0, 8.0))]; }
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
float n2(vec2 p){ // plain fbm (jets, clouds)
  float v = 0.0, a = 0.5;
  for (int o = 0; o < 4; o++) { v += a * pn(p, 1e4); p *= 2.07; a *= 0.5; }
  return v;
}

// The gas at disc angle a, disc radius r: colour, and coverage (0 = past the ragged edge)
vec4 gas(float a, float r, float dith){
  float t = (r - R0) / (R1 - R0);
  float turns = a / TAU - uTime * 0.05 * pow(R0 / r, 1.5);       // spin: the inner gas laps the outer gas
  float warp = fbm(vec2(turns * 12.0, r * 3.0), 12.0);
  float u = turns + (warp - 0.5) * (0.03 + 0.1 * t);                // calm inside, turbulent outside
  float n = fbm(vec2(u * 16.0, r * 12.0), 16.0);                  // long streaks along the orbit
  float fil = 1.0 - abs(2.0 * fbm(vec2(u * 36.0, r * 34.0 + 7.0), 36.0) - 1.0); // fine streaks along the orbit
  float tt = t + (n - 0.5) * 0.24;                                  // ragged edges
  if (tt < -0.03 || tt > 1.06) return vec4(0.0);
  float dop = -cos(a);                                              // the side coming at us is brighter
  float lane = fil < 0.22 && tt > 0.1 ? 3.5 : 0.0;                 // thin dark lanes between the streaks
  if (fil > 0.985 && n > 0.6) return vec4(ramp(FIRE, 8.0), 1.0);    // embers
  if (tt + (warp - 0.5) * 0.45 > 0.72) {                             // cool outer gas: indigo, lit from inside
    float l = 1.5 + (n - 0.5) * 5.0 + fil * fil * 2.5 + (1.0 - smoothstep(0.72, 1.06, tt)) * 3.0 + dop * 0.8 - lane + (dith - 0.5);
    return vec4(ramp(INDIGO, l), 1.0);
  }
  float l = 0.4 + pow(1.0 - tt, 1.4) * 8.0 + (n - 0.5) * 6.0 + fil * fil * fil * 3.2 + dop * 1.2 - lane + (dith - 0.5) * 1.2;
  return vec4(ramp(FIRE, l), 1.0);
}

// screen position (NDC, -1..1) of a point q, and a version with square units for noise
vec2 ndcOf(vec2 q){ return uNdc.xy + q * uNdc.zw; }

// a cloud field in square screen units, drifting slowly
float cloudN(vec2 s){ vec2 w = vec2(n2(s * 1.1 + 3.0), n2(s * 1.1 + 8.0)); return n2(s * 1.6 + w * 0.9 + vec2(uTime * 0.01, 0.0)); }

void main(){
  vec2 cell = floor(vUv * uRes);
  vec2 q = mix(uRect.xz, uRect.yw, (cell + 0.5) / uRes);
  float dith = bayer(cell);
  float len = length(q);
  vec4 col = vec4(0.0);
  vec2 ndc = ndcOf(q);
  float asp = uNdc.w / uNdc.z;                       // view width / height
  vec2 s = vec2(ndc.x * asp, ndc.y);                 // square screen units
  vec2 hs = vec2(uNdc.x * asp, uNdc.y);              // the hole, same units
  vec2 toHole = normalize(hs - s);

  // ---- light: a stepped purple glow round the ring and along the disc
  float ringOut = 1.42 + 0.14 * (q.y / max(len, 1e-3));
  float glow = 0.75 * exp(-max(len - ringOut, 0.0) * 1.6) + 0.5 * exp(-abs(q.y) * 4.0) * exp(-max(abs(q.x) - 4.5, 0.0) * 0.6);
  float g = glow * 4.0 + (dith - 0.5) * 1.3;
  if (g > 3.0) col = vec4(ramp(INDIGO, min(g - 1.0, 4.0)), 1.0);
  else if (g > 1.2) col = vec4(ramp(HAZE, g + 0.1), 1.0);

  // ---- the black hole (image 3): a full lensed ring, thicker on top, and a thin disc seen almost edge-on
  float a = atan(q.y, q.x);
  if (len > SHADOW && len < ringOut) {
    vec4 gg = gas(a, R0 + (len - SHADOW) / (ringOut - SHADOW) * (R1 - R0), dith);
    if (gg.a > 0.0) col = gg;
  }
  if (len < SHADOW) col = (len > SHADOW - 0.06 && dith < (len - SHADOW + 0.06) / 0.06) ? vec4(ramp(FIRE, 1.0), 1.0) : vec4(0.0, 0.0, 0.0, 1.0);
  else if (len < SHADOW + 0.04) {
    float f = pn(vec2((a / TAU + uTime * 0.25) * 40.0, 1.0), 40.0);
    col = vec4(ramp(FIRE, 6.5 + f * 2.5 + (dith - 0.5)), 1.0);
  }
  const float DT = 0.032, D0 = 1.15, D1 = 6.6;        // disc flattening, inner and outer radius
  float dr = length(vec2(q.x, q.y / DT));
  if (dr > D0 && dr < D1 * 1.08 && (q.y < 0.0 || len > SHADOW + 0.04)) {
    vec4 gg = gas(atan(q.y / DT, q.x), R0 + (dr - D0) / (D1 - D0) * (R1 - R0), dith);
    if (gg.a > 0.0) col = gg;
  }
  // debris: bright fragments orbiting off the right side of the disc, scattered above and below it
  float ddr = length(vec2(q.x, q.y / 0.32));
  if (q.x > 0.9 && ddr > 1.6 && ddr < 6.5) {
    vec2 gcell = floor(vec2((atan(q.y / 0.32, q.x) / TAU - uTime * 0.018 * pow(1.6 / ddr, 1.5)) * 520.0, ddr * 26.0));
    float hsh = hash(gcell);
    float dens = (1.0 - smoothstep(1.6, 6.5, ddr)) * smoothstep(0.9, 2.5, q.x) * 0.06;
    if (hsh < dens) col = vec4(hsh < dens * 0.25 ? ramp(FIRE, 7.0) : ramp(INDIGO, 5.0 + hsh / dens * 3.0), 1.0);
  }

  // ---- the scene (image 2): clouds framing the hole, a lit horizon, a sea of cloud, cliffs
  float y0 = asp > 1.05 ? -0.36 : -0.4;              // horizon (NDC)
  // high clouds at the sides and top corners, in front of the disc
  float side = smoothstep(0.5, 1.45, length((s - hs) * vec2(0.85, 1.3))) + max(0.0, ndc.y - 0.6) * 0.8;
  float c = cloudN(s * 1.3) + (n2(s * 9.0) - 0.5) * 0.22;         // big billows, puffy edges
  float mass = c * 1.25 + side * 0.55 - 0.9;
  if (mass > 0.0 && ndc.y > y0) {
    // light the billows from the hole: a normal from the density gradient, lambert toward the hole
    float e = 0.02;
    vec2 gr = vec2(cloudN((s + vec2(e, 0.0)) * 1.3) - cloudN((s - vec2(e, 0.0)) * 1.3), cloudN((s + vec2(0.0, e)) * 1.3) - cloudN((s - vec2(0.0, e)) * 1.3));
    float lam = dot(normalize(-gr + 1e-5), toHole);                  // 1: the face looks straight at the hole
    float edge = 1.0 - smoothstep(0.0, 0.1, mass);                    // thin parts glow, thick parts stay in shade
    float near = exp(-length(s - hs) * 0.9);
    float lit = max(lam, 0.0) * (0.45 + edge * 0.8) * (0.5 + near * 1.2) + (dith - 0.5) * 0.25;
    if (lit > 0.62) col = vec4(ramp(FIRE, 3.5 + lit * 4.0), 1.0);                // gold and peach
    else if (lit > 0.32) col = vec4(ramp(HAZE, 5.5 + lit * 4.0), 1.0);          // pink
    else col = vec4(ramp(HAZE, 1.5 + lit * 6.0 + mass * 3.0 + (dith - 0.5)), 1.0); // purple shade
  }
  // the bank of cloud along the horizon, brightest under the hole
  float under = exp(-abs(s.x - hs.x) * 1.4);
  float top = y0 + 0.06 + 0.16 * n2(vec2(s.x * 2.6, 1.0)) + 0.07 * n2(vec2(s.x * 9.0, 4.0)) + 0.03 * n2(vec2(s.x * 30.0, 2.0)) + 0.3 * smoothstep(0.45, 1.4, abs(s.x - hs.x));
  if (ndc.y < top && ndc.y > y0 - 0.04) {
    float b = n2(s * vec2(7.0, 11.0) + 2.0) + (n2(s * 26.0) - 0.5) * 0.3; // puffs
    float depth = (top - ndc.y) / 0.11;
    float lit = (1.0 - smoothstep(0.0, 0.7, depth + (b - 0.5) * 0.5)) * (0.35 + under * 1.3) + (dith - 0.5) * 0.18;
    if (lit > 0.55) col = vec4(ramp(FIRE, 3.5 + lit * 4.5), 1.0);
    else if (lit > 0.25) col = vec4(ramp(HAZE, 5.0 + lit * 5.0), 1.0);
    else col = vec4(ramp(HAZE, 1.5 + b * 3.5 + lit * 4.0 + (dith - 0.5)), 1.0);
  }
  // the sea of cloud below: perspective streaks, with the hole's light reflected in a column
  if (ndc.y <= y0 - 0.04) {
    float v = (y0 - ndc.y);
    vec2 sp = vec2(s.x / (v + 0.06), 1.0 / (v + 0.06));
    float st = n2(sp * vec2(1.4, 0.6) + vec2(uTime * 0.02, 0.0));
    float refl = exp(-abs(s.x - hs.x) * (2.5 + v * 3.0)) * (1.0 - v * 1.2);
    float l = 1.0 + st * 3.5 * (1.0 - v) + (dith - 0.5);
    float glint = refl * smoothstep(0.5, 0.75, st + (n2(sp * vec2(6.0, 2.0)) - 0.5) * 0.4);   // broken light on the ripples
    col = vec4(glint > 0.22 + (dith - 0.5) * 0.12 ? ramp(FIRE, 3.0 + glint * 6.0) : ramp(st > 0.55 ? INDIGO : HAZE, l), 1.0);
  }
  // cliffs: dark silhouettes in the bottom corners, with a faint lit edge
  float cl = -0.62 + 0.3 * smoothstep(-0.6, -1.0, ndc.x) + 0.07 * n2(vec2(ndc.x * 14.0, 1.0)) + 0.02 * n2(vec2(ndc.x * 60.0, 3.0)) - 0.5 * smoothstep(-0.55, -0.3, ndc.x);
  float cr = -0.7 + 0.24 * smoothstep(0.62, 1.0, ndc.x) + 0.06 * n2(vec2(ndc.x * 16.0, 7.0)) + 0.02 * n2(vec2(ndc.x * 60.0, 9.0)) - 0.5 * smoothstep(0.6, 0.4, ndc.x);
  float edgeL = cl - ndc.y, edgeR = cr - ndc.y;
  if (edgeL > 0.0 || edgeR > 0.0) {
    float e = max(edgeL, edgeR);
    col = vec4(e < 0.012 ? ramp(HAZE, 4.0) : ramp(HAZE, 0.5 + n2(s * 12.0) * 1.2), 1.0);
  }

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
    uniforms: { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(4, 4) }, uRect: { value: new THREE.Vector4(-4, 4, -3, 3) }, uNdc: { value: new THREE.Vector4(0, 0, 0.1, 0.1) } },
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
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), showMat);
  plane.renderOrder = -1; // after the far stars, before the (additive) galaxies

  return {
    plane, target, gasMat, showMat,
    /**
     * Place the plane: centre c (world), horizon radius rh (world), rect = [left, right, bottom, top] in horizon
     * radii from the centre, rhPx = horizon radius in CSS px (sets the art-pixel count).
     */
    set(c, rh, rect, rhPx, dpr, ndc) {
      const [l, r, b, t] = rect;
      gasMat.uniforms.uNdc.value.set(...ndc);
      plane.position.set(c.x + ((l + r) / 2) * rh, c.y + ((b + t) / 2) * rh, c.z);
      plane.scale.set((r - l) * rh, (t - b) * rh, 1);
      gasMat.uniforms.uRect.value.set(l, r, b, t);
      // ~2 CSS px per art pixel; coarser if the texture would be very large (keeps phones and big screens cheap)
      let px = PX, nx = ((r - l) * rhPx) / px, ny = ((t - b) * rhPx) / px;
      const k = Math.sqrt((nx * ny) / 420000);
      if (k > 1) { nx /= k; ny /= k; }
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
