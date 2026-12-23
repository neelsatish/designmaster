# The lighthouse and the keeper's cottage, built to real proportions, and the round room under the lamp where the desk is.
#   python lighthouse.py        adds them to /tmp/lh/island.blend and saves /tmp/lh/all.blend
# Metres. The tower's axis is (TX, TY); its open window faces -y, toward the page's first view.
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from common import *
import bmesh
bpy.ops.wm.open_mainfile(filepath='/tmp/lh/island.blend')
TX, TY = -5.0, 1.0; HILL = bpy.context.scene['hill']; pi = math.pi

white = tex_mat('white', 'plastered_wall_04', 3.4, .8, value=1.55, sat=.35, box=True, spec=.3)
trim = tex_mat('trim', 'white_rough_plaster', 1.6, .5, value=1.1, sat=.4)
iron = tex_mat('iron', 'green_metal_rust', 1.1, .4, tint=(.16, .17, .18), rough=.55)
red = tex_mat('red', 'white_rough_plaster', 1.4, .35, tint=(.42, .035, .022), rough=.42)
slate = tex_mat('slate', 'roof_slates_02', 2.2, 1.0, value=.42, sat=.5, box=True)
stone = tex_mat('stone', 'rocky_terrain_02', 2.2, 1.6, value=.8, sat=.4)
door = tex_mat('door', 'white_planks_clean', 1.6, .6, tint=(.4, .05, .04))
glassm = plain('pane', (.02, .03, .04), .04, 0, spec=1.0)
glow = plain('lampglow', (1, .82, .55), emit=16)
brass = plain('brass', (.75, .5, .2), .28, 1.0)
def streaks(m):
    """salt, rain and rust running down from the gallery"""
    nt = m.node_tree; L = nt.links; b = nt.nodes['Principled BSDF']; was = b.inputs['Base Color'].links[0].from_socket
    c = N(nt, 'ShaderNodeTexCoord'); s = N(nt, 'ShaderNodeSeparateXYZ'); L.new(c.outputs['Object'], s.inputs[0])
    at = N(nt, 'ShaderNodeMath', operation='ARCTAN2'); L.new(s.outputs[0], at.inputs[0]); L.new(s.outputs[1], at.inputs[1])
    cb = N(nt, 'ShaderNodeCombineXYZ'); L.new(at.outputs[0], cb.inputs[0]); L.new(s.outputs[2], cb.inputs[1])
    mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (7, .16, 1); L.new(cb.outputs[0], mp.inputs[0])
    n = N(nt, 'ShaderNodeTexNoise'); n.inputs['Detail'].default_value = 8; n.inputs['Roughness'].default_value = .72; n.inputs['Scale'].default_value = 1.6; L.new(mp.outputs[0], n.inputs[0])
    r = N(nt, 'ShaderNodeMapRange'); r.inputs['From Min'].default_value = .52; r.inputs['From Max'].default_value = .78; L.new(n.outputs[0], r.inputs[0])
    top = N(nt, 'ShaderNodeMapRange'); top.inputs['From Min'].default_value = 0; top.inputs['From Max'].default_value = 21; top.inputs['To Min'].default_value = .28; top.inputs['To Max'].default_value = 1; L.new(s.outputs[2], top.inputs[0])
    k = N(nt, 'ShaderNodeMath', operation='MULTIPLY'); L.new(r.outputs[0], k.inputs[0]); L.new(top.outputs[0], k.inputs[1])
    mx = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs[7].default_value = (.42, .30, .2, 1); L.new(k.outputs[0], mx.inputs[0]); L.new(was, mx.inputs[6])
    # green at the foot
    g = N(nt, 'ShaderNodeMapRange'); g.inputs['From Min'].default_value = 4.5; g.inputs['From Max'].default_value = 0; g.inputs['To Max'].default_value = .75; L.new(s.outputs[2], g.inputs[0])
    n2 = N(nt, 'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1.3; n2.inputs['Detail'].default_value = 8; L.new(c.outputs['Object'], n2.inputs[0])
    k2 = N(nt, 'ShaderNodeMath', operation='MULTIPLY'); L.new(g.outputs[0], k2.inputs[0]); L.new(n2.outputs[0], k2.inputs[1])
    m2 = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); m2.inputs[7].default_value = (.33, .37, .24, 1); L.new(k2.outputs[0], m2.inputs[0]); L.new(mx.outputs[2], m2.inputs[6]); L.new(m2.outputs[2], b.inputs['Base Color'])
