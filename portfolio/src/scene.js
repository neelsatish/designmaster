import * as THREE from 'three';
import { makeBlackHole } from './blackhole.js';

// ---------- helpers ----------
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const gauss = (r) => {
  let u = 0, v = 0;
  while (!u) u = r();
  while (!v) v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

const galaxyVert = /* glsl */ `
attribute float aR; attribute float aAng; attribute float aY; attribute vec3 aColor; attribute float aSize;
uniform float uTime; uniform float uPx; uniform float uBoost; uniform float uSpin; uniform float uMax;
varying vec3 vColor; varying float vAlpha;
void main(){
  float ang = aAng + uTime * uSpin / (0.6 + aR);
  vec3 p = vec3(cos(ang) * aR, aY, sin(ang) * aR);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float s = aSize * uPx / max(-mv.z, 0.001);
  gl_PointSize = clamp(s * (1.0 + uBoost * 0.35), 1.0, uMax);
  vColor = aColor * (0.85 + uBoost * 0.45);
  vAlpha = smoothstep(0.08, 0.9, -mv.z) * clamp(s, 0.25, 1.0);
}`;
const galaxyFrag = /* glsl */ `
varying vec3 vColor; varying float vAlpha; uniform float uFade;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vColor, a * a * vAlpha * uFade);
}`;

const starVert = /* glsl */ `
attribute float aSize; attribute float aPhase;
uniform float uTime; uniform float uPx;
varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPx;
  vA = 0.55 + 0.45 * sin(uTime * 0.8 + aPhase);
}`;
const starFrag = /* glsl */ `
varying float vA; uniform float uFade;
void main(){
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(vec3(0.86, 0.9, 1.0), smoothstep(0.5, 0.1, d) * vA * uFade);
}`;

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.18, 'rgba(255,255,255,.45)');
  grd.addColorStop(0.5, 'rgba(255,255,255,.08)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const R = 3; // galaxy radius in local units

function makeGalaxy(def, count, glowTex) {
  const r = rng(def.seed * 7919);
  const aR = new Float32Array(count), aAng = new Float32Array(count), aY = new Float32Array(count);
  const aSize = new Float32Array(count), aColor = new Float32Array(count * 3);
  const hue = new THREE.Color(def.hue), core = new THREE.Color(def.core), dust = new THREE.Color('#7f8bb0');
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const bulge = r() < 0.2;
    let rad, ang, y;
    if (bulge) {
      rad = Math.abs(gauss(r)) * 0.38;
      ang = r() * Math.PI * 2;
      y = gauss(r) * 0.16 * (1 - rad / 1.2);
      c.copy(core).multiplyScalar(0.7 + r() * 0.5);
      aSize[i] = 0.05 + r() * 0.05;
    } else {
      const t = r();
      rad = 0.25 + Math.pow(t, 1.35) * R;
      const arm = Math.floor(r() * def.arms);
      const spread = gauss(r) * 0.28 * (1.25 - rad / R);
      ang = (arm / def.arms) * Math.PI * 2 + rad * def.curl + spread;
      rad += gauss(r) * 0.1;
      y = gauss(r) * 0.07 * (1.1 - rad / R);
      const k = Math.min(1, rad / R);
      c.copy(core).lerp(hue, Math.min(1, k * 1.6));
      if (r() < 0.12) c.lerp(dust, 0.6); // faint inter-arm dust
      c.multiplyScalar(0.35 + r() * 0.65);
      aSize[i] = 0.02 + r() * 0.045 + (r() < 0.02 ? 0.06 : 0);
    }
    aR[i] = Math.max(0.01, rad);
    aAng[i] = ang;
    aY[i] = y;
    aColor.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('aR', new THREE.BufferAttribute(aR, 1));
  geo.setAttribute('aAng', new THREE.BufferAttribute(aAng, 1));
  geo.setAttribute('aY', new THREE.BufferAttribute(aY, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(aColor, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * 1.3);

  const mat = new THREE.ShaderMaterial({
    vertexShader: galaxyVert,
    fragmentShader: galaxyFrag,
    uniforms: {
      uTime: { value: 0 }, uPx: { value: 400 }, uBoost: { value: 0 }, uSpin: { value: 0.05 },
      uMax: { value: 8 }, uFade: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, color: core, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 })
  );
  glow.scale.setScalar(2.2);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, color: hue, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.14 })
  );
  halo.scale.setScalar(R * 3.2);

  const disc = new THREE.Group(); // tilted disc
  disc.add(points);
  const group = new THREE.Group();
  group.add(disc, halo, glow);
  const tilt = 0.95 + (def.seed % 5) * 0.09;
  disc.rotation.set(tilt, 0, ((def.seed % 7) - 3) * 0.16);
  return { group, disc, points, mat, glow, halo, def, boost: 0 };
}

