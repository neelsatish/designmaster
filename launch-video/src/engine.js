// Deterministic film renderer. Every frame is a pure function of time, averaged over
// several sub-samples that jitter time (motion blur), lens position (depth of field),
// pixel position (antialiasing) and light position (soft shadows).
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const W = 1920, H = 1080, FPS = globalThis.FILM_FPS || 30;

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const disc = (u, v) => { const r = Math.sqrt(u), a = v * Math.PI * 2; return [r * Math.cos(a), r * Math.sin(a)]; };

export class Engine {
  constructor(canvas, scale = 1) {
    this.w = Math.round(W * scale); this.h = Math.round(H * scale);
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
    r.setPixelRatio(1); r.setSize(this.w, this.h, false);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NoToneMapping;
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(this.w, this.h, { ...opt, depthBuffer: true });
    this.acc = new THREE.WebGLRenderTarget(this.w, this.h, { ...opt, depthBuffer: false });
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vs = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
    this.add = new THREE.ShaderMaterial({ uniforms: { t: { value: this.rt.texture }, k: { value: 1 } }, vertexShader: vs,
      fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ gl_FragColor=vec4(min(texture2D(t,vUv).rgb,vec3(6.))*k,1.); }',
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true });
    this.out = new THREE.ShaderMaterial({ uniforms: { t: { value: this.acc.texture }, seed: { value: 0 }, flash: { value: 0 }, iris: { value: 1 } }, vertexShader: vs, depthTest: false,
      fragmentShader: `uniform sampler2D t; uniform float seed, flash, iris; varying vec2 vUv;
        vec3 neutral(vec3 c){ float s=.88, d=.10; float p=max(c.r,max(c.g,c.b)); if(p<s) return c; float n=1.-(1.-s)*(1.-s)/(p+1.-s-s); c*=n/p; float g=1.-1./(d*(p-n)+1.); return mix(c,vec3(n),g); }
        float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        void main(){ vec3 c=texture2D(t,vUv).rgb; c=c+flash;
        // seven-blade shutter: iris 1 = open, 0 = closed
        if(iris<.999){ vec2 q=(vUv-.5)*vec2(1.7778,1.); float R=iris*1.25, a0=(1.-iris)*1.1, m=-9.; float id=0.; for(int i=0;i<7;i++){ float a=a0+float(i)*.897598; float e=dot(q,vec2(cos(a),sin(a)))-R; if(e>m){ m=e; id=float(i); } }
          float a=a0+id*.897598; float side=dot(q,vec2(-sin(a),cos(a))); vec3 bl=vec3(.018,.024,.022)*(1.+1.6*smoothstep(-.9,.9,side)+3.*exp(-max(m,0.)*140.)); c=mix(c,bl,smoothstep(0.,.003,m)); } vec2 v=vUv-.5; c*=1.-.22*dot(v,v); c=neutral(c);
        c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
        c+=(h(gl_FragCoord.xy+seed*17.)-.5)*.012; gl_FragColor=vec4(c,1.); }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.add); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad);
  }
  async env(url) {
    const t = await new HDRLoader().loadAsync(url); t.mapping = THREE.EquirectangularReflectionMapping;
    const p = new THREE.PMREMGenerator(this.r); const e = p.fromEquirectangular(t).texture; p.dispose(); return e;
  }
  // film: { scene, camera, key, update(t), focus, aperture, flash }
  frame(film, i, N, shutter = 0.5) {
    const r = this.r;
    r.setRenderTarget(this.acc); r.setClearColor(0, 1); r.clear();
    for (let k = 0; k < N; k++) {
      const t = (i + (N > 1 ? shutter * (k + 0.5) / N : 0)) / FPS;
      film.update(t);
      const cam = film.camera, key = film.key;
      cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      const save = cam.position.clone(), j = k + 1;
      const [lx, ly] = disc(halton(j, 2), halton(j, 3));
      const ap = film.aperture * (N > 1 ? 1 : 0), e = cam.projectionMatrix.elements, f = film.focus;
      cam.translateX(lx * ap); cam.translateY(ly * ap);
      if (film.rig) film.rig.position.set(-lx * ap, -ly * ap, 0); // keeps camera-mounted titles in the scene while the lens moves
      e[8] += -e[0] * lx * ap / f + (halton(j, 5) - 0.5) * 2 / this.w * -1;
      e[9] += -e[5] * ly * ap / f + (halton(j, 7) - 0.5) * 2 / this.h * -1;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const ks = key.position.clone(), [ax, ay] = disc((k + 0.5) / N, halton(j, 3));
      const rad = film.lightRadius ?? 1.2;
      key.position.x += ax * rad * (N > 1); key.position.y += ay * rad * 0.6 * (N > 1); key.position.z -= ax * rad * 0.5 * (N > 1);
      r.setRenderTarget(this.rt); r.render(film.scene, cam);
      cam.position.copy(save); key.position.copy(ks);
      this.quad.material = this.add; this.add.uniforms.k.value = 1 / N;
      r.autoClear = false; r.setRenderTarget(this.acc); r.render(this.qs, this.quadCam); r.autoClear = true;
    }
    this.quad.material = this.out; this.out.uniforms.seed.value = i % 97; this.out.uniforms.flash.value = film.flash || 0; this.out.uniforms.iris.value = film.iris ?? 1;
    r.setRenderTarget(null); r.render(this.qs, this.quadCam);
  }
}

// Loads a Poly Haven model, scales it to `size` (largest dimension) and stands it on y=0.
export async function model(name, size) {
  const g = (await new GLTFLoader().loadAsync(`assets/${name}/${name}.gltf`)).scene;
  const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const k = size / Math.max(s.x, s.y, s.z), o = new THREE.Group();
  g.position.set(-c.x * k, -b.min.y * k, -c.z * k); g.scale.setScalar(k); o.add(g);
  o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; const a = m.material;
    if (a.map) a.map.anisotropy = 4;
    // Glass exports as near-black blended or transmissive material; both read as a black hole here.
    if (a.transmission > 0) m.material = new THREE.MeshStandardMaterial({ color: 0x0b1420, roughness: 0.04, metalness: 0.6 });
    else if (a.transparent) { m.castShadow = false; m.material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false }); } } });
  o.userData.size = s.multiplyScalar(k); return o;
}
