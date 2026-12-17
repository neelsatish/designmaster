// Hero: mossy driftwood on warm paper, lit by a soft point light that follows the cursor.
// Same technique as the moss band in Neel's portfolio: the cut-out picture gets relief from its own brightness,
// a soft cast shadow away from the light, and a paper backdrop that brightens near the light.
// Draws only while the light is moving; a still frame otherwise (and always, under reduced motion).
import woodUrl from './assets/driftwood.webp';

const IMG_W = 1344, IMG_H = 756;
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform vec2 uLight; uniform vec4 uRect; uniform sampler2D uTex;
float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p + n * 19.0)); }
float vn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
float L(vec2 t){ vec4 c = texture(uTex, t); return dot(c.rgb, vec3(0.3, 0.55, 0.15)) * c.a; }
vec4 tex(vec2 t){ float inside = step(0.0, t.x) * step(t.x, 1.0) * step(0.0, t.y) * step(t.y, 1.0); return texture(uTex, t) * inside; }
void main(){
  vec2 fc = gl_FragCoord.xy, uv = fc / uRes;
  float asp = uRes.x / uRes.y;
  vec2 lp = uLight;
  // paper: the page colour #ebe3d3 near the light, falling to a warm sand away from it
  float d = length((uv - lp) * vec2(asp, 1.0));
  vec3 bg = mix(vec3(0.935, 0.898, 0.835), vec3(0.80, 0.745, 0.66), smoothstep(0.05, 1.5, d));
  bg *= 0.975 + 0.025 * fbm(uv * vec2(asp, 1.0) * 3.0);
  // fade the paper back to the exact page colour at the bottom edge so the hero meets the next band cleanly
  bg = mix(bg, vec3(0.922, 0.890, 0.827), smoothstep(0.12, 0.0, uv.y) * 0.6);
  vec2 tuv = (fc - uRect.xy) / uRect.zw;
  // soft cast shadow, pushed away from the light
  vec2 away = normalize((uv - lp) * vec2(asp, 1.0) + 1e-4) * 0.045 * vec2(uRes.y / uRect.z, uRes.y / uRect.w);
  float sh = 0.0;
  for (int i = 0; i < 14; i++) { vec2 j = (h22(vec2(float(i), 3.0)) - 0.5) * 0.035; sh += tex(tuv - away + j).a; }
  bg *= 1.0 - 0.34 * sh / 14.0;
  vec4 c = tex(tuv);
  vec2 e = vec2(1.5 / ${IMG_W}.0, 1.5 / ${IMG_H}.0);
  float dx = L(tuv + vec2(e.x, 0.0)) - L(tuv - vec2(e.x, 0.0)), dy = L(tuv + vec2(0.0, e.y)) - L(tuv - vec2(0.0, e.y));
  vec3 n = normalize(vec3(-dx * 6.0, -dy * 6.0, 1.0));
  vec3 l = normalize(vec3((lp - uv) * vec2(asp, 1.0), 0.55));
  float dif = max(dot(n, l), 0.0), spec = pow(max(dot(reflect(-l, n), vec3(0.0, 0.0, 1.0)), 0.0), 20.0);
  float fall = 0.78 + 0.42 * exp(-d * d * 1.6);
  vec3 lit = c.rgb * (0.48 + 0.72 * dif) * fall * vec3(1.0, 0.96, 0.88) + spec * 0.16 * vec3(1.0, 0.95, 0.85);
  vec3 col = mix(bg, lit, c.a);
  col += (h21(fc) - 0.5) * 0.025;
  o = vec4(col, 1.0);
}`;

export function initDriftwood(canvas, { reduced }) {
  const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: false });
  if (!gl) { canvas.style.background = '#e4dac8'; return; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  const uRes = U('uRes'), uLight = U('uLight'), uRect = U('uRect');

  let ready = false;
  const img = new Image();
  img.onload = () => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    ready = true; size(); kick();
  };
  img.src = woodUrl;

  // where the picture sits, in canvas pixels (GL origin bottom left)
  let W = 1, H = 1;
  function rect() {
    const a = IMG_W / IMG_H;
    if (W / H < 0.9) { // portrait: the branch rides along the top, the copy sits below
      const w = W * 1.35, h = w / a;
      return [W - w * 0.9, H - h * 0.98, w, h];
    }
    const w = Math.min(W * 0.8, H * 1.55 * a * 0.62), h = w / a;
    return [W - w * 0.98, H * 0.47 - h * 0.48, w, h];
  }
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.round(canvas.clientWidth * dpr); H = Math.round(canvas.clientHeight * dpr);
    canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H);
    gl.uniform2f(uRes, W, H); gl.uniform4f(uRect, ...rect());
  }

  // the light eases toward the cursor; at rest it sits upper right of the branch
  const rest = [0.72, 0.78];
  let light = [...rest], target = [...rest], raf = 0;
  function frame() {
    raf = 0;
    light[0] += (target[0] - light[0]) * 0.08; light[1] += (target[1] - light[1]) * 0.08;
    draw();
    if (Math.abs(target[0] - light[0]) + Math.abs(target[1] - light[1]) > 0.001) kick();
  }
  function kick() { if (!raf && ready) raf = requestAnimationFrame(frame); }
  function draw() { if (!ready) return; gl.uniform2f(uLight, light[0], light[1]); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  if (!reduced) {
    canvas.parentElement.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      target = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
      kick();
    });
    canvas.parentElement.addEventListener('pointerleave', () => { target = [...rest]; kick(); });
  }
  new ResizeObserver(() => { size(); draw(); }).observe(canvas);
}
