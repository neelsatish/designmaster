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
uniform vec4 uRect; // the plane in horizon radii from the hole's centre: left, right, bottom, top
#define TAU 6.2831853
const float TILT = 0.2, R0 = 1.55, R1 = 3.55, SHADOW = 0.93;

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

void main(){
  vec2 cell = floor(vUv * uRes);
  vec2 q = mix(uRect.xz, uRect.yw, (cell + 0.5) / uRes);
  float dith = bayer(cell);
  float len = length(q);
  vec4 col = vec4(0.0);

  // flat disc (its near half is drawn last, over the hole)
  float dr = length(vec2(q.x, q.y / TILT));
  float da = atan(q.y / TILT, q.x);
  vec4 disc = (dr > R0 * 0.88 && dr < R1 * 1.15) ? gas(da, dr, dith) : vec4(0.0);

  // jets: a white-hot core, curling gas round it (up-right long, down-left short)
  vec2 jd = normalize(vec2(0.5, 1.0));
  float along = dot(q, jd), perp = abs(q.x * jd.y - q.y * jd.x);
  float alen = abs(along), sg = sign(along);
  float jl = along > 0.0 ? 9.0 : 2.0;
  bool core = false;
  vec4 jet = vec4(0.0);
  if (alen > 0.9 && alen < jl) {
    float fade = 1.0 - smoothstep(jl * 0.5, jl, alen);
    float wid = 0.12 + alen * 0.24;
    vec2 jp = vec2(perp * 5.0 * sg, alen * 2.2 - uTime * 0.7 * sg);
    float flow = n2(jp + n2(jp * 1.7 + 4.0) * 1.6);                 // domain-warped: curls
    float dens = pow(max(0.0, 1.0 - perp / wid), 1.3) * fade * (along > 0.0 ? 1.0 : 0.6);
    if (perp < 0.012 + alen * 0.003 && fade > dith * 0.7) core = true;
    else if (perp < wid && flow * dens > 0.17 + dith * 0.2) {
      float s = flow * dens;
      jet = vec4(perp < wid * 0.35 ? ramp(FIRE, 3.0 + s * 9.0) : ramp(HAZE, 3.0 + s * 9.0), s);
    }
  }

  // back half of the flat disc
  if (disc.a > 0.0 && q.y > 0.0) col = disc;

  // the lensed image of the far disc: an arc over the hole, thickest on top
  vec2 qa = q / vec2(1.03, 0.93);
  float ra = length(qa), pa = atan(qa.y, qa.x);
  if (q.y > -0.06) {
    float top = max(0.0, sin(pa));
    float a1 = 1.1 + 1.0 * (0.15 + 0.85 * pow(top, 1.1));
    if (ra > 1.05 && ra < a1 * 1.06) {
      vec4 g = gas(pa, R0 + (ra - 1.05) / (a1 - 1.05) * (R1 - R0), dith);
      if (g.a > 0.0) col = g;
    }
  } else if (ra > 0.98 && ra < 1.15) {                               // the thin secondary image under the hole
    vec4 g = gas(pa + 3.14159, R0 + (ra - 0.98) / 0.17 * 0.9, dith);
    if (g.a > 0.0) col = g;
  }

  if (jet.a > 0.0 && (col.a == 0.0 || jet.a > 0.34 + dith * 0.16)) col = vec4(jet.rgb, 1.0);

  // horizon: a dark-red glow just inside, a thin white-gold photon ring, a cool rim outside it
  if (len < SHADOW) col = (len > SHADOW - 0.07 && dith < (len - SHADOW + 0.07) / 0.07) ? vec4(ramp(FIRE, 1.0), 1.0) : vec4(0.0, 0.0, 0.0, 1.0);
  else if (len < SHADOW + 0.035) {
    float f = pn(vec2((atan(q.y, q.x) / TAU + uTime * 0.25) * 40.0, 1.0), 40.0);
    col = vec4(ramp(FIRE, 6.5 + f * 2.5 + (dith - 0.5)), 1.0);
  } else if (len < SHADOW + 0.055 && col.a == 0.0) col = vec4(ramp(INDIGO, 7.0), 1.0);
  if (core) col = vec4(ramp(FIRE, 6.0 + n2(vec2(alen * 4.0 - uTime * 2.0, 1.0)) * 4.0 + (dith - 0.5)), 1.0); // knots run up the core

  // near half of the flat disc, over everything
  if (disc.a > 0.0 && q.y <= 0.0) col = disc;

  // the light. A stepped, dithered glow round the disc and the hole (blue near the gas, purple further out),
  // and dust clouds that catch it: dark bodies, pink and gold rims on the faces that look at the hole.
  if (col.a == 0.0) {
    float e = length(vec2(q.x, q.y / (TILT * 1.8))) - R1;
    float glow = 0.9 * exp(-abs(e) * 2.2) + 0.5 * exp(-max(len - 1.0, 0.0) * 1.8);
    vec2 p = q * 0.32 + vec2(uTime * 0.006, 0.0);
    vec2 w = vec2(n2(p * 1.3 + 2.0), n2(p * 1.3 + 9.0));
    float c = n2(p + w * 1.5);
    float c2 = n2(p + w * 1.5 - normalize(q) * 0.03);               // a step toward the hole
    float rim = (c - c2) * 60.0;                                      // > 0: this face looks at the hole
    float lt = 0.35 + glow;
    float cloud = smoothstep(0.47, 0.6, c);
    float g = glow * 4.2 + (dith - 0.5) * 1.3;
    if (cloud > 0.0 && rim * lt * cloud > 0.9) {
      float k = rim * lt * cloud;
      col = vec4(k > 2.0 && glow > 0.25 ? ramp(FIRE, 3.0 + k + (dith - 0.5)) : ramp(HAZE, 5.0 + k + (dith - 0.5)), 1.0);
    } else if (cloud > 0.0 && cloud + (dith - 0.5) * 0.6 > 0.3) {
      col = vec4(ramp(HAZE, 1.0 + (c - 0.47) * 14.0 * lt + glow * 3.0 + (dith - 0.5)), 1.0);
    } else if (g > 2.9) col = vec4(ramp(INDIGO, min(g - 0.9, 4.0)), 1.0);   // dim, stepped bands: light, not paint
    else if (g > 1.1) col = vec4(ramp(HAZE, g + 0.2), 1.0);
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
    uniforms: { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(4, 4) }, uRect: { value: new THREE.Vector4(-4, 4, -3, 3) } },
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
    set(c, rh, rect, rhPx, dpr) {
      const [l, r, b, t] = rect;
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
