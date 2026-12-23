// The light on the lighthouse table: a sheet of light and shadow laid over everything that lies there (table and prints alike).
// The sun comes in at the round room's tall windows and their bars fall across the wood, and the day passes with the scroll:
// cold dawn, clear morning, amber evening, night. At night the two screens light the wood round them, and every few seconds
// the lamp overhead swings its beam past the windows.
// It is drawn small and stretched: a shadow is soft anyway. Colours are premultiplied: rgb adds light, alpha takes it away.
const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes, uSize; uniform float uTime, uDay, uTop;
uniform vec4 uScr[2]; uniform vec4 uGlow[2];                     // each screen: centre and half size (px); its light, strength in a
float band(float d, float w, float s){ return 1.0 - smoothstep(w - s, w + s, abs(d)); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes * uSize;   // page pixels, from the top left of the screen
  float unit = max(uSize.x, 720.0);
  vec2 p = (px + vec2(0.0, uTop)) / unit;
  float d = uDay;
  float low = smoothstep(0.35, 0.8, d), soft = 0.010 * (1.0 + 1.8 * abs(d - 0.38));   // the lower the sun, the softer the edge
  // tall windows, three panes wide and two high, leaning with the sun's height; between them, wall
  vec2 q = rot(-0.36 - 0.34 * d) * p; q.x += 0.30 * q.y + 0.55 * d - 0.10; q.y = q.y * mix(1.0, 0.72, low) + 0.12;
  vec2 cell = floor(q / vec2(1.62, 1.95)), w = q - cell * vec2(1.62, 1.95);
  float in_ = smoothstep(0.10 - soft, 0.10 + soft, w.x) * smoothstep(1.36 + soft, 1.36 - soft, w.x) * smoothstep(0.10 - soft, 0.10 + soft, w.y) * smoothstep(1.62 + soft, 1.62 - soft, w.y);
  float bars = max(max(band(w.x - 0.52, 0.010, soft), band(w.x - 0.94, 0.010, soft)), band(w.y - 0.58, 0.012, soft));
  float sh = max(0.70 * (1.0 - in_), 0.92 * bars * in_);
  sh *= 0.93 + 0.07 * sin(uTime * 0.31 + p.y * 2.0);                          // fog drifting past the sun
  // the day: how dark, what colour the shade is, and what the sun adds
  float dawn = 1.0 - smoothstep(0.05, 0.34, d), eve = smoothstep(0.40, 0.60, d), night = smoothstep(0.76, 0.95, d);
  float shade = mix(mix(0.50, 0.62, smoothstep(0.0, 0.3, d)), 0.66, eve) * sh * (1.0 - night);
  vec3 shadeC = mix(vec3(0.030, 0.055, 0.085), vec3(0.055, 0.030, 0.040), eve);
  vec3 sun = mix(mix(vec3(0.10, 0.15, 0.19), vec3(0.17, 0.155, 0.125), 1.0 - dawn), vec3(0.34, 0.165, 0.045), eve) * (1.0 - sh) * (1.0 - night);
  float base = mix(mix(0.20, 0.0, 1.0 - dawn), 0.19, eve);
  vec3 baseC = mix(vec3(0.05, 0.09, 0.13), vec3(0.42, 0.165, 0.02), eve);
  float a = 1.0 - (1.0 - base) * (1.0 - shade);
  vec3 c = baseC * base + shadeC * shade + sun * 0.24;
  // night: one blue dark, and the screens' own light on it
  float dark = 0.80 * night; vec3 g = vec3(0.0); float keep = 1.0;
  for (int i = 0; i < 2; i++) {
    float e = box(px - uScr[i].xy, uScr[i].zw, 14.0);
    keep = min(keep, smoothstep(-2.0, 5.0, e));
    float f = exp(-max(e, 0.0) / (0.11 * unit)) * uGlow[i].a * night; g += uGlow[i].rgb * f; dark *= 1.0 - 0.42 * f;
  }
  a = 1.0 - (1.0 - a) * (1.0 - dark); c = c * (1.0 - dark) + vec3(0.035, 0.05, 0.085) * dark + g * 0.11;
  float pass_ = fract(uTime / 5.5) * 5.0 - 1.4, by = p.x - 0.25 * (p.y - uTop / unit) - pass_;
  float beam = exp(-by * by * 9.0) * night * (0.35 + 0.65 * (1.0 - sh)); a *= 1.0 - 0.34 * beam; c += vec3(0.115, 0.105, 0.085) * beam;
  a *= keep; c *= keep;                                                       // a lit screen is not in the shade
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  o = vec4(clamp(c, 0.0, 1.0), clamp(a, 0.0, 1.0));
}`;

export function createLight(canvas, { still = false } = {}) {
  let gl = null, u = null, raf = 0, on = false, state = { day: 0, top: 0, screens: [] };
  const begin = () => {
    gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    u = Object.fromEntries(['uRes', 'uSize', 'uTime', 'uDay', 'uTop', 'uScr', 'uGlow'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  };
  begin();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); u = null; });
  canvas.addEventListener('webglcontextrestored', () => { begin(); kick(); });
  function frame(now) {
    raf = 0; if (!u || !on) return;
    const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw) return;
    const w = Math.round(cw / 2), h = Math.round(ch / 2);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uSize, cw, ch); gl.uniform1f(u.uTime, still ? 3 : now / 1000);
    gl.uniform1f(u.uDay, state.day); gl.uniform1f(u.uTop, state.top);
    const s = [], g = [];
    for (let i = 0; i < 2; i++) { const x = state.screens[i]; s.push(...(x ? [x.x, x.y, x.w / 2, x.h / 2] : [-9999, -9999, 1, 1])); g.push(...(x ? x.glow : [0, 0, 0]), x ? 1 : 0); }
    gl.uniform4fv(u.uScr, s); gl.uniform4fv(u.uGlow, g);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && on) raf = requestAnimationFrame(frame); };
  document.addEventListener('visibilitychange', kick); addEventListener('resize', kick);
  return { set(s) { state = s; kick(); }, active(v) { on = v; kick(); } };
}
