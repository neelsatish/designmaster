// The haze behind the hero (sky.js) with the pale sun in it, drawn once per resize in a fragment shader (WebGL2) by the
// direction each pixel looks in from the camera at rest, so the sea (ocean.js) can reflect and fade into the same air.
// The layer is wider than the screen and slides when the camera turns (main.js), so the sky keeps its place.

import { SKY, SKY_PAD } from './sky.js';
import { drawnOnce } from './drawn-once.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uDpr; uniform float uHz; uniform vec2 uView; // uView: the viewport's size in CSS px
uniform vec2 uSun;
const float F = 1.1;
float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
${SKY}
void main(){
  // this pixel in the hero's rest screen coordinates (x 0..asp across the viewport, y 0..1 up); the layer reaches a
  // little past the left, half the viewport past the right, and a fifth above it (SKY_PAD)
  vec2 fc = gl_FragCoord.xy / uDpr;
  float asp = uView.x / uView.y;
  vec2 p = vec2((fc.x - uView.x * ${SKY_PAD.l}) / uView.y, fc.y / uView.y);
  vec3 d = normalize(vec3(-(p.x - asp * 0.5) / F, (p.y - uHz) / F, 1.0));
  vec3 col = air(d);
  float a = sunAngle(d);
  // its disc is measured on the screen, so it stays round off to the side
  vec2 s = vec2(asp * 0.5 - tan(uSun.x) * F, uHz + tan(uSun.y) / cos(uSun.x) * F);
  float disc = 1.0 - smoothstep(0.0085, 0.0102, length(p - s));
  col = mix(col, vec3(1.0, 0.95, 0.87), min(1.0, disc + 0.34 * exp(-a * 34.0)));   // the disc, small and pale
  o = vec4(col + (h21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);    // a touch of noise so the gradient does not band
}`;

export function createStars(canvas) {
  const made = drawnOnce(canvas, { antialias: false }), gl = made?.gl;
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uDpr = U('uDpr'), uHz = U('uHz'), uView = U('uView'), uSun = U('uSun');
  let hz = 0.6, sun = [0, 0.15];
  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    made.size(w, h);
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h); gl.uniform1f(uDpr, dpr); gl.uniform1f(uHz, hz); gl.uniform2f(uView, canvas.clientWidth / (1 + SKY_PAD.l + SKY_PAD.r), canvas.clientHeight / (1 + SKY_PAD.t));
    gl.uniform2f(uSun, sun[0], sun[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    made.keep();
  }
  draw();
  new ResizeObserver(draw).observe(canvas);
  // the horizon (0..1 from the bottom) and the sun (azimuth, elevation in rad), from the layout (main.js)
  return { place(h, s) { if (Math.abs(h - hz) > 1e-4 || s[0] !== sun[0] || s[1] !== sun[1]) { hz = h; sun = s; draw(); } } };
}
