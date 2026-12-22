// The hero planet, rendered for real in a fragment shader (WebGL2): a rocky, cratered world in the stripe colours
// (after Neel's Mars reference) on a tilted axis, lit by a sun off to the right, with Saturn-like rings. Per pixel it traces the sphere and the
// ring plane, so the lighting is physical: relief from the terrain, a soft terminator, limb darkening, a warm atmosphere rim, the rings'
// shadow across the planet and the planet's shadow across the rings. The image is still (drawn on resize), so nothing can flicker and it costs nothing while you read.
//
// Geometry is shared with the scan overlay through `view()`: planet radius 1, y up, before the screen roll.

export const ROLL = (26.7 * Math.PI) / 180; // axial tilt on screen: the north pole leans left
export const ELEV = (15 * Math.PI) / 180;   // how far we look down on the ring plane
export const RING_OUT = 2.34;
// ring bands (planet radii), one per area of work: C ring, B ring, A ring, F ring
export const BANDS = [[1.24, 1.52], [1.53, 1.95], [2.03, 2.27], [2.3, 2.34]];

// a point in the un-rolled view frame (planet radii, y up) → screen offset (planet radii, y up)
// the big volcano, placed in view: (x, y) on the disc, before the roll
export const VOLC = [0.3, 0.36];
const toPlanet = (x, y) => {
  const z = Math.sqrt(Math.max(1 - x * x - y * y, 0)), ce = Math.cos(ELEV), se = Math.sin(ELEV);
  return [x, y * ce + z * se, -y * se + z * ce];
};
export const roll = (x, y) => [x * Math.cos(ROLL) - y * Math.sin(ROLL), x * Math.sin(ROLL) + y * Math.cos(ROLL)];

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;      // canvas size in px
uniform float uScale;   // planet radii per px
uniform float uHi;      // highlighted ring band, -1 for none
uniform float uRoll, uElev;
uniform vec2 uAir;       // the horizon below the centre (planet radii), and a planet radius in screen heights

float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
float h11(float x){ return fract(sin(x * 127.1) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h11(i), h11(i + 1.0), f); }

// the stripe palette, weathered: rust lowlands, orange plains, gold dust, navy-grey dark regions
const vec3 RUST = vec3(0.46, 0.17, 0.12), ORNG = vec3(0.80, 0.38, 0.17), GOLD = vec3(0.88, 0.64, 0.34);
const vec3 DUST = vec3(0.93, 0.76, 0.52), DARK = vec3(0.23, 0.18, 0.24);
uniform vec3 uVolc;   // the big volcano's position (planet frame, unit)

vec3 cell3(vec3 p){ vec3 q = floor(p); return vec3(h31(q), h31(q + 17.3), h31(q + 41.7)); }
// craters at one scale: bowl, raised rim, a central peak on the big ones
float craters(vec3 p, float k, float dens){
  vec3 g = floor(p * k), f = fract(p * k);
  float h = 0.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 o = vec3(x, y, z), c = cell3(g + o);
    if (h31(g + o + 5.5) > dens) continue;
    float rad = 0.18 + 0.3 * c.z;
    float d = length(o + c * 0.6 + 0.2 - f) / rad;
    if (d < 1.6) h += (d < 1.0 ? (d * d - 1.0) * 0.9 : 0.0) + 0.45 * exp(-pow((d - 1.0) * 5.0, 2.0)) + (d < 0.25 ? 0.25 * (1.0 - d / 0.25) * c.z : 0.0);
  }
  return h;
}
float height(vec3 P){
  float hgt = fbm(P * 2.2 + 3.0) * 1.2 + fbm(P * 9.0) * 0.25;
  hgt += craters(P, 5.0, 0.35) * 0.12 + craters(P, 13.0, 0.45) * 0.05 + craters(P, 31.0, 0.5) * 0.018;
  // a shield volcano with a caldera
  float dv = acos(clamp(dot(P, uVolc), -1.0, 1.0)) / 0.2;
  hgt += 0.9 * exp(-dv * dv * 1.2) - 0.35 * exp(-pow(dv / 0.16, 2.0));
  // a long rift valley
  vec3 ax = normalize(vec3(0.3, 0.9, -0.3));
  float lr = abs(dot(P, ax)) * 14.0, along = dot(P, normalize(cross(ax, uVolc)));
  hgt -= 0.25 * exp(-lr * lr) * smoothstep(-0.2, 0.2, along) * (1.0 - smoothstep(0.55, 0.8, along)) * (0.7 + 0.6 * vn(P * 40.0));
  return hgt;
}
vec3 albedo(vec3 P, float hgt){
  float n = fbm(P * 4.0 + 11.0), m = fbm(P * 16.0 + 3.0);
  vec3 col = mix(RUST, ORNG, smoothstep(0.35, 0.75, hgt + (n - 0.5) * 0.3));
  col = mix(col, GOLD, smoothstep(0.62, 0.9, n + m * 0.2) * 0.7);
  col = mix(col, DARK, smoothstep(0.52, 0.72, fbm(P * 2.6 + 21.0)) * 0.7);
  col *= 0.8 + 0.35 * smoothstep(-0.3, 0.3, hgt - 0.6);                                 // crater floors and basins darker             // dark albedo regions
  col = mix(col, DUST, smoothstep(0.85, 0.98, abs(P.y)) * 0.6);                           // frosty dust at the poles
  return col * (0.85 + 0.3 * m);
}

