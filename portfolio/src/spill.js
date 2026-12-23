// The spill (three.js, inside the voyage's scene): the laptop lifts off the boat, turns side-on, and the pieces pour out of its
// screen as prints, swirl through the air and pass so close to the camera that they hide the cut to the deck (deck.js).
// Everything here follows one number, p (0..1), so scrolling back pours it all back in.
import * as THREE from 'three';

const N = 190, CURTAIN = 40;             // prints over the whole pour; the last ones pass together and hide the cut
const LIFE = 0.34;        // how much of p one print's flight takes
const W = 384, H = 512;   // each picture in the shared texture
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const VERT = `in vec3 position; in vec2 uv; in mat4 aMat; in vec4 aMore; // picture, blur, sheen, curl
uniform mat4 viewMatrix, projectionMatrix;
out vec2 vUv; out vec3 vN; out vec3 vP; out float vZ; flat out vec2 vPic;
void main(){
  vUv = uv; vPic = aMore.xy;
  vec3 q = position; float c = aMore.w;
  q.z += c * (q.x * q.x * 2.0 + q.x * q.y - 0.15);                     // paper never flies flat
  vec4 w = aMat * vec4(q, 1.0);
  vN = normalize(mat3(aMat) * normalize(vec3(-c * (4.0 * q.x + q.y), -c * q.x, 1.0)));
  vP = w.xyz;
  vec4 e = viewMatrix * w; vZ = -e.z;
  gl_Position = projectionMatrix * e;
}`;
const FRAG = `precision highp float; precision highp sampler2DArray;
in vec2 vUv; in vec3 vN; in vec3 vP; in float vZ; flat in vec2 vPic;
uniform sampler2DArray tPics; uniform vec3 cameraPosition, uSun, uHaze; uniform float uFar;
out vec4 o;
const float PAD = 0.22;                                                 // room round the print for its blur
void main(){
  vec2 p = (vUv - 0.5) * (1.0 + 2.0 * PAD);                             // the print is -0.5..0.5
  float b = vPic.y;                                                     // blur, in print widths
  vec2 e = smoothstep(vec2(0.5) + b * 0.5 + fwidth(p), vec2(0.5) - b * 0.5 - fwidth(p) * 0.3, abs(p));
  float a = e.x * e.y * smoothstep(0.055, 0.12, vZ);                      // gone before the lens would slice it
  if (a < 0.004) discard;
  float lod = log2(max(1.0, b * ${W}.0 * 0.8));
  vec2 inside = clamp(p / vec2(0.93, 0.945) + 0.5, 0.0, 1.0); inside.y = 1.0 - inside.y;
  vec3 pic = textureGrad(tPics, vec3(inside, vPic.x), vec2(max(exp2(lod) / ${W}.0, length(dFdx(inside))), 0.0), vec2(0.0, max(exp2(lod) / ${H}.0, length(dFdy(inside))))).rgb;
  vec2 bd = smoothstep(vec2(0.465, 0.4725) - b * 0.4, vec2(0.467, 0.4745) + b * 0.4, abs(p));
  vec3 paper = vec3(0.86, 0.85, 0.80);
  vec3 col = mix(pic, paper, max(bd.x, bd.y));
  vec3 n = normalize(vN), v = normalize(cameraPosition - vP);
  if (dot(n, v) < 0.0) { n = -n; col = mix(paper * 0.92, pic, 0.06); }    // the back of the print
  float d = max(dot(n, uSun), 0.0), h = pow(max(dot(n, normalize(uSun + v)), 0.0), 40.0);
  vec3 lit = col * (vec3(0.40, 0.47, 0.52) + vec3(0.75, 0.71, 0.64) * d + 0.16 * max(n.y, 0.0)) + h * 0.22 * vec3(1.0, 0.97, 0.92);
  lit = mix(lit, uHaze, 1.0 - exp(-distance(vP, cameraPosition) * uFar));
  o = vec4(pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2)), a);
}`;

