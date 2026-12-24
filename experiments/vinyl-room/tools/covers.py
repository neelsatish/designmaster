"""Photograph the stand-in sleeves: one real object per cover on a coloured sweep. blender -b -P covers.py -- <work> <size> <samples> [names]"""
import bpy,sys,math,os
from mathutils import Vector as V
A=sys.argv[sys.argv.index('--')+1:];WK,PX,SPP=A[0],int(A[1]),int(A[2]);R=math.radians;only=A[3].split(',') if len(A)>3 else None
os.makedirs(f'{WK}/cov',exist_ok=True)
def lin(h):return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in(1,3,5))
# name: model, backdrop, object turn (x,y,z), camera (azimuth, height), size in frame, centre offset, key light direction, key softness
SET={
 'sour':('lemon','#f0568c',(78,18,30),(0,62),.80,(0,.02),(-.8,-.45,.75),.02),
 'callback':('vintage_telephone_wall_clock','#8fd0c4',(0,0,0),(0,0),.80,(.0,-.04),(-.7,-.8,.75),.05),
 'deepend':('bronze_shark_statue','#0d3fa6',(0,0,0),(-28,6),1.0,(0,0),(-.45,-.8,.9),.12),
 'monobloc':('plastic_monobloc_chair_01','#f2691c',(0,0,0),(32,12),.74,(.06,-.07),(-.9,-.5,.75),.01),
 'adrift':('lifebuoy','#17a3b5',(0,0,0),(0,0),.70,(.14,-.12),(-.6,-1,.8),.03),
 'loud':('Megaphone_01','#ffc61a',(0,0,0),(-38,8),.92,(-.02,-.05),(.7,-.7,.7),.02),
 'playertwo':('gamepad','#5b3cc4',(0,0,0),(0,89),.94,(0,0),(-.75,-.5,.7),.02),
 'lowtide':('lambis_shell','#5a2433',(0,0,0),(0,70),.96,(0,0),(-.9,-.25,.5),.1)}
for n,(a,bg,rot,(az,el),fill,off,kd,soft) in SET.items():
    if only and n not in only:continue
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=S.collection;S.render.engine='CYCLES';cy=S.cycles
    p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices()
    for d in p.devices:d.use=d.type=='OPTIX'
    cy.device='GPU';cy.samples=SPP;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.denoising_use_gpu=True
    bpy.ops.import_scene.gltf(filepath=f'{WK}/ph/{a}/{a}.gltf');obs=[o for o in bpy.data.objects if o.type=='MESH']
    if a=='gamepad' or a=='lemon' or a=='lambis_shell' or a=='bananas':pass
    e=bpy.data.objects.new('e',None);C.objects.link(e)
    for o in list(bpy.data.objects):
        if o.parent is None and o is not e:o.parent=e
    e.rotation_euler=[R(x) for x in rot];bpy.context.view_layer.update()
    P=[o.matrix_world@v.co for o in obs for v in o.data.vertices];lo=V(map(min,*P)) if 0 else V([min(q[k] for q in P) for k in range(3)]);hi=V([max(q[k] for q in P) for k in range(3)]);c=(lo+hi)/2;rad=max((q-c).length for q in P)
    m=bpy.data.materials.new('bg');m.use_nodes=True;b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED');b.inputs['Base Color'].default_value=(*lin(bg),1);b.inputs['Roughness'].default_value=.9;b.inputs['Specular IOR Level'].default_value=.1
    cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);C.objects.link(co);S.camera=co;cam.lens=85;cam.sensor_width=36
    d=V((math.sin(R(az))*math.cos(R(el)),-math.cos(R(az))*math.cos(R(el)),math.sin(R(el))));co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();bpy.context.view_layer.update()
    r_=co.matrix_world.to_3x3();rx,ry=r_@V((1,0,0)),r_@V((0,1,0));u=[(q-c).dot(rx) for q in P];v=[(q-c).dot(ry) for q in P]
    cc=c+rx*(max(u)+min(u))/2+ry*(max(v)+min(v))/2;ext=max(max(u)-min(u),max(v)-min(v))/fill;dist=ext/(36/85)+rad*.6
    co.location=cc+d*dist-rx*off[0]*ext-ry*off[1]*ext;cam.clip_end=dist*30
    if a in('vintage_telephone_wall_clock','lifebuoy'):   # hung on a wall
        s=60*rad;me=bpy.data.meshes.new('w');y=hi.y+.002;me.from_pydata([(-s,y,-s),(s,y,-s),(s,y,s),(-s,y,s)],[],[(0,1,2,3)]);o=bpy.data.objects.new('w',me);C.objects.link(o);me.materials.append(m)
    else:                                                  # stood on a curved sweep
        s=60*rad;z=lo.z;back=d.copy();back.z=0;back=(-back).normalized() if back.length>.05 else V((0,1,0));side=V((-back.y,back.x,0));vs=[];rr=rad*4;b0=rad*3
        prof=[(-s,0),(b0,0)]+[(b0+rr*math.sin(k*math.pi/40),rr*(1-math.cos(k*math.pi/40))) for k in range(1,21)]+[(b0+rr,s)]
        for q,h in prof:
            for t in(-s,s):g=c+back*q+side*t;vs.append((g.x,g.y,z+h))
        me=bpy.data.meshes.new('w');me.from_pydata(vs,[],[(2*k,2*k+1,2*k+3,2*k+2) for k in range(len(prof)-1)]);o=bpy.data.objects.new('w',me);C.objects.link(o);me.materials.append(m)
        for f in me.polygons:f.use_smooth=True
    k=bpy.data.lights.new('k','SUN');k.energy=4.2;k.angle=soft*4;ko=bpy.data.objects.new('k',k);C.objects.link(ko);ko.rotation_euler=(-V(kd)).to_track_quat('-Z','Y').to_euler()
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;q=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND');q.inputs[0].default_value=(1,1,1,1);q.inputs[1].default_value=.42
    S.render.resolution_x=S.render.resolution_y=PX;S.view_settings.view_transform='Standard';S.render.image_settings.file_format='PNG';S.render.filepath=f'{WK}/cov/{n}.png';bpy.ops.render.render(write_still=True);bpy.data.objects['w'].hide_render=True;S.render.film_transparent=True;cy.samples=16;S.render.filepath=f'{WK}/cov/{n}_m.png';bpy.ops.render.render(write_still=True);print('PASS',n,flush=True)
