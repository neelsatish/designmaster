# The island: two scanned sea cliffs bent round into one ring, grass over the middle, scanned boulders and reefs at its foot.
#   python island.py            builds it and saves /tmp/lh/island.blend
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from common import *
reset()
rng = np.random.default_rng(4)
TX, TY = -5.0, 1.0                              # where the tower stands
A, B = 31.0, 20.0                              # half its width and depth (m), before the wobble
def ring(t):                                   # t in turns, from the front (-y) round to the right
    a = 2 * math.pi * t
    w = 1 + 0.10 * np.sin(2 * a + 0.8) + 0.07 * np.sin(3 * a + 2.1) + 0.03 * np.sin(7 * a)
    return np.stack([A * w * np.sin(a), -B * w * np.cos(a)], -1)
T = np.linspace(0, 1, 4001); P = ring(T); seg = np.linalg.norm(np.diff(P, axis=0), axis=1); arc = np.concatenate([[0], np.cumsum(seg)]); LEN = arc[-1]
kern = np.hanning(161); kern /= kern.sum()
tan = np.gradient(P[:-1], axis=0); tan = np.stack([np.convolve(np.tile(tan[:, i], 3), kern, 'same')[4000:8000] for i in (0, 1)], -1); tan /= np.linalg.norm(tan, axis=1, keepdims=True)
nor = np.stack([tan[:, 1], -tan[:, 0]], -1)    # outward
def at(s):
    k = (np.interp(np.mod(s, LEN), arc, np.arange(4001))); i = np.floor(k).astype(int) % 4000; f = (k - np.floor(k))[:, None]
    return P[i] * (1 - f) + P[(i + 1) % 4001] * f, nor[i] * (1 - f) + nor[(i + 1) % 4000] * f
tall = lambda s: 1.10 + 0.36 * np.sin(2 * np.pi * s / LEN - 2.6) + 0.10 * np.sin(6 * np.pi * s / LEN + 1)       # higher on the left

print('round', LEN)
EDGE = []
def bend(name, s0, length, faces, sink=0.8, y0=0.0):
    o = scan(name); decimate(o, faces); v = verts(o); x0, x1 = v[:, 0].min(), v[:, 0].max()
    u = (v[:, 0] - x0) / (x1 - x0); s = s0 + u * length; p, n = at(s)
    ends = np.clip(np.minimum(u, 1 - u) / 0.11, 0, 1); ends = ends * ends * (3 - 2 * ends)
    yy = v[:, 1] - y0; k = tall(s)
    out = np.empty_like(v); out[:, :2] = p - n * yy[:, None] * 1.05 - n * ((1 - ends) * 6.0)[:, None]; out[:, 2] = (v[:, 2] - sink) * k
    setverts(o, out)
    back = v[:, 1] > np.quantile(v[:, 1], .5); EDGE.append((np.mod(s[back], LEN), -yy[back] * 1.05, out[back, 2])); return o
front = bend('coastal_cliff_02', -0.335 * LEN, 0.33 * LEN, 330000, 0.5, 0.0)          # the high grey wall, front left
low = bend('coastal_cliff_04', -0.045 * LEN, 0.47 * LEN, 330000, 1.0, -2.0)            # fallen blocks, front right
rear = bend('coastal_cliff_01', 0.37 * LEN, 0.36 * LEN, 100000, 0.9, 0.0)

# the ground in the middle: wherever a cliff top is, it runs just under it; between them it is stretched like a sheet, with a low rise
# for the tower and the scans' own kind of lumps
from mathutils.bvhtree import BVHTree
import mathutils
C = 0.35; gx = np.arange(-42, 42.01, C); gy = np.arange(-30, 30.01, C); nx, ny = len(gx), len(gy)
dg = bpy.context.evaluated_depsgraph_get(); trees = [BVHTree.FromObject(o, dg) for o in (front, low, rear)]
H = np.full((ny, nx), np.nan)
for j, y in enumerate(gy):
    for i, x in enumerate(gx):
        z = -9
        for t in trees:
            h = t.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
            if h[0] is not None and h[1].z > .45: z = max(z, h[0].z)
        if z > 5.0: H[j, i] = z
