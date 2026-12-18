// Crunch Poly Haven glTF props into one PS1-sized bundle: few polygons, one tiny colour texture each, no other maps.
// usage: node crunch.mjs out.json id:ratio:texpx ...
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { simplify, weld, dedup, prune, join, flatten, quantize, textureCompress, center } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'fs';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;
const [out, ...items] = process.argv.slice(2);
const bundle = {};
for (const it of items) {
  const [id, ratio, px, err = '0.02'] = it.split(':');
  const dir = `/tmp/ph/${id}`; const file = fs.readdirSync(dir).find((f) => f.endsWith('.gltf'));
  const doc = await io.read(`${dir}/${file}`);
  for (const m of doc.getRoot().listMaterials()) {
    m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setOcclusionTexture(null); m.setEmissiveTexture(null);
    m.setMetallicFactor(0); m.setRoughnessFactor(0.85);
  }
  await doc.transform(
    prune(), dedup(), flatten(), join(), weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: +ratio, error: +err, lockBorder: false }),
    prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+px, +px], quality: 80 }),
    quantize(),
  );
  let tris = 0; for (const me of doc.getRoot().listMeshes()) for (const p of me.listPrimitives()) tris += (p.getIndices()?.getCount() || 0) / 3;
  const glb = await io.writeBinary(doc);
  bundle[id] = Buffer.from(glb).toString('base64');
  console.log(id, Math.round(tris), 'tris', (glb.byteLength / 1024).toFixed(0), 'KB');
}
fs.writeFileSync(out, JSON.stringify(bundle));
console.log('bundle', (fs.statSync(out).size / 1024).toFixed(0), 'KB');
