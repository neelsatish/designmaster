// The hero scene (WebGL2), drawn over the misty sky (stars.js) and the planet (chart.js):
// - a wide, calm ocean seen from just above the water: each pixel's ray meets the sea, whose height is a few long swells
//   plus fine chop; the water reflects the misty sky (Fresnel), lets a little light through the crests, and fades into
//   haze toward the horizon;
// - the planet glows through the mist and lays a broken path of glints on the water;
// - a lone figure wades in that path (desktop only), with ripples round them and a dim reflection;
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
uniform vec3 uFig;      // the wading figure: x, y of the waterline (0..1, y up) and height (screen heights); 0 = none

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

// ---- the sea's height (m) at world point q (m): three long swells rolling in, and chop that fades with distance
float swell(vec2 q, float t){
  return 1.10 * sin(dot(q, vec2(0.14, 0.99)) * 0.12 - t * 0.55)
       + 0.55 * sin(dot(q, vec2(-0.34, 0.94)) * 0.2 - t * 0.75 + 1.3)
       + 0.30 * sin(dot(q, vec2(0.52, 0.85)) * 0.31 - t * 0.9 + 2.1);
}
float seaH(vec2 q, float t, float detail){
  float c = fbm(q * 0.42 + vec2(t * 0.10, -t * 0.32)) * 0.65 + fbm(q * 1.1 - vec2(t * 0.2, t * 0.5)) * 0.35;
  return swell(q, t) + detail * 0.42 * (c - 0.47);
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

// the wading figure, seen from behind: head and shoulders out of the water. Signed distance in figure units (1 = height)
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float capsule(vec2 p, vec2 a, vec2 b, float r){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r; }
float person(vec2 l){
  float w = mix(0.16, 0.2, smoothstep(0.0, 0.4, l.y));       // the torso widens to the shoulders
  vec2 q = vec2(abs(l.x) - w, abs(l.y - 0.22) - 0.26);
  float torso = length(max(q + 0.1, 0.0)) + min(max(q.x + 0.1, q.y + 0.1), 0.0) - 0.1;
  float arms = capsule(vec2(abs(l.x), l.y), vec2(0.2, 0.4), vec2(0.235, 0.02), 0.06);
  float head = length((l - vec2(0.0, 0.64)) * vec2(1.0, 0.9)) - 0.095;
  float neck = length(max(abs(l - vec2(0.0, 0.5)) - vec2(0.045, 0.06), 0.0));
  return smin(smin(smin(torso, arms, 0.04), neck, 0.03), head, 0.03);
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
    float veil = 0.2 + 0.5 * exp(-s * 26.0);
    col = vec4(skyC(s) * veil, veil);
    float d = length(p - pc);
    float halo = (exp(-max(d - R, 0.0) / (R * 0.35)) * 0.22 + exp(-max(d - R, 0.0) / (R * 2.2)) * 0.12) * smoothstep(R * 0.85, R * 1.1, d);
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
    sea += GLOW * (pow(gg, 700.0) * 1.8 + pow(gg, 70.0) * 0.07);
    float colw = exp(-pow((p.x - pc.x) / (0.02 + depth * 0.3), 2.0)) * exp(-depth * 3.0);
    sea += GLOW * colw * 0.05;
    // flecks of foam on the nearer crests
    sea += vec3(0.75, 0.8, 0.85) * smoothstep(0.72, 0.9, vn(q * 2.3 + vec2(0.0, t * 0.4))) * smoothstep(0.1, 0.6, h) * detail * 0.12;
    // the ribbon's reflection, broken by the waves
    float wob = n.x * (0.05 + depth * 0.2);
    vec4 rr = ribbon(vec2(p.x + par.x + wob, 2.0 * uHz - uv.y), asp);
    sea = mix(sea, rr.rgb / max(rr.a, 1e-3) * 0.55, rr.a * 0.6 * exp(-depth * 4.0) * fr);

    // ---- the figure: head and shoulders above a bobbing waterline, ripples round them, a dark shape and reflection below
    if (uFig.z > 0.0) {
      float S = uFig.z;
      vec2 l = (p - vec2(uFig.x * asp - par.x * 1.4, uFig.y)) / S;
      float wl = 0.04 * sin(t * 1.3) + 0.025 * sin(l.x * 7.0 + t * 2.1); // the waterline, in figure units
      float px1 = 1.0 / (uRes.y * S);                         // one pixel, in figure units
      float body = person(l - vec2(0.0, wl - 0.05));
      float rip = length(vec2(l.x, (l.y - wl) * 4.0));
      sea += vec3(0.7, 0.76, 0.82) * max(0.0, sin(rip * 13.0 - t * 2.2)) * exp(-rip * 0.9) * smoothstep(0.22, 0.4, rip) * 0.06;
      if (l.y < wl) {
        float under = smoothstep(px1, -px1, body) * smoothstep(-0.25, 0.0, l.y - wl);
        sea *= 1.0 - under * 0.35;
        float mir = person(vec2(l.x + n.x * 0.15, 2.0 * wl - l.y) - vec2(0.0, wl - 0.05));
        sea = mix(sea, vec3(0.32, 0.27, 0.18), smoothstep(px1, -px1, mir) * 0.22 * smoothstep(-0.7, 0.0, l.y - wl));
      } else {
        float cov = smoothstep(px1, -px1, body);
        // lit from the planet's side (upper right), dark on the other
        float lit = smoothstep(-0.16, 0.2, l.x + (l.y - 0.4) * 0.15);
        vec3 jacket = mix(vec3(0.16, 0.13, 0.09), vec3(0.74, 0.6, 0.36), lit);
        vec3 hair = mix(vec3(0.05, 0.045, 0.045), vec3(0.3, 0.26, 0.22), lit * 0.6);
        vec3 fc2 = l.y > 0.56 + wl - 0.05 ? hair : jacket;
        fc2 += GLOW * smoothstep(-0.03, 0.0, body) * cov * smoothstep(0.0, 0.15, l.x) * 0.35; // rim light on the lit edge
        float fd = CAM / ((uHz - uFig.y) / F);                // how far away they stand, for the haze
        fc2 = mix(fc2, skyC(0.0) * 0.78, 1.0 - exp(-fd * 0.011));
        sea = mix(sea, fc2, cov);
      }
    }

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
  const uRes = U('uRes'), uTime = U('uTime'), uMouse = U('uMouse'), uShatter = U('uShatter'), uHz = U('uHz'), uPlanet = U('uPlanet'), uRib = U('uRib'), uFig = U('uFig');

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = [0.5, 0.5], target = [0.5, 0.5];
  let shatter = 0, energy = 0, last = null;
  let hz = 0.6, planet = [0.7, 0.8, 0.08], rib = 0.5, figure = [0, 0, 0];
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
    gl.uniform3f(uFig, ...figure);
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
    // horizon (0..1 from the bottom); planet centre (0..1, y up) and radius (screen heights); ribbon x (0..1);
    // figure waterline x, y (0..1, y up) and height (screen heights; 0 hides it). All measured from the layout.
    place(h, pl, rx, fig) { hz = h; planet = pl; rib = rx; figure = fig; kick(); },
  };
}
