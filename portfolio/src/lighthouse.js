// The hero voyage of table.html (three.js): a lighthouse on an island far out in the haze, its beam sweeping round while nobody
// scrolls. Scrolling flies the camera out over the sea, up to the round room under the lamp, in at its open window and down to
// the keeper's desk, where a laptop asks "Ready?". Then the pieces pour out of it (spill.js).
// - The island, tower, room and desk are real geometry whose light was worked out beforehand by a path tracer and saved into
//   their textures (tools/lighthouse), so the page only draws them: the cliffs, rocks and everything on the desk are Poly Haven
//   scans (CC0). The haze between them and us, the sea, the fog, the beam and the laptop are live.
// - The beam: for every pixel, how much of the turning cone of light its line of sight passes through, worked out exactly and
//   thinned by drifting fog. It lights the water it crosses (ocean.js) and flares when it swings past us.
// - The laptop is lit by the room itself: the room is photographed once from the desk, and by the desk lamp.
import * as THREE from 'three';
import { laptopSet } from './laptop.js';
import { SKY } from './sky.js';
import { createOcean } from './ocean.js';
import { createFog } from './fog.js';
import { createSpill } from './spill.js';
import { loadPart } from './part.js';
import { RAY_SRC, RAY_BLUR, RAY_ADD } from './shafts.js';
import { AIR_FRAG, AIR_ADD, DUSK_VERT, DUSK_FRAG } from './room-air.js';

const F = 1.1;            // focal length, in screen heights
const EYE = 4.0;          // the camera's height at rest (m)
const AWAY = 158;         // how far out the island lies (m)
const SNAP = /[?&]snap\b/.test(location.search); // test hook: follow the scroll without easing
// the lighthouse, in its own metres: its axis is x = 0, z = 0, and +z is toward the page's first view
const FLOOR = 32.6345, LAMP = 38.13, DESK = [0, FLOOR + 0.7525, -1.60], BULB = [-0.4, 33.7394, -1.6909];
const TURN = 11;          // seconds for the lens to go round once (it throws two beams)
// on a phone these two never come close enough to show more than a 2048-pixel picture holds, and it saves its memory
const SMALL = matchMedia('(max-width: 880px)').matches ? ['isl', 'room'] : [];
// the way in: [scroll, x, height, z]. The last stretch, to the laptop, depends on the shape of the screen
const WAY = [[0, 0, EYE, AWAY], [0.13, 7, 6.5, 131], [0.27, 17, 13, 94], [0.40, 19, 24, 62], [0.53, 11, FLOOR + 1.9, 34], [0.65, 4.2, FLOOR + 2.1, 16], [0.75, 0.9, FLOOR + 1.68, 6.6], [0.83, 0, FLOOR + 1.5, 2.6], [0.90, 0, FLOOR + 1.34, 0.7]];

const VERT = `in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const srgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// what was path-traced, drawn as it is, with the same haze in front of it as the sea has
const PART_VERT = `precision highp float;
in vec3 position; in vec2 uv; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; out vec2 vUv; out vec3 vP;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const PART_FRAG = `precision highp float;
in vec2 vUv; in vec3 vP; out vec4 o;
uniform sampler2D tMap; uniform vec3 cameraPosition; uniform vec2 uSun; uniform float uTime, uLight, uHaze, uLinear, uShown; uniform vec4 uSweep; uniform mat4 uToRoom;
${SKY}
void main(){
  vec3 c = texture(tMap, vUv).rgb * uLight, V = vP - cameraPosition; float d = length(V); V /= d;
  if (uSweep.w > 0.5) { vec3 q = (uToRoom * vec4(vP, 1.0)).xyz; vec3 e = c * vec3(0.95, 1.0, 1.0) * uSweep.z * 0.9 * pow(max(dot(normalize(q.xz + 1e-4), uSweep.xy), 0.0), 3.0) * smoothstep(0.6, 2.2, length(q.xz)); c += e * (1.0 - c); }      // the light overhead, coming round
  float bank = 0.75 + 0.5 * airNoise(vP.xz * 0.0045 + uTime * 0.012);
  float fog = mix(uHaze * (1.0 - exp(-pow(d * 0.0017 * bank, 1.25))), 1.0, 1.0 - uShown);      // it comes out of the haze once it has loaded
  c = mix(c, air(normalize(vec3(V.x, 0.002 + max(V.y, 0.0), V.z))), fog);
  o = vec4(uLinear > 0.5 ? pow(c, vec3(2.2)) : c, 1.0);
}`;

