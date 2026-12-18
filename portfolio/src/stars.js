// The star field behind the hero, rendered once per resize in a fragment shader (WebGL2):
// - three layers of stars, from countless faint pinpricks to a few bright ones with a soft glow and
//   diffraction spikes, coloured by temperature (blue-white to amber);
// - a Milky Way band with dust lanes, a warm bulge and faint navy and rust gas, crossing behind the planet;
// - a few small distant galaxies.
// - the misty sky over the sea (sky.js): pale at the horizon, the stars showing through only high up.
// It is a still image, so it is sharp and costs nothing after the first frame. Stars stay quieter behind the text.

import { SKY } from './sky.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uDpr; uniform float uHz;
float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p + n * 17.0)); }
float vn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++){ s += a * vn(p); p = p * 2.02 + 3.1; a *= 0.5; } return s; }
${SKY}
vec3 temp(float t){ // star colour by temperature, 0 cool (amber) .. 1 hot (blue-white)
  return mix(mix(vec3(1.0, 0.72, 0.45), vec3(1.0, 0.95, 0.88), smoothstep(0.0, 0.5, t)), vec3(0.72, 0.82, 1.0), smoothstep(0.55, 1.0, t));
}
// one star layer: cells of size cs (CSS px), a star in some cells
vec3 layer(vec2 fc, float cs, float dens, float bright, bool glowy, float band){
  vec3 acc = vec3(0.0);
  vec2 g = floor(fc / cs);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = g + vec2(x, y);
    if (h21(c + cs) > dens * (1.0 + band * 2.5)) continue;
    vec2 pos = (c + h22(c + 7.0)) * cs;
    float d = length(fc - pos);
    float m = pow(h21(c + 3.3), 8.0) * bright + 0.08;       // most are faint
    vec3 col = temp(h21(c + 9.1));
    acc += col * exp(-d * d / (0.45 + m * 0.9)) * m * 1.6;  // a sharp, round point
    if (glowy && m > 0.35) {
      acc += col * exp(-d / (1.5 + m * 5.0)) * m * 0.16;     // soft glow
      vec2 v = abs(fc - pos);
      float spike = exp(-v.y * 1.4) * exp(-v.x / (6.0 + m * 18.0)) + exp(-v.x * 1.4) * exp(-v.y / (6.0 + m * 18.0));
      acc += col * spike * smoothstep(0.9, 1.4, m) * 0.3;
    }
  }
  return acc;
}
// a small distant galaxy: a tilted disc with a bright core and a dark lane, a few px across
vec3 galaxy(vec2 fc, vec2 at, float size, float ang, float tilt, vec3 tint){
  vec2 d = fc - at; float c = cos(ang), s = sin(ang);
  d = vec2(c * d.x + s * d.y, -s * d.x + c * d.y) / size;
  d.y /= tilt;
  float r = length(d);
  float disc = exp(-r * 3.2), core = exp(-r * r * 60.0);
  float lane = 1.0 - 0.55 * exp(-pow(d.y * tilt * 9.0 + 0.12, 2.0)) * step(r, 0.9);
  float arms = 0.75 + 0.25 * sin(atan(d.y, d.x) * 2.0 - r * 9.0);
  return tint * disc * lane * arms * 0.7 + vec3(1.0, 0.92, 0.8) * core * 0.9;
}
void main(){
  vec2 fc = gl_FragCoord.xy / uDpr;                            // CSS px
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  // the Milky Way: a soft band from lower left to upper right, with dust lanes
  vec2 bp = vec2(uv.x * asp, uv.y);
  float across = dot(bp - vec2(asp * 0.62, 0.5), normalize(vec2(-0.55, 1.0)));
  float along = dot(bp, normalize(vec2(1.0, 0.55)));
  float band = exp(-across * across * 14.0);
  float cloud = fbm(vec2(along * 3.0, across * 7.0) + 4.0);
  float dust = smoothstep(0.45, 0.75, fbm(vec2(along * 5.0, across * 16.0) + 9.0));
  float glow = band * (0.35 + 0.65 * cloud) * (1.0 - dust * 0.75);
  float bulge = exp(-pow(along - 1.05, 2.0) * 3.0);             // a warmer, brighter stretch of the band
  vec3 col = mix(vec3(0.30, 0.33, 0.52), vec3(0.62, 0.46, 0.32), bulge * 0.7) * glow * 0.26 + vec3(0.7, 0.5, 0.32) * pow(glow, 2.0) * (0.12 + 0.2 * bulge);
  // faint gas along the band: navy on one side, rust on the other
  float gas = smoothstep(0.5, 0.85, fbm(bp * 3.2 + 21.0)) * exp(-across * across * 6.0);
  col += mix(vec3(0.16, 0.22, 0.55), vec3(0.55, 0.20, 0.14), smoothstep(-0.15, 0.15, across + (fbm(bp * 1.5) - 0.5) * 0.3)) * gas * 0.09;
  col += vec3(0.18, 0.24, 0.55) * 0.05 * exp(-length(vec2((uv.x - 0.75) * asp, uv.y - 0.5)) * 1.8); // navy haze
  float b = band * (1.0 - dust * 0.6);                          // more stars inside the band
  col += layer(fc, 6.0, 0.08, 0.6, false, b) * 0.8;
  col += layer(fc, 16.0, 0.16, 1.0, true, b * 0.5);
  col += layer(fc, 30.0, 0.18, 1.2, true, b * 0.3);
  col += layer(fc, 60.0, 0.3, 1.6, true, 0.0);
  // a few distant galaxies (placed in CSS px from the corners, so they stay put across sizes)
  vec2 R = uRes / uDpr;
  col += galaxy(fc, vec2(R.x * 0.31, R.y * 0.86), 22.0, 0.5, 0.35, vec3(0.75, 0.8, 1.0));
  col += galaxy(fc, vec2(R.x * 0.47, R.y * 0.74), 9.0, -0.9, 0.5, vec3(1.0, 0.8, 0.6));
  col += galaxy(fc, vec2(R.x * 0.08, R.y * 0.8), 8.0, 1.9, 0.8, vec3(0.85, 0.85, 1.0));
  col += galaxy(fc, vec2(R.x * 0.93, R.y * 0.95), 7.0, 0.2, 0.3, vec3(1.0, 0.75, 0.55));
  // mist: the sky is thick and pale at the horizon and thins overhead, where the stars still show through
  float s = uv.y - uHz;
  float mist = mix(1.0, 0.6, smoothstep(0.06, 0.8, s));
  col = mix(col + vec3(0.078), skyC(max(s, 0.0)), mist);
  o = vec4(col + (h21(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);    // a touch of noise so the gradient does not band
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
  const uRes = gl.getUniformLocation(prog, 'uRes'), uDpr = gl.getUniformLocation(prog, 'uDpr'), uHz = gl.getUniformLocation(prog, 'uHz');
  let hz = 0.6;
  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    canvas.width = w; canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h); gl.uniform1f(uDpr, dpr); gl.uniform1f(uHz, hz);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  draw();
  new ResizeObserver(draw).observe(canvas);
  // the horizon (0..1 from the bottom), measured from the layout by main.js
  return { horizon(h) { if (Math.abs(h - hz) > 1e-4) { hz = h; draw(); } } };
}
