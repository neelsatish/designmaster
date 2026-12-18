// The hero scene (WebGL2), drawn over the misty sky (stars.js) and the planet (chart.js):
// - a wide, calm ocean seen from just above the water: each pixel's ray meets the sea, whose height is long swells in
//   sets plus a soft ruffle in wind patches (glassy slicks between rougher stretches); the water reflects the misty sky (Fresnel), lets a little light through the crests, and fades into
//   haze toward the horizon;
// - the planet glows through the mist and lays a broken path of glints on the water;
// - a twisting ribbon of the four stripes falls out of the sky into the sea, softened by the mist, with its reflection;
// - glass shards that break around the cursor while it moves, and settle when it stops;
// - a meteor now and then, and a fine film grain.
// The sky stays mostly transparent, so the stars and the planet show through behind the haze and the ribbon.
// It pauses off screen and in a hidden tab, and draws one still frame under reduced motion.

import { SKY } from './sky.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;      // render target size (px)
uniform float uTime;
uniform vec2 uMouse;    // 0..1, y up, smoothed
uniform float uShatter; // 0..1, how broken the glass is (rises while the cursor moves)
uniform float uHz;      // horizon height (0..1 from the bottom)
uniform vec3 uPlanet;   // planet centre (0..1, y up) and radius (in screen heights)
uniform float uRib;     // where the ribbon falls (0..1 across)

const vec3 NAVY = vec3(0.173, 0.298, 0.486), GOLD = vec3(0.831, 0.675, 0.392);
const vec3 ORNG = vec3(0.894, 0.392, 0.204), RED = vec3(0.800, 0.141, 0.204), INK = vec3(0.949, 0.914, 0.839);
const vec3 BG = vec3(0.078, 0.078, 0.078);   // Zen Linen background, #141414
const vec3 GLOW = vec3(1.0, 0.84, 0.68);     // the planet's light through the mist
const float F = 1.1;                         // focal length, in screen heights
const float CAM = 3.0;                       // eye height above the water (m)
${SKY}

float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p + n * 19.0)); }
float vn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * vn(p); p = p * 2.07 + 1.7; a *= 0.5; } return s; }

// ---- the sea's height (m) at world point q (m): long, slow swells rolling in (with a cross swell that lifts and
// flattens them in sets), and a soft ruffle the wind lays down in patches: glassy slicks between rougher stretches
float swell(vec2 q, float t){
  float set = 0.75 + 0.25 * sin(dot(q, vec2(0.02, 0.012)) - t * 0.12);   // swells come in sets
  return set * (1.3 * sin(dot(q, vec2(0.1, 0.995)) * 0.085 - t * 0.42)
              + 0.6 * sin(dot(q, vec2(-0.3, 0.95)) * 0.14 - t * 0.55 + 1.3))
       + 0.35 * sin(dot(q, vec2(0.62, 0.78)) * 0.21 - t * 0.7 + 2.1);
}
float wind(vec2 q, float t){   // 0 glassy .. 1 ruffled, in broad drifting patches
  return smoothstep(0.25, 0.65, fbm(q * vec2(0.012, 0.02) + vec2(t * 0.012, 0.0)));
}
float seaH(vec2 q, float t, float detail){
  float c = fbm(q * vec2(0.22, 0.34) + vec2(t * 0.06, -t * 0.2)) * 0.75 + fbm(q * vec2(0.6, 0.9) - vec2(t * 0.1, t * 0.3)) * 0.25;
  return swell(q, t) + detail * (0.1 + 0.3 * wind(q, t)) * (c - 0.47);
}

