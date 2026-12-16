import * as THREE from 'three';
import settingUrl from './setting-map.png';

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
uniform sampler2D uMap; // Neel's setting reference (its own black hole painted out), mapped 1:1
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

// The reference's palette: white and gold inside, orange in the middle, purple and blue outside.
// t: 0 at the hot inner edge, 1 at the cool outer edge. Streaks run along the orbit and spin.
vec4 goldGas(float a, float t, float r, float dith, float bright){
  float turns = a / TAU - uTime * 0.05 * pow(1.2 / r, 1.5);
  float n = fbm(vec2(turns * 16.0, r * 12.0 + t * 6.0), 16.0);
  float fil = 1.0 - abs(2.0 * fbm(vec2(turns * 36.0, r * 30.0 + t * 14.0 + 7.0), 36.0) - 1.0);
  float tt = t + (n - 0.5) * 0.26;
  float d = (dith - 0.5);
  // the outer fringe: streaks fray into the halo (alpha 0 lets it show), a few blue and orange wisps
  if (tt > 0.9 + (fil - 0.5) * 0.3) return vec4(0.0);
  if (tt > 0.78) {
    if (fil > 0.86) return vec4(ramp(INDIGO, 5.0 + fil * 2.5 * bright + d), 1.0);
    if (n > 0.56) return vec4(ramp(FIRE, 4.6 + (n - 0.56) * 6.0 + d), 1.0);
    return vec4(ramp(HAZE, 4.5 + (0.9 - tt) * 14.0 + d), 1.0);
  }
  // white only right at the hot edge, then gold, amber and orange streaks
  float l = (8.6 - tt * 3.0 + (n - 0.5) * 2.4 + fil * fil * 1.0 - (fil < 0.12 ? 1.2 : 0.0)) * bright + d;
  return vec4(ramp(FIRE, max(l, 4.5)), 1.0);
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

  // screen uv (0..1, top down), as in Neel's reference image 2
  vec2 uv = vec2(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
  vec2 huv = vec2(uNdc.x * 0.5 + 0.5, 0.5 - uNdc.y * 0.5);
  bool tall = asp < 1.05;

  // ---- the black hole, traced from Neel's reference (measured in horizon radii, overlaid to check):
  // - tilted a little, right side up;
  // - a thick disc crossing just below the centre (top edge -0.2), bowing down in front of the shadow: white on
  //   top, then gold, with a blue underside;
  // - a full lensed ring above AND below, white at the shadow's edge, gold, then a blue and orange fringe, about
  //   0.45 thick;
  // - from about 27 degrees above the disc the ring's top edge leaves the circle and slopes gently down into the
  //   disc, so the upper ring and the disc read as one swept shape;
  // - debris breaking off the right side.
  const float TIL = -0.07;
  vec2 r = mat2(cos(TIL), sin(TIL), -sin(TIL), cos(TIL)) * q;
  float rl = length(r);
  float a = atan(r.y, r.x);
  const float DL = 4.6;                                            // the disc's half-length
  float ax = abs(r.x);
  float taper = max(0.0, 1.0 - pow(ax / DL, 2.2));
  float yc = -0.25 - 0.06 * exp(-r.x * r.x / 0.9);                // the disc's centre line, bowing down in front
  float thick = 0.19 * pow(taper, 0.8);                            // half-thickness
  float dy = r.y - yc;
  float yTop = yc + thick;
  // the upper envelope: a circle of 1.45 near the top, then a long gentle slope down to the disc
  float env = max(sqrt(max(1.45 * 1.45 - ax * ax, 0.0)), yTop + (0.38 + 0.5 * exp(-max(ax - 1.3, 0.0) * 3.5) - 0.12) * taper * (1.0 - smoothstep(1.9, 3.3, ax)));
  // the lower ring: outer radius 1.47 at the bottom, thinner and dimmer toward the sides
  float roL = 1.47 - 0.12 * ax * ax;
  // the halo: stepped purple and blue round the ring and along the disc
  float glow = 0.85 * exp(-max(r.y - env, 0.0) * 1.9) * step(yc, r.y) + 0.55 * exp(-max(abs(dy) - thick, 0.0) * 5.0) * taper
             + 0.6 * exp(-max(rl - roL, 0.0) * 2.4) * step(r.y, yc);
  float g = glow * 4.4 + (dith - 0.5) * 1.3;
  if (g > 3.4) col = vec4(ramp(INDIGO, min(g + 0.2, 4.6)), 1.0);
  else if (g > 2.2) col = vec4(ramp(HAZE, g + 2.6), 1.0);
  else if (g > 1.1) col = vec4(ramp(HAZE, g + 1.4), 1.0);
  float neb = n2(vec2(dot(r, vec2(0.6, 0.8)) * 0.8, dot(r, vec2(-0.8, 0.6)) * 3.0) + 11.0) * exp(-abs(dot(r, vec2(-0.8, 0.6)) + 1.6) * 0.9);
  if (col.a == 0.0 && neb + (dith - 0.5) * 0.15 > 0.42) col = vec4(ramp(HAZE, 1.0 + (neb - 0.42) * 12.0), 1.0);

  // the upper ring and its slopes: hot next to the shadow and next to the disc, cooling outward
  if (r.y > yc && r.y < env && rl > SHADOW) {
    float dIn = min(rl - SHADOW, max(r.y - yTop, 0.0) + 0.02);
    float t = dIn / max(dIn + (env - r.y), 1e-3);
    vec4 gg = goldGas(a, pow(t, 0.72), rl, dith, 0.94); if (gg.a > 0.0) col = gg;
  }
  // the lower ring
  if (r.y <= yc && rl > SHADOW && rl < roL) {
    vec4 gg = goldGas(a, pow((rl - SHADOW) / max(roL - SHADOW, 0.05), 0.72), rl, dith, 0.9); if (gg.a > 0.0) col = gg;
  }
  if (rl < SHADOW) col = vec4(0.0, 0.0, 0.0, 1.0);
  else if (rl < SHADOW + 0.03) col = vec4(ramp(FIRE, 7.6 + (dith - 0.5)), 1.0); // the photon ring

  // the disc, in front: white on top, gold, then a blue underside; it frays into debris on the right
  if (abs(dy) < thick && ax < DL) {
    float fray = r.x > 1.6 ? smoothstep(1.6, 4.2, r.x) : 0.0;
    float tip = smoothstep(2.1, 3.4, ax);
    if (hash(cell * 0.5 + 3.0) > fray * 0.85 && dith > tip) {
      float v = (yTop - r.y) / (2.0 * thick);                      // 0 on top, 1 underneath
      if (v > 0.64) {                                              // the blue underside, streaked along the orbit
        float sk = n2(vec2(r.x * 5.0 - uTime * 0.25 * sign(r.x), v * 4.0 + 3.0));
        col = vec4(ramp(INDIGO, 7.2 - (v - 0.64) * 9.0 + (sk - 0.5) * 2.4 + (dith - 0.5)), 1.0);
      } else {
        vec4 dg = goldGas(r.x > 0.0 ? 0.0 : 3.14159, v < 0.05 ? 0.5 : clamp(v * 0.95 + ax / DL * 0.25, 0.0, 0.76), 1.6 + ax, dith, 1.0 - ax / DL * 0.3);
        if (dg.a > 0.0) col = dg;
      }
    }
  }
  // debris: scattered fragments round the right side of the disc, drifting along it
  if (r.x > 0.9) {
    vec2 gc = floor(vec2((r.x + uTime * 0.12 * (1.6 / max(r.x, 1.0))) * 22.0, dy * 22.0));
    float h = hash(gc + 17.0);
    float spread = 0.15 + (r.x - 0.9) * 0.28;
    float dens = 0.22 * exp(-abs(dy) / spread) * smoothstep(0.9, 2.0, r.x) * (1.0 - smoothstep(4.5, 6.0, r.x));
    if (h < dens) {
      float sz = hash(gc + 31.0);
      vec2 fr = fract(vec2((r.x + uTime * 0.12 * (1.6 / max(r.x, 1.0))) * 22.0, dy * 22.0));
      if (fr.x < 0.35 + sz * 0.5 && fr.y < 0.35 + sz * 0.5)
        col = vec4(sz > 0.85 ? ramp(FIRE, 7.0) : ramp(INDIGO, 4.0 + sz * 4.5), 1.0);
    }
  }
  for (int i = 0; i < 3; i++) {                                    // comets falling in from the upper right
    float fi = float(i);
    float ph = fract(uTime * (0.07 + fi * 0.013) + fi * 0.37);
    vec2 dir = normalize(vec2(-1.0, -0.62 + fi * 0.1));
    vec2 head = vec2(3.2 + fi * 0.5, 1.6 + fi * 0.45) + dir * ph * 2.6;
    vec2 dq = r - head;
    float al = dot(dq, -dir), pe = abs(dq.x * dir.y - dq.y * dir.x);
    float px = (uRect.y - uRect.x) / uRes.x;                        // one art pixel, in horizon radii
    if (al > -px && al < 0.75 && pe < px * (al < px * 2.0 ? 1.6 : 0.8) && dith < 1.0 - al / 0.75)
      col = vec4(al < px * 2.0 ? ramp(FIRE, 8.0) : ramp(INDIGO, 7.0 - al * 6.0), 1.0);
  }

  // ---- the setting, mapped 1:1 from Neel's reference image (clouds, horizon, sea of cloud, cliffs, scrub):
  // the image is placed so its black hole sits on ours at the same size, cropped to cover the screen, then every
  // art pixel snaps to the nearest colour of our 27-colour palette with ordered dithering (the pixelcore look).
  // Inside the dark swirl round the hole, our hole wins.
  const vec2 MAP_HOLE = vec2(437.0 / 738.0, 141.0 / 414.0);        // the reference's hole centre (uv, top down)
  const float MAP_ASP = 738.0 / 414.0;
  const float MAP_RH = 57.0 / 414.0;                              // its horizon radius, in screen heights
  float holeH = uNdc.w * 0.5;                                     // our horizon radius, in screen heights
  float mk = MAP_RH / holeH;                                      // map heights per screen height
  // never less than cover: on phones the map is shown larger than 1:1 rather than run out at the top or bottom
  mk = min(mk, min((1.0 - MAP_HOLE.y) / max(1.0 - huv.y, 0.01), MAP_HOLE.y / max(huv.y, 0.01)));
  vec2 mu = MAP_HOLE + (uv - huv) * vec2(asp / MAP_ASP, 1.0) * mk;
  float seaB = smoothstep(0.69, 0.74, mu.y);                     // the sea of cloud shimmers a little
  mu.x += sin(mu.y * 260.0 + uTime * 1.4) * 0.0012 * seaB;
  mu = clamp(mu, vec2(0.001), vec2(0.999));
  vec3 mc = texture2D(uMap, vec2(mu.x, 1.0 - mu.y)).rgb;
  mc += (dith - 0.5) * 0.075;                                     // ordered dither before snapping
  vec3 best = PAL[0]; float bd = 1e9;
  for (int i = 0; i < 27; i++) {
    vec3 dc = (PAL[i] - mc) * vec3(0.9, 1.2, 0.8);
    float dd = dot(dc, dc);
    if (dd < bd) { bd = dd; best = PAL[i]; }
  }
  float zone = length(q * vec2(0.78, 1.0)) - (2.55 + (n2(q * 2.0 + 5.0) - 0.5) * 0.5 + (dith - 0.5) * 0.25);
  if (zone > 0.0 || col.a == 0.0) col = vec4(best, 1.0);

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
  const settingTex = new THREE.TextureLoader().load(settingUrl);
  settingTex.colorSpace = THREE.NoColorSpace; // raw sRGB values, compared straight against the palette
  settingTex.generateMipmaps = false;
  settingTex.minFilter = THREE.LinearFilter;
  const target = new THREE.WebGLRenderTarget(4, 4, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false });
  const gasMat = new THREE.ShaderMaterial({
    vertexShader: quadVert, fragmentShader: gasFrag,
    uniforms: { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(4, 4) }, uRect: { value: new THREE.Vector4(-4, 4, -3, 3) }, uNdc: { value: new THREE.Vector4(0, 0, 0.1, 0.1) }, uMap: { value: settingTex } },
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
