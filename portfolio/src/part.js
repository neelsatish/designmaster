// Unpacks one piece of the lighthouse (public/lighthouse/*.json, written by tools/lighthouse/pack.py): 16-bit positions and
// texture places, stored as differences and deflated. Returns three.js geometries that share one position scale.
import * as THREE from 'three';

export async function loadPart(name) {
  const { lo, size, parts, z } = await (await fetch(new URL(`./lighthouse/${name}.json`, document.baseURI).href)).json();
  const s = atob(z), packed = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) packed[i] = s.charCodeAt(i);
  const b = new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  let at = 0;
  const geos = parts.map(([nv, ni]) => {
    const pos = new Uint16Array(nv * 4), uv = new Uint16Array(nv * 2), idx = new Uint16Array(ni);   // (positions padded to 4: graphics chips want them on 4-byte steps)
    for (let k = 0; k < 5; k++) {
      const to = k < 3 ? pos : uv, step = k < 3 ? 4 : 2, off = k < 3 ? k : k - 3; let v = 0;
      for (let i = 0; i < nv; i++) { v = (v + b[at + i] + (b[at + nv + i] << 8)) & 0xffff; to[i * step + off] = v; }
      at += nv * 2;
    }
    let top = 0;
    for (let i = 0; i < ni; i++) { const v = top - (b[at + i] + (b[at + ni + i] << 8)); idx[i] = v; if (v === top) top++; }
    at += ni * 2;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(pos, 4), 3, 0, true));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingBox = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 1, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.5, 0.5, 0.5), 0.87);
    return g;
  });
  return { geos, lo, size };
}
