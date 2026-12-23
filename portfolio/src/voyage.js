// The hero voyage (three.js): one camera low over a big, dark, hazy sea, driven by the scroll.
// - The water is real moving swell (ocean.js). It reflects the haze (sky.js) and fades into it. The haze itself and the
//   planet are drawn behind (stars.js, chart.js) and shifted by main.js when the camera turns, so they keep their place.
// - Banks of fog drift over the water, behind the boat and in front of it (fog.js).
// - A small fishing boat floats far out under the sun, riding the swell. A laptop (laptop.js) sits on top of its funnel, its
//   back to the sun. The boat is lit by the haze (image-based light) and the pale sun behind it.
// - Light shafts: the glow round the sun, with the boat cut out, is smeared toward the sun (screen-space light scattering),
//   so the funnel, mast and rigging cut faint beams through the haze.
// - Scrolling flies the camera out to the boat, against the light, and up to the laptop, whose screen asks "Ready?". Its "Yeah"
//   button (a real button laid over it by main.js) makes the camera fall into the screen while warp.js jumps to the work.
// - With `pour` (the pictures' addresses; table.html), the laptop instead lifts off the boat and the pieces pour out (spill.js).
// Boat model: "Stylized fishing boat" by trivial.cat (https://sketchfab.com/3d-models/stylized-fishing-boat-eb459efb50d643a2b5112806e5530bef),
// CC-BY 4.0; its water was removed and it was compressed for the web (portfolio/public/models/fishing-boat.json: the GLB, base64-encoded).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { laptopSet } from './laptop.js';
import { SKY } from './sky.js';
import { createOcean } from './ocean.js';
import { createFog } from './fog.js';
import { createSpill } from './spill.js';

const F = 1.1;            // focal length, in screen heights (the same as the old hero)
const EYE = 4.0;          // the camera's height at rest (m)
const BOAT_D = 120;       // how far out the boat floats at rest (m)
const SNAP = /[?&]snap\b/.test(location.search); // test hook: follow the scroll without easing
const S = 4.5;            // model units to metres: the boat is about 9 m long
const WATERLINE = -0.66;  // the model's waterline (model units)
const HEADING = Math.PI / 2 - 0.2; // the boat lies nearly side-on, its open deck (and the desk) toward us

