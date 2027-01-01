// The hero saree: a photo on a cloth mesh that breathes, catches the light where the pointer is,
// and is drawn aside in pleats as the page scrolls.
const COLS = 320, ROWS = 48

const VERT = `#version 300 es
in vec2 a;
uniform float uP, uT; uniform vec2 uRes;
out vec2 vUv; out float vSlope, vG;
const float PI = 3.14159265;
float ease(float x){ x = clamp(x,0.,1.); return x*x*(3.-2.*x); }
void main(){
  float u = a.x, v = a.y;
  // the hem trails the top edge, so the cloth swings as it is pulled
  float g = ease(uP*1.5 - .5*v*v);
  float pleats = mix(5., 11., clamp(uRes.x/1400., 0., 1.));
  float ph = u*pleats*2.*PI + sin(v*2.2 + u*4.)*.5*g + uT*.25*(1.-g);
  float w = mix(1., .16, g);
  float x = u*w + cos(ph)*.012*g*(1.-g*.6);
  x -= ease(uP*1.9 - .9 - .15*v)*.34;
  float y = v + sin(ph)*.006*g;
  vSlope = cos(ph)*g;
  vG = g; vUv = a;
  gl_Position = vec4(x*2.-1., 1.-y*2.*1.004, sin(ph)*.5*g, 1.); // the back of each pleat sits behind
}`

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; in float vSlope, vG; out vec4 o;
uniform sampler2D uA, uB; uniform vec4 uCA, uCB; // cover crop: scale.xy, offset.xy
uniform float uM, uT; uniform vec2 uRes, uMouse;
float wave(vec2 p){ return sin(p.x*3.1+p.y*1.7+uT*.5)*.5 + sin(p.x*5.3-p.y*2.9-uT*.37)*.3 + sin(p.y*4.1+p.x*1.3+uT*.29)*.2; }
void main(){
  vec2 uv = vUv;
  float e = .004;
  float h = wave(uv), hx = (wave(uv+vec2(e,0.))-h)/e, hy = (wave(uv+vec2(0.,e))-h)/e;
  vec2 bend = vec2(hx,hy)*.0016*(1.-vG);

  // one saree drawn across another, with a fold along the travelling edge
  float line = uv.x + (uv.y-.5)*.28 + sin(uv.y*5.)*.012;
  float d = line - (uM*1.5 - .25);
  float moving = step(.001,uM)*step(uM,.999);
  float fold = exp(-abs(d)*16.)*moving;
  vec3 A = texture(uA, (uv+bend+vec2(fold*.03,0.))*uCA.xy+uCA.zw).rgb;
  vec3 B = texture(uB, (uv+bend-vec2(fold*.03,0.))*uCB.xy+uCB.zw).rgb;
  float aa = fwidth(d);
  float in_ = uM <= .001 ? 0. : (uM >= .999 ? 1. : 1.-smoothstep(-aa,aa,d));
  vec3 c = mix(A, B, in_);
  c *= 1. + fold*(in_ > .5 ? .55*sin(clamp(-d*26.,0.,3.14)) : -.75);

  // light on the silk; gold thread answers more than the ground does
  float gold = smoothstep(.12,.5, min(c.r,c.g)-c.b*.9);
  vec2 m = (uv-uMouse)*vec2(uRes.x/uRes.y,1.);
  float pool = exp(-dot(m,m)*5.5);
  c *= 1. + (hx*.05+hy*.03)*(1.-vG);
  c += c*pool*(.16+gold*.95*(1.-smoothstep(.35,.85,max(c.r,c.g))));

  // text side falls into shade while the cloth hangs open
  float shade = (1.-smoothstep(.0,.78,uv.x))*.5 + smoothstep(.45,1.,uv.y)*.4 + (1.-smoothstep(0.,.2,uv.y))*.35;
  c *= 1. - clamp(shade,0.,.72)*(1.-vG);

  c *= 1. + vSlope*.62 - vG*.1;
  c += vec3(1.,.82,.55)*pow(max(vSlope,0.),6.)*.07;
  o = vec4(c,1.);
}`

// soft shadow the gathered cloth throws on the shelf behind it
const SHADOW_V = `#version 300 es
in vec2 a; out vec2 q; void main(){ q=a; gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.); }`
const SHADOW_F = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float uP;
float ease(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
void main(){ float g=ease(uP*1.5-.5*q.y*q.y); float edge=mix(1.,.16,g)-ease(uP*1.9-.9-.15*q.y)*.34;
  float d=q.x-edge; float s=exp(-max(d,0.)*16.)*.5*smoothstep(0.,.08,uP)*smoothstep(-.06,.02,edge); o=vec4(0.,0.,0.,s); }`

