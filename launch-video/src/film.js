// "Tagalong" launch film. 120 BPM, so a beat is 0.5 s and every hit below sits on the grid.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Engine, model, FPS } from './engine.js';
import { C, fonts, clamp, lerp, prog, E, swing, rng, sheet, rr, tag, string, Titles, TW, TH } from './kit.js';

export const DROP = 10, END = 36;
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const JOBS = {
  Camera_01: ['Camera', 'shutter sticks', 'Ada'], vintage_electric_kettle: ['Kettle', "won't boil", 'Sam'], Television_01: ['TV', 'no picture', 'Mo'],
  gaming_console: ['Console', "won't read discs", 'Priya'], boombox: ['Boombox', 'eats tapes', 'Lou'], alarm_clock_01: ['Clock', 'runs late', 'Jun'],
  Drill_01: ['Drill', 'no charge', 'Bea'], vintage_telephone_wall_clock: ['Phone', 'no dial tone', 'Theo'], cassette_player: ['Recorder', 'just hums', 'Ines'] };
const NAMES = Object.keys(JOBS);
const TINT = { Camera_01: C.tang, vintage_electric_kettle: C.butter, Television_01: C.mint, gaming_console: C.blush, boombox: C.mint, alarm_clock_01: C.blush, Drill_01: C.butter, vintage_telephone_wall_clock: C.mint, cassette_player: C.blush };
const SIZE = { Camera_01: 1.2, vintage_electric_kettle: 1.25, Television_01: 1.5, gaming_console: 1.2, boombox: 1.75, alarm_clock_01: 1.05, Drill_01: 1.1, vintage_telephone_wall_clock: 1.2, cassette_player: 1.0 };

// ---------- drawn faces ----------
const tick = (x, a, b, s, w = .2) => { x.beginPath(); x.moveTo(a - s * .45, b + s * .02); x.lineTo(a - s * .1, b + s * .36); x.lineTo(a + s * .5, b - s * .36); x.lineWidth = s * w; x.lineCap = x.lineJoin = 'round'; x.stroke(); };
function handFace(bg, lines, no) {
  const t = sheet(TW, TH, (x, p) => { x.fillStyle = bg; x.fillRect(0, 0, TW, TH); x.fillStyle = x.strokeStyle = C.ink;
    x.font = '600 60px UI'; x.fillText('No.', 70, 322); x.font = '700 110px Head'; x.fillText(no, 180, 324); x.lineWidth = 4;
    for (const y of [380, 580, 780]) { x.globalAlpha = .55; x.beginPath(); x.moveTo(70, y + 130); x.lineTo(TW - 70, y + 130); x.stroke(); } x.globalAlpha = 1;
    const tot = lines.join('').length; let n = p * tot; lines.forEach((l, i) => { x.font = `${i ? 150 : 178}px Hand`; const k = clamp(n / l.length); n -= l.length; if (k <= 0) return; x.save(); x.beginPath(); x.rect(0, 0, 70 + (x.measureText(l).width + 20) * k, TH); x.clip(); x.translate(76, 492 + i * 200); x.rotate(-.015); x.fillText(l, 0, 0); x.restore(); }); });
  t.paint(1); return t;
}
function uiFace(bg, job, th) {
  const t = sheet(TW, TH, (x, st) => { x.fillStyle = bg; x.fillRect(0, 0, TW, TH); x.drawImage(th, 90, 170, 620, 440); x.fillStyle = C.ink;
    x.font = '700 118px Head'; x.letterSpacing = '-3px'; x.fillText(job[0], 56, 716); x.letterSpacing = '0px'; x.font = '500 70px UI'; x.fillText(job[1], 58, 800);
    x.lineWidth = 3; x.globalAlpha = .4; x.beginPath(); x.moveTo(58, 846); x.lineTo(TW - 58, 846); x.stroke(); x.globalAlpha = 1;
    if (st.ready) { x.fillStyle = C.ink; rr(x, 46, 872, TW - 92, 118, 26); x.fill(); x.strokeStyle = x.fillStyle = C.white; tick(x, 262, 931, 58); x.font = '700 72px UI'; x.fillText('Ready', 330, 956); }
    else if (st.steps != null) ['Strip', 'Fix', 'Test'].forEach((s, i) => { const X = 58 + i * 238, on = st.steps > i; x.lineWidth = 6; x.strokeStyle = C.ink; rr(x, X, 896, 66, 66, 16); if (on) { x.fillStyle = C.ink; x.fill(); x.strokeStyle = C.white; tick(x, X + 33, 929, 38); } else x.stroke(); x.fillStyle = C.ink; x.font = '600 56px UI'; x.fillText(s, X + 82, 950); });
    else { x.font = '600 58px UI'; x.fillText(job[2], 58, 948); } });
  t.paint({}); return t;
}
const numFace = () => { const t = sheet(TW, TH, x => { x.fillStyle = C.tang; x.fillRect(0, 0, TW, TH); x.fillStyle = x.strokeStyle = C.ink; x.font = '600 56px UI'; x.fillText('Repair', 70, 330); x.font = '800 380px Head'; x.letterSpacing = '-6px'; x.fillText('417', 42, 690); x.letterSpacing = '0px'; x.lineWidth = 5; x.beginPath(); x.moveTo(70, 770); x.lineTo(TW - 70, 770); x.stroke(); const r = rng(4); let a = 70; while (a < TW - 74) { const w = 5 + Math.floor(r() * 4) * 5; x.fillRect(a, 820, Math.min(w, TW - 70 - a), 130); a += w + 6 + Math.floor(r() * 3) * 5; } }); t.paint(0); return t; };