const VERT = `in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const srgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// ---- volumetric light: the bright sky round the sun, with the boat cut out of it, smeared toward the
// sun (screen-space light scattering, after GPU Gems 3, ch. 13), so the mast, the rigging and the laptop cast shafts
const RAY_SRC = `precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uPP; uniform vec3 uRight, uUp, uBack; uniform vec2 uSun;
const float F = 1.1;
${SKY}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; float asp = uRes.x / uRes.y;
  vec3 cd = vec3((uv.x * asp - asp * 0.5) / F, (uv.y - uPP) / F, 1.0);
  vec3 rd = normalize(uRight * cd.x + uUp * cd.y - uBack * cd.z);
  float a = sunAngle(rd);
  float src = 0.9 * exp(-a * 26.0) + 0.16 * exp(-a * 6.0);
  src *= smoothstep(-0.004, 0.012, rd.y);                                        // the sea hides the lower glow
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
  r = r / (1.0 + r * 0.8) * vec3(0.93, 0.98, 1.0);           // a soft ceiling, so the glow never burns out the sky
  o = vec4(r, clamp(max(r.r, max(r.g, r.b)), 0.0, 1.0));
}`;

export async function createVoyage(canvas, { onView, onFramed, pour = null } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true }); } catch { return null; }
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const uni = {
    uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uPP: { value: 0.6 },
    uCam: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uBack: { value: new THREE.Vector3() },
    uBoat: { value: new THREE.Vector4(0, BOAT_D, 0, 9) }, uBottom: { value: 1 }, uSun: { value: new THREE.Vector2(-0.3, 0.15) },
  };
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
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
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    // light only adds: the canvas's alpha stays as it was, so the sky behind gets the same light as the sea (premultiplied)
  });
  // each part of the boat, with a black stand-in that keeps its cut-out texture (nets, rigging) for the shafts pass
  const occluders = [];
  const shadowOf = (mt) => new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, map: mt.map || null, alphaTest: mt.map ? 0.5 : 0, side: mt.side });

  // the world: the low sun behind the boat, the hazy sky all round (image-based light), haze toward the horizon
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(srgb(0.47, 0.61, 0.69), 0.0040);
  scene.add(new THREE.HemisphereLight(srgb(0.7, 0.84, 0.92), srgb(0.06, 0.09, 0.13), 0.4));
  const sun = new THREE.DirectionalLight(srgb(1.0, 0.95, 0.88), 1.3); scene.add(sun, sun.target);
  const phone = matchMedia('(max-width: 880px)').matches;
  const ocean = createOcean(renderer, uni, { phone }), fog = createFog(renderer, uni, tri);
  scene.add(ocean.mesh, ...fog.layers);
  // what the boat reflects and is lit by: the same haze all round, with dark sea below the horizon
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uSun: uni.uSun },
    vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec2 uSun; varying vec3 vd;
${SKY}
void main(){
  vec3 c = air(vd) + vec3(1.0, 0.97, 0.92) * 0.8 * exp(-sunAngle(vd) * 9.0);
  c = vd.y > 0.0 ? c : mix(c * 0.45, vec3(0.08, 0.12, 0.17), 1.0 - smoothstep(-0.25, 0.0, vd.y));
  gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
}`,
  })));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const buildEnv = () => { scene.environment?.dispose(); scene.environment = pmrem.fromScene(envScene, 0.015).texture; };
  buildEnv();
  // the boat
  const boat = new THREE.Group(); scene.add(boat);
  // the laptop lives in the scene and copies its place on the funnel (anchor) every frame, so the spill can lift it off
  const desk = laptopSet(), anchor = new THREE.Group(), base = new THREE.Matrix4();
  desk.group.matrixAutoUpdate = false; desk.group.visible = false; scene.add(desk.group);
  const seat = () => { desk.group.matrix.copy(anchor.matrixWorld); desk.group.updateMatrixWorld(true); };
  const spill = pour && createSpill(scene, { urls: pour, F });
  let poured = 0, pourTo = 0, resting = false;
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
      mt.transparent = false; mt.alphaTest = 0.5; mt.depthWrite = true; mt.envMapIntensity = 0.62;
    });
    const inner = new THREE.Group(); inner.scale.setScalar(S); inner.position.y = -WATERLINE * S; inner.add(model);
    // the laptop on top of the funnel (a flat octagon 0.64 m across at model y 0.807); aimSun() turns it
    anchor.scale.setScalar(1.2 / S); anchor.position.set(0.4265, 0.807, -0.164);
    model.add(anchor); desk.group.visible = true;
    for (const part of [model, desk.group]) part.traverse((o) => { if (o.isMesh) o.renderOrder ||= 2; if (o.isMesh) occluders.push([o, o.material, shadowOf(o.material)]); });
    boat.add(inner);
    faceAway();
  }).catch((e) => console.error('boat', e));

  // ---- layout, camera, scroll
  const cam = new THREE.PerspectiveCamera(50, 1, 0.05, 9000);
  let W = 1, H = 1, hz = 0.6, boatX = 0.7, progress = 0, target = 0, rest = { x: 0, z: BOAT_D };
  // always drawn at the screen's full sharpness, up to 2x (Neel wants to be asked before any quality is given up for speed)
  const measure = () => { W = canvas.clientWidth || W; H = canvas.clientHeight || H; };
  let drawn = '';
  // only ever called right before drawing: changing a canvas's size empties it
  function size() {
    measure();
    const dpr = Math.min(devicePixelRatio || 1, 2), w = W, h = H, key = `${w} ${h} ${dpr}`;
    if (key === drawn) return;
    drawn = key; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    uni.uRes.value.set(Math.round(w * dpr), Math.round(h * dpr));
    const hw = Math.max(1, Math.round(w * dpr / 2)), hh = Math.max(1, Math.round(h * dpr / 2));
    occRT.setSize(hw, hh); rayRT.setSize(hw, hh); half.value.set(hw, hh);
    fog.size(uni.uRes.value.x, uni.uRes.value.y);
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
  const screenPos = new THREE.Vector3(), screenN = new THREE.Vector3(), p1 = new THREE.Vector3(), aim = new THREE.Vector3(), tilt = new THREE.Vector3();
  let dive = 0, framed = false;

  function placeCamera(time) {
    // the boat rides the swell, heavily
    const bx = rest.x, bz = rest.z, [h, sx, sz] = ocean.swell(bx, bz, time);
    boat.position.set(bx, h * 0.4 - 0.35, bz);
    const roll = 0.35 * (1 - 0.8 * smooth(0.45, 0.9, progress));   // it steadies as the laptop comes close, so the screen stays level
    boat.rotation.set(roll * (0.06 * Math.sin(time * 0.9 + 1.0) + sz), HEADING, roll * (0.06 * Math.sin(time * 0.7) - sx));
    ocean.uniforms.uLean.value.set(h * 0.4, sx * roll, sz * roll);
    uni.uBoat.value.set(bx, bz, HEADING, 9);
    scene.updateMatrixWorld(true); seat();
    desk.screen.getWorldPosition(screenPos);
    screenN.set(0, 0, 1).transformDirection(desk.screen.matrixWorld);

    const t = progress;
    const a = smooth(0.0, 0.5, t), b = smooth(0.45, 0.9, t);
    // stage 1: fly out over the water toward the boat, turning a little to face the desk
    const startDist = 22;
    p1.set(screenPos.x + screenN.x * startDist, 3.2, screenPos.z + screenN.z * startDist);
    cam.position.set(mix(0, p1.x, a), mix(EYE, p1.y, a), mix(0, p1.z, a));
    aim.copy(screenPos); aim.y = cam.position.y;
    look(cam.position, aim, qA);
    cam.quaternion.copy(qRest).slerp(qA, a);
    let pp = hz;
    if (b > 0) {
      // stage 2: come in over the laptop until it fills the middle of the view, its "Ready?" screen readable;
      // after "Yeah" (dive), fall on until the screen is the whole view
      const asp = W / H, LW = 0.374;                       // the laptop's width in the world (m)
      const dFrame = Math.max((LW / (asp < 1 ? 0.9 : 0.44)) * F / asp, 0.42 * F / 0.8);
      const k = dive * dive * (3 - 2 * dive);
      const dEnd = Math.exp(mix(Math.log(dFrame), Math.log(Math.min(0.348 / asp, 0.217) * F * 0.97), k));
      const d = Math.exp(mix(Math.log(startDist), Math.log(dEnd), b));
      v.copy(p1).sub(screenPos).normalize();
      tilt.copy(screenN).addScaledVector(up, -0.12 * (1 - k)).normalize();  // a little lower than square-on, so the sun shows over the lid
      const dirN = v.clone().lerp(tilt, smooth(0.0, 0.7, b)).normalize();
      cam.position.copy(screenPos).addScaledVector(dirN, d);
      if (b < 1) cam.position.y = Math.max(cam.position.y, 0.4);
      aim.copy(screenPos).addScaledVector(up, -0.06 * (1 - k));
      look(cam.position, aim, qB);
      cam.quaternion.copy(qA).slerp(qB, smooth(0.0, 0.5, b));
      pp = mix(hz, 0.5, smooth(0.0, 0.6, b));
    }
    if (poured > 0) cam.position.y += 1.5 * smooth(0, 0.55, poured);      // up with the laptop, away from the boat
    // never under a passing crest
    cam.position.y = Math.max(cam.position.y, ocean.swell(cam.position.x, cam.position.z, time)[0] + 1.6);
    project(pp);
    cam.updateMatrixWorld(true);
    if (spill && poured > 0) {
      const asp = W / H, up = 1.5 * smooth(0, 0.55, poured);
      const reach = Math.hypot(cam.position.x - screenPos.x, cam.position.y - up - screenPos.y, cam.position.z - screenPos.z);
      base.makeTranslation(0, up, 0).multiply(anchor.matrixWorld); v.copy(screenPos); v.y += up;
      desk.group.matrix.copy(spill.lift(poured, time, cam, asp, base, v, reach)); desk.group.updateMatrixWorld(true);
      spill.update(poured, time, cam, asp, desk.screen, [0.29, 0.181], reach);
    } else if (spill) spill.mesh.visible = false;
    const e = cam.matrixWorld.elements;
    uni.uRight.value.set(e[0], e[1], e[2]); uni.uUp.value.set(e[4], e[5], e[6]); uni.uBack.value.set(e[8], e[9], e[10]);
    ocean.uniforms.uFace.value = Math.atan2(-e[8], -e[10]); ocean.uniforms.uHalf.value = Math.min(1.5, Math.atan(W / H / 2 / F) + 0.45);
    uni.uCam.value.copy(cam.position); uni.uPP.value = pp;
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    sunOnScreen(pp);
    uni.uBottom.value = 1 - smooth(0.0, 0.3, t);
    // tell the page where the horizon and the sky moved to (in px), so the stars and the planet follow
    const f = new THREE.Vector3(-e[8], -e[9], -e[10]);
    const pitch = Math.asin(Math.max(-1, Math.min(1, -f.y)));
    const yaw = Math.atan2(-f.x, f.z);
    onView?.({ dy: -Math.tan(pitch) * F * H - (pp - hz) * H, dx: -Math.tan(yaw) * F * H, progress: t });
    // the laptop is framed and its screen asks "Ready?": the page shows its HUD answer
    const isFramed = !!model && b > 0.97 && dive === 0 && poured < 0.02;
    if (isFramed !== framed) { framed = isFramed; onFramed?.(framed); }
  }

  // the light comes from the sun in the photograph (a little higher, so the deck still catches it)
  const sunD = new THREE.Vector3();
  function aimSun() {
    const [az, el] = [uni.uSun.value.x, uni.uSun.value.y];
    sunD.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const d = new THREE.Vector3(sunD.x, Math.max(sunD.y, 0.12), sunD.z).normalize();
    sun.position.copy(d).multiplyScalar(100).add(new THREE.Vector3(rest.x, 0, rest.z)); sun.target.position.set(rest.x, 0, rest.z);
    buildEnv();
    faceAway(); spill?.sun(d);
  }
  // the laptop turns its back to the sun, so the camera flies in against the light and the boat cuts shafts from it
  const nW = new THREE.Vector3();
  function faceAway() {
    if (!model) return;
    boat.rotation.set(0, HEADING, 0); scene.updateMatrixWorld(true);
    nW.set(0, 0, 1).transformDirection(anchor.matrixWorld);
    const want = Math.atan2(-sunD.x, -sunD.z), have = Math.atan2(nW.x, nW.z);
    anchor.rotation.y += Math.atan2(Math.sin(want - have), Math.cos(want - have));
  }
  // where the sun is on screen now (0..1, y up), and how much it faces us
  const sv = new THREE.Vector3();
  function sunOnScreen(pp) {
    sv.copy(sunD).transformDirection(cam.matrixWorldInverse);
    const z = -sv.z, asp = W / H;
    if (z <= 0.02) { rayUni.uAmt.value = 0; return; }
    rayUni.uLight.value.set((sv.x / z * F + asp * 0.5) / asp, sv.y / z * F + pp);
    rayUni.uAmt.value = 0.16 * smooth(0.02, 0.4, z);
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, t0 = performance.now(), visible = true;
  function frame(now) {
    raf = 0;
    if (!canvas.clientWidth || resting) return;                        // hidden (we're in the work); the observer restarts it
    size();
    const time = reduce ? 4 : (now - t0) / 1000;
    // one after the other, however fast the scroll: the pour waits for the camera to arrive, and pours back in before it leaves
    const goal = poured > 0.01 ? 1 : target;
    progress += (goal - progress) * (reduce || SNAP ? 1 : 0.12);
    const pourGoal = progress > 0.985 ? pourTo : 0;
    poured += (pourGoal - poured) * (reduce || SNAP ? 1 : 0.2);
    if (Math.abs(pourGoal - poured) < 5e-4) poured = pourGoal;
    uni.uTime.value = time;
    placeCamera(time);
    ocean.update(time);
    fog.update(Math.hypot(cam.position.x - boat.position.x, cam.position.z - boat.position.z));
    renderer.clear();
    renderer.render(scene, cam);
    if (rayUni.uAmt.value > 0) {
      // shafts: the bright sky with the boat in black, smeared toward the sun, added on top
      renderer.setRenderTarget(occRT); renderer.setClearColor(0x000000, 1); renderer.clear();
      renderer.render(srcScene, flat);
      const air = spill?.mesh.visible;
      for (const m of [ocean.mesh, ...fog.layers]) m.visible = false;
      if (air) spill.mesh.visible = false;
      for (const o of occluders) o[0].material = o[2];
      renderer.render(scene, cam);
      for (const m of [ocean.mesh, ...fog.layers]) m.visible = true;
      if (air) spill.mesh.visible = true;
      for (const o of occluders) o[0].material = o[1];
      renderer.setRenderTarget(rayRT); renderer.render(blurScene, flat);
      renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0);
      renderer.render(addScene, flat);
    }
    const moving = Math.abs(target - progress) > 1e-4 || poured !== pourTo;
    if (visible && !document.hidden && (!reduce || moving)) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', kick);
  // phones drop a page's graphics when it sits in the background: three.js brings most of it back, the boat's light is ours
  canvas.addEventListener('webglcontextrestored', () => { drawn = ''; buildEnv(); kick(); });
  loaded.then(kick);
  document.fonts?.ready.then(() => { desk.redraw(); kick(); });
  kick();
  return {
    loaded,
    // horizon (0..1 from the bottom), the boat's place across the screen (0..1), the sun's azimuth and elevation (rad)
    place(h, bxs, sn) { hz = h; boatX = bxs; uni.uSun.value.set(...sn); measure(); restBoat(); aimSun(); kick(); },
    // scroll progress through the voyage, 0..1
    scroll(p) { target = Math.min(1, Math.max(0, p)); kick(); },
    // the spill, 0..1; and rest(true) while something else covers the sea
    pour(p) { pourTo = Math.min(1, Math.max(0, p)); kick(); },
    rest(on) { if (on !== resting) { resting = on; if (!on) kick(); } },
    // "Yeah": fall into the screen (resolves when there); back() returns to the framed view
    dive(ms = 900) {
      return new Promise((done) => {
        const t1 = performance.now();
        const step = (now) => { dive = Math.min(1, (now - t1) / ms); kick(); if (dive < 1) requestAnimationFrame(step); else done(); };
        requestAnimationFrame(step);
      });
    },
    back() { dive = 0; kick(); },
  };
}
