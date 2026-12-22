# Renders the "under wraps" covers that stand in for pieces not made yet: a cloth in the area's stripe colour, dropped over
# a shape that hints at the piece (a screen, a framed poster, a ring, stacked blocks), on a seamless set of the same colour.
# Blender does the cloth and the light (pip install bpy, Python 3.13). Each cover is lit twice, from the left and from the
# right, so the page can move the light with the cursor.
#   python covers.py <dash|poster|loop|sprites> <out folder> [--draft]
import bpy, sys, math, os
from mathutils import Vector
name, out = sys.argv[1], sys.argv[2]
draft = '--draft' in sys.argv
os.makedirs(out, exist_ok=True)
COL = {'dash': '#2c4c7c', 'poster': '#d4ac64', 'loop': '#e46434', 'sprites': '#cc2434'}[name]
lin = lambda h: tuple((lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))
rgb = lin(COL)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene

def collide(o, dist=.012):
    bpy.context.view_layer.objects.active = o
    o.modifiers.new('col', 'COLLISION')
    o.collision.thickness_outer = dist; o.collision.cloth_friction = 12
    o.hide_render = True
    return o
def box(size, loc, rot=(0, 0, 0), r=.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = 4
    return collide(o)
top = 1.6
if name == 'dash':
    box((1.8, .3, 1.12), (0, 0, .7), (math.radians(-12), 0, 0), .05); top = 1.4
if name == 'poster':
    box((1.08, .36, 1.56), (0, 0, .8), (math.radians(-6), 0, math.radians(16)), .05); top = 1.7
if name == 'loop':
    bpy.ops.mesh.primitive_torus_add(major_radius=.62, minor_radius=.17, major_segments=72, minor_segments=24, location=(0, 0, .7), rotation=(math.radians(52), math.radians(6), 0))
    collide(bpy.context.object); top = 1.5
if name == 'sprites':
    for x, y, z in [(-.52, .1, .25), (.02, .1, .25), (.56, .1, .25), (-.25, .1, .79), (.29, .1, .79), (.02, .1, 1.33), (.3, -.46, .25)]:
        box((.5, .5, .5), (x, y, z), (0, 0, math.radians((x * 37 + z * 11) % 9 - 4)), .025)
    top = 1.72

# the set: a floor that curves up into a wall
import bmesh
def cyc():
    me = bpy.data.meshes.new('cyc'); o = bpy.data.objects.new('cyc', me); S.collection.objects.link(o)
    prof = [(-9, 0), (1.6, 0)] + [(1.6 + 1.8 * math.sin(a), 1.8 - 1.8 * math.cos(a)) for a in [i * math.pi / 48 for i in range(1, 25)]] + [(3.4, 9)]
    bm = bmesh.new(); rows = [[bm.verts.new((x, y, z)) for y, z in prof] for x in (-12, 12)]
    for i in range(len(prof) - 1): bm.faces.new((rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]))
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    return o
floor = cyc(); collide(floor, .006); floor.hide_render = False

# the cloth
N = 90 if draft else 130
size = {'dash': 3.5, 'poster': 3.9, 'loop': 3.3, 'sprites': 3.7}[name]
bpy.ops.mesh.primitive_grid_add(x_subdivisions=N, y_subdivisions=N, size=size, location=(.05, 0, top + .08), rotation=(0, 0, math.radians({'dash': 24, 'poster': 58, 'loop': 21, 'sprites': 21}[name])))
cloth = bpy.context.object
m = cloth.modifiers.new('cloth', 'CLOTH'); s = m.settings
s.quality = 8; s.mass = .35
s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 9; s.bending_stiffness = .35; s.air_damping = 1.4
s.tension_damping = s.compression_damping = 8; s.bending_damping = .6
c = m.collision_settings; c.collision_quality = 4; c.distance_min = .010; c.use_self_collision = True; c.self_distance_min = .009; c.self_friction = 6
END = 90 if draft else 130
m.point_cache.frame_end = END; S.frame_end = END
for f in range(1, END + 1): S.frame_set(f)
bpy.context.view_layer.objects.active = cloth
bpy.ops.object.modifier_apply(modifier='cloth')
for p in cloth.data.polygons: p.use_smooth = True
sm = cloth.modifiers.new('sm', 'SMOOTH'); sm.factor = .5; sm.iterations = 2
ss = cloth.modifiers.new('ss', 'SUBSURF'); ss.levels = ss.render_levels = 1 if draft else 2
so = cloth.modifiers.new('so', 'SOLIDIFY'); so.thickness = .006

def mat(col, rough, sheen, weave):
    mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = .25
    b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Roughness'].default_value = .4
    b.inputs['Sheen Tint'].default_value = (*[min(1, x * .5 + .5) for x in col], 1)
    if weave:   # warp and weft threads, with some slubs
        tc = nt.nodes.new('ShaderNodeTexCoord'); ht = None
        for d in 'XY':
            w = nt.nodes.new('ShaderNodeTexWave'); w.bands_direction = d; w.inputs['Scale'].default_value = 105; w.inputs['Distortion'].default_value = 1.2; w.inputs['Detail'].default_value = 1; w.inputs['Detail Scale'].default_value = 3
            nt.links.new(tc.outputs['UV'], w.inputs['Vector'])
            if ht is None: ht = w.outputs['Fac']
            else:
                mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; nt.links.new(ht, mx.inputs[0]); nt.links.new(w.outputs['Fac'], mx.inputs[1]); ht = mx.outputs[0]
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .22; bp.inputs['Distance'].default_value = .004
        nt.links.new(ht, bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return mt
cloth.data.materials.append(mat(rgb, .8, .16, True))
floor.data.materials.append(mat(tuple(x * .62 for x in rgb), .85, 0, False))

# light and camera
def area(loc, to, size, power, col):
    l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = col
    o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
tgt = (0, 0, .7)
key = area((-3.6, -1.6, 3.6), tgt, 1.1, 330, (1, .93, .84))
area((0, -5.5, 3.2), tgt, 5, 45, (.86, .92, 1))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .8, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .05
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; cam.lens = 70
R = S.render; R.engine = 'CYCLES'; C = S.cycles; C.device = 'CPU'; C.samples = 24 if draft else 64; C.use_denoising = True; C.max_bounces = 5
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35
R.image_settings.file_format = 'PNG'; R.use_persistent_data = True
def shot(tag, wh, dist, z, sides):
    aim = Vector((0, 0, z)); co.location = aim + Vector((.0, -dist, dist * .17)); co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler()
    R.resolution_x, R.resolution_y = wh; R.resolution_percentage = 40 if draft else 100
    for sd in sides:
        key.location = (-3.6 if sd == 'l' else 3.6, -1.6, 3.6); key.rotation_euler = (Vector(tgt) - key.location).to_track_quat('-Z', 'Y').to_euler()
        R.filepath = f'{out}/{name}-{tag}-{sd}.png'; bpy.ops.render.render(write_still=True)
shot('wide', (1920, 1200), 7.4, .74, 'lr' if not draft else 'l')
shot('card', (600, 804), 8.2, .78, 'l')
