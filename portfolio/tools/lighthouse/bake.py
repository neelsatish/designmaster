# Bakes the finished light into textures, so the page shows exactly what the path tracer saw and only has to draw it.
#   python bake.py split                         cuts away what the page's camera never sees, unwraps the rest -> /tmp/lh/split.blend
#   python bake.py <isl|tower|room|desk> <pixels> <samples>   bakes one part -> /tmp/lh/<part>.npy
#   python bake.py glb                           -> /tmp/lh/<part>.glb (no textures; the page applies them)
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from common import *
from mathutils.bvhtree import BVHTree
import multiprocessing as mp
TX, TY = -5.0, 1.0; what = sys.argv[1]; PARTS = ['isl', 'tower', 'room', 'desk', 'slab']
FACES = {'coastal_cliff_02': 78000, 'coastal_cliff_04': 72000, 'coastal_cliff_01': 14000, 'coast_rocks_03': 16000, 'coast_land_rocks_03': 15000, 'namaqualand_cliff_02': 9000, 'boulder_01': 2500, 'rock_07': 2500, 'rock_09': 2500, 'namaqualand_boulder_05': 2500,
         'dining_chair_02': 9000, 'life_jacket': 5000, 'rubber_boots': 9000, 'Lantern_01': 9000}

def path(F):
    """the way in, as src/lighthouse.js flies it (metres; the tower's axis at TX, TY), with room for every screen shape"""
    out = []
    way = [(0, -190, 4), (16, -120, 10), (22, -80, 18), (15, -45, F + 2.4), (6, -20, F + 2.2), (1.2, -8, F + 1.7), (0, -3.4, F + 1.55), (0, -1.6, F + 1.45), (0, -.2, F + 1.3), (0, .75, F + 1.1)]
    for x, y, z in way:
        s = max(.12, min(12, -y * .1)); out += [(TX + x, TY + y, z), (TX + x - s, TY + y, z + s * .3), (TX + x + s, TY + y, z), (TX + x, TY + y, max(3, z - s * .5))]
    return out
def tris(o):
    me = o.data; me.calc_loop_triangles(); a = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', a); return a.reshape(-1, 3)
def see(job):
    lo, hi = job; keep = np.zeros(hi - lo, bool)
    for i in range(lo, hi):
        for p in SPOT[i]:
            p = Vector(p)
            for e in EYES:
                d = e - p; L = d.length; d /= L; h = TREE.ray_cast(p + d * (.004 + L * 2e-5), d, L)
                if h[0] is None: keep[i - lo] = True; break
            if keep[i - lo]: break
    return keep

