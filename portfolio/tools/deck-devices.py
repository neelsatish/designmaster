# Models and renders the two devices on the deck whose screens run live pieces (table.html), seen from straight above, with their
# shadows on a clear background: a sea-green handheld (Event Horizon plays on it) and a dark tablet (Glyph icons).
#   python deck-devices.py <out folder> <pixels wide> <samples> [handheld|tablet]
# It prints where the screen lies in the picture, as fractions, for table.css.
import bpy, sys, math, bmesh
from mathutils import Vector
out, px, samples, which = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
lin = lambda h: tuple((lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))
def mat(col, rough=.5, metal=0, coat=0, grain=0, emit=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(col), 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
    if emit: b.inputs['Emission Color'].default_value = (*lin(col), 1); b.inputs['Emission Strength'].default_value = emit
    if grain:                                                    # the fine pebble of moulded plastic, and worn, uneven shine
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 420; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = grain; bp.inputs['Distance'].default_value = .002
        nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
        n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 3.2; n2.inputs['Detail'].default_value = 8
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = rough - .14; mr.inputs['To Max'].default_value = rough + .14
        nt.links.new(n2.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], b.inputs['Roughness'])
    return m
# a rounded slab: w x d across, z0..z1, corner radius r, edge bevel b
def slab(w, d, z0, z1, r, b, m, at=(0, 0), rot=0):
    bm = bmesh.new(); vs = []
    for cx, cy, a0 in ((w/2-r, d/2-r, 0), (-w/2+r, d/2-r, 90), (-w/2+r, -d/2+r, 180), (w/2-r, -d/2+r, 270)):
        for i in range(65):
            a = math.radians(a0 + i * 90 / 64); vs.append(bm.verts.new((cx + r * math.cos(a), cy + r * math.sin(a), z0)))
    f = bm.faces.new(vs); e = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, 0, z1 - z0), verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('s', me); S.collection.objects.link(o)
    o.location = (*at, 0); o.rotation_euler.z = math.radians(rot); me.materials.append(m)
    if b: q = o.modifiers.new('b', 'BEVEL'); q.width = b; q.segments = 14; q.limit_method = 'ANGLE'; q.angle_limit = math.radians(40)
    # (left flat-shaded: the curves are cut fine enough, and smoothing would crease the flat tops round every hole)
    return o
def cut(o, tool):
    q = o.modifiers.new('c', 'BOOLEAN'); q.operation = 'DIFFERENCE'; q.object = tool; q.solver = 'EXACT'; tool.hide_render = True
    bpy.context.view_layer.objects.active = o                   # cut first, then round the edges, the new ones too
    bpy.ops.object.modifier_move_to_index(modifier='c', index=0)
glass = mat('#050607', .06, 0, 1)
if which == 'handheld':
    W, D = 2.36, 1.0; shell = mat('#7fa39c', .46, grain=.12); dark = mat('#23282b', .5, grain=.1); cream = mat('#e4e0d2', .4, coat=.3)
    body = slab(W, D, 0, .16, .3, .045, shell)
    sw, sh, sc = 1.2, .75, (0, .035)
    cut(body, slab(sw + .16, sh + .13, .115, .3, .06, 0, dark, sc)); slab(sw + .15, sh + .12, .05, .135, .055, .008, glass, sc)
    # d-pad, in a dished ring
    dp = (-.93, .14); cut(body, slab(.4, .4, .14, .3, .199, 0, dark, dp)); slab(.39, .39, .1, .142, .194, .003, mat('#6d918a', .5, grain=.1), dp)
    for r in (0, 90): slab(.31, .105, .12, .205, .022, .012, dark, dp, r)
    slab(.07, .07, .19, .2065, .0349, .004, mat('#2c3235', .5), dp)
    # the four stripe-coloured buttons
    for (x, y), c in zip([(.93, .28), (.80, .15), (1.06, .15), (.93, .02)], ['#2c4c7c', '#d4ac64', '#e46434', '#cc2434']):
        cut(body, slab(.128, .128, .13, .3, .0639, 0, dark, (x, y))); slab(.116, .116, .08, .205, .0579, .016, mat(c, .32, coat=.5), (x, y))
    # start and select
    for x in (-1, 1): slab(.13, .042, .12, .172, .0209, .008, cream, (x * .93, -.2), 24)
    # speaker slots
    for i in range(5): cut(body, slab(.016, .13, .1, .3, .0079, 0, dark, (.86 + i * .04, -.345), -24))
    for x, y in [(-1.04, -.33), (-.78, .43), (.78, .43)]: slab(.035, .035, .1, .162, .0174, .003, mat('#8d9092', .3, 1), (x, y))
    slab(.03, .03, .1, .164, .0149, .004, mat('#d4ac64', .3, emit=2.5), (-.735, -.2))
    ex, ey = 2.76, 1.4
else:
    W, D = 1.86, 1.24; body = slab(W, D, 0, .062, .1, .02, mat('#3a3b3e', .3, .95)); slab(W - .035, D - .035, .03, .066, .085, .004, glass)
    sw, sh, sc = 1.68, 1.05, (0, 0); slab(.018, .018, .05, .0665, .0089, 0, mat('#10151c', .1), (0, D / 2 - .05))
    slab(.03, .2, .02, .05, .01, .004, mat('#3a3b3e', .3, .95), (W / 2 + .003, .3))
    ex, ey = 2.2, 1.58
bpy.ops.mesh.primitive_plane_add(size=20); bpy.context.object.is_shadow_catcher = True
def light(loc, size, power, col):
    l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = col
    o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
light((-4.2, 4, 6.4), 2, 760, (1, .96, .9)); light((5, -4, 5), 6, 80, (.75, .86, 1))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.72, .84, 1, 1); bg.inputs[1].default_value = .3
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(ex, ey); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co)
ox, oy = .06, -.06; co.location = (ox, oy, 8); S.camera = co
R = S.render; R.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.cycles.max_bounces = 6
R.film_transparent = True; R.resolution_x = px; R.resolution_y = round(px * ey / ex); R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
R.filepath = f'{out}/{which}.png'; bpy.ops.render.render(write_still=True)
print('screen', which, 'left %.4f top %.4f width %.4f height %.4f' % ((sc[0] - sw/2 - ox + ex/2) / ex, (oy + ey/2 - sc[1] - sh/2) / ey, sw / ex, sh / ey))