function program(gl, vs, fs) {
  const pr = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    gl.attachShader(pr, s)
  }
  gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr)
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr))
  const u = {}
  for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) {
    const n = gl.getActiveUniform(pr, i).name; u[n] = gl.getUniformLocation(pr, n)
  }
  return { pr, u }
}

export async function makeCloth(canvas, cloths, still) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!gl) return null
  const main = program(gl, VERT, FRAG), shadow = program(gl, SHADOW_V, SHADOW_F)

  const pts = [], idx = []
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) pts.push(c / COLS, r / ROWS)
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * (COLS + 1) + c; idx.push(i, i + 1, i + COLS + 1, i + 1, i + COLS + 2, i + COLS + 1)
  }
  const vao = (data, index) => {
    const v = gl.createVertexArray(); gl.bindVertexArray(v)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW) }
    return v
  }
  const mesh = vao(pts, idx), quad = vao([0, 0, 1, 0, 0, 1, 1, 1])

  const load = async ({ src, focus }) => {
    const img = new Image(); img.src = src; await img.decode()
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return { tex, ar: img.naturalWidth / img.naturalHeight, focus }
  }
  const tex = [await load(cloths[0])]
  const rest = Promise.all(cloths.slice(1).map(async (c, i) => { tex[i + 1] = await load(c); draw() })).catch(() => {})

  const s = { p: 0, from: 0, to: 0, m: 1, mx: .7, my: .35, tx: .7, ty: .35, on: true }
  let raf = 0, last = 0, t = 0
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 1.75)
    canvas.width = Math.round(canvas.clientWidth * d); canvas.height = Math.round(canvas.clientHeight * d); draw()
  }
  const crop = ({ ar, focus }) => {
    const view = canvas.width / canvas.height, z = .97
    const sx = Math.min(1, view / ar) * z, sy = Math.min(1, ar / view) * z
    return [sx, sy, Math.min(Math.max(focus - sx / 2, .01), .99 - sx), (1 - sy) / 2]
  }
  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    if (s.p >= 1) return
    if (s.p > 0) {
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(shadow.pr); gl.uniform1f(shadow.u.uP, s.p); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND)
    }
    const a = tex[s.from] ?? tex[0], b = tex[s.to] ?? tex[0], { pr, u } = main
    gl.useProgram(pr)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.uniform1i(u.uA, 0)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.tex); gl.uniform1i(u.uB, 1)
    gl.uniform4f(u.uCA, ...crop(a)); gl.uniform4f(u.uCB, ...crop(b))
    gl.uniform1f(u.uP, s.p); gl.uniform1f(u.uT, t); gl.uniform1f(u.uM, s.m)
    gl.uniform2f(u.uRes, canvas.clientWidth, canvas.clientHeight); gl.uniform2f(u.uMouse, s.mx, s.my)
    gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(mesh); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST)
  }
  const ease = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2
  let clock = 1
  function tick(now) {
    const dt = Math.min((now - last) / 1000, .05); last = now; t += dt
    if (clock < 1) { clock = Math.min(1, clock + dt / 1.5); s.m = ease(clock) }
    s.mx += (s.tx - s.mx) * Math.min(1, dt * 4); s.my += (s.ty - s.my) * Math.min(1, dt * 4)
    draw(); raf = s.on && s.p < 1 ? requestAnimationFrame(tick) : 0
  }
  const wake = () => { if (!still && !raf && s.on && s.p < 1) { last = performance.now(); raf = requestAnimationFrame(tick) } }
  new ResizeObserver(size).observe(canvas); size(); wake()

  return {
    ready: rest,
    progress(p) { if (p === s.p) return; s.p = p; raf ? 0 : draw(); wake() },
    show(i) {
      if (i === s.to) return
      if (clock < .5) s.to = i; else { s.from = s.to; s.to = i; clock = 0; s.m = 0 }
      if (still) { clock = 1; s.m = 1; rest.then(draw); draw() }
    },
    light(x, y) { s.tx = x; s.ty = y },
    visible(v) { s.on = v; wake() },
  }
}
