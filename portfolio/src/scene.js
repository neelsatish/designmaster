// The hero scene (WebGL2), drawn over the stars and the planet:
// - a sea below the horizon, with waves that shift with the mouse (parallax);
// - fog drifting along the horizon, lit warm on the planet's side;
// - a twisting ribbon of the four stripes falling out of the sky into the sea, mirrored, with rings where it lands;
// - glass shards that break around the cursor while it moves, and settle when it stops;
// - a meteor now and then;
// - an ordered dither pass over everything, drawn at half resolution so the dither reads as pixels.
// The sky stays transparent, so the stars and the planet show through behind the fog and the ribbon.
// It pauses off screen and in a hidden tab, and draws one still frame under reduced motion.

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
uniform vec2 uPlanet;   // planet centre (0..1, y up), for the glitter path and the fog light
uniform float uRib;     // where the ribbon falls (0..1 across)

const vec3 NAVY = vec3(0.176, 0.247, 0.561), GOLD = vec3(0.949, 0.702, 0.239);
const vec3 ORNG = vec3(0.925, 0.416, 0.173), RED = vec3(0.780, 0.208, 0.176), INK = vec3(0.949, 0.914, 0.839);
const vec3 BG = vec3(0.043, 0.047, 0.090);

float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p + n * 19.0)); }
float vn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
float bayer(vec2 p){
  const float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  ivec2 q = ivec2(mod(p, 4.0)); return (m[q.y * 4 + q.x] + 0.5) / 16.0;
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
  float a = smoothstep(1.0, 0.85, abs(d));
  return vec4(col * a, a);
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  float asp = uRes.x / uRes.y;
  vec2 uv = fc / uRes;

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
  float px = uPlanet.x * asp - par.x * 0.6;                  // the planet, as seen from here

  if (uv.y > uHz) {
    // ---- sky: transparent, the ribbon only
    col = ribbon(p + vec2(par.x, 0.0), asp);
    // now and then a meteor: a short streak that burns out (one every 7 s, in a new place each time)
    float k = floor(uTime / 7.0), lt = fract(uTime / 7.0) * 7.0;
    vec2 m0 = vec2((0.25 + 0.6 * h21(vec2(k, 1.0))) * asp, uHz + 0.3 + 0.25 * h21(vec2(k, 2.0)));
    vec2 dir = normalize(vec2(-0.9, -0.42)), head = m0 + dir * lt * 0.9;
    vec2 rel = p - head; float along = -dot(rel, dir), off = abs(dot(rel, vec2(-dir.y, dir.x)));
    float life = smoothstep(0.0, 0.1, lt) * smoothstep(0.7, 0.35, lt);
    float trail = smoothstep(0.22, 0.0, along) * step(0.0, along) * exp(-off * off * 2.0e5) * life;
    col += vec4(INK, 1.0) * trail * 0.85 * (1.0 - col.a);
  } else {
    // ---- sea: waves stretched along the horizon, finer with distance
    float depth = uHz - uv.y;                                  // 0 at the horizon
    float zz = 0.08 / (depth + 0.006);
    vec2 wp = vec2((p.x - asp * 0.5 + par.x * 2.0) * zz * 3.0, zz * 12.0 + uTime * 0.5);
    float hgt = fbm(wp + vec2(uTime * 0.08, 0.0)) * 0.65 + fbm(wp * 2.1 - vec2(uTime * 0.15, uTime * 0.3)) * 0.35;
    float fade = smoothstep(0.0, 0.03, depth);                 // waves too fine to see melt into a sheen at the horizon
    hgt = mix(0.5, hgt, fade);
    vec3 sea = mix(vec3(0.13, 0.11, 0.20), vec3(0.025, 0.03, 0.07), smoothstep(0.0, 0.3, depth));
    sea *= 0.55 + 0.9 * hgt;
    // the planet's light on the water: a column under it, broken into glints by the waves
    float wcol = 0.035 + depth * 0.5;
    float colw = exp(-pow((p.x - px) / wcol, 2.0)) * smoothstep(0.4, 0.05, depth);
    float glint = smoothstep(0.56, 0.74, hgt) * colw;
    sea += mix(ORNG, GOLD, smoothstep(0.6, 0.8, hgt)) * glint * 0.85 + ORNG * colw * 0.05 * (1.0 - depth * 2.0);
    // the ribbon's reflection, broken by the same waves
    float wob = (hgt - 0.5) * (0.02 + depth * 0.12);
    vec4 rr = ribbon(vec2(p.x + par.x + wob, 2.0 * uHz - uv.y), asp);
    sea = mix(sea, rr.rgb / max(rr.a, 1e-3) * 0.6, rr.a * 0.7 * exp(-depth * 4.0) * (0.6 + 0.8 * hgt));
    // rings spreading out where the ribbon meets the water
    float bx = ribX(uHz, asp) - par.x;
    float e = length(vec2(p.x - bx, depth * 5.0));
    float ring = max(0.0, sin(e * 70.0 - uTime * 2.5)) * exp(-e * 7.0) * smoothstep(0.0, 0.03, e);
    sea += GOLD * ring * 0.35;
    // the horizon: a thin bright line
    sea += mix(GOLD, INK, 0.3) * exp(-depth * 500.0) * 0.4;
    col = vec4(sea, 1.0);
  }

  // ---- fog: thin, drifting along the horizon, warm on the planet's side
  float fy = uv.y - uHz;
  float band = exp(-pow(fy / 0.03, 2.0)) + 0.6 * exp(-pow((fy - 0.05) / 0.05, 2.0));
  float fogN = fbm(vec2(p.x * 1.4 - uTime * 0.03 + par.x * 3.0, fy * 6.0)) * 0.7 + fbm(vec2(p.x * 3.2 + uTime * 0.05, fy * 10.0 + 4.0)) * 0.3;
  float fog = smoothstep(0.35, 0.8, fogN) * band * 0.5;
  vec3 fogC = mix(vec3(0.22, 0.22, 0.38), vec3(0.95, 0.6, 0.35), exp(-pow((p.x - px) / 0.5, 2.0)) * 0.6);
  col = col * (1.0 - fog) + vec4(fogC, 1.0) * fog;

  // ---- shards: bright cracks, a faint sheen on each moved cell
  float sa = clamp(crack * 0.7 + near * 0.08 * h21(cell), 0.0, 1.0);
  col = col * (1.0 - sa) + vec4(INK, 1.0) * sa;

  // ---- dither: snap colour to a few levels with a 4x4 ordered pattern, on the solid parts only
  vec3 rgb = col.rgb / max(col.a, 1e-3);
  float d = bayer(fc) - 0.5;
  vec3 q = floor(rgb * 8.0 + d + 0.5) / 8.0;
  rgb = mix(rgb, q, smoothstep(0.4, 0.7, col.a));
  o = vec4(rgb * col.a, col.a);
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
  let hz = 0.36, planet = [0.72, 0.7], rib = 0.56;
  addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
    if (last) energy = Math.min(1, energy + Math.hypot(x - last[0], y - last[1]) * 6);
    last = [x, y]; target[0] = x; target[1] = y;
  });

  const SCALE = 0.5; // half resolution: the dither reads as pixels, and it stays cheap
  function size() {
    const w = Math.max(1, Math.round(canvas.clientWidth * SCALE)), h = Math.max(1, Math.round(canvas.clientHeight * SCALE));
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
    gl.uniform2f(uPlanet, planet[0], planet[1]);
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
    // horizon (0..1 from the bottom) and planet centre (0..1, y up), measured from the layout
    place(h, px, py, rx) { hz = h; planet = [px, py]; rib = rx; kick(); },
  };
}