XX, YY = np.meshgrid(gx, gy); p = ring(T); inside = np.zeros_like(H, bool)
ang = np.arctan2(XX / A, -YY / B); rr = np.interp(np.mod(ang / 2 / np.pi, 1), T, np.hypot(p[:, 0], p[:, 1])); R0 = np.hypot(XX, YY); known = ~np.isnan(H)
# no further out than the cliff tops themselves reach, so no turf hangs over the edge
tb = np.mod(ang / 2 / np.pi, 1); reach = np.zeros(360)
for i in range(360):
    m = known & (np.abs(np.mod(tb * 360 - i + 180, 360) - 180) < 2.5) & (R0 < rr + 6); reach[i] = np.quantile(R0[m], .9) if m.sum() > 3 else np.nan
ok = ~np.isnan(reach); reach = np.interp(np.arange(360), np.arange(360)[ok], reach[ok], period=360); print('open sides', (~ok).sum())
inside = R0 < np.interp(tb * 360, np.arange(361), np.append(reach, reach[0])) - .3
known &= R0 < rr + 6; fill = inside & ~known; dom = known | inside
Z = np.where(known, H, np.nanmean(H)); lift = 0.0016
for it in range(6000):
    m = (np.roll(Z, 1, 0) + np.roll(Z, -1, 0) + np.roll(Z, 1, 1) + np.roll(Z, -1, 1)) / 4 + lift
    Z = np.where(fill, m, Z)
