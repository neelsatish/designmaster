# Packs a part's mesh for the page: 16-bit positions and texture places, split into pieces of 65535 corners at most, each stream
# stored as differences and deflated, all base64 in a .json file (the artifact host serves .json; src/lighthouse.js unpacks it).
#   python pack.py <part.glb> <out.json>
import sys, json, struct, zlib, base64
import numpy as np
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]
def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(bin_, t, a['count'] * k, o).reshape(-1, k)
P, U, F, base = [], [], [], 0
for m in j['meshes']:
    for p in m['primitives']:
        x = acc(p['attributes']['POSITION']); P.append(x); U.append(acc(p['attributes']['TEXCOORD_0'])); F.append(acc(p['indices']).reshape(-1, 3).astype(np.int64) + base); base += len(x)
P, U, F = np.concatenate(P), np.clip(np.concatenate(U), 0, 1), np.concatenate(F)
lo = P.min(0); P = P.astype(np.float64); lo = P.min(0); hi = np.maximum(P.max(0), lo + 1e-4); q = np.round((P - lo) / (hi - lo) * 65535).astype(np.uint16); t = np.round(U * 65535).astype(np.uint16)
key = np.concatenate([q, t], 1); key, inv = np.unique(key, axis=0, return_inverse=True); F = inv.reshape(-1)[F]
F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
# neighbours together: along a z-order curve through the middle of each texture patch
c = key[F].astype(np.float64).mean(1); g = (c[:, 3:] / 65536 * 256).astype(np.int64)
def spread(x): 
    r = np.zeros_like(x)
    for k in range(8): r |= ((x >> k) & 1) << (2 * k)
    return r
F = F[np.lexsort((c[:, 3], c[:, 4], spread(g[:, 0]) | spread(g[:, 1]) << 1))]
out = dict(lo=lo.tolist(), size=(hi - lo).tolist(), parts=[]); raw = []
def planes(a):                                   # differences, low bytes then high bytes, column by column
    d = np.diff(a.astype(np.int32), axis=0, prepend=0); d = ((d << 1) ^ (d >> 31)) & 0xffff if False else d & 0xffff
    return b''.join((d[:, k] & 255).astype(np.uint8).tobytes() + (d[:, k] >> 8).astype(np.uint8).tobytes() for k in range(d.shape[1]))
i = 0
while i < len(F):
    k = min(len(F), i + 120000)
    while len(np.unique(F[i:k])) > 65535: k = i + int((k - i) * .93)
    f = F[i:k].ravel(); u, first, iv = np.unique(f, return_index=True, return_inverse=True); order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order))
    ix = rank[iv]; hw = np.maximum.accumulate(np.concatenate([[-1], ix[:-1]])) + 1; back = (hw - ix).astype(np.uint16)
    raw += [planes(key[u[order]]), (back & 255).astype(np.uint8).tobytes(), (back >> 8).astype(np.uint8).tobytes()]; out['parts'].append([len(u), len(f)]); i = k
co = zlib.compressobj(9, zlib.DEFLATED, -15); z = co.compress(b''.join(raw)) + co.flush(); out['z'] = base64.b64encode(z).decode()
open(sys.argv[2], 'w').write(json.dumps(out)); print(sys.argv[2], len(F), 'triangles', len(out['z']) // 1024, 'KB', out['parts'])
