// The project page background: slow animated contour lines on near-black, after Neel's Unicorn Studio scene
// "Topographic Contour Map" (rebuilt here as one small shader, so it runs offline and in sandboxed previews).
// It draws only while a project is open and the tab is visible; the cursor gently pushes the terrain.
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse;
out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.02 + 3.1; a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes.y;
  vec2 m = uMouse * vec2(uRes.x / uRes.y, 1.0);
  vec2 d = uv - m;
  uv -= d * 0.12 * exp(-dot(d, d) * 10.0);                       // the cursor pushes the land a little
  vec2 q = uv * 2.2 + vec2(uTime * 0.012, -uTime * 0.008);
  vec2 w = vec2(fbm(q + uTime * 0.02), fbm(q + 5.2 - uTime * 0.015));
  float h = fbm(q + w * 1.6);
  float k = h * 22.0;                                              // contour levels
  float f = abs(fract(k) - 0.5) / fwidth(k);
  float line = 1.0 - smoothstep(0.6, 1.6, f);
  float major = mod(floor(k + 0.5), 5.0) == 0.0 ? 1.0 : 0.55;    // every fifth line a little brighter
  vec3 bg = mix(vec3(0.043, 0.047, 0.090), vec3(0.071, 0.078, 0.165), smoothstep(0.3, 0.75, h));
  vec3 ink = vec3(0.949, 0.702, 0.239);                            // the stripe gold, kept low
  o = vec4(mix(bg, ink, line * major * 0.3), 1.0);
}`;

export function createContours(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return { start() {}, stop() {} };
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { start() {}, stop() {} };
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, 'uRes'), uTime = gl.getUniformLocation(prog, 'uTime'), uMouse = gl.getUniformLocation(prog, 'uMouse');

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = [0.5, 0.5], target = [0.5, 0.5];
  let raf = 0, t0 = performance.now(), on = false;
  addEventListener('pointermove', (e) => { target[0] = e.clientX / innerWidth; target[1] = 1 - e.clientY / innerHeight; });

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
  }
  function frame(now) {
    size();
    mouse[0] += (target[0] - mouse[0]) * 0.05; mouse[1] += (target[1] - mouse[1]) * 0.05;
    gl.uniform1f(uTime, (now - t0) / 1000);
    gl.uniform2f(uMouse, mouse[0], mouse[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = on && !reduce && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  document.addEventListener('visibilitychange', () => { if (on && !document.hidden && !raf) raf = requestAnimationFrame(frame); });
  return {
    start() { on = true; if (!raf) raf = requestAnimationFrame(frame); },
    stop() { on = false; cancelAnimationFrame(raf); raf = 0; },
  };
}
