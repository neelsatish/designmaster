# How far every bit of sea round the island is from the rock, for the foam (src/ocean.js) -> public/lighthouse/shore.webp
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from common import *
from PIL import Image
bpy.ops.wm.open_mainfile(filepath='/tmp/lh/all.blend'); N_ = 256; W = 128.0
g = np.zeros((N_, N_), bool)
for o in bpy.data.objects:
    if o.type != 'MESH' or 'part' in o: continue
    v = verts(o); me = o.data; me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); t = v[t.reshape(-1, 3)]
    t = t[(t[..., 2].max(1) > .1)]
    for a, b in ((.33, .33), (.1, .1), (.8, .1), (.1, .8), (.5, .5), (0, .5), (.5, 0)):
        p = t[:, 0] * (1 - a - b) + t[:, 1] * a + t[:, 2] * b; p = p[p[:, 2] > .1]; i = ((p[:, 0] + 5 + W / 2) / W * N_).astype(int); j = ((-(p[:, 1] - 1) + W / 2) / W * N_).astype(int); k = (i >= 0) & (i < N_) & (j >= 0) & (j < N_); g[j[k], i[k]] = True
yy, xx = np.nonzero(g); d = np.full((N_, N_), 1e9)
P = np.stack([xx, yy], 1)
for r in range(N_):                                # straight distance to the nearest rock
    q = np.stack([np.arange(N_), np.full(N_, r)], 1); d[r] = np.sqrt(((q[:, None] - P[None]) ** 2).sum(-1).min(1)) if len(P) else 0
d = d * W / N_; Image.fromarray(np.clip(255 - d / 16 * 255, 0, 255).astype(np.uint8)).save(sys.argv[1], quality=92); print('shore', g.mean())