window.boot = async scale => {
  const canvas = document.querySelector('canvas'), eng = new Engine(canvas, scale); await fonts();
  const scene = new THREE.Scene(); scene.environment = await eng.env('assets/hdri/studio_small_08.hdr'); scene.environmentIntensity = .55;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, .02, 120); scene.add(camera); const rig = new THREE.Group(); camera.add(rig);
  const key = new THREE.DirectionalLight(0xfff4e6, 1.9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .02; scene.add(key, key.target);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { c: { value: new THREE.Color() }, o: { value: new THREE.Vector2(.5, .5) } }, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'uniform vec3 c; uniform vec2 o; varying vec2 v; void main(){ float d=length((v-o)*vec2(1.5,1.)); gl_FragColor=vec4(c*mix(1.06,.80,smoothstep(.1,1.15,d)),1.);}' }));
  bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);
  const film = { scene, camera, key, rig, focus: 9, aperture: .03, flash: 0 };

  const M = {}; for (const n of NAMES) { M[n] = await model(n, SIZE[n]); M[n].userData.spin = new THREE.Group(); }
  // ---------- thumbnails of the real models for the app ----------
  const thumb = {};
  { const s = new THREE.Scene(); s.environment = scene.environment; s.environmentIntensity = 1.1; const l = new THREE.DirectionalLight(0xffffff, 2.5); l.position.set(-3, 4, 5); s.add(l);
    const w = 620, h = 440, S = 2, rt = new THREE.WebGLRenderTarget(w * S, h * S), cam = new THREE.PerspectiveCamera(20, w / h, .1, 50); eng.r.setClearColor(0, 0);
    for (const n of NAMES) { const m = M[n]; s.add(m); m.rotation.y = n === 'gaming_console' ? .5 : .35; const b = new THREE.Box3().setFromObject(m), c = b.getCenter(V()), z = b.getSize(V()); const d = Math.max(z.y, z.x * h / w) / (2 * Math.tan(Math.PI / 18)) * (n === 'Camera_01' ? .82 : .98) + z.z / 2; cam.position.set(c.x, c.y + d * .16, c.z + d); cam.lookAt(c);
      eng.r.setRenderTarget(rt); eng.r.clear(); eng.r.render(s, cam); const px = new Uint8Array(w * h * S * S * 4); eng.r.readRenderTargetPixels(rt, 0, 0, w * S, h * S, px);
      const cv = document.createElement('canvas'); cv.width = w * S; cv.height = h * S; const x = cv.getContext('2d'), im = x.createImageData(w * S, h * S);
      for (let y = 0; y < h * S; y++) for (let i = 0; i < w * S; i++) { const a = ((h * S - 1 - y) * w * S + i) * 4, o = (y * w * S + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = 255 * Math.pow(px[a + k] / 255, 1 / 2.2); im.data[o + 3] = px[a + 3]; }
      x.putImageData(im, 0, 0); thumb[n] = cv; m.rotation.y = 0; s.remove(m); } eng.r.setRenderTarget(null); rt.dispose(); }

  const shadowWall = (op, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: col, opacity: op })); m.receiveShadow = true; return m; };
  const box = (w, h, d, r, o) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, r), new THREE.MeshStandardMaterial({ roughness: .6, ...o })); m.castShadow = m.receiveShadow = true; return m; };
  const tl = new THREE.TextureLoader(), ply = await tl.loadAsync('assets/plywood/diff.jpg'), plyN = await tl.loadAsync('assets/plywood/nor_gl.jpg');
  for (const t of [ply, plyN]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } ply.colorSpace = THREE.SRGBColorSpace;
  const wood = (rx, ry) => { const a = ply.clone(), b = plyN.clone(); a.repeat.set(rx, ry); b.repeat.set(rx, ry); return { map: a, normalMap: b, color: new THREE.Color(2.3, 2.15, 1.95), roughness: .7 }; };
  const world = {}; for (const k of 'ABCD') { world[k] = new THREE.Group(); scene.add(world[k]); }

  // ---------- hero tag ----------
  const hHand = handFace(C.tang, ['Camera', 'shutter', 'sticks!'], '417'), hNum = numFace(), hUI = uiFace(C.tang, JOBS.Camera_01, thumb.Camera_01);
  const hero = tag(hHand, hNum, C.tang); scene.add(hero); const line = string(); scene.add(line);
  const pose = (p, q, s) => ({ p, q, s }), mix = (a, b, k, ks = k) => ({ p: a.p.clone().lerp(b.p, k), q: a.q.clone().slerp(b.q, ks), s: a.s * Math.pow(b.s / a.s, k) });
  const setHero = o => { hero.position.copy(o.p); hero.quaternion.copy(o.q); hero.scale.setScalar(o.s); hero.updateMatrixWorld(true); };

  // ---------- A: the counter ----------
  const floor = shadowWall(.42, 0x8c2f45); floor.rotation.x = -Math.PI / 2; world.A.add(floor);
  const plinth = box(2.1, 1.2, 1.4, .06, wood(1, .6)); plinth.position.y = .6; world.A.add(plinth);
  const drops = [ // name, x, y, z, rotY, landing beat time
    ['boombox', -2.5, 0, .2, .3, 4.5], ['vintage_electric_kettle', 2.05, 0, .5, -.4, 5], ['Television_01', -1.95, 0, -1.6, .35, 5.5], ['alarm_clock_01', 3.25, 0, -.3, -.3, 6],
    ['Drill_01', -1.35, 0, 1.75, .2, 6.5], ['vintage_telephone_wall_clock', 1.9, 0, -1.3, -.25, 6.75], ['cassette_player', 2.9, 0, 1.45, -.45, 7], ['gaming_console', -3.45, 0, 1.1, .5, 7.25]];
  const slipHand = drops.map(d => handFace(['#F6EFDF', '#FFFFFF', '#FFE98A', '#CFE3F2'][NAMES.indexOf(d[0]) % 4], [JOBS[d[0]][0], ...(JOBS[d[0]][1].length > 11 ? JOBS[d[0]][1].split(/ (?=\S+$)/) : [JOBS[d[0]][1]])], '' + (380 + NAMES.indexOf(d[0]) * 7)));
  const oldTags = drops.map((d, i) => { const t = tag(slipHand[i], slipHand[i], '#F6EFDF'); t.scale.setScalar(.42); world.A.add(t); return t; });

  // ---------- paper storm, held in camera space ----------
  const notes = ['whose is this??', 'call Ada back', 'waiting on part', 'paid? or not', 'SOON', "where's mine?", 'ring Mo!!', 'lost the ticket', 'which kettle', 'due Friday', 'try again Tues', 'ask Bea'];
  const noteTex = notes.map((n, i) => { const t = sheet(512, 480, x => { const bgc = ['#FFE27A', '#FFFFFF', '#F3E7CF', '#CFE3F2'][i % 4]; x.fillStyle = bgc; x.fillRect(0, 0, 512, 480); if (i % 4 === 1) { x.strokeStyle = '#9fb8cc'; x.lineWidth = 2; for (let y = 90; y < 480; y += 52) { x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke(); } } x.fillStyle = i % 3 ? '#1b2b4a' : '#a3201d'; x.font = '118px Hand'; const w = n.split(' '), L = []; let c = ''; for (const q of w) { if (c && x.measureText(c + ' ' + q).width > 440) { L.push(c); c = q; } else c = c ? c + ' ' + q : q; } L.push(c); L.forEach((l, k) => x.fillText(l, 36, 170 + k * 118)); }); t.paint(0); return t; });
  const paper = new THREE.PlaneGeometry(.5, .47, 8, 8); { const p = paper.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .05 * Math.pow(p.getY(i) * 2 + .1, 2) + .03 * p.getX(i) * p.getY(i)); paper.computeVertexNormals(); }
  const R = rng(11), slots = []; for (let l = 0; l < 2; l++) for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) slots.push([(c - 4) * .37 + (l ? .18 : 0) + (R() - .5) * .1, (r - 2.5) * .335 + (l ? .12 : 0) + (R() - .5) * .08]);
  const order = slots.map(s => [s, R() * .9 - Math.hypot(s[0] / 1.5, s[1] / .85)]).sort((a, b) => a[1] - b[1]).map(o => o[0]);
  const storm = new THREE.Group(); rig.add(storm);
  const slips = order.map((s, i) => { const m = new THREE.Mesh(paper, new THREE.MeshStandardMaterial({ map: noteTex[i % 12], roughness: .85, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; storm.add(m);
    const k = i / order.length, a = R() * 6.28; return { m, x: s[0], y: s[1], z: -3.4 + i * .0035, t: 6.9 + 2.45 * Math.pow(k, .62), rz: (R() - .5) * .7, fx: s[0] * 1.3 + Math.cos(a) * 1.2, fy: 1.6 + R() * .8, ax: R() * 8 - 4, ay: R() * 8 - 4, ba: Math.atan2(s[1] + (R() - .5) * .3, s[0] + (R() - .5) * .3), bv: 5 + R() * 5 }; });

  // ---------- B: wordmark, then the board ----------
  const wallB = shadowWall(.5, 0x021a14); wallB.position.z = -1.6; world.B.add(wallB);
  const board = new THREE.Group(); world.B.add(board); const PW = 6.2, PH = 4.1;
  board.add(box(PW + .12, PH + .12, .16, .075, { color: C.ink, roughness: .3 }));
  const ui = sheet(2480, 1640, (x, a, b, c, msg) => { x.fillStyle = C.paper; rr(x, 0, 0, 2480, 1640, 50); x.fill(); x.fillStyle = C.ink;
    x.save(); x.translate(70, 62); x.fillStyle = C.tang; x.beginPath(); x.moveTo(18, 0); x.lineTo(52, 0); x.lineTo(70, 18); x.lineTo(70, 90); x.lineTo(0, 90); x.lineTo(0, 18); x.fill(); x.fillStyle = C.paper; x.beginPath(); x.arc(35, 22, 9, 0, 7); x.fill(); x.restore();
    x.fillStyle = C.ink; x.font = '750 72px Head'; x.letterSpacing = '-2px'; x.fillText('Tagalong', 164, 132); x.letterSpacing = '0px'; x.font = '600 46px UI'; x.fillText('Jobs', 640, 126); x.globalAlpha = .55; x.fillText('Customers', 800, 126); x.fillText('Parts', 1090, 126); x.globalAlpha = 1; x.fillRect(640, 150, 96, 7);
    x.fillStyle = '#E3EDE6'; rr(x, 1500, 70, 520, 84, 18); x.fill(); x.fillStyle = '#4b665d'; x.font = '500 42px UI'; x.fillText('Find a repair', 1536, 126); x.fillStyle = C.ink; rr(x, 2060, 70, 350, 84, 18); x.fill(); x.fillStyle = C.white; x.font = '650 42px UI'; x.fillText('New tag', 2158, 126);
    [['Checked in', a], ['On the bench', b], ['Ready', c]].forEach(([n, k], i) => { const X = 40 + i * 806; x.fillStyle = '#E3EDE6'; rr(x, X, 210, 788, 1390, 34); x.fill(); x.fillStyle = C.ink; x.font = '700 54px UI'; x.fillText(n, X + 40, 294); x.font = '600 54px UI'; x.globalAlpha = .6; x.textAlign = 'right'; x.fillText(k, X + 748, 294); x.textAlign = 'left'; x.globalAlpha = 1; }); });
  ui.paint(4, 3, 2);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ map: ui, transparent: true, roughness: .55 })); face.position.z = .085; face.receiveShadow = true; board.add(face);
  const slot = (c, i) => V((c - 1) * 2.015 + (i % 2 ? .47 : -.47), .93 - Math.floor(i / 2) * 1.27, .13), CS = .9;
  const cards = [['vintage_electric_kettle', 0, 1], ['Television_01', 0, 2], ['gaming_console', 0, 3], ['boombox', 1, 0], ['alarm_clock_01', 1, 1], ['Drill_01', 1, 2], ['vintage_telephone_wall_clock', 2, 0], ['cassette_player', 2, 1]].map(([n, c, i], k) => { const f = uiFace(TINT[n], JOBS[n], thumb[n]); if (c === 1) f.paint({ steps: 1 + k % 2 }); if (c === 2) f.paint({ ready: 1 }); const t = tag(f, f, TINT[n]); t.scale.setScalar(CS); board.add(t); return { t, to: slot(c, i), d: k * .07 }; });
  const cur = (() => { const s = new THREE.Shape([[0, 0], [0, -1], [.24, -.78], [.4, -1.16], [.57, -1.09], [.41, -.72], [.72, -.7]].map(p => new THREE.Vector2(...p))); const g = new THREE.Group(), a = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .1, bevelSize: .035, bevelThickness: .03, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .3 })); a.castShadow = true; g.add(a); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .04, bevelSize: .085, bevelThickness: .03, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: C.ink, roughness: .4 })); o.castShadow = true; o.position.z = -.02; g.add(o); g.scale.setScalar(.36); board.add(g); return g; })();
  const pill = (() => { const t = sheet(900, 200, x => { x.fillStyle = C.butter; rr(x, 0, 0, 900, 200, 60); x.fill(); x.fillStyle = x.strokeStyle = C.ink; tick(x, 110, 100, 74); x.font = '700 82px UI'; x.fillText('Ada has been told', 184, 128); }); t.paint(0); const g = new THREE.Group(), b = box(2.02, .45, .07, .034, { color: C.butter }), f = new THREE.Mesh(new THREE.PlaneGeometry(2.02, .45), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .6 })); f.position.z = .037;
    const sh = new THREE.Shape(); const w = 1.01, h = .225, r = .135; sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.absarc(w - r, -h + r, r, -Math.PI / 2, 0); sh.lineTo(w, h - r); sh.absarc(w - r, h - r, r, 0, Math.PI / 2); sh.lineTo(-w + r, h); sh.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); sh.lineTo(-w, -h + r); sh.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5); b.geometry = new THREE.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: false }); b.position.z = -.03; g.add(b, f); board.add(g); return g; })();
  const portal = new THREE.Mesh(new THREE.CircleGeometry(.056, 48), new THREE.MeshBasicMaterial({ color: C.butter })); scene.add(portal);

  // ---------- C: Ada's phone ----------
  const wallC = shadowWall(.38, 0x8a4a00); wallC.position.z = -1.4; world.C.add(wallC);
  const phone = new THREE.Group(); world.C.add(phone); phone.add(box(2.06, 4.24, .2, .098, { color: '#15211d', roughness: .25, metalness: .5 }));
  { const sh = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5); return s; };
    phone.children[0].geometry = new THREE.ExtrudeGeometry(sh(1.0, 2.09, .27), { depth: .14, bevelSize: .03, bevelThickness: .03, bevelSegments: 5, curveSegments: 20 }); phone.children[0].position.z = -.07;
    for (const y of [.75, .3]) { const b = box(.05, .34, .07, .02, { color: '#15211d', metalness: .5, roughness: .3 }); b.position.set(-1.035, y, 0); phone.add(b); } }
  const scr = sheet(960, 2016, (x, o) => { rr(x, 0, 0, 960, 2016, 118); x.clip(); x.fillStyle = '#F7F5F1'; x.fillRect(0, 0, 960, 2016); x.fillStyle = C.ink; x.font = '650 40px UI'; x.fillText('11:42', 84, 86); rr(x, 370, 36, 220, 62, 31); x.fill(); rr(x, 806, 54, 70, 34, 10); x.lineWidth = 4; x.strokeStyle = C.ink; x.stroke(); x.fillRect(813, 61, 44, 20);
    x.textAlign = 'center'; x.fillStyle = C.tang; x.beginPath(); x.arc(480, 216, 62, 0, 7); x.fill(); x.fillStyle = C.ink; x.font = '750 64px Head'; x.fillText('D', 480, 238); x.font = '650 44px UI'; x.fillText("Dot's Repairs", 480, 336); x.textAlign = 'left'; x.fillStyle = '#DAD6CE'; x.fillRect(0, 376, 960, 3);
    // Ada's earlier question
    x.fillStyle = C.spruce; rr(x, 330, 440, 576, 116, 50); x.fill(); x.fillStyle = '#fff'; x.font = '500 50px UI'; x.fillText('Any news on my camera?', 366, 515, 510);
    const pop = (k, ox, oy, f) => { if (k <= 0) return; x.save(); x.translate(ox, oy); x.scale(k, k); x.translate(-ox, -oy); f(); x.restore(); };
    pop(o.m, 54, 1420, () => { x.fillStyle = '#E7E2D9'; rr(x, 54, 620, 740, 810, 54); x.fill(); x.fillStyle = C.tang; rr(x, 82, 648, 684, 420, 34); x.fill(); x.drawImage(thumb.Camera_01, 138, 664, 572, 406); x.fillStyle = C.ink; x.font = '700 64px UI'; x.fillText('It’s ready, Ada.', 92, 1160); x.font = '500 50px UI'; x.fillText('Repair 417, shutter fixed', 92, 1232);
      const P = o.paid; x.fillStyle = P ? C.spruce : C.ink; const q = 1 - .05 * o.press, cx = 424, cy = 1336; x.translate(cx, cy); x.scale(q, q); x.translate(-cx, -cy); rr(x, 92, 1276, 664, 122, 34); x.fill(); x.fillStyle = x.strokeStyle = '#fff'; x.font = '700 58px UI'; if (P) { tick(x, 340, 1336, 56 * o.paid); x.fillText('Paid', 396, 1357); } else { x.textAlign = 'center'; x.fillText('Pay $48', 424, 1357); x.textAlign = 'left'; } });
    pop(o.r, 906, 1610, () => { x.fillStyle = C.spruce; rr(x, 414, 1490, 492, 122, 52); x.fill(); x.fillStyle = '#fff'; x.font = '500 52px UI'; x.fillText('On my way over!', 460, 1568, 410); });
    x.lineWidth = 4; x.strokeStyle = '#CFC9BE'; rr(x, 54, 1800, 852, 108, 54); x.stroke(); x.fillStyle = '#6d736f'; x.font = '500 46px UI'; x.fillText('Message', 100, 1869); x.fillStyle = C.ink; rr(x, 330, 1958, 300, 12, 6); x.fill(); });
  scr.paint({ m: 0, press: 0, paid: 0, r: 0 });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 4.03), new THREE.MeshStandardMaterial({ map: scr, emissiveMap: scr, emissive: 0xffffff, emissiveIntensity: .32, color: 0xbbbbbb, transparent: true, roughness: .16 })); glass.position.z = .102; phone.add(glass);
  const touch = new THREE.Mesh(new THREE.CircleGeometry(.17, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .25 })); touch.position.set(-.1, -.655, .12); phone.add(touch);

  // ---------- D: the tidy shelves ----------
  const wallD = shadowWall(.42, 0x8c2f45); wallD.position.z = -1.15; world.D.add(wallD); const SX = 2.35;
  const grid = [['boombox', -2.15, 2.0], ['alarm_clock_01', 0, 2.0], ['vintage_electric_kettle', 2.15, 2.0], ['Television_01', -2.15, -.2], ['Camera_01', 0, -.2], ['vintage_telephone_wall_clock', 2.15, -.2], ['gaming_console', -2.15, -2.4], ['Drill_01', 0, -2.4], ['cassette_player', 2.15, -2.4]];
  for (const y of [2.0, -.2, -2.4]) { const b = box(6.7, .13, 1.7, .03, wood(2, .5)); b.position.set(SX, y - .065, -.25); world.D.add(b); }
  const TX = { Camera_01: -.62 }, tidy = grid.filter(g => g[0] !== 'Camera_01').map(([n, x, y], i) => { const a = handFace(C.tang, [JOBS[n][0], ...(JOBS[n][1].length > 11 ? JOBS[n][1].split(/ (?=\S+$)/) : [JOBS[n][1]])], '' + (380 + NAMES.indexOf(n) * 7)), b = uiFace(C.tang, JOBS[n], thumb[n]); b.paint({ ready: 1 }); const t = tag(a, b, C.tang), s = string(); t.scale.setScalar(.6); world.D.add(t, s); return { t, s, x: SX + x + .1, y, d: 28 + Math.floor(i / 2) * .25 + (i % 2) * .125, i }; });
  const camHome = V(SX, -.2, -.3);

  const tvTex = sheet(640, 540, (x, f) => { const g = [C.tang, C.butter, C.blush, C.mint, C.spruce]; g.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * 108, 640, 108); }); x.fillStyle = C.ink; x.beginPath(); x.arc(320, 270, 150, 0, 7); x.fill(); x.fillStyle = C.paper; x.beginPath(); x.arc(265, 235, 20, 0, 7); x.arc(375, 235, 20, 0, 7); x.fill(); x.strokeStyle = C.paper; x.lineWidth = 18; x.lineCap = 'round'; x.beginPath(); x.arc(320, 270, 82, .5, Math.PI - .5); x.stroke(); x.globalAlpha = .1; x.fillStyle = '#000'; for (let y = f % 6; y < 540; y += 6) x.fillRect(0, y, 640, 2); }); tvTex.paint(0);
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(.985, .83), new THREE.MeshBasicMaterial({ map: tvTex })); tv.position.set(-.17, .575, .6); M.Television_01.add(tv);

  // ---------- titles ----------
  const T = new Titles(camera, rig), lead = (rows, o) => rows.forEach((r, i) => T.add(r, { size: 124, color: C.ink, x: 120, ...o, y: o.y + i * (o.size || 124) * .98, t0: o.t0 + i * .18 }));
  lead(['Every repair', 'starts with', 'a tag.'], { y: 330, t0: .5, t1: 3.8, size: 138 });
  T.add('Then Saturday happens.', { size: 150, color: C.ink, x: 960, y: 70, t0: 4.4, t1: 9.6, align: 'center', step: .12 });
  const lockup = (t0, t1, sub) => { T.add('Tagalong', { chars: true, size: 296, weight: 750, color: C.blush, x: 130, y: 322, t0, t1, step: .035, dur: .6, track: -.008, depth: 1.06 }); T.add(sub, { size: 62, weight: 500, font: 'UI', track: -.01, color: C.mint, x: 150, y: 716, t0: t0 + 1, t1, step: .05, depth: 1.06 }); };
  lockup(10.02, 12.35, 'One tag for every repair.');
  lead(['Every job', 'on one', 'board.'], { y: 350, t0: 13.1, t1: 15.9, size: 116, color: C.blush });
  lead(['Move', 'the tag.'], { y: 400, t0: 18.1, t1: 19.75, size: 116, color: C.blush });
  lead(['Ada gets', 'the text.'], { y: 390, t0: 21, t1: 22.9, size: 150 });
  lead(['Pays on', 'the way.'], { y: 390, t0: 23.2, t1: 24.9, size: 150 });
  lead(['Nothing', 'goes', 'missing.'], { y: 330, t0: 27, t1: 29.7, size: 150 });
  lockup(31.1, 99, 'Software for repair shops.');

  // ---------- the film, as a function of time ----------
  const home = V(), LENS = V(), aim = (p, l) => { camera.position.copy(p); camera.lookAt(l); camera.updateMatrixWorld(true); film.focus = p.distanceTo(l); };
  const bt = V(1.3, -.05, 0); let used;
  const place = (n, parent, x, y, z, ry, rx = 0, rz = 0) => { const m = M[n]; if (m.parent !== parent) parent.add(m); m.visible = true; m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(1, 1, 1); return m; };
  const setBG = (c, x = .5, y = .5) => { bg.material.uniforms.c.value.set(c); bg.material.uniforms.o.value.set(x, y); };
  const light = (l, span, dx = -4, dy = 7, dz = 6.5) => { key.target.position.copy(l); key.position.set(l.x + dx, l.y + dy, l.z + dz); const s = key.shadow.camera; if (s.right !== span) { s.left = s.bottom = -span; s.right = s.top = span; s.near = .5; s.far = 30; s.updateProjectionMatrix(); } };
  const lens = V(); M.Camera_01.position.set(0, 0, 0); M.Camera_01.rotation.set(0, 0, 0); M.Camera_01.scale.setScalar(1); M.Camera_01.removeFromParent(); M.Camera_01.updateMatrixWorld(true);
  M.Camera_01.traverse(m => { if (m.isMesh && m.material.name === 'Camera_01_lens_body') { const b = new THREE.Box3().setFromObject(m); b.getCenter(lens); lens.z = b.max.z; console.log('lens', JSON.stringify(b)); } });
  LENS.copy(lens).multiplyScalar(1.4).applyEuler(new THREE.Euler(0, .12, 0)).add(V(SX, -.2, -.35));
  const minute = M.alarm_clock_01.getObjectByName('minute_hand');

  film.update = t => {
    for (const k in world) world[k].visible = false; storm.visible = portal.visible = line.visible = cur.visible = pill.visible = false; hero.visible = true; film.flash = 0; film.iris = 1; film.aperture = .035; hero.f.material.map = hHand; hero.b.material.map = hNum; film.lightRadius = 1.3;
    tv.visible = t > 28; if (minute) minute.rotation.z = -t * 1.2;
    if (t < DROP) { world.A.visible = t < 9.5; /* fully covered by paper after that */  setBG(C.blush, .62, .45);
      const k = E.io(prog(t, 3.75, .9)), dr = prog(t, 0, 4), d2 = prog(t, 4.6, 5);
      const l = V(-.86 + dr * .05, 1.05, 0).lerp(V(0, 1.5, 0), k), p = V(-.62 + dr * .12, 1.45, 5.75 - dr * .35).lerp(V(0, 2.5 - d2 * .2, 9.3 - d2 * .5), k); aim(p, l); light(V(0, 1, 0), lerp(3.2, 6.5, k > 0 ? 1 : 0)); film.aperture = lerp(.028, .024, k); film.focus -= .55;   // focus on the tag, in front of the camera
      place('Camera_01', world.A, .05, 1.2, 0, .28).scale.setScalar(1.5);
      const ang = swing(t, .25, 1.0, 5.4, 1.5) + .03 * Math.sin(t * 2.1) * (t > 3), an = V(.74, 1.2, .74), drop = E.out(prog(t, -.12, .5)), s = .86; hHand.paint(+E.io(prog(t, 1.4, 1.5)).toFixed(3));
      setHero(pose(an.clone().add(V(Math.sin(ang) * .2, -Math.cos(ang) * .2 + (1 - drop) * 2.4, .03)), Q(-.03, .16 * Math.sin(t * 1.7) * Math.exp(-t * .3), ang), s)); line.visible = true; line.set(V(.522, 1.54 + (1 - drop) * 2, -.13), V(.71, 1.36 + (1 - drop) * 2.2, .5), an.clone().add(V(0, .02 + (1 - drop) * 2.4, .01)), hero.position.clone().add(V(0, 0, .02)));
      drops.forEach(([n, x, y, z, ry, tb], i) => { const f = prog(t, tb - .42, .42), m = place(n, world.A, x, y, z, ry); m.visible = t > tb - .42; const a = t - tb; m.position.y = (1 - f * f) * 6; if (a > 0) { m.position.y = a < .22 ? .16 * Math.sin(Math.PI * a / .22) : 0; m.rotation.z = .09 * Math.exp(-7 * a) * Math.sin(22 * a) * (i % 2 ? 1 : -1); const q = 1 - .07 * Math.exp(-14 * a) * Math.cos(30 * a); m.scale.set(2 - q, q, 2 - q); }
        const o = oldTags[i], sz = m.userData.size; o.visible = m.visible; o.position.set(x + (i % 2 ? -.1 : .12), Math.max(.5, sz.y * .62) + m.position.y, z + sz.z * .5 + .1); o.rotation.set(-.12, ry * .5, swing(t, tb, .7, 7, 2) * (i % 2 ? 1 : -1) + .1 * Math.sin(i * 3)); });
      storm.visible = t > 6.8;
      if (t > 9.45) { line.visible = false; const u = E.back(prog(t, 9.45, .3)), w = Math.sin(t * 46) * .05 * prog(t, 9.7, .3); setHero(pose(V(0, .22 - (1 - u) * .5, -2.98 + .1 * u).applyMatrix4(camera.matrixWorld), camera.quaternion.clone().multiply(Q(0, 0, .06 + w)), .5 * Math.max(.02, u))); if (t > 9.45) film.focus = lerp(film.focus, 2.95, prog(t, 9.2, .4)); }
      else if (t > 8) film.focus = lerp(film.focus, 3.3, E.io(prog(t, 8, 1)));
    } else if (t < 20.5) { world.B.visible = true; setBG(C.spruce, .5, .55); home.set(0, 0, 9); const look = V(0, 0, 0);
      board.visible = t > 12.3; board.position.copy(bt); board.position.y += -5.2 * (1 - E.out(prog(t, 12.3, .75))); board.rotation.set(-.02, -.26 + .05 * prog(t, 13, 7), 0); board.scale.setScalar(.84); board.updateMatrixWorld(true);
      const W2 = (v, rz = 0, rx = 0, ry = 0) => pose(v.clone().applyMatrix4(board.matrixWorld), board.quaternion.clone().multiply(Q(rx, ry, rz)), CS * .84);
      // camera: push in on the bench work, back out for the move to Ready, then through the hole
      const s1 = slot(1, 3), s2 = slot(2, 2), c1 = s1.clone().add(V(0, -.42, 0)).applyMatrix4(board.matrixWorld); const kin = E.io(prog(t, 15.9, .8)) * (1 - E.io(prog(t, 17.65, .7)));
      const cp = home.clone().lerp(c1.clone().add(V(-.35, .25, 3.7)), kin), cl = look.clone().lerp(c1, kin); cp.z -= .15 * prog(t, 13, 6);
      const dv = prog(t, 19.95, .55);
      if (t < 12.7) { const k = E.io(prog(t, 9.98, .95)) * .35 + E.out(prog(t, 10.1, .85)) * .65, a = pose(V(0, .22, 6.12), Q(0, 0, .06), .5), rest = lockHero(t, 10, .4); const m = mix(a, rest.o, k); m.q.multiply(Q(0, (1 - k) * -Math.PI * 4, 0)); if (k >= 1 || t > 10.6) { line.visible = true; line.set(V(rest.top.x, 3.4, 0), m.p.clone().lerp(V(rest.top.x, 3.4, 0), .4), m.p.clone().add(V(0, 0, .02))); }
        const go = E.io(prog(t, 12.25, .75)); if (go > 0) { line.visible = go < .02; const to = W2(slot(0, 0), 0); const n = mix(m, to, go); n.q.multiply(Q(0, go * Math.PI * 2, 0)); n.p.z += Math.sin(go * Math.PI) * 1.2; setHero(n); } else setHero(m);
        if (k > .3) hero.f.material.map = hNum; if (go > .5) hero.f.material.map = hUI; else if (go > 0) hero.f.material.map = hNum; }
      else { hero.f.material.map = hUI; const go = E.io(prog(t, 12.25, .75)); let p = slot(0, 0), rz = 0, lift = 0, rx = 0;
        const d1 = E.io(prog(t, 15.05, .9)), d3 = E.io(prog(t, 18.1, .85)); if (t > 15) { p = slot(0, 0).lerp(s1, d1); lift = Math.min(E.out(prog(t, 14.95, .2)), 1 - E.in(prog(t, 15.9, .12))); rz = -.22 * Math.sin(d1 * Math.PI); } if (t > 18) { p = s1.clone().lerp(s2, d3); lift = Math.min(E.out(prog(t, 18, .2)), 1 - E.in(prog(t, 18.9, .12))); rz = -.22 * Math.sin(d3 * Math.PI); }
        p.z += lift * .42; if (go < 1) { const m = mix(lockHero(t, 10, .4).o, W2(slot(0, 0)), go); m.q.multiply(Q(0, go * Math.PI * 2, 0)); m.p.z += Math.sin(go * Math.PI) * 1.2; setHero(m); if (go < .5) hero.f.material.map = hNum; } else setHero(W2(p, rz, rx));
        cur.visible = t > 14.2; const grab = V(.18, -.62, .1), off = V(2.6, -2.4, .7), at = p.clone().add(V(grab.x, grab.y, .16)); cur.position.copy(t < 15 ? off.clone().lerp(at, E.io(prog(t, 14.2, .7))) : at); cur.position.z += .06;
        if (t > 16.05 && t < 17.9) { const st = t < 16.4 ? 0 : t < 16.95 ? 0 : t < 17.45 ? 1 : 2, xs = [-.33, -.06, .21], a = V(s1.x + xs[st] * .9 , s1.y - .93, .3); const pv = st ? V(s1.x + xs[st - 1] * .9, s1.y - .93, .3) : at; const ts = [16.1, 16.6, 17.1][st]; cur.position.copy(pv.clone().lerp(a, E.io(prog(t, ts, .36)))); }
        if (t >= 17.55 && t < 18) cur.position.lerp(at, E.io(prog(t, 17.55, .4))); if (t > 19.05) cur.position.lerp(V(4.6, -2.8, .6), E.io(prog(t, 19.1, .6)));
        const press = Math.max(...[15, 16.5, 17, 17.5, 18].map(q => Math.max(0, 1 - Math.abs(t - q) / .09))); cur.scale.setScalar(.36 * (1 - .16 * press));
        const steps = t < 15.95 ? null : (t >= 16.5) + (t >= 17) + (t >= 17.5); hUI.paint(t >= 19 ? { ready: 1 } : steps == null ? {} : { steps });
        ui.paint(t < 15.5 ? 4 : 3, t < 15.95 ? 3 : t < 18.5 ? 4 : 3, t < 18.95 ? 2 : 3);
        const pk = E.back(prog(t, 19.25, .35)); pill.visible = t > 19.25; pill.position.set(2.015, -1.68, .3); pill.scale.setScalar(Math.max(.01, pk)); pill.rotation.z = -.04; }
      cards.forEach(c => { const k = E.out(prog(t, 12.55 + c.d, .5)); c.t.position.copy(c.to); c.t.position.z += (1 - k) * 2.2; c.t.position.y += (1 - k) * 1.2; c.t.rotation.set((1 - k) * -.8, 0, (1 - k) * .4); c.t.visible = t > 12.5 + c.d; });
      if (dv > 0) { const h = hero.position.clone(), n = V(0, 0, 1).applyQuaternion(hero.quaternion), d0 = cp.distanceTo(h), d = d0 * Math.pow(.075 / d0, E.io(dv) * .5 + dv * dv * .5), al = E.out(prog(dv, 0, .75)); const from = cp.clone().sub(h).normalize().lerp(n, al).normalize(); cp.copy(h).addScaledVector(from, d); cl.lerp(h, al); if (al >= 1) cl.copy(h); }
      portal.visible = t > 19.4; portal.position.copy(hero.position).addScaledVector(V(0, 0, 1).applyQuaternion(hero.quaternion), .004); portal.quaternion.copy(hero.quaternion); portal.scale.setScalar(hero.scale.x);
      aim(cp, cl); light(V(kin > .5 ? 1.2 : .8, 0, 0), 5.6, -3.4, 5.6, 7.5); film.aperture = dv > 0 ? .001 : lerp(.03, .05, kin); if (t < 10.4) film.focus = lerp(3, 9, prog(t, 10, .4));
      storm.visible = t < 10.8;
    } else if (t < 25.75) { world.C.visible = true; setBG(C.butter, .5, .5); aim(V(0, 0, 9 - .3 * prog(t, 20.5, 5)), V(0, 0, 0)); light(V(1, 0, 0), 4.6, -3.6, 5, 7.5);
      const k = E.back(prog(t, 20.5, .8)), sp = prog(t, 24.95, .8), fl = E.io(clamp(sp / .62)); phone.visible = sp < .31; hero.visible = !phone.visible;
      const press = clamp(1 - Math.abs(t - 23) / .14), P = t >= 23.2; const pop = a => clamp(E.back(prog(t, a, .3)), 0, 1.2); scr.paint({ m: +pop(21.5).toFixed(3), press: +press.toFixed(2), paid: P ? +E.back(prog(t, 23.2, .3)).toFixed(3) : 0, r: +pop(24).toFixed(3) });
      touch.visible = t > 22.7 && t < 23.3; touch.scale.setScalar(1.6 - .7 * clamp(press + .0)); touch.material.opacity = .55 * clamp(press * 1.4);
      const px = 1.95, bz = .03 * Math.exp(-8 * (t - 21.5)) * Math.sin(60 * (t - 21.5)) * (t > 21.5); phone.position.set(px, lerp(-6, -.02, k) + .03 * Math.sin(t * 1.4), 0); phone.rotation.set(.02, lerp(-1.6, -.3, E.out(prog(t, 20.5, 1.05))) + .16 * prog(t, 21.4, 3.5) - fl * Math.PI, -.05 + .05 * k + bz); phone.scale.setScalar(.95);
      if (hero.visible) { const g = E.in(prog(sp, .4, .6)); const z = lerp(0, 7.867, E.io(prog(sp, .35, .65))); setHero(pose(V(px * (1 - E.io(prog(sp, .3, .55))), lerp(1.6, .4833, E.io(prog(sp, .3, .6))), z), Q(0, -.14 * (1 - g) + Math.PI - fl * Math.PI, 0), lerp(2.4, 1.0, g))); hero.f.material.map = hUI; hUI.paint({ ready: 1 }); hero.b.material.map = hNum; }
    } else if (t < 31) { world.D.visible = true; setBG(C.blush, .6, .5);
      const an = V(camHome.x + TX.Camera_01, -.2, .62), sg = swing(t, 26.6, .0) + .16 * Math.exp(-1.2 * Math.max(0, t - 26.2)) * Math.sin(5 * (t - 26.2)) * (t > 26.2); const hp = an.clone().add(V(Math.sin(sg) * .2, -Math.cos(sg) * .2, .02)); setHero(pose(hp, Q(0, 0, sg), .6)); hero.f.material.map = hUI; hUI.paint({ ready: 1 }); line.visible = true; line.set(V(an.x + .205, .17, -.1), V(an.x + .06, -.1, .45), an.clone().add(V(0, .02, 0)), hp.clone().add(V(0, 0, .02)));
      grid.forEach(([n, x, y], i) => { const b = 26.5 + ((i * 2) % 9) * .0; const hop = [27, 27.5, 28, 28.5, 29, 29.5].reduce((a, q, j) => a + ((i + j) % 3 === 0 && t > q && t < q + .26 ? Math.sin(Math.PI * (t - q) / .26) * .13 : 0), 0); const m = place(n, world.D, SX + x, y + hop, -.35, n === 'Camera_01' ? .12 : [.25, -.15, -.25][i % 3], 0, hop * .3 * (i % 2 ? 1 : -1)); if (n === 'Camera_01') { m.scale.setScalar(1.4); m.position.y = y; m.rotation.z = 0; } });
      tidy.forEach(o => { const f = E.io(prog(t, o.d, .45)), sw = .1 * Math.sin(3.4 * t + o.i * 1.7) * Math.exp(-.35 * (t - 26)) + .12 * Math.exp(-3 * Math.max(0, t - o.d - .4)) * Math.sin(9 * (t - o.d)) * (t > o.d + .4); const a = V(o.x, o.y, .62), p = a.clone().add(V(Math.sin(sw) * .17, -Math.cos(sw) * .17, .02)); o.t.position.copy(p); o.t.rotation.set(0, f * Math.PI, f > .5 ? -sw : sw); o.s.set(V(o.x, o.y + .06, .3), a.clone().add(V(0, .015, 0)), p); });
      const pk = E.io(prog(t, 25.75, 1.45)), h0 = V(hp.x, hp.y - .29, hp.z), end = V(0, -.1, 14.2 - .5 * prog(t, 27, 3)), c0 = V(h0.x, h0.y, h0.z + .5); const d = .5 * Math.pow(13 / .5, pk), q = (d - .5) / 12.5, p = c0.clone().lerp(end, q), l = h0.clone().lerp(V(0, -.1, 0), q);
      const z = prog(t, 29.95, 1.0); if (z > 0) { const e = E.io(z), D0 = p.distanceTo(LENS), dd = D0 * Math.pow(.62 / D0, e), al = E.out(prog(z, 0, .8)); const dir = p.clone().sub(LENS).normalize().lerp(V(Math.sin(.12), 0, Math.cos(.12)), al).normalize(); p.copy(LENS).addScaledVector(dir, dd); l.lerp(LENS, al); }
      aim(p, l); light(V(SX - .8, 0, 0), 5.6, -4, 5.6, 7.5); film.aperture = Math.min(.045, film.focus * .012);
      film.iris = 1 - E.in(prog(t, 30.68, .27));
    } else { world.B.visible = true; board.visible = false; setBG(C.spruce, .5, .55); aim(V(0, 0, 9 - .25 * prog(t, 31, 5)), V(0, 0, 0)); light(V(.8, 0, 0), 5, -3.4, 5.6, 7.5); film.flash = 1.6 * Math.exp(-(t - 31) * 18); film.iris = E.out(prog(t, 31, .4));
      const r = lockHero(t, 30.7, .45); setHero(r.o); hero.f.material.map = hNum; line.visible = true; line.set(V(r.top.x, 3.4, 0), r.o.p.clone().lerp(V(r.top.x, 3.4, 0), .4), r.o.p.clone().add(V(0, 0, .02))); }
    if (storm.visible) for (const s of slips) { const k = E.out(prog(t, s.t - .42, .42)), b = Math.max(0, t - DROP), e = 1 - k; s.m.visible = t > s.t - .42; if (b > 0) { const r = s.bv * b * (1 + b); s.m.position.set(s.x + Math.cos(s.ba) * r * .6, s.y + Math.sin(s.ba) * r * .6 - b * b * 2, s.z - .12 + r * .1); s.m.rotation.set(s.ax * b * 3, s.ay * b * 3, s.rz + s.ax * b); } else { s.m.position.set(lerp(s.fx, s.x, k), lerp(s.fy, s.y, k), s.z + e * .7); s.m.rotation.set(s.ax * e * .35, s.ay * e * .35, s.rz + e * 1.2); } }
    T.update(t, film.focus > 5 ? film.focus : Math.min(film.focus, 5)); T.g.visible = !(t > 9.3 && t < 10) ;
  };
  function lockHero(t, t0, A) { const top = V(2.9, 2.35, .35), a = swing(t, t0 + .25, A, 3.1, .95), L = 1.25; return { top, o: pose(V(top.x + Math.sin(a) * L, top.y - Math.cos(a) * L, .35), Q(0, .1 * Math.cos(t * 1.3), a), 1.75) }; }

  // Fast moves get more sub-samples; held shots need only enough for soft shadows and edges.
  const FAST = [[3.8, 4.6, 16], [6.8, 10, 12], [10, 11, 24], [12.3, 13.1, 20], [15, 16.6, 14], [17.6, 19, 14], [19.9, 20.6, 32], [20.5, 21.3, 20], [24.9, 25.3, 20], [25.3, 26.6, 32], [26.6, 27.4, 16], [29.9, 31, 24]];
  film.samples = t => { const n = Math.max(10, ...FAST.filter(([a, b]) => t >= a && t < b).map(f => f[2])); return FPS > 30 ? Math.max(8, Math.round(n * .6)) : n; };
  window.shot = (i, n) => { eng.frame(film, i, n || film.samples(i / FPS)); return canvas.toDataURL('image/jpeg', .95); };
};