// ring optical density at radius r (planet radii), and its colour
float ringDen(float r, float detail){
  float d = 0.0;
  d += smoothstep(1.23, 1.26, r) * (1.0 - smoothstep(1.51, 1.53, r)) * (0.16 + 0.1 * n1(r * 90.0));                       // C ring: faint
  d += smoothstep(1.52, 1.56, r) * (1.0 - smoothstep(1.93, 1.955, r)) * (0.62 + 0.3 * smoothstep(1.6, 1.85, r));           // B ring: dense
  d += smoothstep(2.02, 2.04, r) * (1.0 - smoothstep(2.265, 2.275, r)) * (0.5 - 0.12 * smoothstep(2.1, 2.27, r));           // A ring
  d *= 1.0 - (smoothstep(2.205, 2.212, r) - smoothstep(2.222, 2.229, r));                                                   // Encke gap
  d += 0.55 * (smoothstep(2.3, 2.31, r) - smoothstep(2.33, 2.34, r));                                                       // F ring: thin
  // ringlets: fine radial structure, faded where a pixel spans many of them (no shimmer)
  float fine = 0.7 + 0.3 * n1(r * 420.0), mid = 0.8 + 0.2 * n1(r * 70.0 + 3.0);
  return d * mix(1.0, fine * mid, detail);
}
vec3 ringCol(float r){
  vec3 tan = vec3(0.80, 0.72, 0.58), grey = vec3(0.55, 0.53, 0.52);
  return mix(grey, tan, smoothstep(1.45, 1.65, r)) * (0.9 + 0.2 * n1(r * 33.0));
}