// one beam: a strip along its axis turned to face us, wide enough for the whole cone; the light in it is exact per pixel
const BEAM_VERT = `precision highp float;
in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uFrom, uDir, cameraPosition; out vec3 vP; out float vE;
void main(){
  vE = position.y; float s = position.x * position.x * 460.0; vec3 a = uFrom + uDir * s, side = normalize(cross(uDir, cameraPosition - a));
  vP = a + side * position.y * (0.9 + s * 0.030) * 2.6; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;
const BEAM_FRAG = `precision highp float; precision highp sampler3D;
in vec3 vP; in float vE; out vec4 o; uniform vec3 uFrom, uDir, cameraPosition; uniform float uTime, uPower; uniform sampler3D tN;
void main(){
  vec3 rd = normalize(vP - cameraPosition), w = cameraPosition - uFrom;
  float b = dot(rd, uDir), den = max(1.0 - b * b, 0.0025), d = dot(rd, w), e = dot(uDir, w);
  float t = max((b * e - d) / den, 0.0), s = (e - b * d) / den;                     // where the sight line passes closest to the beam
  if (s < 0.0) discard;
  vec3 p = cameraPosition + rd * t, q = uFrom + uDir * s; float r = length(p - q), wide = 0.42 + s * 0.030;
  float in_ = exp(-r * r / (wide * wide)) + 0.35 * exp(-r * r / (wide * wide * 0.12));
  float through = min(wide * 1.77 / sqrt(den), 60.0);                               // how much lit air the line crosses
  // the fog's texture is let go where the line runs along the beam: there it adds up to an even grey
  float even = smoothstep(0.985, 0.90, abs(b)), n = texture(tN, (q + vec3(uTime * 1.5, 0.0, uTime * 0.6)) * vec3(0.0062, 0.017, 0.0062)).r * 0.65 + texture(tN, (q + vec3(uTime * 2.6, -uTime * 0.25, -uTime * 0.5)) * vec3(0.019, 0.04, 0.019)).r * 0.35;
  float phase = 0.34 + 0.9 * pow(max(-b, 0.0), 6.0);                                // haze throws light forward: brighter as it swings to us
  float L = in_ * through / (wide * wide + 2.2) * exp(-s / 190.0) * phase * mix(0.42, smoothstep(0.30, 0.68, n), even) * smoothstep(1.2, 6.0, s) * exp(-t * 0.0012);
  L *= smoothstep(1.0, 0.45, abs(vE)) * smoothstep(1.0, 0.93, -b) * smoothstep(2.0, 30.0, t);          // looking straight down it, the flare takes over
  L = 1.0 - exp(-L * uPower);
  o = vec4(vec3(1.0, 0.95, 0.84) * L, 0.0);
}`;
// a soft round glow that always faces us: the lantern, the bulb
const GLOW_VERT = `precision highp float;
in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uAt; uniform float uSize; out vec2 vQ;
void main(){ vQ = position.xy; vec4 e = viewMatrix * vec4(uAt, 1.0); e.xy += position.xy * uSize; e.z += min(uSize * 0.5, -e.z * 0.4); gl_Position = projectionMatrix * e; }`;
const GLOW_FRAG = `precision highp float;
in vec2 vQ; out vec4 o; uniform vec3 uCol; uniform float uAmt, uFlare;
void main(){
  float r = length(vQ), f = max(0.0, 1.0 - r); f *= f;
  float g = f * (0.14 / (0.02 + r * r * 5.0)) * 0.14 + f * 0.10;
  float ray = exp(-abs(vQ.y) * 90.0) * f * f * uFlare;                              // a short streak across the lens as the beam crosses us
  o = vec4(1.0 - exp(-uCol * (g * uAmt + ray)), 0.0);
}`;
// dust hanging in the lamplight
const DUST_VERT = `precision highp float;
in vec3 position; in vec4 aSeed; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uAt; uniform float uTime, uPx; out float vA;
void main(){
  vec3 p = uAt + position + 0.05 * vec3(sin(uTime * 0.21 * aSeed.x + aSeed.y * 6.3), sin(uTime * 0.17 * aSeed.y + aSeed.z * 6.3), sin(uTime * 0.19 * aSeed.z + aSeed.x * 6.3)) - vec3(0.0, fract(uTime * 0.004 * aSeed.w + aSeed.x) * 0.1, 0.0);
  vec4 e = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * e; float d = -e.z;
  vA = exp(-dot(p - uAt, p - uAt) * 9.0) * (0.35 + 0.65 * sin(uTime * 0.6 * aSeed.y + aSeed.z * 6.3) * sin(uTime * 0.4 + aSeed.x * 6.3)) * smoothstep(0.08, 0.3, d); gl_PointSize = clamp(uPx * (0.0011 + 0.0012 * aSeed.w) / d, 1.0, 9.0 * uPx / 1100.0);
}`;
const DUST_FRAG = `precision highp float; in float vA; out vec4 o; uniform float uAmt;
void main(){ float r = length(gl_PointCoord - 0.5); o = vec4(vec3(1.0, 0.80, 0.52) * (smoothstep(0.5, 0.0, r) * max(vA, 0.0) * uAmt), 0.0); }`;
// what the laptop keeps the light off, on the desk under it
const SHADE_FRAG = `precision highp float; in vec2 vUv; out vec4 o; uniform float uAmt;
float box(vec2 p, vec2 b){ vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
void main(){ vec2 p = (vUv - 0.5) * vec2(0.66, 0.5); float d = box(p, vec2(0.172, 0.121)), e = box(p - vec2(0.03, -0.012), vec2(0.165, 0.115));
  o = vec4(0.0, 0.0, 0.0, uAmt * (0.62 * exp(-max(d, 0.0) * 95.0) + 0.42 * smoothstep(0.075, -0.01, e) * (1.0 - 0.62 * exp(-max(d, 0.0) * 95.0)))); }`;

export async function createLighthouse(canvas, { onView, onFramed, pour = null } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true }); } catch { return null; }
  renderer.setClearColor(0x000000, 0); renderer.autoClear = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;

  const uni = {
    uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uPP: { value: 0.6 },
    uCam: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uBack: { value: new THREE.Vector3() },
    uBoat: { value: new THREE.Vector4(0, AWAY, 0, 20) }, uBottom: { value: 1 }, uSun: { value: new THREE.Vector2(-0.3, 0.15) },
    uLampAt: { value: new THREE.Vector3(0, LAMP, AWAY) }, uLampDir: { value: new THREE.Vector2(0, 1) }, uLampOn: { value: 0 }, tShore: { value: null }, uIsle: { value: new THREE.Vector2(1, 0) },
  };
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const flat = new THREE.Camera(), ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const raw = (vertexShader, fragmentShader, uniforms, extra = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, ...extra });
  const occRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: true, depthTexture: new THREE.DepthTexture(2, 2, THREE.UnsignedIntType) }), rayRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false });
  const half = { value: new THREE.Vector2(1, 1) };
  const pass = (frag, u, extra = {}) => { const sc = new THREE.Scene(), m = new THREE.Mesh(tri, raw(VERT, frag, u, { depthTest: false, depthWrite: false, ...extra })); m.frustumCulled = false; sc.add(m); return sc; };
  const srcScene = pass(RAY_SRC, { ...uni, uRes: half });
  const rayUni = { uRes: half, tSrc: { value: occRT.texture }, uLight: { value: new THREE.Vector2(0.8, 0.6) }, uAmt: { value: 0 } };
  const blurScene = pass(RAY_BLUR, rayUni), addScene = pass(RAY_ADD, { uRes: uni.uRes, tRays: { value: rayRT.texture } }, ADD);

  const scene = new THREE.Scene(), phone = matchMedia('(max-width: 880px)').matches;
  const ocean = createOcean(renderer, uni, { phone, island: true }), fog = createFog(renderer, uni, tri);
  scene.add(ocean.mesh, ...fog.layers);
  // ---- the island and everything on it
  const isle = new THREE.Group(); scene.add(isle);
  const tex = (name) => new Promise((ok) => new THREE.TextureLoader().load(new URL(`./lighthouse/${name}.webp`, document.baseURI).href, (t) => {
    t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; ok(t);
  }, undefined, () => ok(null)));
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, side: THREE.DoubleSide }), occluders = [], inside = { value: 1 }, one = { value: 1 }, linear = { value: 0 };
  const indoors = [], shownU = { value: 0 }, sweep = { value: new THREE.Vector4(0, -1, 0, 1) }, toRoom = { value: new THREE.Matrix4() };
  async function part(name, haze, light) {
    const [{ geos, lo, size }, map] = await Promise.all([loadPart(name), tex(SMALL.includes(name) ? `${name}-2048` : name)]);
    const mt = raw(PART_VERT, PART_FRAG, { tMap: { value: map }, uSun: uni.uSun, uTime: uni.uTime, uLight: light, uHaze: { value: haze }, uLinear: linear, uShown: haze ? shownU : one, uSweep: haze ? { value: new THREE.Vector4() } : sweep, uToRoom: toRoom }, { side: THREE.DoubleSide });
    for (const g of geos) {
      const m = new THREE.Mesh(g, mt); m.renderOrder = 2; m.scale.set(...size); m.position.set(lo[0] + 5, lo[1], lo[2] + 1);   // (Blender's tower stands at -5, 1)
      m.frustumCulled = false; isle.add(m); occluders.push([m, mt, black]); if (haze === 0) indoors.push(m);
    }
    await renderer.compileAsync?.(scene, cam); if (map) renderer.initTexture(map);
  }

  // ---- the room's air, and dusk outside it
  const airRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false }), airUni = { uRes: half, uCam: uni.uCam, tDepth: { value: occRT.depthTexture }, tN: { value: fog.noise }, uUnproject: { value: new THREE.Matrix4() }, uToRoom: toRoom, uTime: uni.uTime, uSun: { value: 0 }, uLamp: { value: 0 }, uSweep: sweep };
  const airScene = pass(AIR_FRAG(FLOOR, BULB), airUni), airAdd = pass(AIR_ADD, { uRes: uni.uRes, uPx: { value: new THREE.Vector2() }, tAir: { value: airRT.texture } }, ADD), airPx = airAdd.children[0].material.uniforms.uPx.value;
  const veil = (order, depthTest) => { const u = { uRes: uni.uRes, uLight: rayUni.uLight, uAmt: { value: 0 }, uRim: { value: 0 }, uZ: { value: 0 } }, m = new THREE.Mesh(tri, raw(DUSK_VERT, DUSK_FRAG, u, { transparent: true, premultipliedAlpha: true, depthTest, depthWrite: false })); m.frustumCulled = false; m.renderOrder = order; m.visible = false; scene.add(m); return { m, u }; };
  const dusk = veil(3, true), rim = veil(20, false);      // (dusk falls only on what lies farther off than the tower's top)

  // ---- the lantern's light
  const beamGeo = new THREE.BufferGeometry(), bp = [], bi = [], BN = 40;
  for (let i = 0; i <= BN; i++) bp.push(i / BN, -1, 0, i / BN, 1, 0);
  for (let i = 0; i < BN; i++) bi.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); beamGeo.setIndex(bi);
  const power = { value: 0 }, beams = [1, -1].map((s) => {
    const m = new THREE.Mesh(beamGeo, raw(BEAM_VERT, BEAM_FRAG, { uFrom: uni.uLampAt, uDir: { value: new THREE.Vector3(0, 0, s) }, uTime: uni.uTime, uPower: power, tN: { value: fog.noise } }, { ...ADD, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = 4; scene.add(m); return m;
  });
  const quad = new THREE.PlaneGeometry(2, 2);
  const glow = (col, size, order = 5) => { const u = { uAt: { value: new THREE.Vector3() }, uSize: { value: size }, uCol: { value: new THREE.Vector3(...col) }, uAmt: { value: 0 }, uFlare: { value: 0 } }, m = new THREE.Mesh(quad, raw(GLOW_VERT, GLOW_FRAG, u, ADD)); m.frustumCulled = false; m.renderOrder = order; m.visible = false; scene.add(m); return { m, u }; };
  const halo = glow([1.0, 0.9, 0.72], 16), bulb = glow([1.0, 0.62, 0.30], 0.55), window_ = glow([1.0, 0.66, 0.36], 5);
  // ---- the desk: the laptop, its shade, dust in the lamplight
  const desk = laptopSet(), anchor = new THREE.Group(), base = new THREE.Matrix4();
  desk.group.matrixAutoUpdate = false; desk.group.visible = false; scene.add(desk.group);
  anchor.position.set(...DESK); anchor.scale.setScalar(1.12); isle.add(anchor);
  desk.group.traverse((o) => { if (o.isMesh) { o.renderOrder ||= 2; occluders.push([o, o.material, black]); } });
  const seat = () => { desk.group.matrix.copy(anchor.matrixWorld); desk.group.updateMatrixWorld(true); };
  const shadeU = { uAmt: { value: 1 } }, shade = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.5), raw(PART_VERT, SHADE_FRAG, shadeU, { transparent: true, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2; shade.position.set(DESK[0], DESK[1] + 0.0012, DESK[2]); shade.renderOrder = 2.5; shade.visible = false; isle.add(shade);
  const dustG = new THREE.BufferGeometry(), dp = [], ds = []; { let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 170; i++) { dp.push((r() - 0.35) * 0.9, (r() - 0.62) * 0.75, (r() - 0.3) * 0.8); ds.push(0.4 + r(), 0.4 + r(), 0.4 + r(), r()); } }
  dustG.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); dustG.setAttribute('aSeed', new THREE.Float32BufferAttribute(ds, 4));
  const dustU = { uAt: { value: new THREE.Vector3() }, uTime: uni.uTime, uPx: { value: 1000 }, uAmt: { value: 0 } }, dust = new THREE.Points(dustG, raw(DUST_VERT, DUST_FRAG, dustU, ADD)); dust.frustumCulled = false; dust.renderOrder = 6; dust.visible = false; scene.add(dust);
  const lampLight = new THREE.PointLight(srgb(1, 0.76, 0.48), 0.9, 0, 2), sun = new THREE.DirectionalLight(srgb(1.0, 0.95, 0.88), 0.5); scene.add(lampLight, sun, sun.target);
  const spill = pour && createSpill(scene, { urls: pour, F });
  let poured = 0, pourTo = 0, resting = false, ready = false, came = 0;

  // what the laptop reflects and is lit by: the room photographed from the desk, with the haze outside its windows
  const envScene = new THREE.Scene(), envRoom = new THREE.Group(); envScene.add(envRoom);
  const envSky = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24), raw(PART_VERT.replace('out vec3 vP;', 'out vec3 vP; out vec3 vd;').replace('vUv = uv;', 'vUv = uv; vd = position;'), `precision highp float; uniform vec2 uSun; in vec3 vd; out vec4 o;
${SKY}
void main(){ vec3 d = normalize(vd), c = air(d) + vec3(1.0, 0.97, 0.92) * 0.8 * exp(-sunAngle(d) * 9.0); c = d.y > 0.0 ? c : c * 0.4; o = vec4(pow(c, vec3(2.2)), 1.0); }`, { uSun: uni.uSun }, { side: THREE.BackSide, depthWrite: false }));
  envScene.add(envSky);
  const pmrem = new THREE.PMREMGenerator(renderer), at = new THREE.Vector3();
  function buildEnv() {
    if (!ready) return;
    isle.updateMatrixWorld(true); envRoom.clear(); anchor.getWorldPosition(at); at.y += 0.16; envSky.position.copy(at);
    for (const m of indoors) { const c = m.clone(); c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); envRoom.add(c); }
    const l = inside.value; inside.value = 1; linear.value = 1; scene.environment?.dispose(); scene.environment = pmrem.fromScene(envScene, 0.006, 0.02, 200, { position: at }).texture; linear.value = 0; inside.value = l;
    scene.environmentIntensity = 0.95;
  }
  const cam = new THREE.PerspectiveCamera(50, 1, 0.05, 9000);
  tex('shore').then((t) => { if (t) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; uni.tShore.value = t; } });
  // the island comes first; the room follows while you look at it
  const loaded = Promise.all([part('isl', 0.85, one), part('tower', 0.85, one)]).then(() => { came = performance.now(); kick(); return Promise.all([part('room', 0, inside), part('desk', 0, inside), part('slab', 0, inside)]); })
    .then(() => { ready = true; desk.group.visible = shade.visible = true; buildEnv(); }).catch((e) => console.error('lighthouse', e));

  // ---- layout, camera, scroll
  let W = 1, H = 1, hz = 0.6, isleX = 0.66, progress = 0, target = 0, rest = { x: 0, z: AWAY };
  // always drawn at the screen's full sharpness, up to 2x (Neel wants to be asked before any quality is given up for speed)
  const measure = () => { W = canvas.clientWidth || W; H = canvas.clientHeight || H; };
  let drawn = '';
  function size() {
    measure();
    const dpr = Math.min(devicePixelRatio || 1, 2), w = W, h = H, key = `${w} ${h} ${dpr}`;
    if (key === drawn) return;
    drawn = key; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    uni.uRes.value.set(Math.round(w * dpr), Math.round(h * dpr)); dustU.uPx.value = h * dpr;
    const hw = Math.max(1, Math.round(w * dpr / 2)), hh = Math.max(1, Math.round(h * dpr / 2));
    occRT.setSize(hw, hh); rayRT.setSize(hw, hh); airRT.setSize(hw, hh); airPx.set(1 / hw, 1 / hh); half.value.set(hw, hh); fog.size(uni.uRes.value.x, uni.uRes.value.y);
  }
  function project(pp) {
    const asp = W / H, n = cam.near, k = n / F;
    cam.projectionMatrix.makePerspective(-asp * 0.5 * k, asp * 0.5 * k, (1 - pp) * k, -pp * k, n, cam.far);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  // the island stands at screen x isleX, its open window toward the first view
  function restIsle() {
    const asp = W / H, cx = (isleX * asp - asp * 0.5) / F, l = Math.hypot(1, cx);
    rest = { x: -cx * AWAY / l, z: AWAY / l }; isle.position.set(rest.x, 0, rest.z); isle.rotation.y = Math.atan2(-rest.x, -rest.z); isle.updateMatrixWorld(true);
    uni.uBoat.value.set(rest.x, rest.z, 0, 20); uni.uIsle.value.set(Math.cos(isle.rotation.y), Math.sin(isle.rotation.y));
    uni.uLampAt.value.set(0, LAMP, 0).applyMatrix4(isle.matrixWorld);
    halo.u.uAt.value.copy(uni.uLampAt.value); bulb.u.uAt.value.set(...BULB).applyMatrix4(isle.matrixWorld); window_.u.uAt.value.set(0, FLOOR + 1.6, 0).applyMatrix4(isle.matrixWorld);
    dustU.uAt.value.copy(bulb.u.uAt.value); lampLight.position.copy(bulb.u.uAt.value);
  }
  // a smooth line through the way points, each passed at its own moment
  const slope = (i, k) => { const a = WAY[Math.max(0, i - 1)], b = WAY[Math.min(WAY.length - 1, i + 1)]; return i === 0 ? 0 : (b[k] - a[k]) / (b[0] - a[0]); };
  function along(t, out) {
    let i = 0; while (i < WAY.length - 2 && t > WAY[i + 1][0]) i++;
    const a = WAY[i], b = WAY[i + 1], h = b[0] - a[0], u = Math.min(1, Math.max(0, (t - a[0]) / h)), v = u * u, w = v * u;
    const f = (k) => (2 * w - 3 * v + 1) * a[k] + (w - 2 * v + u) * h * slope(i, k) + (3 * v - 2 * w) * b[k] + (w - v) * h * slope(i + 1, k);
    return out.set(f(1), f(2), f(3));
  }
  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), mtx = new THREE.Matrix4();
  const qRest = new THREE.Quaternion(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
  const look = (from, to, out) => out.setFromRotationMatrix(mtx.lookAt(from, to, up));
  qRest.setFromRotationMatrix(mtx.lookAt(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 1), up));
  const screenPos = new THREE.Vector3(), screenN = new THREE.Vector3(), aim = new THREE.Vector3(), tilt = new THREE.Vector3(), end = new THREE.Vector3(), toCam = new THREE.Vector3();
  let dive = 0, framed = false;

  function placeCamera(time) {
    scene.updateMatrixWorld(true); seat();
    desk.screen.getWorldPosition(screenPos); screenN.set(0, 0, 1).transformDirection(desk.screen.matrixWorld);
    const t = progress, asp = W / H, LW = 0.35;
    along(t, cam.position).applyMatrix4(isle.matrixWorld);
    if (t < 0.13) { const k = smooth(0, 0.13, t); cam.position.x = mix(0, cam.position.x, Math.max(k, 0)); }
    // in front of the laptop: it fills the middle of the view, a little below square-on, so the window shows over it
    const dFrame = Math.max((LW / (asp < 1 ? 0.74 : 0.29)) * F / asp, 0.6), k = dive * dive * (3 - 2 * dive);
    tilt.copy(screenN).addScaledVector(up, -0.17 * (1 - k)).normalize();
    end.copy(screenPos).addScaledVector(tilt, Math.exp(mix(Math.log(dFrame), Math.log(Math.min(0.325 / asp, 0.203) * F * 0.97), k)));
    const b = smooth(0.80, 0.985, t); cam.position.lerp(end, b);
    // it looks out to sea, then at the tower's lit room, then at the desk
    v.set(0, FLOOR + 1.45, 0).applyMatrix4(isle.matrixWorld); look(cam.position, v, qA);
    cam.quaternion.copy(qRest).slerp(qA, smooth(0.03, 0.42, t));
    aim.copy(screenPos).addScaledVector(up, 0.045 * (1 - k)); look(cam.position, aim, qB);
    cam.quaternion.slerp(qB, smooth(0.62, 0.86, t));
    const pp = mix(hz, 0.5, smooth(0.05, 0.6, t));
    if (poured > 0) cam.position.y += 0.2 * smooth(0, 0.55, poured);
    cam.position.y = Math.max(cam.position.y, ocean.swell(cam.position.x, cam.position.z, time)[0] + 1.6);
    const near = Math.hypot(cam.position.x - rest.x, cam.position.y - FLOOR - 1.5, cam.position.z - rest.z);   // how far from the room
    cam.near = Math.min(1, Math.max(0.03, near * 0.02 - 0.03)); project(pp); cam.updateMatrixWorld(true);
    if (spill && poured > 0) {
      const rise = 0.2 * smooth(0, 0.55, poured);
      const reach = Math.hypot(cam.position.x - screenPos.x, cam.position.y - rise - screenPos.y, cam.position.z - screenPos.z);
      base.makeTranslation(0, rise, 0).multiply(anchor.matrixWorld); v.copy(screenPos); v.y += rise;
      desk.group.matrix.copy(spill.lift(poured, time, cam, asp, base, v, reach)); desk.group.updateMatrixWorld(true);
      spill.update(poured, time, cam, asp, desk.screen, [0.29, 0.181], reach);
    } else if (spill) spill.mesh.visible = false;
    shadeU.uAmt.value = 1 - smooth(0.0, 0.16, poured);
    const e = cam.matrixWorld.elements;
    uni.uRight.value.set(e[0], e[1], e[2]); uni.uUp.value.set(e[4], e[5], e[6]); uni.uBack.value.set(e[8], e[9], e[10]);
    ocean.uniforms.uFace.value = Math.atan2(-e[8], -e[10]); ocean.uniforms.uHalf.value = Math.min(1.5, Math.atan(asp / 2 / F) + 0.45);
    uni.uCam.value.copy(cam.position); uni.uPP.value = pp; cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    sunOnScreen(pp); uni.uBottom.value = 1 - smooth(0.0, 0.3, t);

    // the light: how it stands now, and whether it looks at us
    const shown = came ? smooth(0, 2600, performance.now() - came) : 0, ang = (time / TURN) * Math.PI * 2 + 0.6, dip = -0.035;
    shownU.value = shown; isle.visible = shown > 0; ocean.island(uni.tShore.value ? shown : 0);
    uni.uLampDir.value.set(Math.sin(ang), Math.cos(ang));
    beams.forEach((m, i) => { const s = i ? -1 : 1; m.material.uniforms.uDir.value.set(s * Math.sin(ang), dip, s * Math.cos(ang)).normalize(); });
    toCam.copy(cam.position).sub(uni.uLampAt.value); const far = toCam.length(); toCam.divideScalar(far);
    const faces = Math.abs(Math.sin(ang) * toCam.x + Math.cos(ang) * toCam.z) / Math.hypot(toCam.x, toCam.z), out = 1 - smooth(0.62, 0.8, t);
    const flash = Math.pow(faces, 900) + 0.35 * Math.pow(faces, 60);
    power.value = 0.85 * shown * mix(0.25, 1, out); uni.uLampOn.value = shown * out; for (const m of beams) m.visible = shown > 0;
    halo.m.visible = shown > 0 && t < 0.8; halo.u.uSize.value = 7 + far * 0.075; halo.u.uAmt.value = shown * out * (0.55 + 3.4 * flash); halo.u.uFlare.value = shown * out * Math.pow(faces, 500) * 0.9;
    const roomLit = ready;
    window_.m.visible = roomLit && t < 0.8; window_.u.uSize.value = 2.6 + near * 0.02; window_.u.uAmt.value = 0.5 * smooth(8, 45, near);
    bulb.m.visible = roomLit && t > 0.5; bulb.u.uAmt.value = 2.2 * smooth(0.5, 0.8, t); dust.visible = roomLit && t > 0.7; dustU.uAmt.value = 0.5 * smooth(0.7, 0.95, t);
    // the room: the day outside sinks to dusk as you come in, the shafts stand in its air, and the light overhead washes through
    const inn = roomLit ? smooth(0.62, 0.80, t) : 0; toRoom.value.copy(isle.matrixWorld).invert();
    inside.value = mix(0.8, 1, inn);
    dusk.u.uAmt.value = 0.46 * inn; dusk.m.visible = inn > 0; { const P = cam.projectionMatrix.elements, D = near + 9; dusk.u.uZ.value = P[14] / D - P[10]; } rim.u.uRim.value = 0.6 * inn * (1 - smooth(0.4, 0.95, poured)); rim.m.visible = inn > 0;
    airUni.uSun.value = inn; airUni.uLamp.value = inn * (1 - smooth(0.05, 0.5, poured)); airUni.uUnproject.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    const la = ang - isle.rotation.y, sx = Math.sin(la), sz = Math.cos(la), side = sz < 0 ? 1 : -1; sweep.value.set(sx * side, sz * side, inn * smooth(0.15, 0.75, Math.abs(sz)), 1);      // (of the two beams, the one out over the back window)

    const f = new THREE.Vector3(-e[8], -e[9], -e[10]), pitch = Math.asin(Math.max(-1, Math.min(1, -f.y))), yaw = Math.atan2(-f.x, f.z);
    onView?.({ dy: -Math.tan(pitch) * F * H - (pp - hz) * H, dx: -Math.tan(yaw) * F * H, dark: t > 0.71 });      // (dark: the room is behind the header)
    const isFramed = ready && t > 0.985 && dive === 0 && poured < 0.02;
    if (isFramed !== framed) { framed = isFramed; onFramed?.(framed); }
    return near;
  }

  const sunD = new THREE.Vector3();
  function aimSun() {
    const [az, el] = [uni.uSun.value.x, uni.uSun.value.y];
    sunD.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    sun.position.copy(sunD).multiplyScalar(100).add(isle.position); sun.position.y += 30; sun.target.position.copy(isle.position).setY(30);
    buildEnv(); spill?.sun(v.copy(sunD).setY(0.35).normalize());
  }
  const sv = new THREE.Vector3();
  function sunOnScreen(pp) {
    sv.copy(sunD).transformDirection(cam.matrixWorldInverse); const z = -sv.z, asp = W / H;
    if (z <= 0.02) { rayUni.uAmt.value = 0; return; }
    rayUni.uLight.value.set((sv.x / z * F + asp * 0.5) / asp, sv.y / z * F + pp);
    rayUni.uAmt.value = 0.16 * smooth(0.02, 0.4, z);
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, t0 = performance.now(), visible = true;
  function frame(now) {
    raf = 0;
    if (!canvas.clientWidth || resting) return;
    size();
    const time = window.__T ?? (reduce ? 4 : (now - t0) / 1000);
    // one after the other, however fast the scroll: the pour waits for the camera to arrive, and pours back in before it leaves
    const goal = poured > 0.01 ? 1 : ready ? target : Math.min(target, 0.53);      // until the room has loaded, wait outside it
    progress += (goal - progress) * (reduce || SNAP ? 1 : 0.09);
    if (Math.abs(goal - progress) < 2e-4) progress = goal;
    const pourGoal = progress > 0.985 && ready ? pourTo : 0;
    poured += (pourGoal - poured) * (reduce || SNAP ? 1 : 0.2);
    if (Math.abs(pourGoal - poured) < 5e-4) poured = pourGoal;
    uni.uTime.value = time;
    const near = placeCamera(time);
    ocean.update(time); fog.update(Math.max(near - 12, 0.1));
    renderer.clear(); renderer.render(scene, cam);
    const air = airUni.uSun.value > 0;
    if (rayUni.uAmt.value > 0 || air) {
      const hide = [ocean.mesh, ...fog.layers, ...beams, halo.m, bulb.m, window_.m, dusk.m, rim.m, dust, shade, spill?.mesh].filter((m) => m?.visible);
      renderer.setRenderTarget(occRT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(srcScene, flat);
      for (const m of hide) m.visible = false;
      for (const o of occluders) o[0].material = o[2];
      renderer.render(scene, cam);
      for (const m of hide) m.visible = true;
      for (const o of occluders) o[0].material = o[1];
      renderer.setRenderTarget(rayRT); renderer.render(blurScene, flat);
      if (air) { renderer.setRenderTarget(airRT); renderer.render(airScene, flat); }
      renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0); renderer.render(addScene, flat); if (air) renderer.render(airAdd, flat);
    }
    const moving = Math.abs(goal - progress) > 1e-4 || poured !== pourTo || (came && now - came < 3000);
    if (visible && !document.hidden && (!reduce || moving) && !window.__STOP) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick); addEventListener('resize', kick);
  canvas.addEventListener('webglcontextrestored', () => { drawn = ''; buildEnv(); kick(); });
  loaded.then(kick);
  document.fonts?.ready.then(() => { desk.redraw(); kick(); });
  kick();
  return {
    loaded,
    // horizon (0..1 from the bottom), the island's place across the screen (0..1), the sun's azimuth and elevation (rad)
    place(h, x, sn) { hz = h; isleX = x; uni.uSun.value.set(...sn); measure(); restIsle(); aimSun(); kick(); },
    scroll(p) { target = Math.min(1, Math.max(0, p)); kick(); },
    pour(p) { pourTo = Math.min(1, Math.max(0, p)); kick(); },
    rest(on) { if (on !== resting) { resting = on; if (!on) kick(); } },
    back() { dive = 0; kick(); },
  };
}