export function createSpill(scene, { urls, F }) {
  // the pictures, one layer each, with their own small versions so a print near the lens can be cheaply out of focus
  const data = new Uint8Array(W * H * 4 * urls.length).fill(40);
  const tex = new THREE.DataArrayTexture(data, W, H, urls.length);
  tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4;
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), cx = cv.getContext('2d', { willReadFrequently: true });
  const ready = Promise.all(urls.map((u, i) => new Promise((ok) => {
    const im = new Image(); im.onerror = ok;
    im.onload = () => { cx.drawImage(im, 0, 0, W, H); data.set(cx.getImageData(0, 0, W, H).data, i * W * H * 4); ok(); };
    im.src = u;
  }))).then(() => { tex.needsUpdate = true; });

  const g = new THREE.InstancedBufferGeometry(), PADDED = 1.44, plane = new THREE.PlaneGeometry(PADDED * 0.75, PADDED, 6, 6);
  g.index = plane.index; g.setAttribute('position', plane.attributes.position); g.setAttribute('uv', plane.attributes.uv);
  const mats = new THREE.InstancedBufferAttribute(new Float32Array(N * 16), 16), more = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  mats.setUsage(THREE.DynamicDrawUsage); more.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aMat', mats); g.setAttribute('aMore', more);
  const uni = { tPics: { value: tex }, uSun: { value: new THREE.Vector3(0, 0.3, 1) }, uHaze: { value: new THREE.Color().setRGB(0.47, 0.61, 0.69, THREE.SRGBColorSpace) }, uFar: { value: 0.05 } };
  const mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: uni, transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: false }));
  mesh.frustumCulled = false; mesh.renderOrder = 30; mesh.visible = false; scene.add(mesh);

  // every print's own numbers, fixed, so the pour is the same each time
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cards = Array.from({ length: N }, (_, i) => ({
    b: i < N - CURTAIN ? 0.17 + 0.44 * ((i + rnd()) / (N - CURTAIN)) ** 0.8 : 0.53 + 0.05 * rnd(), near: i >= N - CURTAIN, pic: i % urls.length, sx: rnd() - 0.5, sy: rnd() - 0.5, size: (0.05 + 0.034 * rnd()) * (i < N - CURTAIN ? 1 : 1.5),
    a: [rnd() - 0.5, rnd(), rnd()], m: [rnd() - 0.5, rnd() - 0.5, rnd()], e: [rnd() - 0.5, rnd() - 0.5], spin: [rnd() * 5 - 2.5, rnd() * 5 - 2.5, rnd() * 4 - 2], curl: 0.1 + rnd() * 0.35,
  }));

  const R = new THREE.Vector3(), U = new THREE.Vector3(), B = new THREE.Vector3(), c0 = new THREE.Vector3(), q = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eu = new THREE.Euler();
  const S = new THREE.Vector3(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), P3 = new THREE.Vector3(), pos = new THREE.Vector3(), nrm = new THREE.Vector3(), sc = new THREE.Vector3(), m = new THREE.Matrix4(), t1 = new THREE.Matrix4(), order = [];
  const axes = (cam) => { cam.matrixWorld.extractBasis(R, U, B); };

  return {
    ready, mesh,
    sun(v) { uni.uSun.value.copy(v); },
    // the laptop leaves its place: matrix is where the boat holds it now, pivot is its screen's middle
    lift(p, time, cam, asp, matrix, pivot, reach) {
      if (p <= 0) return matrix;
      axes(cam); c0.copy(pivot);
      const up = smooth(0, 0.3, p), turn = smooth(0.06, 0.46, p), away = smooth(0.62, 0.95, p), wide = Math.min(1, asp / 1.5);
      pos.copy(c0).addScaledVector(R, reach * asp * (0.17 * turn * wide + 0.12 * away)).addScaledVector(U, reach * (0.05 * up - 0.02 * turn + 0.006 * Math.sin(time * 1.1) * up)).addScaledVector(B, -reach * (0.28 * turn * (0.6 + 0.4 * wide) + 0.5 * away));
      q.setFromAxisAngle(U, -1.12 * turn - 0.5 * away);
      q.premultiply(q1.setFromAxisAngle(B, 0.2 * turn + 0.03 * Math.sin(time * 0.8) * up)).premultiply(q2.setFromAxisAngle(R, 0.2 * up * (1 - turn) + 0.12 * turn));
      m.makeTranslation(pos).multiply(t1.makeRotationFromQuaternion(q)).multiply(t1.makeTranslation(-c0.x, -c0.y, -c0.z)).multiply(matrix);
      return m;
    },
    // screen: the laptop's display (its matrix is up to date); d: from the camera to where the screen was
    update(p, time, cam, asp, screen, size, d) {
      mesh.visible = p > 0.165 && p < 1; if (!mesh.visible) return;
      axes(cam);
      const across = Math.min(1.25, asp / 1.4), eye = cam.position, mw = screen.matrixWorld;
      nrm.set(0, 0, 1).transformDirection(mw);
      order.length = 0;
      for (const c of cards) {
        const u = (p - c.b) / LIFE; if (u <= 0 || u >= 1) continue;
        S.set(c.sx * size[0] * 0.86, c.sy * size[1] * 0.8, 0.001).applyMatrix4(mw);
        // out of the screen, up and round to the far side, then past the lens
        P1.copy(S).addScaledVector(nrm, d * (0.4 + 0.45 * c.a[2])).addScaledVector(U, d * (0.02 + 0.2 * c.a[1])).addScaledVector(B, d * 0.1 * c.a[0]);
        P2.copy(eye).addScaledVector(B, -d * (0.75 + 0.35 * c.m[2])).addScaledVector(R, d * across * (-0.62 + 0.75 * c.m[0])).addScaledVector(U, d * (0.16 + 0.62 * c.m[1]));
        P3.copy(eye).addScaledVector(B, d * 0.12).addScaledVector(R, d * across * (c.near ? 0.62 : 0.5) * c.e[0]).addScaledVector(U, d * (c.near ? 0.5 : 0.4) * c.e[1] - d * 0.03);
        const w = u ** 1.15, v = 1 - w;
        pos.set(0, 0, 0).addScaledVector(S, v * v * v).addScaledVector(P1, 3 * v * v * w).addScaledVector(P2, 3 * v * w * w).addScaledVector(P3, w * w * w);
        const flutter = 0.14 * Math.sin(time * 1.6 + c.b * 90);
        q.setFromRotationMatrix(mw).multiply(q1.setFromEuler(eu.set(c.spin[0] * w + flutter * w, c.spin[1] * w, c.spin[2] * w + flutter * 0.6 * w)));
        q.slerp(q2.copy(cam.quaternion).multiply(q1.setFromEuler(eu.set(c.spin[0] * 0.16, c.spin[1] * 0.16, c.spin[2] * 0.5))), smooth(0.45, 0.95, w));   // they turn to face us as they pass
        const k = c.size * (d / 0.55) * (0.18 + 0.82 * smooth(0, 0.3, u));
        const z = -pos.clone().sub(eye).dot(B);                       // in front of the lens
        if (z < 0.02 * d) continue;
        // out of focus when near: the laptop is what's in focus
        const coc = Math.max(0, 1 / z - 1 / (d * 0.62)) * 0.024 * d;
        order.push({ z, mat: m.compose(pos, q, sc.setScalar(k)).toArray(), more: [c.pic, Math.min(0.4, coc * z / k * F * 0.9), 0, c.curl] });
      }
      order.sort((a, b) => b.z - a.z);
      order.forEach((o, i) => { mats.array.set(o.mat, i * 16); more.array.set(o.more, i * 4); });
      g.instanceCount = order.length; mats.needsUpdate = more.needsUpdate = true;
      if (!order.length) mesh.visible = false;
    },
  };
}
