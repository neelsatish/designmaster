---
type: motion
keywords: [shader, glsl, webgl, fragment shader, gradient, noise, background, ogl, shadertoy, generative]
tags: [motion]
---
# Shaders and WebGL grounds

A shader ground is a full-bleed animated background drawn on the GPU: noise gradients, flowing fields, grain, glows. It is the one signature effect on tech, AI, gaming and launch pages, never on cafes, shops or documents.

## Rules
- One live WebGL context for grounds; four contexts total at most on any page.
- Pause when off-screen (IntersectionObserver) and when the tab is hidden.
- Render at `devicePixelRatio` capped to 1.5-2; lower resolution for soft fields (0.5x is invisible on blurry noise).
- Provide a CSS gradient or poster image fallback and use it under [[Reduced motion]] and on low-power devices.
- Text sits on a calm area or a scrim; check contrast on the brightest frame.

## Minimal ground (no library)
```html
<canvas id="g"></canvas>
<script type="module">
const c = document.getElementById('g'), gl = c.getContext('webgl');
const vs = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const fs = `precision mediump float; uniform vec2 r; uniform float t;
float n(vec2 p){ return sin(p.x)*sin(p.y); }
void main(){ vec2 uv = gl_FragCoord.xy / r; vec2 p = uv*3.;
  float f = 0.; for (int i=0;i<4;i++){ p += vec2(sin(p.y+t*.2), cos(p.x+t*.15)); f += n(p)*.5; }
  vec3 a = vec3(.03,.03,.06), b = vec3(.45,.30,.95), c2 = vec3(.05,.70,.85);
  vec3 col = mix(a, mix(b, c2, uv.x), smoothstep(-.2,.9,f)*.55);
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453)-.5)*.03; // grain
  gl_FragColor = vec4(col,1.); }`;
const sh = (t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o;};
const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER,vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER,fs)); gl.linkProgram(pr); gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(pr,'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
const ur = gl.getUniformLocation(pr,'r'), ut = gl.getUniformLocation(pr,'t');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let visible = true; new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(c);
function frame(ms){ const d = Math.min(devicePixelRatio, 1.5);
  if (c.width !== c.clientWidth*d) { c.width = c.clientWidth*d; c.height = c.clientHeight*d; gl.viewport(0,0,c.width,c.height); }
  gl.uniform2f(ur, c.width, c.height); gl.uniform1f(ut, reduce ? 0 : ms/1000);
  gl.drawArrays(gl.TRIANGLES, 0, 3); if (!reduce && visible) requestAnimationFrame(frame); else if (!reduce) setTimeout(()=>requestAnimationFrame(frame), 250); }
requestAnimationFrame(frame);
</script>
```
Swap the colours for the palette. For richer work: OGL (tiny), Three.js `ShaderMaterial`, or a Shadertoy port (`iTime`, `iResolution` map to `t`, `r`).

## Effect menu
Flow field gradient, domain-warped noise, metaballs, dithered ordered-bayer gradient, CRT/scanline pass, chromatic aberration on hover, liquid distortion on images (displacement map), particle field (instanced points), raymarched blob (hero object).
