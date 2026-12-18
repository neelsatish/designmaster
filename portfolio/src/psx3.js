// The PS1 look for three.js materials and textures (see psx.js)
import * as THREE from 'three';
import { PSX } from './psx.js';

// Patch a three.js material's shaders (call from onBeforeCompile): vertices snap to the pixel grid (snap: the render
// size in px, as a uniform), the colour map is sampled without perspective correction, and the output is dithered.
// affine: false keeps the map perspective-correct (the laptop's screen, so "Ready?" stays straight).
export function psxShader(sh, snap, { affine = true } = {}) {
  sh.uniforms.uSnap = snap;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nuniform vec2 uSnap;\nvarying float vAffW;')
    .replace('#include <logdepthbuf_vertex>', `{
  vec2 g = uSnap * 0.5;
  if (gl_Position.w > 0.0) gl_Position.xy = floor(gl_Position.xy / gl_Position.w * g + 0.5) / g * gl_Position.w;
}
vAffW = 1.0;
${affine ? '#ifdef USE_MAP\nvMapUv *= gl_Position.w; vAffW = gl_Position.w;\n#endif' : ''}
#include <logdepthbuf_vertex>`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying float vAffW;\n${PSX}`)
    .replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replaceAll('vMapUv', '(vMapUv / vAffW)'))
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = psx(gl_FragColor.rgb, gl_FragCoord.xy);');
}

// A texture shrunk to a PS1-sized one (largest side `max` px), sampled with no filtering
export function crunch(tex, max = 256) {
  if (!tex?.image) return tex;
  const img = tex.image, w = img.width || img.naturalWidth, h = img.height || img.naturalHeight;
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  tex.image = c;
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.anisotropy = 1;
  tex.needsUpdate = true;
  return tex;
}

// Give a material the PS1 shader patch (once). Each variant gets its own program, since the patch is the same function.
export function psxMat(mt, snap, { affine = true } = {}) {
  if (mt.userData.psx) return mt;
  mt.userData.psx = true;
  const prev = mt.onBeforeCompile;
  mt.onBeforeCompile = (sh, r) => { prev?.call(mt, sh, r); psxShader(sh, snap, { affine }); };
  mt.customProgramCacheKey = () => `psx${affine ? 1 : 0}:${prev ? prev.toString().length : 0}`;
  mt.needsUpdate = true;
  return mt;
}