void main(){
  vec2 fc = gl_FragCoord.xy;
  vec2 s = (fc - 0.5 * uRes) * uScale;                  // screen offset in planet radii, y up
  float cr = cos(uRoll), sr = sin(uRoll);
  vec2 q = vec2(s.x * cr + s.y * sr, -s.x * sr + s.y * cr);  // un-rolled
  float ce = cos(uElev), se = sin(uElev);
  vec3 n = vec3(0.0, ce, se);                           // ring plane normal (the axis), un-rolled view frame
  vec3 L = normalize(vec3(0.86, 0.20, 0.36));           // low sunlight from the right, screen frame
  L.xy = vec2(L.x * cr + L.y * sr, -L.x * sr + L.y * cr);
  float px = uScale;

  // planet
  float rr = dot(q, q);
  vec4 planet = vec4(0.0);
  float zs = sqrt(max(1.0 - rr, 0.0));
  if (rr < 1.0 + 4.0 * px) {
    vec3 N = normalize(vec3(q, zs));
    // planet frame: axis is y. Undo the elevation tilt.
    vec3 P = vec3(N.x, N.y * ce + N.z * se, -N.y * se + N.z * ce);
    // relief: the terrain's slope bends the normal (finite differences along two tangents)
    vec3 t1 = normalize(cross(P, vec3(0.0, 1.0, 0.0001))), t2 = cross(P, t1);
    float e = 0.004, h0 = height(P);
    float hx = height(normalize(P + t1 * e)), hy = height(normalize(P + t2 * e));
    vec3 Np = normalize(P - (t1 * (hx - h0) + t2 * (hy - h0)) / e * 0.022);
    vec3 Nv = vec3(Np.x, Np.y * ce - Np.z * se, Np.y * se + Np.z * ce);  // back to the view frame
    vec3 col = albedo(P, h0);

    // light: soft terminator on the sphere, relief from the bent normal, limb darkening
    float ndl = dot(N, L), bdl = dot(Nv, L);
    float diff = smoothstep(-0.15, 0.5, ndl) * clamp(0.25 + 0.95 * bdl, 0.0, 1.3);
    float limb = 0.6 + 0.4 * pow(N.z, 0.45);
    float t = -dot(n, vec3(q, zs)) / dot(n, L);
    float shadow = 1.0;
    if (t > 0.0) { vec3 Rp = vec3(q, zs) + t * L; shadow = 1.0 - 0.4 * clamp(ringDen(length(Rp), 0.0) * 1.4, 0.0, 1.0); }
    vec3 lit = col * (0.015 + 1.35 * diff * limb * shadow);
    // atmosphere: a warm haze on the day-side rim
    float rim = pow(1.0 - N.z, 2.5) * smoothstep(-0.25, 0.45, ndl);
    lit += vec3(1.0, 0.55, 0.28) * rim * 0.45;
    float cov = smoothstep(1.0 + px, 1.0 - px, sqrt(rr));
    planet = vec4(lit, cov);
  }
  // atmosphere glow just outside the limb, sunward
  float rad = sqrt(rr);
  vec3 glow = vec3(0.0);
  if (rad > 0.98) {
    vec2 dir = q / max(rad, 1e-4);
    float sun = smoothstep(-0.3, 0.8, dot(dir, normalize(L.xy)));
    glow = vec3(1.0, 0.5, 0.22) * (exp(-(rad - 1.0) * 30.0) * 0.6 + exp(-(rad - 1.0) * 7.0) * 0.12) * sun;
  }

  // rings: the ray hits the ring plane at z = -y cos e / sin e
  vec4 ring = vec4(0.0);
  float zr = -q.y * ce / se;
  vec3 R = vec3(q, zr);
  float r = length(R);
  float fwr = fwidth(r);                                // derivatives outside any branch (undefined inside)
  bool front = true;
  if (r > 1.2 && r < RING_OUT_GLSL) {
    float detail = clamp(1.0 - fwr * 260.0, 0.0, 1.0);
    float den = ringDen(r, detail);
    // the planet's shadow on the rings
    float b = dot(R, L), c = dot(R, R) - 1.0, disc = b * b - c;
    // the sphere lies toward the sun if the ray to the sun passes within 1 of the centre; a soft penumbra edge
    float dmin = sqrt(max(dot(R, R) - b * b, 0.0));
    float ps = b < 0.0 ? mix(0.12, 1.0, smoothstep(0.9, 1.12, dmin)) : 1.0;
    float lightAmt = 0.25 + 0.75 * abs(dot(n, L));
    vec3 rc = ringCol(r) * (0.35 + 1.1 * lightAmt) * ps;
    float band = -1.0;
    for (int i = 0; i < 4; i++) if (r >= BANDS_GLSL[i].x - 0.01 && r <= BANDS_GLSL[i].y + 0.01) band = float(i);
    if (uHi >= 0.0) { if (band == uHi) { rc = mix(rc, vec3(0.95, 0.70, 0.24), 0.55); den = max(den, 0.35); } else den *= 0.35; }
    float a = clamp(den, 0.0, 0.95);
    ring = vec4(rc, a);
    front = zr > zs || rr >= 1.0;                       // in front of the planet, or beside it
  }

  // composite (premultiplied): back ring, planet, front ring
  vec4 outc = vec4(glow, 0.0);
  outc.a = clamp(max(glow.r, glow.b), 0.0, 1.0);
  if (!front) { outc = vec4(ring.rgb * ring.a, ring.a) + outc * (1.0 - ring.a); }
  outc = vec4(planet.rgb * planet.a, planet.a) + outc * (1.0 - planet.a);
  if (front) { outc = vec4(ring.rgb * ring.a, ring.a) + outc * (1.0 - ring.a); }
  // It stands far beyond the haze: nothing of it shows at the horizon, more of it the higher it reaches. Even there the
  // haze lies over it, so the night side is only a shade darker than the sky and the colour is mostly gone.
  float up = (s.y + uAir.x) * uAir.y;
  float clear = smoothstep(0.03, 0.62, up) * 0.74;
  vec3 c = outc.a > 0.0 ? outc.rgb / outc.a : vec3(0.0);
  float l = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(vec3(l), c, 0.5);
  c = mix(vec3(0.43, 0.395, 0.39), vec3(0.90, 0.79, 0.72), smoothstep(0.0, 0.8, l)) * 0.78 + c * 0.22;
  float a = clamp(outc.a, 0.0, 1.0) * clear;
  o = vec4(c * a, a);
}`;

export function createPlanet(canvas) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const src = FRAG.replace('RING_OUT_GLSL', RING_OUT.toFixed(3))
    .replace('BANDS_GLSL[i]', 'vec2[4](' + BANDS.map(([a, b]) => `vec2(${a.toFixed(3)}, ${b.toFixed(3)})`).join(', ') + ')[i]')
    .replace('BANDS_GLSL[i]', 'vec2[4](' + BANDS.map(([a, b]) => `vec2(${a.toFixed(3)}, ${b.toFixed(3)})`).join(', ') + ')[i]');
  const sh = (type, s) => { const x = gl.createShader(type); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, src));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uScale = U('uScale'), uHi = U('uHi'), uAir = U('uAir');
  gl.uniform1f(U('uRoll'), ROLL);
  gl.uniform1f(U('uElev'), ELEV);
  gl.uniform3f(U('uVolc'), ...toPlanet(...VOLC));
  let hi = -1;
  // `radiiAcross`: how many planet radii the canvas spans edge to edge
  function draw(radiiAcross, air = [0.2, 0.4]) {
    const dpr = Math.min(devicePixelRatio || 1, 2, 2400 / canvas.clientWidth);   // it is seen through haze: no finer than that
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
    gl.uniform1f(uScale, radiiAcross / w);
    gl.uniform1f(uHi, hi); gl.uniform2f(uAir, ...air);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { draw };
}