streaks(white)

parts = []; RND = 128
def add(o, z=0.0, x=TX, y=TY, group='tower'):
    o.location = (x, y, z); o['part'] = group; parts.append(o); return o
def lathe(name, prof, mat, z=0.0, n=RND, smooth=True, group='tower', flip=False):
    """prof: [(radius, height)] turned round the tower's axis"""
    a = np.arange(n) * 2 * pi / n; V = [(r * math.sin(t), -r * math.cos(t), h) for r, h in prof for t in a]; m = len(prof)
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)]
    if flip: F = [f[::-1] for f in F]
    o = mesh(name, V, F, mat=mat, smooth=smooth)
    if smooth: o.data.set_sharp_from_angle(angle=math.radians(35))
    return add(o, z, group=group)
def tube(name, pts, r, mat, z=0.0, sides=8, group='tower', loop=False):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = max(0, sides // 4 - 1)
    for line in (pts if isinstance(pts[0][0], (tuple, list)) else [pts]):
        s = cu.splines.new('POLY'); s.points.add(len(line) - 1); s.use_cyclic_u = loop
        for p, q in zip(s.points, line): p.co = (*q, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.view_layer.objects.active
    o.data.materials.clear(); o.data.materials.append(mat); o.data.shade_smooth(); return add(o, z, group=group)
def box(name, size, at, mat, turn=0.0, z=0.0, bevel=0.0, group='tower', x=TX, y=TY):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES')
    from mathutils import Matrix
    bmesh.ops.transform(bm, matrix=Matrix.Rotation(turn, 4, 'Z') @ Matrix.Translation(at), verts=bm.verts)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat); return add(o, z, x, y, group)
ringpts = lambda r, h, n=96: [(r * math.sin(2 * pi * i / n), -r * math.cos(2 * pi * i / n), h) for i in range(n)]
on = lambda r, a, h: (r * math.sin(a), -r * math.cos(a), h)

Z0 = HILL - .5; GAL = 21.0                                     # the tower's foot; the gallery floor above it
# --- the tower: a curved profile, so it stands like an oak
prof = [(4.55, 0), (4.5, .7), (4.38, .76)] + [(2.72 + 1.62 * (1 - h / 20.2) ** 1.9, h) for h in np.linspace(.76, 20.2, 60)]
prof += [(2.78, 20.24), (2.86, 20.34), (2.86, 20.46), (2.74, 20.5), (2.74, 20.56)]
tower = lathe('shaft', prof, white, Z0)
rad = lambda h: 2.72 + 1.62 * (1 - h / 20.2) ** 1.9
# corbels under the gallery, the gallery slab
for i in range(20):
    a = 2 * pi * i / 20
    o = box('corbel', (.2, .95, .34), (0, -3.15, 20.62), trim, a, Z0, .03)
lathe('slab', [(2.6, 20.78), (3.86, 20.78), (3.92, 20.84), (3.92, 20.98), (3.86, 21.0), (2.4, 21.0)], trim, Z0)
def railing(r, h0, n, name, high=1.08):
    P = [[on(r, 2 * pi * i / n, h0), on(r, 2 * pi * i / n, h0 + high)] for i in range(n)]
    tube(name + 'posts', P, .022, iron, Z0, 8)
    thin = [[on(r, 2 * pi * (i + f) / n, h0 + .1), on(r, 2 * pi * (i + f) / n, h0 + high - .04)] for i in range(n) for f in (.25, .5, .75)]
    tube(name + 'bars', thin, .009, iron, Z0, 4)
    for h, w in ((high, .026), (.1, .014), (high * .55, .012)): tube(name + 'rail', ringpts(r, h0 + h), w, iron, Z0, 8, loop=True)
railing(3.78, 21.0, 24, 'g1')
# windows up the shaft, with deep sills
for h, a in ((4.3, .0), (9.2, .35), (14.2, -.12)):
    r = rad(h)
    box('reveal', (.86, .5, 1.36), (0, -r + .1, h), trim, a, Z0, .02); box('pane', (.62, .06, 1.08), (0, -r - .16, h), glassm, a, Z0)
    box('sill', (1.0, .34, .1), (0, -r - .1, h - .7), trim, a, Z0, .02)
    box('mun', (.05, .05, 1.08), (0, -r - .2, h), trim, a, Z0); box('mun', (.62, .05, .05), (0, -r - .2, h + .1), trim, a, Z0)
# the door, up three steps
r = rad(1.6)
box('doorcase', (1.7, .7, 2.75), (0, -r - .0, 1.75), trim, .55, Z0, .04); box('leaf', (1.05, .1, 2.1), (0, -r - .34, 1.72), door, .55, Z0, .01)
for i in range(4): box('step', (2.1, .4, .19), (0, -r - .55 - .36 * i, .62 - .19 * i), stone, .55, Z0, .02)

# --- the room under the lamp. Big windows all round; the front one is open.
RI, RO, H0, H1 = 2.36, 2.70, 21.0, 24.15
WIN = [(0.0, .58), (pi, .60)] + [(pi + s * q, .30) for s in (1, -1) for q in (.98, 1.9)]     # (angle, half its width as an angle): front, behind the desk, sides
S0, S1 = 21.86, 23.42                                                                        # sill and head
def wall(name, ro, ri, mat_out, mat_in):
    n = 360; ang = np.arange(n) * 2 * pi / n; hs = [H0, S0, S1, H1]; V = []; F = []; M = []
    hole = lambda t: any(abs(math.atan2(math.sin(t - a), math.cos(t - a))) < w for a, w in WIN)
    H = [hole(t + pi / n) for t in ang]
    for r in (ro, ri):
        for h in hs: V += [on(r, t, h) for t in ang]
    id = lambda s, j, i: (s * 4 + j) * n + i % n
    for i in range(n):
        for j in range(3):
            if j == 1 and H[i]: continue
            F.append((id(0, j, i), id(0, j, i + 1), id(0, j + 1, i + 1), id(0, j + 1, i))); M.append(0)
            F.append((id(1, j, i + 1), id(1, j, i), id(1, j + 1, i), id(1, j + 1, i + 1))); M.append(1)
        if H[i]:
            F.append((id(0, 1, i), id(0, 1, i + 1), id(1, 1, i + 1), id(1, 1, i))); M.append(2)
            F.append((id(0, 2, i + 1), id(0, 2, i), id(1, 2, i), id(1, 2, i + 1))); M.append(2)
        if H[i] != H[i - 1]:
            q = (id(0, 1, i), id(1, 1, i), id(1, 2, i), id(0, 2, i)); F.append(q if H[i] else q[::-1]); M.append(2)
    o = mesh(name, V, F); o.data.materials.append(mat_out); o.data.materials.append(mat_in); o.data.materials.append(trim)
    o.data.polygons.foreach_set('material_index', M); o.data.set_sharp_from_angle(angle=math.radians(35)); return o
plaster = tex_mat('plaster', 'white_plaster_rough_01', 2.0, .5, value=1.0, sat=.5); sash = tex_mat('sash', 'white_planks_clean', 1.2, .4, value=1.0, sat=.6)
add(wall('room', RO, RI, white, plaster), Z0, group='room')
lathe('head', [(2.70, 23.42), (2.80, 23.46), (2.80, 23.56), (2.70, 23.6)], trim, Z0)
# window frames: thin iron bars, curved with the wall
bars, heavy = [], []
for a, w in WIN:
    n = max(2, round(w * 2 / .3)); r = 2.56; arc_ = lambda h, a=a, w=w: [on(r, a - w + 2 * w * i / 24, h) for i in range(25)]
    heavy += [arc_(S0 + .03), arc_(S1 - .03), [on(r, a - w + .012, S0), on(r, a - w + .012, S1)], [on(r, a + w - .012, S0), on(r, a + w - .012, S1)]]
    if a == 0: continue
    bars += [arc_(S0 + (S1 - S0) * .66)] + [[on(r, a - w + 2 * w * i / n, S0), on(r, a - w + 2 * w * i / n, S1)] for i in range(1, n)]
tube('frames', heavy, .034, sash, Z0, 8, group='room'); tube('glazing', bars, .015, sash, Z0, 8, group='room')
# the front window's two leaves, swung open against the outside wall
for s in (1, -1):
    a = s * .58; wd = .74; ex = math.sin(a + s * .25); ey = -math.cos(a + s * .25)
    p0 = np.array(on(2.72, a, 0)); d = np.array((math.cos(a) * s * .72 + math.sin(a) * .75, math.sin(a) * s * .72 - math.cos(a) * .75, 0)); d /= np.linalg.norm(d)
    q = lambda u, h: tuple(p0 + d * u * wd + np.array((0, 0, h)))
    tube('leaf', [[q(0, S0), q(1, S0), q(1, S1), q(0, S1), q(0, S0)], [q(0, S0 + 1.03), q(1, S0 + 1.03)], [q(.5, S0), q(.5, S1)]], .022, trim, Z0, 8)
# --- lantern: upper gallery, the glass drum, the red dome
lathe('slab2', [(2.4, 24.15), (3.02, 24.15), (3.1, 24.22), (3.1, 24.34), (3.02, 24.38), (1.6, 24.38)], trim, Z0); railing(2.98, 24.38, 20, 'g2', .95)
lathe('murette', [(1.78, 24.38), (1.78, 25.1), (1.86, 25.14), (1.86, 25.22), (1.72, 25.24), (1.4, 25.24)], red, Z0)
L0, L1, LR = 25.24, 27.9, 1.74; nb = 12; dg = []
for i in range(nb):
    for s in (1, -1): dg.append([on(LR, 2 * pi * (i + s * k / 8) / nb, L0 + (L1 - L0) * k / 8) for k in range(9)])
tube('astragals', dg, .022, iron, Z0, 6); tube('rings', ringpts(LR, L0 + .03), .04, iron, Z0, 8, loop=True); tube('rings', ringpts(LR, L1), .05, iron, Z0, 8, loop=True)
tube('rings', ringpts(LR, (L0 + L1) / 2), .018, iron, Z0, 8, loop=True)
dome = [(1.6, 27.9), (1.98, 27.88), (2.02, 27.96), (1.98, 28.06), (1.82, 28.14)] + [(1.82 * math.cos(t), 28.14 + 1.25 * math.sin(t)) for t in np.linspace(.08, 1.32, 18)] + [(.4, 29.42), (.42, 29.7), (.5, 29.76), (.46, 29.84)] + [(.42 * math.cos(t), 29.98 + .42 * math.sin(t)) for t in np.linspace(-.3, 1.5, 9)]
lathe('dome', dome, red, Z0)
tube('ribs', [[on(1.84 * math.cos(t), 2 * pi * i / 12, 28.15 + 1.27 * math.sin(t)) for t in np.linspace(.04, 1.32, 14)] for i in range(12)], .024, red, Z0, 6)
tube('rod', [(0, 0, 30.3), (0, 0, 32.2)], .018, iron, Z0, 6); tube('vane', [(-.42, 0, 31.2), (.42, 0, 31.2)], .014, iron, Z0, 6); box('arrow', (.3, .01, .18), (.36, 0, 31.2), iron, 0, Z0)
# --- the lens: stacked glass rings round the lamp (the page turns the light itself)
lens = []
for h in np.linspace(-.78, .78, 15): lens += [(.62 * math.sqrt(max(.1, 1 - (h / 1.05) ** 2)), 26.5 + h - .05), (.70 * math.sqrt(max(.1, 1 - (h / 1.05) ** 2)), 26.5 + h), (.62 * math.sqrt(max(.1, 1 - (h / 1.05) ** 2)), 26.5 + h + .05)]
lathe('lens', lens, plain('lensglass', (1, .9, .72), .15, 0, emit=3.2), Z0, 48)
lathe('pedestal', [(.5, 25.24), (.34, 25.3), (.3, 25.6), (.5, 25.68)], brass, Z0, 32)

# --- the cottage, lower and to the right, and a wall along the drop
CX, CY = 6.2, 3.2; gz = 0
from mathutils.bvhtree import BVHTree
top = bpy.data.objects['top']; tr = BVHTree.FromObject(top, bpy.context.evaluated_depsgraph_get())
def gnd(x, y): h = tr.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1))); return h[0].z if h[0] else HILL
CZ = gnd(CX, CY - 1) - .05
Wd, D, Hh, Rf = 7.4, 4.2, 2.7, 2.1; turn = -.12
b = lambda n, s, a, m, **k: box(n, s, a, m, turn, CZ, k.get('bevel', 0), 'tower', CX, CY)
b('body', (Wd, D, Hh + 1.6), (0, 0, Hh / 2 - .8), white, bevel=.02)
def prism(name, w, d, h, z, mat, over=0.0):
    x, y = w / 2, d / 2 + over
    V = [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (-x, 0, h), (x, 0, h)]; F = [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (0, 3, 2, 1)]
    o = mesh(name, V, F, smooth=False, mat=mat); o.rotation_euler = (0, 0, turn); return add(o, CZ + z, CX, CY)
