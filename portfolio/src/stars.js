// The sky layer behind the hero: the sunset photograph (sky.js), drawn once per resize in a fragment shader (WebGL2)
// by the direction each pixel looks in from the camera at rest, so the sea (voyage.js) can reflect and haze the same sky.
// The layer is wider than the screen and slides when the camera turns (main.js), so the sky keeps its place.

import { SKY, SKY_URL, SKY_PAD } from './sky.js';
import { PSX, psxScale, fitPixels } from './psx.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uDpr; uniform float uHz; uniform vec2 uView; // uView: the viewport's size in CSS px
uniform sampler2D uSky; uniform vec2 uSun; uniform float uHave;
const float F = 1.1;
float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
${SKY}
${PSX}
void main(){
  // this pixel in the hero's rest screen coordinates (x 0..asp across the viewport, y 0..1 up); the layer reaches a
  // little past the left, half the viewport past the right, and a fifth above it (SKY_PAD)
  vec2 fc = gl_FragCoord.xy / uDpr;
  float asp = uView.x / uView.y;
  vec2 p = vec2((fc.x - uView.x * ${SKY_PAD.l}) / uView.y, fc.y / uView.y);
  vec3 d = normalize(vec3(-(p.x - asp * 0.5) / F, (p.y - uHz) / F, 1.0));
  vec3 col = uHave > 0.5 ? photo(d, 0.0) : skyC(max(p.y - uHz, 0.0));
  o = vec4(psx(col, gl_FragCoord.xy), 1.0);                     // PS1: 15-bit colour, dithered
}`;

export function createStars(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false });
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
  const uRes = U('uRes'), uDpr = U('uDpr'), uHz = U('uHz'), uView = U('uView'), uSun = U('uSun'), uHave = U('uHave');
  gl.uniform1i(U('uSky'), 0);
  // the photograph, flipped so row 0 is its bottom (as three.js loads it for the sea)
  const tex = gl.createTexture(); let have = false;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([160, 170, 190, 255]));
  const img = new Image();
  img.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    have = true; draw();
  };
  img.src = new URL(SKY_URL, document.baseURI).href;
  let hz = 0.6, sun = [0, 0.03];
  function draw() {
    const k = psxScale(), dpr = 1 / k;                              // PS1 pixels (psx.js)
    if (!canvas.parentElement.clientWidth) return;
    const [w, h, cw, ch] = fitPixels(canvas, k);
    canvas.width = w; canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h); gl.uniform1f(uDpr, dpr); gl.uniform1f(uHz, hz); gl.uniform2f(uView, cw / (1 + SKY_PAD.l + SKY_PAD.r), ch / (1 + SKY_PAD.t));
    gl.uniform2f(uSun, sun[0], sun[1]); gl.uniform1f(uHave, have ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  draw();
  new ResizeObserver(draw).observe(canvas.parentElement);
  // the horizon (0..1 from the bottom) and the sun (azimuth, elevation in rad), from the layout (main.js)
  return { place(h, s) { if (Math.abs(h - hz) > 1e-4 || s[0] !== sun[0] || s[1] !== sun[1]) { hz = h; sun = s; draw(); } } };
}
