# Renders the real objects that lie on the deck (table.html), seen from straight above, each with its own soft shadow, on a clear
# background. The models are Poly Haven scans (CC0), fetched with polyhaven-get.py into /tmp/ph.
#   python deck-objects.py <out folder> <pixels> <samples> <name[:rx,ry,rz]> ...    (extra turn in degrees)
# The light comes from the upper left, low, like the prints' shadows in table.css.
import bpy, sys, math, glob, json
from mathutils import Vector, Matrix
out, px, samples, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
for spec in names:
    name, _, turn = spec.partition(':')
    rot = [math.radians(float(v)) for v in turn.split(',')] if turn else [0, 0, 0]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=glob.glob(f'/tmp/ph/{name}/*.gltf')[0])
    obs = [o for o in S.objects if o.type == 'MESH']
    root = bpy.data.objects.new('root', None); S.collection.objects.link(root)
    for o in S.objects:
        if o.parent is None and o is not root: o.parent = root
    root.rotation_euler = rot; bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    k = 1 / max(hi.x - lo.x, hi.y - lo.y)                       # longest side becomes 1
    root.scale = (k, k, k); root.location = (-(lo.x + hi.x) / 2 * k, -(lo.y + hi.y) / 2 * k, -lo.z * k)
    bpy.ops.mesh.primitive_plane_add(size=12); bpy.context.object.is_shadow_catcher = True
    def light(loc, size, power, col):
        l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = col
        o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    light((-2.1, 2.0, 3.6), 1.0, 230, (1, .96, .9)); light((3, -2.5, 3), 4, 30, (.75, .86, 1))
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.72, .84, 1, 1); bg.inputs[1].default_value = .35
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1.6
    co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); co.location = (0.06, -0.06, 6); S.camera = co
    R = S.render; R.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.cycles.max_bounces = 6
    R.film_transparent = True; S.cycles.film_transparent_glass = True; R.resolution_x = R.resolution_y = px; R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'
    S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
    R.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
    print(name, 'size (m)', [round(v, 3) for v in hi - lo])
