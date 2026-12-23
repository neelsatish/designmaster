// The air in the lighthouse room: daylight falling through its windows in shafts, cut by the glazing bars, and the cone of the
// desk lamp. The walk along each line of sight asks, at every step, whether the way toward the sun leads out through a window;
// the windows are known exactly (tools/lighthouse/lighthouse.py), so no shadow map is needed.
// Drawn at half size and laid over the picture. SUN is where tools/lighthouse/bake.py puts it, in the tower's own metres.
export const SUN = [Math.sin(0.5) * Math.cos(0.72), Math.sin(0.72), -Math.cos(0.5) * Math.cos(0.72)];

export const AIR_FRAG = (FLOOR, BULB) => `precision highp float; precision highp sampler3D; precision highp sampler2D;
out vec4 o; uniform vec2 uRes; uniform sampler2D tDepth; uniform sampler3D tN; uniform mat4 uUnproject, uToRoom; uniform vec3 uCam; uniform float uTime, uSun, uLamp; uniform vec4 uSweep;
const vec3 SUN = vec3(${SUN.map((x) => x.toFixed(5))}), BULB = vec3(${BULB}), AXIS = normalize(vec3(0.30, -1.0, 0.16));
const float FLOOR = ${FLOOR.toFixed(4)}, R = 2.36;
float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
float bar(float x, float w){ return smoothstep(w, w + 0.02, abs(x)); }
// 1 where the way toward the sun goes out through glass
float open_(vec3 p){
  vec2 d = SUN.xz; float a = dot(d, d), b = dot(p.xz, d), c = dot(p.xz, p.xz) - 6.6, s = (-b + sqrt(max(b * b - a * c, 0.0))) / a;
  vec3 q = p + SUN * s; float h = q.y - FLOOR, t = abs(atan(q.x, -q.z));
  float up = smoothstep(0.86, 0.92, h) * smoothstep(2.42, 2.36, h) * bar(h - 1.89, 0.012);
  float back = smoothstep(0.60, 0.58, t) * bar(t, 0.006) * bar(t - 0.3, 0.006), side = smoothstep(0.30, 0.28, abs(t - 0.98)) * bar(t - 0.98, 0.006), far = smoothstep(0.30, 0.28, abs(t - 1.9)) * bar(t - 1.9, 0.006);
  return up * (back + side + far);
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; float z = texture(tDepth, uv).r;
  vec4 w = uUnproject * vec4(vec3(uv, z) * 2.0 - 1.0, 1.0);
  vec3 a = (uToRoom * vec4(uCam, 1.0)).xyz, b = (uToRoom * vec4(w.xyz / w.w, 1.0)).xyz, rd = b - a; float far = length(rd); rd /= far;
  // the stretch of the line inside the round room
  float A = max(dot(rd.xz, rd.xz), 1e-6), B = dot(a.xz, rd.xz), C = dot(a.xz, a.xz) - R * R, D = B * B - A * C;
  if (D <= 0.0) { o = vec4(0.0); return; }
  float t0 = max((-B - sqrt(D)) / A, 0.0), t1 = min((-B + sqrt(D)) / A, far), y0 = (FLOOR - a.y) / rd.y, y1 = (FLOOR + 3.1 - a.y) / rd.y;
  t0 = max(t0, min(y0, y1)); t1 = min(t1, max(y0, y1));
  if (t1 <= t0) { o = vec4(0.0); return; }
  const int N = 24; float dt = (t1 - t0) / float(N), t = t0 + dt * h21(gl_FragCoord.xy), sun = 0.0, lamp = 0.0, turn = 0.0;
  for (int i = 0; i < N; i++, t += dt) {
    vec3 p = a + rd * t;
    float n = texture(tN, p * vec3(0.24, 0.19, 0.24) + vec3(uTime * 0.006, -uTime * 0.004, uTime * 0.003)).r * 0.6 + texture(tN, p * 0.71 + vec3(-uTime * 0.011, uTime * 0.007, uTime * 0.009)).r * 0.4;
    float smoke = (0.12 + 1.7 * smoothstep(0.34, 0.70, n)) * smoothstep(0.35, 2.3, t);      // (clear air close by, so nothing you read is veiled)
    sun += open_(p) * smoke;
    vec3 l = p - BULB; float r2 = dot(l, l), c = dot(l, AXIS) / sqrt(max(r2, 1e-5));
    lamp += smoothstep(0.42, 0.80, c) * exp(-r2 * 1.1) / (r2 + 0.05) * smoke;
    // the great light overhead, coming round: the lit fog outside sends a slow wash through the room
    turn += pow(max(dot(normalize(p.xz + vec2(0.0, 1e-4)), uSweep.xy), 0.0), 5.0) * smoothstep(0.4, 2.2, length(p.xz)) * smoke;
  }
  float g = dot(rd, SUN), phase = 0.30 + 1.3 * pow(max(g, 0.0), 2.5);
  vec3 c = vec3(0.70, 0.86, 1.0) * (1.0 - exp(-sun * dt * 0.74 * phase * uSun)) + vec3(1.0, 0.56, 0.22) * (1.0 - exp(-lamp * dt * 0.075 * uLamp)) + vec3(0.92, 0.94, 0.88) * (1.0 - exp(-turn * dt * 0.018 * uSweep.z));
  o = vec4(c, 1.0);
}`;
export const AIR_ADD = `precision highp float; out vec4 o; uniform vec2 uRes, uPx; uniform sampler2D tAir;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; vec3 c = vec3(0.0);                              // a small blur takes the grain of the walk out
  for (int i = 0; i < 9; i++) c += texture(tAir, uv + vec2(i % 3 - 1, i / 3 - 1) * uPx).rgb;
  o = vec4(c / 9.0, max(c.r, max(c.g, c.b)) / 9.0);
}`;
// the outside let down to dusk, and the corners of the picture
export const DUSK_VERT = `in vec3 position; uniform float uZ; void main(){ gl_Position = vec4(position.xy, uZ, 1.0); }`;
export const DUSK_FRAG = `precision highp float; out vec4 o; uniform vec2 uRes, uLight; uniform float uAmt, uRim;
void main(){
  vec2 p = gl_FragCoord.xy / uRes - 0.5, l = (p + 0.5 - uLight) * vec2(uRes.x / uRes.y, 1.0);
  float a = uAmt * (1.0 - 0.8 * exp(-dot(l, l) * 26.0)), r = dot(p, p) * 2.0, k = a +             // (it stays light round the sun)
    (1.0 - a) * uRim * smoothstep(0.12, 1.0, r);
  o = vec4(vec3(0.010, 0.034, 0.060) * a, k);
}`;