function makeStars(count, spread) {
  const pos = new Float32Array(count * 3), size = new Float32Array(count), phase = new Float32Array(count);
  const r = rng(99);
  for (let i = 0; i < count; i++) {
    const v = new THREE.Vector3(gauss(r), gauss(r), gauss(r)).normalize().multiplyScalar(spread * (0.6 + r() * 0.4));
    pos.set([v.x, v.y, v.z], i * 3);
    size[i] = 0.6 + Math.pow(r(), 6) * 2.4;
    phase[i] = r() * 6.28;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: starVert, fragmentShader: starFrag,
    uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uFade: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

// Hyperspace streaks live in camera space and are rewritten each frame (cheap: a few hundred lines).
function makeWarp(count) {
  const r = rng(7);
  const lines = [];
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, rad = 0.6 + Math.pow(r(), 0.7) * 9;
    lines.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad, z: -2 - r() * 140 });
  }
  const pos = new Float32Array(count * 6), col = new Float32Array(count * 6);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const seg = new THREE.LineSegments(geo, mat);
  seg.frustumCulled = false;
  return { seg, lines, pos, col, mat, color: new THREE.Color('#ffffff') };
}

export function createScene(canvas, defs) {
  const mobile = Math.min(innerWidth, innerHeight) < 700;
  // No WebGL (old GPU, blocked, sandbox): everything still runs, the page just draws the sky in CSS.
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
    renderer.setClearColor('#03040a');
  } catch (e) {
    document.documentElement.classList.add('no-webgl');
  }
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75);
  renderer?.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  scene.fog = null;
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 600);
  camera.position.set(0, 0, 12);
  scene.add(camera);

  const glowTex = glowTexture();
  const galaxies = defs.map((d) => makeGalaxy(d, mobile ? 5000 : 10000, glowTex));
  galaxies.forEach((g) => scene.add(g.group));

  const stars = makeStars(mobile ? 1600 : 3200, 260);
  const nearStars = makeStars(mobile ? 300 : 600, 60);
  scene.add(stars, nearStars);

  stars.renderOrder = nearStars.renderOrder = -2;
  // the black hole sits behind the galaxies, at the middle of the sky
  const hole = makeBlackHole();
  scene.add(hole.plane);
  let holeFade = 1;

  const warp = makeWarp(mobile ? 260 : 520);
  camera.add(warp.seg);

  const state = {
    look: new THREE.Vector3(0, 0, 0), // where the camera looks
    yaw: 0, // extra yaw (deck parallax)
    mouse: new THREE.Vector2(), // -1..1
    mouseS: new THREE.Vector2(),
    warp: 0,
    dir: 1, // 1 = flying in, -1 = pulling out
    time: 0,
    hover: -1,
    focus: -1, // galaxy the camera is inside (-1 = sky)
    running: true,
  };

  // Layout: each galaxy sits at a screen position (NDC) at a depth, so the sky composes on any aspect.
  // Neel's layout (image 2 of his references): the hole in the upper middle, framed by lit clouds, a horizon and
  // a sea of cloud below. The galaxies sit in the open sky round it, clear of the intro text (bottom left).
  const layouts = {
    wide: [[-0.64, 0.62, 15], [0.8, 0.66, 21], [-0.56, -0.08, 13], [0.74, -0.12, 17]],
    tall: [[-0.56, 0.8, 16], [0.56, 0.8, 20], [-0.52, 0.04, 15], [0.52, 0.0, 18]],
  };
  // the hole: centre (NDC), depth, horizon radius as a share of the view's half-height (wide) / half-width (tall)
  const holeAt = { wide: [0.16, 0.3, 26, 0.36], tall: [0, 0.42, 26, 0.4] };
  const home = galaxies.map(() => new THREE.Vector3());
  function layout() {
    const w = innerWidth, h = innerHeight;
    renderer?.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const L = w / h > 1.05 ? layouts.wide : layouts.tall;
    const t = Math.tan(THREE.MathUtils.degToRad(50) / 2);
    galaxies.forEach((g, i) => {
      const [x, y, d] = L[i];
      const hh = d * t, hw = hh * camera.aspect;
      home[i].set(x * hw, y * hh, 12 - d);
      g.group.position.copy(home[i]);
      // keep each galaxy about the same on-screen size whatever the aspect
      const target = (w / h > 1.05 ? 0.17 : 0.22) * Math.min(hh, hw * 1.1);
      g.group.scale.setScalar(target / R);
    });
    {
      const wide = w / h > 1.05;
      const [x, y, d, k] = holeAt[wide ? 'wide' : 'tall'];
      const hh = d * t, hw = hh * camera.aspect;
      const rh = k * (wide ? hh : hw); // horizon radius, world units
      const c = new THREE.Vector3(x * hw, y * hh, 12 - d);
      // cover the view at that depth, with a margin for the mouse parallax
      const m = 0.12;
      const rect = [(-hw * (1 + m) - c.x) / rh, (hw * (1 + m) - c.x) / rh, (-hh * (1 + m) - c.y) / rh, (hh * (1 + m) - c.y) / rh];
      hole.set(c, rh, rect, (rh / hh) * (h / 2), dpr, [x, y, rh / hw, rh / hh]);
    }
    const px = (h * dpr) / (2 * t);
    galaxies.forEach((g) => { g.mat.uniforms.uPx.value = px; g.mat.uniforms.uMax.value = 7 * dpr; });
    stars.material.uniforms.uPx.value = dpr;
    nearStars.material.uniforms.uPx.value = dpr * 1.3;
  }
  layout();

  // Screen-space info for the HTML buttons that sit on top of each galaxy.
  const v = new THREE.Vector3();
  function screenInfo() {
    return galaxies.map((g) => {
      v.copy(g.group.position).project(camera);
      const x = (v.x * 0.5 + 0.5) * innerWidth, y = (-v.y * 0.5 + 0.5) * innerHeight;
      const dist = camera.position.distanceTo(g.group.position);
      const rad = ((R * g.group.scale.x) / (dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2))) * (innerHeight / 2);
      return { x, y, r: rad, visible: v.z < 1 };
    });
  }

  // Interior: a spot inside the galaxy's disc, looking across the bulge.
  function interior(i) {
    const g = galaxies[i];
    g.group.updateMatrixWorld(true);
    const s = g.group.scale.x;
    const eye = new THREE.Vector3(0, 0.05, R * 0.78).applyEuler(g.disc.rotation).multiplyScalar(s).add(g.group.position);
    const look = new THREE.Vector3(0, -0.35, 0).applyEuler(g.disc.rotation).multiplyScalar(s).add(g.group.position);
    return { eye, look };
  }

  let last = performance.now();
  const fwd = new THREE.Vector3();
  function frame() {
    if (!state.running) return;
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    state.time += dt;
    state.mouseS.lerp(state.mouse, 1 - Math.pow(0.001, dt));

    galaxies.forEach((g, i) => {
      const target = state.hover === i ? 1 : 0;
      g.boost += (target - g.boost) * (1 - Math.pow(0.002, dt));
      g.mat.uniforms.uTime.value = state.time;
      g.mat.uniforms.uBoost.value = g.boost;
      g.mat.uniforms.uSpin.value = 0.06 + g.boost * 0.05;
      g.glow.material.opacity = 0.75 + g.boost * 0.25;
      g.halo.material.opacity = 0.12 + g.boost * 0.1;
      // inside a galaxy, the others fade away
      const fade = state.focus < 0 || state.focus === i ? 1 : 0;
      g.mat.uniforms.uFade.value += (fade - g.mat.uniforms.uFade.value) * (1 - Math.pow(0.02, dt));
      const inside = state.focus === i;
      g.glow.visible = !inside || state.warp > 0.05;
      g.halo.visible = !inside;
    });
    // the hole fades (in dithered steps) when the camera is inside a galaxy, and stops drawing
    holeFade += ((state.focus < 0 ? 1 : 0) - holeFade) * (1 - Math.pow(0.02, dt));
    hole.showMat.uniforms.uFade.value = holeFade;
    hole.plane.visible = holeFade > 0.02;
    if (hole.plane.visible && renderer) hole.draw(renderer, state.time);
    stars.material.uniforms.uTime.value = state.time;
    nearStars.material.uniforms.uTime.value = state.time;

    camera.lookAt(state.look);
    camera.rotateY(state.yaw - state.mouseS.x * 0.035);
    camera.rotateX(state.mouseS.y * 0.025);

    // warp streaks
    const w = state.warp;
    warp.mat.opacity = Math.min(1, w * 1.4);
    if (w > 0.001) {
      const speed = 40 + w * 260, len = 0.05 + w * w * 22;
      const { lines, pos, col, color } = warp;
      for (let i = 0; i < lines.length; i++) {
        const l = lines[i];
        l.z += speed * dt * state.dir;
        if (l.z > -0.5) l.z -= 140;
        else if (l.z < -140) l.z += 139;
        const o = i * 6;
        pos[o] = l.x; pos[o + 1] = l.y; pos[o + 2] = l.z;
        pos[o + 3] = l.x; pos[o + 4] = l.y; pos[o + 5] = l.z - len;
        const b = Math.min(1, (140 + l.z) / 60);
        col[o] = color.r * b; col[o + 1] = color.g * b; col[o + 2] = color.b * b;
        col[o + 3] = col[o + 4] = col[o + 5] = 0;
      }
      warp.seg.geometry.attributes.position.needsUpdate = true;
      warp.seg.geometry.attributes.color.needsUpdate = true;
      warp.seg.visible = true;
    } else warp.seg.visible = false;

    // stars drift a touch for depth
    nearStars.rotation.y = state.time * 0.004;
    camera.getWorldDirection(fwd);
    renderer?.render(scene, camera);
  }
  const loop = (f) => (renderer ? renderer.setAnimationLoop(f) : f && requestAnimationFrame(function tick() { if (state.running) { f(); requestAnimationFrame(tick); } }));
  loop(frame);

  document.addEventListener('visibilitychange', () => {
    state.running = !document.hidden;
    loop(state.running ? frame : null);
    if (state.running) last = performance.now();
  });

  return { renderer, camera, galaxies, hole, state, layout, screenInfo, interior, home, warp, mobile };
}
