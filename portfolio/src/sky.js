// The misty sky, shared by the star field (which draws it) and the hero scene (which hazes and reflects it).
// s is the height above the horizon in screen heights: pale blue-grey at the horizon, deepening to slate overhead.
export const SKY = `
vec3 skyC(float s){
  vec3 HZ = vec3(0.64, 0.69, 0.75), MID = vec3(0.35, 0.41, 0.49), TOP = vec3(0.11, 0.14, 0.19);
  vec3 c = mix(HZ, MID, smoothstep(0.0, 0.24, s));
  return mix(c, TOP, smoothstep(0.2, 0.8, s));
}`;