// the ribbon falls out of the sky into the sea, turning over as it falls. x of its centre at height y:
float ribX(float y, float asp){
  float t = uTime;
  return uRib * asp + 0.06 * sin(y * 4.0 + t * 0.5) + 0.02 * sin(y * 11.0 - t * 0.8) - (y - uHz) * 0.12;
}
// colour (premultiplied) and coverage of the ribbon at screen point p (x in 0..asp, y 0..1)
vec4 ribbon(vec2 p, float asp){
  float t = uTime;
  float tw = sin(p.y * 6.5 - t * 0.6 + 0.8);                 // twist
  float w = 0.05 * (0.16 + 0.84 * abs(tw));                  // apparent half width
  float d = (p.x - ribX(p.y, asp)) / w;                      // -1..1 across the ribbon
  if (abs(d) > 1.0) return vec4(0.0);
  float u = tw > 0.0 ? d : -d;                               // the stripe order flips when it turns over
  float k = (u + 1.0) * 2.0;                                 // 0..4: four stripes
  int i = int(clamp(floor(k), 0.0, 3.0));
  vec3 c = i == 0 ? NAVY * 1.5 : i == 1 ? GOLD : i == 2 ? ORNG : RED;
  float gap = smoothstep(0.0, 0.07, fract(k)) * smoothstep(1.0, 0.93, fract(k));
  float face = 0.4 + 0.6 * abs(tw);                          // edge-on parts are darker
  float lit = 0.8 + 0.3 * cos(p.y * 6.5 - t * 0.6 + 0.8) * tw; // light rolls along the fold
  float sheen = pow(max(0.0, 1.0 - abs(d + 0.35)), 8.0) * 0.4 * abs(tw);
  vec3 col = c * face * lit * (0.5 + 0.5 * gap) + INK * sheen;
  col = mix(col, skyC(0.0), 0.18 + 0.6 * exp(-max(p.y - uHz, 0.0) * 9.0)); // seen through the mist, which swallows it near the water
  float a = smoothstep(1.0, 0.85, abs(d));
  return vec4(col * a, a);
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  float asp = uRes.x / uRes.y;
  vec2 uv = fc / uRes;
  float t = uTime;

  // ---- glass shatter round the cursor: cells near it slide apart; their edges catch the light
  vec2 sp = uv * vec2(asp, 1.0);
  vec2 mp = uMouse * vec2(asp, 1.0);
  float near = exp(-pow(length(sp - mp) / 0.2, 2.0)) * uShatter;
  vec2 g = floor(sp * 10.0), f = fract(sp * 10.0);
  float f1 = 9.0, f2 = 9.0; vec2 cell = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o2 = vec2(x, y), pt = o2 + h22(g + o2);
    float dd = length(pt - f);
    if (dd < f1) { f2 = f1; f1 = dd; cell = g + o2; } else if (dd < f2) f2 = dd;
  }
  vec2 shard = (h22(cell + 3.0) - 0.5) * 0.05 * near;
  float crack = (1.0 - smoothstep(0.0, 0.04, f2 - f1)) * near;
  uv += shard;

  vec2 par = (uMouse - 0.5) * vec2(0.03, 0.012);            // parallax
  vec2 p = vec2(uv.x * asp, uv.y);
  vec4 col = vec4(0.0);                                      // premultiplied
  vec2 pc = vec2(uPlanet.x * asp - par.x * 0.6, uPlanet.y);  // the planet, as seen from here
  float R = uPlanet.z;
  // the direction to the planet, for its glints on the water
  vec3 Lp = normalize(vec3(pc.x - asp * 0.5, pc.y - uHz, F));

  if (uv.y > uHz) {
    // ---- sky: a thin veil of mist (thicker at the horizon) over the stars and the planet, the planet's glow, the ribbon
    float s = uv.y - uHz;
    // the planet is far off, so the air between thickens toward the horizon and washes it out
    float veil = 0.36 + 0.22 * smoothstep(0.35, 0.0, s) + 0.3 * exp(-s * 18.0);
    col = vec4(skyC(s) * veil, veil);
    float d = length(p - pc);
    float halo = (exp(-max(d - R, 0.0) / (R * 0.25)) * 0.12 + exp(-max(d - R, 0.0) / (R * 1.6)) * 0.1) * smoothstep(R * 0.85, R * 1.1, d);
    col.rgb += GLOW * halo;
    vec4 rb = ribbon(p + vec2(par.x, 0.0), asp);
    col = rb + col * (1.0 - rb.a);
    // now and then a meteor: a short streak that burns out (one every 7 s, in a new place each time), high up
    float k = floor(t / 7.0), lt = fract(t / 7.0) * 7.0;
    vec2 m0 = vec2((0.25 + 0.6 * h21(vec2(k, 1.0))) * asp, uHz + 0.45 + 0.3 * (1.0 - uHz) * h21(vec2(k, 2.0)));
    vec2 dir = normalize(vec2(-0.9, -0.42)), head = m0 + dir * lt * 0.9;
    vec2 rel = p - head; float along = -dot(rel, dir), off = abs(dot(rel, vec2(-dir.y, dir.x)));
    float life = smoothstep(0.0, 0.1, lt) * smoothstep(0.7, 0.35, lt);
    float trail = smoothstep(0.22, 0.0, along) * step(0.0, along) * exp(-off * off * 2.0e5) * life;
    col += vec4(INK, 1.0) * trail * 0.7 * (1.0 - col.a);
  } else {
    // ---- sea: trace the ray from the eye down to the water
    float depth = uHz - uv.y;                                  // 0 at the horizon
    vec3 rd = normalize(vec3(p.x - asp * 0.5 + par.x * 2.0, -max(depth, 1e-4), F));
    float dist = CAM / -rd.y;
    vec2 q = rd.xz * dist;
    float detail = exp(-dist / 55.0);
    float h = seaH(q, t, detail);
    float e = 0.06 + dist * 0.004;
    vec3 n = normalize(vec3(-(seaH(q + vec2(e, 0.0), t, detail) - h) / e, 1.0, -(seaH(q + vec2(0.0, e), t, detail) - h) / e));
    float cv = clamp(dot(n, -rd), 0.0, 1.0);
    float fr = 0.02 + 0.98 * pow(1.0 - cv, 5.0);
    vec3 rf = reflect(rd, n);
    vec3 sea = mix(vec3(0.1, 0.14, 0.19), skyC(max(rf.y, 0.0) * F) * 0.9, fr);
    sea += vec3(0.06, 0.09, 0.11) * clamp(h * 0.4 + 0.4, 0.0, 1.0) * (1.0 - fr);  // light through the crests
    // the planet on the water: sharp glints, and a soft column of its glow
    float gg = max(dot(rf, Lp), 0.0);
    sea += GLOW * (pow(gg, 500.0) * 1.3 + pow(gg, 50.0) * 0.06);
    float colw = exp(-pow((p.x - pc.x) / (0.02 + depth * 0.3), 2.0)) * exp(-depth * 3.0);
    sea += GLOW * colw * 0.05;
    // the glassy slicks hold a smoother, paler sky; thin streaks of foam lie along the wind in the rough patches
    float wd = wind(q, t);
    sea = mix(sea, skyC(0.05) * 0.8, (1.0 - wd) * fr * 0.25);
    sea += vec3(0.75, 0.8, 0.85) * smoothstep(0.78, 0.95, vn(q * vec2(0.6, 0.08) + vec2(0.0, t * 0.05))) * wd * smoothstep(0.2, 0.9, h) * detail * 0.07;
    // the ribbon's reflection, broken by the waves
    float wob = n.x * (0.05 + depth * 0.2);
    vec4 rr = ribbon(vec2(p.x + par.x + wob, 2.0 * uHz - uv.y), asp);
    sea = mix(sea, rr.rgb / max(rr.a, 1e-3) * 0.55, rr.a * 0.6 * exp(-depth * 4.0) * fr);

    // haze over the far water, then a crisp horizon
    sea = mix(sea, skyC(0.0) * 0.78, 1.0 - exp(-dist * 0.011));
    sea += skyC(0.0) * exp(-depth * 900.0) * 0.12;
    // the last stretch of sea darkens into the page
    sea = mix(sea, BG, smoothstep(0.16, 0.0, uv.y));
    col = vec4(sea, 1.0);
  }

  // ---- mist: thin, drifting along the horizon
  float fy = uv.y - uHz;
  float band = exp(-pow(fy / 0.025, 2.0)) + 0.5 * exp(-pow((fy - 0.04) / 0.05, 2.0));
  float fogN = fbm(vec2(p.x * 1.4 - t * 0.03 + par.x * 3.0, fy * 6.0)) * 0.7 + fbm(vec2(p.x * 3.2 + t * 0.05, fy * 10.0 + 4.0)) * 0.3;
  float fog = smoothstep(0.3, 0.8, fogN) * band * 0.45;
  col = col * (1.0 - fog) + vec4(skyC(0.02), 1.0) * fog;

  // ---- shards: bright cracks, a faint sheen on each moved cell
  float sa = clamp(crack * 0.7 + near * 0.08 * h21(cell), 0.0, 1.0);
  col = col * (1.0 - sa) + vec4(INK, 1.0) * sa;

  // ---- film grain
  col.rgb += (h21(fc + fract(t * 7.31) * 113.0) - 0.5) * 0.03 * col.a;
  o = col;
}`;

export function createScene(canvas) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uTime = U('uTime'), uMouse = U('uMouse'), uShatter = U('uShatter'), uHz = U('uHz'), uPlanet = U('uPlanet'), uRib = U('uRib');

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = [0.5, 0.5], target = [0.5, 0.5];
  let shatter = 0, energy = 0, last = null;
  let hz = 0.6, planet = [0.7, 0.8, 0.08], rib = 0.5;
  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
    if (last) energy = Math.min(1, energy + Math.hypot(x - last[0], y - last[1]) * 6);
    last = [x, y]; target[0] = x; target[1] = y;
  });

  // a little under CSS resolution (sharper on high-density screens): the mist hides it, and the sea stays cheap
  const scale = () => Math.min(devicePixelRatio || 1, 1.5) * 0.75;
  function size() {
    const k = scale();
    const w = Math.max(1, Math.round(canvas.clientWidth * k)), h = Math.max(1, Math.round(canvas.clientHeight * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
  }
  let raf = 0, t0 = performance.now(), visible = true;
  function frame(now) {
    raf = 0;
    size();
    mouse[0] += (target[0] - mouse[0]) * 0.06; mouse[1] += (target[1] - mouse[1]) * 0.06;
    shatter += (energy - shatter) * 0.12; energy *= 0.94;   // breaks while moving, settles when still
    gl.uniform1f(uTime, reduce ? 4 : (now - t0) / 1000);
    gl.uniform2f(uMouse, mouse[0], mouse[1]);
    gl.uniform1f(uShatter, reduce ? 0 : shatter);
    gl.uniform1f(uHz, hz);
    gl.uniform3f(uPlanet, ...planet);
    gl.uniform1f(uRib, rib);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', kick);
  kick();
  return {
    // horizon (0..1 from the bottom); planet centre (0..1, y up) and radius (screen heights); ribbon x (0..1).
    // All measured from the layout.
    place(h, pl, rx) { hz = h; planet = pl; rib = rx; kick(); },
  };
}