hh = np.vectorize(lambda x, y, f, k: mathutils.noise.noise(Vector((x * f, y * f, k))))
rough = 0.9 * hh(XX, YY, .11, 1) + 0.45 * hh(XX, YY, .33, 2) + 0.22 * hh(XX, YY, .9, 3) + 0.1 * hh(XX, YY, 2.3, 4) + 0.35 * np.abs(hh(XX, YY, .75, 5)) + 0.16 * np.abs(hh(XX, YY, 1.9, 6))   # tussocks
flat = np.exp(-((XX - TX) ** 2 + (YY - TY) ** 2) / 70)
HILL = float(Z[np.argmin(abs(gy - TY)), np.argmin(abs(gx - TX))]) + 0.5
Z = np.where(fill, Z + rough * (1 - flat), Z - 0.12); Z = np.where(fill, Z * (1 - flat) + HILL * flat, Z)
cg = Z[(abs(XX - 6.2) < 3.5) & (abs(YY - 3.2) < 2.5) & fill].mean() + .3; f2 = np.clip(1.6 - np.hypot((XX - 6.2) / 5.2, (YY - 3.2) / 3.6), 0, 1); f2 = f2 * f2 * (3 - 2 * f2)   # a shelf for the cottage
Z = np.where(fill, Z * (1 - f2) + cg * f2, Z)
idx = -np.ones_like(H, int); idx[dom] = np.arange(dom.sum()); V = np.column_stack([XX[dom], YY[dom], Z[dom]])
q = dom[:-1, :-1] & dom[1:, :-1] & dom[:-1, 1:] & dom[1:, 1:]; jj, ii = np.nonzero(q)
F = np.column_stack([idx[jj, ii], idx[jj, ii + 1], idx[jj + 1, ii + 1], idx[jj + 1, ii]])
print('hill', HILL)
# grass, with bare rock where it is steep or worn
g = tex_mat('grass', 'aerial_grass_rock', 7.0, 1.5, value=.62, sat=.75)
nt = g.node_tree; L = nt.links; bs = nt.nodes['Principled BSDF']; was = bs.inputs['Base Color'].links[0].from_socket
co = N(nt, 'ShaderNodeTexCoord'); mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 11,) * 3; L.new(co.outputs['Object'], mp.inputs[0])
rk = N(nt, 'ShaderNodeTexImage', image=img('/tmp/ph/tex/rocky_terrain_02/diff.jpg')); rk.projection = 'BOX'; rk.projection_blend = .3; L.new(mp.outputs[0], rk.inputs[0])
hs = N(nt, 'ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = .55; hs.inputs['Value'].default_value = .8; L.new(rk.outputs[0], hs.inputs['Color'])
ge = N(nt, 'ShaderNodeNewGeometry'); sz = N(nt, 'ShaderNodeSeparateXYZ'); L.new(ge.outputs['Normal'], sz.inputs[0])
no = N(nt, 'ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .22; no.inputs['Detail'].default_value = 9; no.inputs['Roughness'].default_value = .68; L.new(co.outputs['Object'], no.inputs[0])
ma = N(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); L.new(sz.outputs[2], ma.inputs[0]); ma.inputs[1].default_value = -1.1; L.new(no.outputs[0], ma.inputs[2])
mr = N(nt, 'ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -.53; mr.inputs['From Max'].default_value = -.43; L.new(ma.outputs[0], mr.inputs[0])
mx = N(nt, 'ShaderNodeMix', data_type='RGBA'); L.new(mr.outputs[0], mx.inputs[0]); L.new(was, mx.inputs[6]); L.new(hs.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], bs.inputs['Base Color'])
top = mesh('top', V, F, mat=g)

# reefs and boulders at the waterline
def put(name, faces, loc, turn, size, sink):
    o = scan(name); decimate(o, faces); o.scale = (size, size, size); o.rotation_euler = (0, 0, turn); o.location = (*loc, sink)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
put('coast_rocks_03', 90000, (25, -21), 1.9, 1.15, -0.75)
put('coast_rocks_03', 60000, (-32, -17), -0.6, 1.0, -0.8)
put('coast_land_rocks_03', 70000, (-13, -25.5), 0.4, 1.9, -0.6)
put('coast_land_rocks_03', 60000, (10, -26.0), 2.9, 1.5, -0.7)
sea_stack = put('namaqualand_cliff_02', 60000, (43, -6), -0.3, 0.75, -1.2)
def ground(x, y): return float(Z[np.argmin(abs(gy - y)), np.argmin(abs(gx - x))])
def grey(o):                                   # the inland scans are redder than this coast
    for m in o.data.materials:
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); l = b.inputs['Base Color'].links[0].from_socket
        h = N(nt, 'ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = .4; h.inputs['Value'].default_value = .72; nt.links.new(l, h.inputs['Color']); nt.links.new(h.outputs[0], b.inputs['Base Color'])
grey(sea_stack)
grey(put('namaqualand_cliff_02', 60000, (1.5, -20.6), 0.35, 1.0, -1.4)); grey(put('namaqualand_cliff_02', 50000, (21, -14), 0.7, 0.75, -1.6))
grey(put('namaqualand_cliff_02', 60000, (-17, 8), 0.4, 0.7, HILL - 1.6))
grey(put('namaqualand_cliff_02', 40000, (12, 7), -0.5, 0.45, ground(12, 7) - 1.0))
for n, x, y, t, k in (('boulder_01', 5, -6, 1, 1.5), ('rock_07', 13, -4, 2, 9), ('rock_09', -16, -6, 4, 9), ('namaqualand_boulder_05', 1, -10, 0, 1.4), ('boulder_01', -20, -1, 3, 1.1), ('rock_07', 18, 2, 5, 7), ('rock_09', 8, 2, 2.5, 6)):
    grey(put(n, 6000, (x, y), t, k, ground(x, y) - .25))
bpy.context.scene['hill'] = HILL
bpy.ops.wm.save_as_mainfile(filepath='/tmp/lh/island.blend')
if len(sys.argv) > 1:
    sky(0.35, dome=2.0)
    m = plain('sea', (.01, .02, .03), .12); bpy.ops.mesh.primitive_plane_add(size=3000); bpy.context.object.data.materials.append(m)
    shot('/tmp/lh/i1.jpg', (0, -105, 14), (0, 0, 8)); shot('/tmp/lh/i2.jpg', (-14, -62, 32), (0, 0, 8))