def loops(o): a = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', a); return a
def patches(o, uv, cell=2.6, eyes=None):
    """rock is too rough to unwrap by its creases: cut it into patches about 2 m across that face one way, and lay each one flat"""
    me = o.data; nf = len(me.polygons); g = lambda n, k, t=np.float32: (lambda a: (me.polygons.foreach_get(n, a), a.reshape(-1, k) if k > 1 else a)[1])(np.empty(nf * k, t))
    c, n, ar, lt = g('center', 3), g('normal', 3), g('area', 1), g('loop_total', 1, np.int32); li = loops(o); lab = np.repeat(np.arange(nf), lt); v = verts(o)
    N = 2 ** 20; key = np.floor(c / cell).astype(np.int64) + 64; key = key[:, 0] * N * N // 4096 + key[:, 1] * 4096 + key[:, 2]
    D = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], np.float32)
    # each vertex takes the general lie of the rock round it; each face follows its corners
    vn = np.zeros((len(v), 3)); np.add.at(vn, li, (n * ar[:, None])[lab])
    for _ in range(14):
        fn = np.zeros((nf, 3)); np.add.at(fn, lab, vn[li]); vn = np.zeros_like(vn); np.add.at(vn, li, fn[lab]); vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-9
    fn = np.zeros((nf, 3)); np.add.at(fn, lab, vn[li]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-9
    side = np.argmax(fn @ D.T, 1); under = (n * D[side]).sum(1) < .04                 # overhangs get their own patch, seen from behind
    _, pid = np.unique(np.stack([key, side, under], 1), axis=0, return_inverse=True); pid = pid.reshape(-1); k = pid.max() + 1
    # every connected piece is a patch of its own (two sheets of rock, one behind the other, must not share a place), and
    # crumbs join the neighbour they share the longest edge with: thousands of crumbs, each with its own margin, ate nine tenths of the picture
    # (edges are matched by place, as the scans come cut along their own seams)
    spot = np.unique(np.round(v * 2000).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); nx = np.arange(len(li)) + 1; end = np.cumsum(lt); nx[end - 1] = end - lt
    i0, i1 = spot[li], spot[li[nx]]; le = np.unique(np.minimum(i0, i1).astype(np.int64) << 32 | np.maximum(i0, i1), return_inverse=True)[1].reshape(-1)
    o_ = np.argsort(le, kind='stable'); same = le[o_][1:] == le[o_][:-1]; fa, fb = lab[o_][:-1][same], lab[o_][1:][same]; el = np.linalg.norm(v[li] - v[li[nx]], axis=1)[o_][1:][same]
    for go in range(12):
        pid = pieces(nf, fa, fb, pid[fa] == pid[fb]); k = pid.max() + 1; pa = np.bincount(pid, ar, k); an = np.zeros((k, 3)); np.add.at(an, pid, n * ar[:, None]); an /= np.linalg.norm(an, axis=1, keepdims=True) + 1e-9
        x, y, l = np.concatenate([pid[fa], pid[fb]]), np.concatenate([pid[fb], pid[fa]]), np.concatenate([el, el]); w = (x != y) & (pa[x] < .5) & ((pa[y] > pa[x]) | ((pa[y] == pa[x]) & (y > x))) & ((an[x] * an[y]).sum(1) > (.25 if go < 8 else -.1))
        if not w.any(): break
        kk, inv = np.unique(x[w].astype(np.int64) * k + y[w], return_inverse=True); tot = np.bincount(inv, l[w]); od = np.argsort(tot); to = np.arange(k); to[kk[od] // k] = kk[od] % k
        for _ in range(20): to = to[to]
        pid = to[pid]
    pid = pieces(nf, fa, fb, pid[fa] == pid[fb]); k = pid.max() + 1
    # a patch lies along its own average facing
    an = np.zeros((k, 3)); np.add.at(an, pid, n * ar[:, None]); an /= np.linalg.norm(an, axis=1, keepdims=True) + 1e-9
    h = np.where(np.abs(an[:, 2:3]) > .7, [[1., 0, 0]], [[0, 0, 1.]]); t = np.cross(h, an); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; b = np.cross(an, t)
    p = v[li]; q = pid[lab]; shelves(uv, np.stack([(p * t[q]).sum(1), (p * b[q]).sum(1)], 1), pid, q, c, ar, eyes, 38, .5, 1.3)
def shelves(uv, u0, pid, q, c, ar, eyes, near, least, most):
    """lays the patches out on shelves, each turned to fit its box best"""
    k = pid.max() + 1; best = np.full(k, 1e18); u = u0.copy(); wh = np.zeros((k, 2))
    for deg in range(0, 180, 10):
        c_, s_ = math.cos(math.radians(deg)), math.sin(math.radians(deg)); r = u0 @ np.array([[c_, s_], [-s_, c_]]); lo = np.full((k, 2), 1e9); hi = -lo; np.minimum.at(lo, q, r); np.maximum.at(hi, q, r); z = hi - lo
        good = (z.prod(1) < best) & (z[:, 0] >= z[:, 1]); best[good] = z.prod(1)[good]; wh[good] = z[good]; g_ = good[q]; u[g_] = (r - lo[q])[g_]
    if eyes is not None:                                                              # more of the picture for what the camera comes close to
        P = np.array([tuple(e) for e in eyes]); mid = np.zeros((k, 3)); np.add.at(mid, pid, c * ar[:, None]); mid /= np.bincount(pid, ar, k)[:, None] + 1e-9
        w = np.clip(near / np.sqrt(((mid[:, None] - P[None]) ** 2).sum(-1)).min(1), least, most); w[mid[:, 2] < -.3] *= .6; u = u * w[q][:, None]; wh = wh * w[:, None]
    # shelves, tallest first, at the largest size that fits
    od = np.argsort(-wh[:, 1]); at = np.zeros((k, 2)); gap = 4 / 4096
    def shelve(sc):
        x = y = gap; row = 0.
        for i in od:
            W_, H_ = wh[i] * sc
            if x + W_ + gap > 1: x = gap; y += row + gap; row = 0.
            at[i] = x, y; x += W_ + gap; row = max(row, H_)
        return y + row + gap <= 1 and wh[:, 0].max() * sc < .98
    a_, b_ = 1e-4, 1.
    for _ in range(24): m_ = (a_ + b_) / 2; a_, b_ = (m_, b_) if shelve(m_) else (a_, m_)
    shelve(a_); uv.data.foreach_set('uv', (u * a_ + at[q]).astype(np.float32).ravel()); print('patches', k, 'pixels per metre at 4096:', round(a_ * 4096, 1))
def tidy(o, uv, eyes):
    """keeps the patches Blender cut, but gives more of the picture to what the camera comes close to, and wastes less of it"""
    me = o.data; nf = len(me.polygons); g = lambda n, k, t=np.float32: (lambda a: (me.polygons.foreach_get(n, a), a.reshape(-1, k) if k > 1 else a)[1])(np.empty(nf * k, t))
    lab = np.repeat(np.arange(nf), g('loop_total', 1, np.int32)); u = np.empty(len(lab) * 2, np.float32); uv.data.foreach_get('uv', u); u = u.reshape(-1, 2)
    key = np.unique(np.round(u * 2e5).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); first = np.zeros(key.max() + 1, np.int64); first[key] = lab
    pid = pieces(nf, lab, first[key], np.ones(len(lab), bool)); c = g('center', 3); ar = g('area', 1); k = pid.max() + 1
    # the rings that go round the tower are cut into twelfths: whole, each fills a square with nothing
    lo = np.full((k, 2), 1e9); hi = -lo; np.minimum.at(lo, pid[lab], u); np.maximum.at(hi, pid[lab], u); x, y = u[:, 0], u[:, 1]; start = np.flatnonzero(np.r_[True, lab[1:] != lab[:-1]]); nx = np.r_[1:len(lab), 0]; nx[np.r_[start[1:], len(lab)] - 1] = start
    fill = np.bincount(pid[lab], (x * y[nx] - x[nx] * y) / 2, k); fill = np.abs(fill) / np.maximum((hi - lo).prod(1), 1e-12)
    ring = (fill < .6) & (np.bincount(pid, ar, k) > .02); part = np.floor((np.arctan2(c[:, 1] - TY, c[:, 0] - TX) / math.tau + .5) * 11.99).astype(np.int64)
    pid = np.unique(pid * 12 + np.where(ring[pid], part, 0), return_inverse=True)[1].reshape(-1)
    size = np.abs(np.add.reduceat((x * y[nx] - x[nx] * y) / 2, start)); size = np.sqrt(np.bincount(pid, ar) / np.maximum(np.bincount(pid, size), 1e-12))      # back to metres first
    shelves(uv, u * size[pid[lab]][:, None], pid, pid[lab], c, ar, eyes, 12, .7, 1.6)
def pieces(n, a, b, on):
    """which connected piece each face belongs to"""
    r = np.arange(n); a, b = a[on], b[on]
    while True:
        m = np.minimum(r[a], r[b]); s = r.copy(); np.minimum.at(s, a, m); np.minimum.at(s, b, m); np.minimum.at(s, r[a], m); np.minimum.at(s, r[b], m); s = s[s]
        if (s == r).all(): return np.unique(r, return_inverse=True)[1].reshape(-1)
        r = s

if what == 'split':
    bpy.ops.wm.open_mainfile(filepath='/tmp/lh/all.blend'); S = bpy.context.scene; F = S['hill'] - .5 + 21.0
    for o in list(bpy.data.objects):
        if o.type != 'MESH': continue
        n = o.name.split('.')[0]
        if n in FACES: decimate(o, FACES[n])
        me = o.data; v = verts(o); at = me.attributes.new('opos', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', v.ravel())
        g = o.get('part', 'isl')
        if g == 'tower' and (abs(o.location.x - TX) > .01 or abs(o.location.y - TY) > .01): g = 'isl'
        o['part'] = g
        if not me.uv_layers: me.uv_layers.new(name='UVMap')
        me.uv_layers[0].name = 'UVMap'
        while len(me.uv_layers) > 1: me.uv_layers.remove(me.uv_layers[-1])
    for m in bpy.data.materials:                          # textures laid on by place remember that place after everything is joined
        if not m.use_nodes: continue
        nt = m.node_tree
        for n in [n for n in nt.nodes if n.type == 'TEX_COORD' and n.outputs['Object'].is_linked]:
            a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'opos'
            for l in list(n.outputs['Object'].links): t = l.to_socket; nt.links.remove(l); nt.links.new(a.outputs['Vector'], t)
    def join(obs, name):
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.name = name; return o
    room = next(o for o in bpy.data.objects if o.name == 'room')
    bpy.ops.object.select_all(action='DESELECT'); room.select_set(True); bpy.context.view_layer.objects.active = room
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); room.active_material_index = 0; bpy.ops.object.material_slot_select(); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
    for o in bpy.context.selected_objects:
        if o != room: o['part'] = 'tower'
    # the desk's top gets a picture of its own: it is what you look at longest
    t = next(o for o in bpy.data.objects if o.name == 'WoodenTable_01'); z = max((t.matrix_world @ v.co).z for v in t.data.vertices)
    for p in t.data.polygons: p.select = (t.matrix_world @ p.center).z > z - .006 and p.normal.z > .8
    bpy.ops.object.select_all(action='DESELECT'); t.select_set(True); bpy.context.view_layer.objects.active = t; bpy.context.tool_settings.mesh_select_mode = (False, False, True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
    for o in bpy.context.selected_objects:
        if o != t: o['part'] = 'slab'
    G = {g: join([o for o in bpy.data.objects if o.type == 'MESH' and o['part'] == g], g) for g in PARTS}
    EYES = [Vector(p) for p in path(F)]
    allv, allt, n = [], [], 0
    for o in G.values(): v = verts(o); allv.append(v); allt.append(tris(o) + n); n += len(v)
    TREE = BVHTree.FromPolygons([tuple(map(float, p)) for p in np.concatenate(allv)], [tuple(map(int, t)) for t in np.concatenate(allt)])
    for g, o in G.items():
        me = o.data; nf = len(me.polygons); c = np.empty(nf * 3, np.float32); me.polygons.foreach_get('center', c); c = c.reshape(-1, 3); v = verts(o)
        ls = np.empty(nf, np.int32); me.polygons.foreach_get('loop_start', ls); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li)
        lt = np.empty(nf, np.int32); me.polygons.foreach_get('loop_total', lt)
        corner = lambda k: v[li[ls + k % lt]] * .92 + c * .08
        SPOT = np.stack([c, corner(0), corner(2)], 1).tolist()
        jobs = [(i, min(nf, i + 4000)) for i in range(0, nf, 4000)]
        with mp.get_context('fork').Pool(4) as pool: keep = np.concatenate(pool.map(see, jobs))
        lab = np.repeat(np.arange(nf), lt)
        for _ in range(2):                                 # and their neighbours, so no edge shows
            vk = np.zeros(len(v), bool); vk[li[keep[lab]]] = True; k2 = np.zeros(nf, bool); np.logical_or.at(k2, lab, vk[li]); keep = k2
        print(g, 'faces', nf, 'seen', int(keep.sum()), flush=True)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        me.polygons.foreach_set('select', ~keep); me.vertices.foreach_set('select', np.zeros(len(v), bool)); me.edges.foreach_set('select', np.zeros(len(me.edges), bool))
        bpy.context.tool_settings.mesh_select_mode = (False, False, True)
        bpy.ops.object.mode_set(mode='EDIT')
        if not keep.all(): bpy.ops.mesh.separate(type='SELECTED')
        bpy.ops.object.mode_set(mode='OBJECT')
        for x in bpy.context.selected_objects:
            if x != o: x.name = g + '_unseen'
        uv = o.data.uv_layers.new(name='bake'); o.data.uv_layers.active = uv; o.data.uv_layers['UVMap'].active_render = True
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        if g == 'isl': patches(o, uv, eyes=EYES); continue
        if g == 'slab':                                    # the desk's top, straight from above
            v = verts(o)[loops(o)]; lo, hi = v.min(0), v.max(0); uv.data.foreach_set('uv', (.004 + .992 * (v[:, :2] - lo[:2]) / (hi[:2] - lo[:2])).astype(np.float32).ravel()); print('slab', lo, hi); continue
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=.0008, area_weight=0, correct_aspect=False, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode='OBJECT')
        if g == 'tower': tidy(o, uv, EYES)
        print(g, 'unwrapped', flush=True)
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/lh/split.blend')
elif what == 'relay':                                     # lays the island's or the tower's patches out again, without cutting anything anew
    bpy.ops.wm.open_mainfile(filepath='/tmp/lh/split.blend'); S = bpy.context.scene; F = S['hill'] - .5 + 21.0; o = bpy.data.objects[sys.argv[2]]; uv = o.data.uv_layers['bake']; eyes = [Vector(p) for p in path(F)]
    if sys.argv[2] == 'isl': patches(o, uv, eyes=eyes)
    else: tidy(o, uv, eyes)
    o.data.uv_layers.active = uv; bpy.ops.wm.save_as_mainfile(filepath='/tmp/lh/split.blend')
elif what in PARTS:
    px, spp = int(sys.argv[2]), int(sys.argv[3]); py = px // 2 if what == 'slab' else px
    bpy.ops.wm.open_mainfile(filepath='/tmp/lh/split.blend'); S = bpy.context.scene; F = S['hill'] - .5 + 21.0
    if what in ('room', 'desk', 'slab'):                 # inside it is dusk: hard pale shafts from high on the right, one warm lamp, the rest let go dark
        sun = sky(.5, .72, 8.0, .6); sun.data.angle = math.radians(1.6); sun.data.color = (.82, .93, 1); L_ = bpy.data.lights; L_['bulb'].energy = 14; L_['bulb'].color = (1, .54, .22); L_['above'].energy = 4
    else: sky(.32, dome=2.0)
    bpy.ops.mesh.primitive_plane_add(size=3000); bpy.context.object.data.materials.append(plain('sea', (.01, .02, .03), .2))
    bpy.context.object.location.z = -1.3 if what == 'isl' else 0      # the page's swell drops below the calm line and bares the rock there
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); S.collection.objects.link(co); co.location = (TX, TY + .88, F + 1.03) if what in ('room', 'desk', 'slab') else (TX + 15, TY - 45, F + 2.4); S.camera = co
    o = bpy.data.objects[what]; im = bpy.data.images.new('bake', px, py, float_buffer=True, alpha=True); im.generated_color = (0, 0, 0, 0)
    for m in o.data.materials:
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
        for x in m.node_tree.nodes: x.select = x == n
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    S.render.engine = 'CYCLES'; S.cycles.samples = spp; S.cycles.use_adaptive_sampling = False; S.cycles.max_bounces = 6 if what in ('room', 'desk', 'slab') else 3; S.cycles.sample_clamp_indirect = 4
    b = S.render.bake; b.view_from = 'ACTIVE_CAMERA'; b.margin = 6; b.margin_type = 'EXTEND'; b.use_clear = True
    import time; t = time.time(); bpy.ops.object.bake(type='COMBINED'); print(what, 'baked', round(time.time() - t), 's')
    read = lambda i: (lambda a: (i.pixels.foreach_get(a), a.reshape(py, px, 4)[::-1].copy())[1])(np.empty(px * py * 4, np.float32))
    full = read(im); S.cycles.samples = 2; b.use_pass_direct = b.use_pass_indirect = False; bpy.ops.object.bake(type='DIFFUSE'); alb = read(im)
    np.save(f'/tmp/lh/{what}.npy', full.astype(np.float16)); np.save(f'/tmp/lh/{what}-alb.npy', alb[..., :3].astype(np.float16))
elif what == 'glb':
    bpy.ops.wm.open_mainfile(filepath='/tmp/lh/split.blend')
    for g in PARTS:
        o = bpy.data.objects[g]; me = o.data
        for a in [a.name for a in me.attributes if a.name == 'opos']: me.attributes.remove(me.attributes[a])
        me.uv_layers.remove(me.uv_layers['UVMap']); me.materials.clear()
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.export_scene.gltf(filepath=f'/tmp/lh/{g}.glb', use_selection=True, export_normals=False, export_materials='NONE', export_yup=True)
