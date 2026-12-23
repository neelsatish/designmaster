// Light shafts, after GPU Gems 3, ch. 13: the bright sky round the sun, with whatever stands in front of it in black, is smeared
// away from the sun and added on top. RAY_SRC draws the sky, RAY_BLUR smears it, RAY_ADD lays it over the picture.
import { SKY } from './sky.js';

// ---- volumetric light: the bright sky round the sun, with the boat cut out of it, smeared toward the
// sun (screen-space light scattering, after GPU Gems 3, ch. 13), so the mast, the rigging and the laptop cast shafts
export const RAY_SRC = `precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uPP; uniform vec3 uRight, uUp, uBack; uniform vec2 uSun;
const float F = 1.1;
${SKY}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; float asp = uRes.x / uRes.y;
  vec3 cd = vec3((uv.x * asp - asp * 0.5) / F, (uv.y - uPP) / F, 1.0);
  vec3 rd = normalize(uRight * cd.x + uUp * cd.y - uBack * cd.z);
  float a = sunAngle(rd);
  float src = 0.9 * exp(-a * 26.0) + 0.16 * exp(-a * 6.0);
  src *= smoothstep(-0.004, 0.012, rd.y);                                        // the sea hides the lower glow
  o = vec4(vec3(src), 1.0);
}`;
export const RAY_BLUR = `precision highp float;
out vec4 o;
uniform vec2 uRes; uniform sampler2D tSrc; uniform vec2 uLight; uniform float uAmt;
float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 d = (uv - uLight) * (0.92 / 64.0);
  vec2 c = uv - d * h21(gl_FragCoord.xy);
  vec3 acc = vec3(0.0); float w = 1.0;
  for (int i = 0; i < 64; i++) { acc += texture(tSrc, c).rgb * w; w *= 0.975; c -= d; }
  o = vec4(acc * (uAmt / 64.0), 1.0);
}`;
export const RAY_ADD = `precision highp float;
out vec4 o;
uniform vec2 uRes; uniform sampler2D tRays;
void main(){
  vec3 r = texture(tRays, gl_FragCoord.xy / uRes).rgb;
  r = r / (1.0 + r * 0.8) * vec3(0.93, 0.98, 1.0);           // a soft ceiling, so the glow never burns out the sky
  o = vec4(r, clamp(max(r.r, max(r.g, r.b)), 0.0, 1.0));
}`;