prism('gable', Wd, D, Rf, Hh, white)
for s in (1, -1):
    sl = math.hypot(D / 2 + .25, Rf * (1 + .25 / (D / 2))); an = math.atan2(Rf, D / 2)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(Wd + .3, sl, .12), verts=bm.verts)
    from mathutils import Matrix
    M = Matrix.Rotation(turn, 4, 'Z') @ Matrix.Translation((0, s * (D / 2 + .25) / 2, Hh + Rf / 2 - .1 + .06)) @ Matrix.Rotation(-s * an, 4, 'X'); bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    me = bpy.data.meshes.new('roof'); bm.to_mesh(me); o = bpy.data.objects.new('roof', me); bpy.context.scene.collection.objects.link(o); me.materials.append(slate); add(o, CZ, CX, CY)
for x in (-Wd / 2 + .5, Wd / 2 - .5): b('stack', (.8, .62, 1.5), (x, 0, Hh + Rf + .35), white, bevel=.02); b('cap', (.94, .76, .12), (x, 0, Hh + Rf + 1.1), stone, bevel=.02); [add(o, CZ, CX, CY) for o in ()]
for x in (-2.3, 2.3): b('cw', (.95, .12, 1.15), (x, -D / 2 - .0, 1.55), trim, bevel=.01); b('cp', (.75, .1, .95), (x, -D / 2 - .03, 1.55), glow if x < 0 else glassm); b('cm', (.05, .1, .95), (x, -D / 2 - .06, 1.55), trim); b('cm', (.75, .1, .05), (x, -D / 2 - .06, 1.6), trim); b('cs', (1.15, .3, .09), (x, -D / 2 - .1, .94), trim, bevel=.01)
b('cd', (1.05, .14, 2.15), (0, -D / 2 - .0, 1.02), trim, bevel=.01); b('cl', (.85, .1, 1.98), (0, -D / 2 - .05, .98), door)
# dry-stone wall between the tower and the cottage and round the front, following the ground
wl = []; rs = np.random.default_rng(3)
def drywall(pts):
    P = np.array(pts, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); n = int(d[-1] / .42)
    for i in range(n):
        s = (i + .5) * .42; x, y = np.interp(s, d, P[:, 0]), np.interp(s, d, P[:, 1]); x2, y2 = np.interp(s + .1, d, P[:, 0]), np.interp(s + .1, d, P[:, 1]); a = math.atan2(y2 - y, x2 - x); g = gnd(x, y)
        for k in range(4):
            sz = (.46 * rs.uniform(.8, 1.2), .42 * rs.uniform(.8, 1.1), .26 * rs.uniform(.85, 1.15))
            o = box('ws', sz, (0, 0, 0), stone, a + rs.uniform(-.12, .12), g - .1 + .24 * k, .05, 'tower', x + rs.uniform(-.04, .04) + (.2 * math.cos(a) if k % 2 else 0), y + rs.uniform(-.04, .04) + (.2 * math.sin(a) if k % 2 else 0)); o['wall'] = 1
drywall([(-12, -6.5), (-7, -9), (-1, -8.2), (4, -5.6), (10.5, -4.4), (13.4, -1.5)])

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'room.py')).read())
bpy.ops.wm.save_as_mainfile(filepath='/tmp/lh/all.blend')
if len(sys.argv) > 1:
    sky(-0.28, dome=2.0)
    bpy.ops.mesh.primitive_plane_add(size=3000); bpy.context.object.data.materials.append(plain('sea', (.01, .02, .03), .12))
    if 'o' in sys.argv[1]: shot('/tmp/lh/l1.jpg', (0, -110, 6), (0, 0, 22)); shot('/tmp/lh/l2.jpg', (-8, -44, 34), (-2, 0, 27))
    F = Z0 + 21.0
    if 'r' in sys.argv[1]:
        S = bpy.context.scene; S.view_settings.exposure = .7
        shot('/tmp/lh/r1.jpg', (TX, TY - 2.5, F + 1.62), (TX, TY + 1.7, F + 1.1), samples=48)
        shot('/tmp/lh/r2.jpg', (TX, TY + .72, F + 1.08), (TX, TY + 1.62, F + .90), samples=48)
