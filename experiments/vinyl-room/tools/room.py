"""The listening room. blender -b -P room.py -- <work> <room|deck> <width> <samples> <passes> <out>
Every light is white and rendered alone; the page colours and adds them. Sleeves and labels are white cards, so any cover can go on them later."""
import bpy,sys,math,os,json,random
from mathutils import Vector as V,Matrix
WK,VIEW,W,SPP,PASS,OUT=sys.argv[sys.argv.index('--')+1:];W=int(W);SPP=int(SPP);R=math.radians;random.seed(7)
os.makedirs(f'{WK}/{OUT}',exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;C=S.collection;S.render.engine='CYCLES';cy=S.cycles
pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='OPTIX';pr.get_devices()
for d in pr.devices:d.use=d.type=='OPTIX'
cy.device='GPU';cy.samples=SPP;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.denoising_use_gpu=True
cy.max_bounces=8;cy.diffuse_bounces=5;cy.sample_clamp_indirect=6;cy.caustics_reflective=False;cy.caustics_refractive=False;cy.adaptive_threshold=.015
S.render.use_persistent_data=True
# ---------- materials
def mat(n,d=None,scale=1,tint=(1,1,1),rough=None,col=(.5,.5,.5),bump=1,metal=0,rot=0,spec=.5,coat=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=next(x for x in N if x.type=='BSDF_PRINCIPLED')
    b.inputs['Metallic'].default_value=metal;b.inputs['Specular IOR Level'].default_value=spec;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.12
    if d:
        tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(scale,)*3;mp.inputs['Rotation'].default_value=(0,0,R(rot));L.new(tc.outputs['UV'],mp.inputs[0])
        def im(k,cs):
            i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(f'{WK}/ph/t/{d}_{k}.jpg',check_existing=True);i.image.colorspace_settings.name=cs;L.new(mp.outputs[0],i.inputs[0]);return i
        mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1
        L.new(im('d','sRGB').outputs[0],mx.inputs[6]);mx.inputs[7].default_value=(*tint,1);L.new(mx.outputs[2],b.inputs['Base Color'])
        if rough is None:L.new(im('r','Non-Color').outputs[0],b.inputs['Roughness'])
        else:b.inputs['Roughness'].default_value=rough
        nm=N.new('ShaderNodeNormalMap');nm.inputs[0].default_value=bump;L.new(im('n','Non-Color').outputs[0],nm.inputs[1]);L.new(nm.outputs[0],b.inputs['Normal'])
    else:b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=.5 if rough is None else rough
    return m
def bsdf(m):return next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
def add(n,me,m,loc=(0,0,0)):
    o=bpy.data.objects.new(n,me);C.objects.link(o);o.location=loc
    if m:me.materials.append(m)
    return o
def box(n,lo,hi,m,bev=0,swap=False):
    lo,hi=V(lo),V(hi);c=(lo+hi)/2;s=(hi-lo)/2
    vs=[(x*s.x,y*s.y,z*s.z) for x in(-1,1) for y in(-1,1) for z in(-1,1)]
    fs=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    me=bpy.data.meshes.new(n);me.from_pydata(vs,[],fs);uv=me.uv_layers.new().data
    off=random.random()*3
    for p in me.polygons:
        a=max(range(3),key=lambda k:abs(p.normal[k]))
        for li in p.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co+c;q=(v.y,v.z) if a==0 else (v.x,v.z) if a==1 else (v.x,v.y);uv[li].uv=(q[1]+off,q[0]) if swap else (q[0]+off,q[1])
    o=add(n,me,m,c)
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=4;b.harden_normals=True;[setattr(p,'use_smooth',True) for p in me.polygons]
    return o
SEG=999
def lathe(n,prof,m,loc=(0,0,0),seg=128,cap=True):
    seg=min(seg,SEG);vs=[];fs=[]
    for r,z in prof:vs+=[(r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z) for i in range(seg)]
    for k in range(len(prof)-1):
        for i in range(seg):j=(i+1)%seg;fs.append((k*seg+i,k*seg+j,(k+1)*seg+j,(k+1)*seg+i))
    if cap:fs+=[tuple(range(seg))[::-1],tuple(range((len(prof)-1)*seg,len(prof)*seg))]
    me=bpy.data.meshes.new(n);me.from_pydata(vs,[],fs);me.validate();o=add(n,me,m,loc)
    for p in me.polygons:p.use_smooth=len(p.vertices)<9
    e=o.modifiers.new('e','EDGE_SPLIT');e.split_angle=R(32);return o
def tube(n,pts,r,m,parent=None,res=10,smooth=True):
    cu=bpy.data.curves.new(n,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=res;cu.resolution_u=8;cu.use_fill_caps=True
    s=cu.splines.new('NURBS' if smooth else 'POLY');s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts):p.co=(*q,1)
    if smooth:s.use_endpoint_u=True;s.order_u=3
    o=bpy.data.objects.new(n,cu);C.objects.link(o);cu.materials.append(m);o.parent=parent;return o
def put(a,loc,rot=0,s=1,rx=0,ry=0):
    old=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{WK}/ph/{a}/{a}.gltf');new=[o for o in bpy.data.objects if o not in old]
    e=bpy.data.objects.new('E_'+a,None);C.objects.link(e)
    for o in new:
        if o.parent is None:o.parent=e
    e.location=loc;e.rotation_euler=(R(rx),R(ry),R(rot));e.scale=(s,)*3;return e
wal=mat('walnut','walnut_veneer_02',1.1,(.92,.78,.68),.38,bump=.6)
walv=mat('walnutv','natural_walnut_veneer',1.2,(.85,.7,.6),.42,bump=.6)
slat=mat('slat','black_walnut_veneer_01',1.3,(1.15,.95,.82),.5,bump=.6)
wall=mat('wall','painted_plaster_wall',.45,(1.0,.93,.86),.9)
floor=mat('floor','herringbone_parquet',.55,(.95,.82,.7))
rug=mat('rug','curly_teddy_natural',1.6,(.42,.36,.33),1,bump=2)
black=mat('black',col=(.012,.012,.013),rough=.38);felt=mat('felt',col=(.01,.01,.011),rough=1,spec=.1)
satin=mat('satin',col=(.035,.034,.034),rough=.34,metal=.6);alu=mat('alu',col=(.80,.79,.77),rough=.22,metal=1);brush=mat('brush',col=(.72,.70,.67),rough=.36,metal=1)
brass=mat('brass',col=(.78,.55,.25),rough=.25,metal=1);white=mat('white',col=(.8,.8,.8),rough=.55,spec=.2);kraft=mat('kraft',col=(.55,.42,.29),rough=.8,spec=.2)
cone=mat('cone',col=(.60,.56,.48),rough=.85,spec=.2);rubber=mat('rubber',col=(.018,.018,.018),rough=.6)
# ---------- shell
X,Y0,H=3.0,-6.2,2.75
box('floor',(-X,Y0,-.1),(X,.2,0),floor);box('ceil',(-X,Y0,H),(X,.2,H+.1),wall);box('back',(-X,0,0),(X,.2,H),wall);box('right',(X,Y0,0),(X+.1,.2,H),wall);box('front',(-X,Y0-.1,0),(X,Y0,H),wall)
wy0,wy1,wz0,wz1=-2.75,-.75,.75,2.45
box('l1',(-X-.12,Y0,0),(-X,wy0,H),wall);box('l2',(-X-.12,wy1,0),(-X,.2,H),wall);box('l3',(-X-.12,wy0,0),(-X,wy1,wz0),wall);box('l4',(-X-.12,wy0,wz1),(-X,wy1,H),wall)
for i in range(int((wz1-wz0)/.062)):
    z=wz0+.03+i*.062;o=box('blind',(-X-.045,wy0,z-.001),(-X+.01,wy1,z+.001),white);o.rotation_euler=(0,R(-22),0)
box('mull',(-X-.1,(wy0+wy1)/2-.03,wz0),(-X-.05,(wy0+wy1)/2+.03,wz1),black)
box('skirt',(-X,-.02,0),(X,0,.1),wall,.004)
SX=1.27
i=-SX
box('slatback',(-SX,-.006,.1),(SX,0,H),felt)
while i<SX-.02:box('s',(i,-.034,.1),(i+.027,-.006,H),slat,.0025,True);i+=.0405
box('rug',(-1.7,-3.4,0),(1.6,-.85,.022),rug,.01)
# ---------- console, filled with records
T=.66;cx=1.25;cy0,cy1=-.47,-.05
box('ctop',(-cx,cy0,T-.022),(cx,cy1,T),wal,.002);box('cbot',(-cx,cy0,.2),(cx,cy1,.222),wal,.002);box('cback',(-cx,cy1-.012,.2),(cx,cy1,T),walv)
nc=6;xs=[-cx+(2*cx-.022)*k/nc for k in range(nc+1)]
for x in xs:box('cside',(x,cy0+.001,.2),(x+.022,cy1,T-.0005),walv,.0015,True)
for x in(-cx+.12,cx-.12):
    for y in(cy0+.05,cy1-.05):lathe('leg',[(.011,0),(.0175,.2)],wal,(x,y,0),32)
sp=bpy.data.materials.new('spines');sp.use_nodes=True;b=bsdf(sp);b.inputs['Roughness'].default_value=.5;im=sp.node_tree.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(f'{WK}/spines.png');sp.node_tree.links.new(im.outputs[0],b.inputs['Base Color'])
vs=[];fs=[];uvs=[]
def rec(M,th,h=.314,d=.314):
    "one sleeve standing up: spine faces -y in its own frame"
    k=len(vs);u=random.randrange(128)/128
    for x in(0,th):
        for y in(0,d):
            for z in(0,h):vs.append(tuple(M@V((x,y,z))))
    for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)):
        fs.append(tuple(k+q for q in f))
        for q in f:x=q>>2&1;z=q&1;uvs.append((u+(.0012+x*.0054),z*.996+.002))
def row(x0,x1,y,z,axis=0,lean_end=0):
    x=x0+.001;n=0
    while True:
        th=random.choice([.0032,.0034,.0036,.004,.0062]);a=random.gauss(0,.25)
        if x+th>x1-.002:break
        rec(Matrix.Translation((x,y+abs(random.gauss(0,.0035)),z))@Matrix.Rotation(R(a),4,'Y'),th);x+=th+.0004
    if lean_end:
        for k in range(lean_end):
            th=.0036;rec(Matrix.Translation((x+.004+k*.0052,y+random.random()*.006,z))@Matrix.Rotation(R(-9-k*.25),4,'Y')@Matrix.Translation((0,0,0)),th)
for k in range(nc):
    a,b2=xs[k]+.022,xs[k+1]
    if k==4:row(a,a+.23,cy0+.03,.2222)
    elif k==1:row(a,b2-.085,cy0+.03,.2222)
    else:row(a,b2,cy0+.03,.2222)
# a crate of them on the floor, tops showing
crx,cry=-1.5,-1.12;M0=Matrix.Translation((crx,cry,.03))@Matrix.Rotation(R(24),4,'Z')
ob=[]
for lo,hi in(((-.2,-.17,0),(.2,.21,.012)),((-.2,-.17,0),(-.186,.21,.27)),((.186,-.17,0),(.2,.21,.27))):ob.append(box('cr',lo,hi,wal,.002))
for y in(-.17,.198):
    for z in(.02,.11,.2):ob.append(box('cr',(-.2,y,z),(.2,y+.012,z+.07),wal,.002))
for o in ob:o.matrix_world=M0@Matrix.Translation(o.location)
for k in range(46):
    rec(M0@Matrix.Translation((-.158,-.15+k*.0073,.014))@Matrix.Rotation(R(-7+random.gauss(0,.7)),4,'X')@Matrix.Rotation(R(90),4,'Z')@Matrix.Translation((0,-.314,0)),.0036)
me=bpy.data.meshes.new('recs');me.from_pydata(vs,[],fs);l=me.uv_layers.new().data
for q,u in zip(l,uvs):q.uv=u
add('recs',me,sp)
# ---------- white cards: covers on two ledges, and the one that is playing
CARD=.312;cards=[]
def card(x,y,z,tilt,m=white):
    o=box('card',(-CARD/2,-.002,0),(CARD/2,.002,CARD),m,.0006);M=Matrix.Translation((x,y,z))@Matrix.Rotation(R(tilt),4,'X');o.matrix_world=M@Matrix.Translation((0,0,CARD/2))
    f=[list(M@V((sx*CARD/2,-.0024,sz*CARD))) for sx,sz in((-1,0),(1,0),(1,1),(-1,1))];return f
P=.405
for z in(1.545,1.105):
    box('ledge',(-P*2.5+.01,-.115,z-.016),(P*2.5-.01,-.034,z),wal,.002);box('lip',(-P*2.5+.01,-.115,z),(P*2.5-.01,-.107,z+.014),wal,.0015)
    for k in range(5):cards.append(card((k-2)*P,-.083,z+.0005,-7))
stand=card(-.735,-.165,T+.001,-14)
# ---------- turntable
TX,TY=-.30,-.262;tt=T+.012
for x in(-.19,.19):
    for y in(-.14,.14):lathe('foot',[(.022,0),(.024,.004),(.024,.014)],black,(TX+x,TY+y,T),48)
box('plinth',(TX-.23,TY-.18,tt),(TX+.23,TY+.18,tt+.052),wal,.004);PT=tt+.052
box('deckplate',(TX-.222,TY-.172,PT-.002),(TX+.222,TY+.172,PT+.0025),satin,.0012);PT+=.0025
SPX,SPY=TX-.055,TY;pz=PT+.004
lathe('platter',[(.140,0),(.1555,.001),(.1565,.003),(.1565,.017),(.1545,.0195),(.150,.020)],alu,(SPX,SPY,pz),256)
dm=[]
for r,n in((.1568,150),):
    for ring in(0,1,2):
        for k in range(n):
            a=2*math.pi*k/n+ring*.01;z=.0055+ring*.004;ca,sa=math.cos(a),math.sin(a);q=len(dm)*4;dm.append([(r*ca-sa*sx*.0018,r*sa+ca*sx*.0018,z+sz*.0012) for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1))])
me=bpy.data.meshes.new('dots');me.from_pydata([v for d in dm for v in d],[],[tuple(range(4*k,4*k+4)) for k in range(len(dm))]);add('dots',me,black,(SPX,SPY,pz))
mz=pz+.020;lathe('mat',[(.147,0),(.1475,.0022),(.1465,.003)],felt,(SPX,SPY,mz));VZ=mz+.003
# the record: grooves drawn as fine rings with the smoother gaps between songs
vm=mat('vinyl',col=(.0045,.0045,.005),rough=.24,spec=.55);N=vm.node_tree.nodes;L=vm.node_tree.links;b=bsdf(vm);b.inputs['Anisotropic'].default_value=.82
tg=N.new('ShaderNodeTangent');tg.direction_type='RADIAL';tg.axis='Z';L.new(tg.outputs[0],b.inputs['Tangent'])
tc=N.new('ShaderNodeTexCoord');ln=N.new('ShaderNodeVectorMath');ln.operation='LENGTH';sx=N.new('ShaderNodeVectorMath');sx.operation='MULTIPLY';sx.inputs[1].default_value=(1,1,0);L.new(tc.outputs['Object'],sx.inputs[0]);L.new(sx.outputs[0],ln.inputs[0])
rr=N.new('ShaderNodeValToRGB');rr.color_ramp.interpolation='CONSTANT';mr=N.new('ShaderNodeMapRange');mr.inputs[1].default_value=.05;mr.inputs[2].default_value=.151;L.new(ln.outputs['Value'],mr.inputs[0]);L.new(mr.outputs[0],rr.inputs[0])
gaps=[.0605,.0785,.0935,.1115,.1280,.1462];E=rr.color_ramp.elements;E[0].position=0;E[0].color=(.12,)*3+(1,);E[1].position=(gaps[0]-.05)/.101;E[1].color=(.27,)*3+(1,)
for g in gaps[1:-1]:
    for q,c in((g-.0007,.12),(g+.0007,.27+random.uniform(-.05,.05))):e=E.new((q-.05)/.101);e.color=(c,)*3+(1,)
e=E.new((gaps[-1]-.05)/.101);e.color=(.10,)*3+(1,);L.new(rr.outputs[0],b.inputs['Roughness'])
ns=N.new('ShaderNodeTexNoise');ns.noise_dimensions='1D';ns.inputs['Scale'].default_value=5200;ns.inputs['Detail'].default_value=1;L.new(ln.outputs['Value'],ns.inputs['W']);bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.10;bp.inputs['Distance'].default_value=.0002;L.new(ns.outputs[0],bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal'])
rcd=[lathe('vinyl',[(.1495,0),(.1508,.0008),(.1508,.0016),(.1495,.0024),(.1465,.0021),(.0520,.0021)],vm,(SPX,SPY,VZ),256),lathe('label',[(.0505,.0021),(.0502,.0025)],white,(SPX,SPY,VZ),128)]
LZ=VZ+.0025
spn=lathe('spindle',[(.0036,0),(.0036,.007),(.0024,.0098),(.0008,.0106)],alu,(SPX,SPY,LZ-.004),32)
# buttons, speed keys, pitch slider
lathe('start',[(.0,0),(.018,0),(.018,.004),(.0172,.0052),(.0,.0052)][1:4],brush,(TX-.196,TY-.146,PT),96)
for k in(0,1):box('spd',(TX-.158+k*.034,TY-.157,PT),(TX-.130+k*.034,TY-.141,PT+.0035),brush,.0012)
box('slot',(TX+.176,TY-.140,PT-.0002),(TX+.200,TY-.015,PT+.0006),black,.0002);box('rail',(TX+.187,TY-.134,PT),(TX+.189,TY-.021,PT+.0012),alu)
box('knob',(TX+.174,TY-.086,PT+.0012),(TX+.202,TY-.070,PT+.0085),brush,.0015)
# arm, base only: the arm itself is drawn live by the page
AX,AY=SPX+.165,SPY+.138;AZ=LZ+.0165
lathe('abase',[(.034,0),(.034,.006),(.0325,.0075),(.022,.0078),(.022,.0125),(.0205,.0135)],brush,(AX,AY,PT),128)
lathe('acol',[(.0125,0),(.0125,AZ-PT-.0225)],satin,(AX,AY,PT+.0125),64)
for s in(-1,1):box('yoke',(AX+s*.0165-.003,AY-.008,PT+.012),(AX+s*.0165+.003,AY+.008,AZ+.008),brush,.0015)
lathe('rest',[(.0035,0),(.0035,AZ-PT-.013)],satin,(AX+.0065,AY-.115,PT),32);box('cradle',(AX-.003,AY-.119,AZ-.0135),(AX+.016,AY-.111,AZ-.0068),black,.001)
# ---------- the arm, built round its pivot, pointing down -y; exported, not rendered
Lr=.230;ARM=[];SEG=48
def a_(o,rough,metal,col):
    ARM.append((o,rough,metal,col));o.hide_render=True;return o
a_(tube('at',[(0,.02,0),(0,-.03,0),(.0,-.065,0),(-.0125,-.10,0),(-.013,-.145,-.001),(.0,-.175,-.003),(.002,-.196,-.004)],.0044,alu,res=5),.16,1,(.86,.85,.83))
q=a_(lathe('gim',[(.0105,-.0085),(.0125,-.007),(.0125,.007),(.0105,.0085)],satin,seg=64),.3,1,(.62,.61,.6))
q=a_(tube('cw0',[(0,.018,0),(0,.05,0)],.0042,alu,smooth=False),.2,1,(.8,.8,.78))
q=a_(lathe('cw',[(.0135,-.0145),(.0148,-.013),(.0148,.013),(.0135,.0145)],satin,(0,.0415,0),96),.32,1,(.16,.16,.165));q.rotation_euler=(R(90),0,0)
q=a_(lathe('cw2',[(.0149,-.003),(.0151,-.0025),(.0151,.0025),(.0149,.003)],alu,(0,.029,0),96),.2,1,(.85,.84,.82));q.rotation_euler=(R(90),0,0)
q=a_(tube('col',[(.0018,-.193,-.004),(.0022,-.203,-.0045)],.0056,alu,smooth=False),.22,1,(.75,.74,.72))
q=a_(box('hs',(-.0065,-.242,-.0075),(.0105,-.2015,-.004),black,.0012),.35,.4,(.05,.05,.052))
q=a_(box('ca',(-.0055,-.239,-.0145),(.0095,-.213,-.0075),black,.001),.45,0,(.80,.12,.05))
q=a_(tube('fl',[(.0105,-.237,-.0055),(.018,-.238,-.0055),(.0215,-.243,-.002)],.0011,alu),.2,1,(.85,.84,.82))
q=a_(tube('st',[(0.0,-.228,-.0145),(0.0,-Lr,-.0178)],.0006,alu,smooth=False),.3,1,(.8,.8,.8))
SEG=999
# ---------- amplifier with two meters
MX,MY,MW,MD,MH=.255,-.255,.22,.165,.148;z0=T+.012
for x in(-.17,.17):
    for y in(-.12,.12):lathe('foot',[(.02,0),(.02,.012)],rubber,(MX+x,MY+y,T),48)
box('amp',(MX-MW,MY-MD+.01,z0),(MX+MW,MY+MD,z0+MH),wal,.003);yf=MY-MD
box('face',(MX-MW+.006,yf,z0+.005),(MX+MW-.006,yf+.012,z0+MH-.005),brush,.0015)
glass=mat('meter',col=(.9,.86,.74),rough=.5);mtr=[]
import struct
def meter(x):
    zc=z0+.098;w,h=.052,.030
    box('bez',(x-w-.004,yf-.003,zc-h-.004),(x+w+.004,yf+.001,zc+h+.004),black,.0012)
    o=box('dial',(x-w,yf-.0034,zc-h),(x+w,yf-.0030,zc+h),glass);mtr.append((x,zc))
    pv=V((x,yf-.0036,zc-h-.012))
    for k in range(21):
        a=R(-42+84*k/20);long=k%5==0;r0,r1=.050,.0555 if long else .0532;wd=.0004 if long else .00025
        d=V((math.sin(a),0,math.cos(a)));n=V((math.cos(a),0,-math.sin(a)));me=bpy.data.meshes.new('tk');me.from_pydata([pv+d*r0-n*wd,pv+d*r0+n*wd,pv+d*r1+n*wd,pv+d*r1-n*wd],[],[(0,1,2,3)]);add('tk',me,redm if k>14 else black)
redm=mat('red',col=(.7,.03,.015),rough=.5)
meter(MX-.108);meter(MX+.012)
def knob(x,z,r,l=.02,idx=True):
    o=lathe('kn',[(r*1.0,0),(r,l*.9),(r*.92,l)],alu,(x,yf,z),96);o.rotation_euler=(R(90),0,0)
    if idx:k=box('kx',(x-.0007,yf-l-.0004,z+r*.35),(x+.0007,yf-l+.0002,z+r*.9),black)
knob(MX+.142,z0+.092,.031,.026)
for k in range(5):knob(MX-.17+k*.052,z0+.032,.0115,.017)
for k in range(3):
    o=lathe('tg',[(.0022,0),(.003,.012),(.0024,.014)],alu,(MX+.105+k*.034,yf,z0+.032),24);o.rotation_euler=(R(62),0,0)
led=box('led',(MX+.192,yf-.0012,z0+.030),(MX+.197,yf+.001,z0+.035),mat('ledm',col=(.4,.02,.01)))
# ---------- speakers on stands
def speaker(x,rot):
    e=bpy.data.objects.new('spk',None);C.objects.link(e);w,h,d=.165,.295,.14;zb=.36;p=[]
    bx=box('sb',(-w,-d,zb),(w,d,zb+2*h),walv,.004,True);bf=box('bf',(-w+.012,-d-.004,zb+.012),(w-.012,-d+.002,zb+2*h-.012),black);p+=[bx,bf]
    def hole(r,zc,xo):
        c=lathe('cut',[(r,-.2),(r,.2)],black,seg=96);c.rotation_euler=(R(90),0,0);c.location=(xo,-d,zc);c.hide_render=True;c.display_type='BOUNDS';p.append(c)
        for o in(bx,bf):m=o.modifiers.new('h','BOOLEAN');m.operation='DIFFERENCE';m.object=c
    def drv(r,zc,xo=0,dust=.32,cn=cone):
        hole(r*.97,zc,xo)
        for o in(lathe('ring',[(r*1.22,0),(r*1.22,.004),(r*1.19,.006),(r*1.07,.006),(r*1.05,.002)],satin,seg=128,cap=False),lathe('sur',[(r*1.06,.002),(r*1.03,.0065),(r*.98,.0075),(r*.93,.0055),(r*.90,.001)],rubber,seg=128,cap=False),
                 lathe('cn',[(r*.91,.0015),(r*.75,-.014*r/.1),(r*.55,-.036*r/.1),(r*dust,-.058*r/.1)],cn,seg=128,cap=False),lathe('dc',[(r*dust*1.12,-.050*r/.1),(r*dust*.95,-.034*r/.1),(r*dust*.6,-.022*r/.1),(r*.02,-.018*r/.1)],rubber if r>.03 else satin,seg=96,cap=False)):
            o.rotation_euler=(R(90),0,0);o.location=(xo,-d-.004,zc);p.append(o)
        for k in range(6):
            a=R(30+60*k);o=lathe('sc',[(.0032,0),(.0028,.0018)],alu,seg=16);o.rotation_euler=(R(90),0,0);o.location=(xo+r*1.14*math.cos(a),-d-.009,zc+r*1.14*math.sin(a));p.append(o)
    drv(.108,zb+.165);drv(.042,zb+.395,-.055,.4);drv(.020,zb+.485,.055,.55)
    o=lathe('port',[(.034,0),(.034,.003),(.027,.004),(.022,-.03)],black,seg=64);o.rotation_euler=(R(90),0,0);o.location=(.075,-d-.004,zb+.375);p.append(o)
    p.append(box('st1',(-.03,-.03,.03),(.03,.03,zb),black,.003));p.append(box('st2',(-.13,-.12,.0),(.13,.12,.03),black,.004));p.append(box('st3',(-.12,-.1,zb-.012),(.12,.1,zb),black,.002))
    for o in p:o.parent=e
    e.location=(x,-.36,0);e.rotation_euler=(0,0,R(rot));bpy.context.view_layer.update();return e.matrix_world@V((0,-d-.004,zb+.165)),.108,e.matrix_world@V((-.055,-d-.004,zb+.395))
SPK=[speaker(-1.62,9),speaker(1.62,-9)]
# ---------- mushroom lamp, furniture, plants
opal=mat('opal',col=(.88,.86,.82),rough=.3);lx,ly=.93,-.25
lathe('lb',[(.062,0),(.064,.004),(.060,.012),(.024,.03),(.016,.06),(.016,.215)],brass,(lx,ly,T))
dome=lathe('ld',[(.128,.196),(.130,.203),(.126,.235),(.108,.270),(.075,.297),(.035,.311),(.004,.314)],opal,(lx,ly,T),cap=False)
dome.modifiers.new('s','SOLIDIFY').thickness=.003
put('potted_plant_04',(1.14,-.20,T),20,.75)
put('round_spectacles',(.62,-.36,T),200,1)
put('potted_plant_02',(-2.12,-.42,.0),30,1.0);put('potted_plant_01',(2.16,-.50,0),40,1.05)
put('Ukulele_01',(-1.66,-.06,1.22),0,1.0)
# pendant over the chair
px,py,pzz=1.66,-.66,1.60
shade=lathe('ps',[(.20,0),(.203,.004),(.195,.05),(.16,.105),(.095,.14),(.03,.152),(.018,.175)],mat('shade',col=(.62,.10,.035),rough=.28,coat=.5),(px,py,pzz),cap=False);shade.modifiers.new('s','SOLIDIFY').thickness=.003
tube('fx',[(px,py,pzz+.17),(px,py,H)],.0025,black,smooth=False);bulb=lathe('bulb',[(.012,.10),(.03,.075),(.036,.05),(.028,.025),(.004,.014)],opal,(px,py,pzz),48,False)
# ---------- lights: white, one per pass
em={k:[] for k in('sun','sky','lamp','pend','wash','amp')}
def light(p,kind,loc,pw,size=.03,d=None,**k):
    l=bpy.data.lights.new(p,kind);l.energy=pw
    if kind=='AREA':
        l.size=size
        if 'sy' in k:l.shape='RECTANGLE';l.size_y=k['sy']
        if 'spread' in k:l.spread=R(k['spread'])
    elif kind=='SUN':l.angle=R(size)
    else:l.shadow_soft_size=size
    if kind=='SPOT':l.spot_size=R(k['cone']);l.spot_blend=.6
    o=bpy.data.objects.new('L',l);o.location=loc;C.objects.link(o)
    if d:o.rotation_euler=V(d).to_track_quat('-Z','Y').to_euler()
    o.visible_camera=False;o.hide_render=True;em[p].append(o);return o
def glow(p,o,st):
    m=o.data.materials[0].copy();o.data.materials[0]=m;b=bsdf(m);b.inputs['Emission Color'].default_value=(1,1,1,1);b.inputs['Emission Strength'].default_value=0;em[p].append((b.inputs['Emission Strength'],st));return m
light('sun','SUN',(0,0,3),11,.35,(1,.62,-.40))
light('sky','AREA',(-X-.16,(wy0+wy1)/2,(wz0+wz1)/2),260,2.0,(1,.12,-.1),sy=1.7)
glow('lamp',dome,5);light('lamp','POINT',(lx,ly,T+.235),7,.03);light('lamp','AREA',(lx,ly,T+.192),3,.2,(0,0,-1))
glow('pend',bulb,30);light('pend','SPOT',(px,py,pzz+.04),75,.04,(0,0,-1),cone=150)
light('wash','AREA',(0,-.02,.70),0,1);bpy.data.objects.remove(em['wash'].pop())
for z in(1.527,1.087):light('wash','AREA',(0,-.075,z),7,P*5-.1,(0,.55,-1),sy=.01)
light('wash','AREA',(0,-.10,2.42),20,2.3,(0,.32,-1),sy=.02)
for o in bpy.data.objects:
    if o.name.startswith('dial'):glow('amp',o,2.6)
glow('amp',led,40)
for x,z in mtr:light('amp','AREA',(x,yf-.006,z),.35,.09,(0,-1,-.25),sy=.05)
# plain imported emissions off
for m in bpy.data.materials:
    if m.node_tree and m.name in('nothing',):pass
wo=bpy.data.worlds.new('w');S.world=wo;wo.use_nodes=True;next(n for n in wo.node_tree.nodes if n.type=='BACKGROUND').inputs[1].default_value=0
# ---------- cameras
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);C.objects.link(co);S.camera=co;cam.sensor_width=36;cam.clip_start=.01
S.render.resolution_x=W;S.render.resolution_y=W*9//16
def aim(p,t):co.location=p;co.rotation_euler=(V(t)-V(p)).to_track_quat('-Z','Y').to_euler()
if VIEW=='room':co.location=(0,-4.16,1.22);co.rotation_euler=(R(90),0,0);cam.lens=34;cam.shift_y=-.052
if VIEW=='deck':aim((-.17,-1.02,1.50),(-.20,-.215,.755));cam.lens=35
if VIEW=='env':
    co.location=(SPX+.09,SPY-.03,LZ+.07);co.rotation_euler=(R(90),0,0);cam.type='PANO';cam.panorama_type='EQUIRECTANGULAR';S.render.resolution_y=W//2
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as w2c
if VIEW=='deck':
    q=[w2c(S,co,V((SPX+.162*math.cos(a/9),SPY+.162*math.sin(a/9),h))) for a in range(57) for h in(pz-.003,LZ+.012)]
    BORDER=[f(v[k] for v in q) for k in(0,1) for f in(min,max)];px_=[W,W,W*9//16,W*9//16];BORDER=[round(b*n)/n for b,n in zip(BORDER,px_)]
dg=bpy.context.evaluated_depsgraph_get()
if VIEW!='env':
    PJ,VW=co.calc_matrix_camera(dg,x=W,y=W*9//16),co.matrix_world.inverted();col=lambda M:[M[r][c] for c in range(4) for r in range(4)]
    json.dump(dict(p=col(PJ),v=col(VW),eye=list(co.location),mat=BORDER if VIEW=='deck' else None),open(f'{WK}/{OUT}/cam_{VIEW}.json','w'))
if VIEW=='room':
    json.dump(dict(cards=cards,stand=stand,spin=[SPX,SPY,LZ],vinylZ=VZ+.0021,label=.0500,disc=.1508,pivot=[AX,AY,AZ],plate=PT,armL=Lr,meters=[[x,yf-.0037,z] for x,z in mtr],start=[TX-.196,TY-.146,PT+.0052],speed=[[TX-.144+k*.034,TY-.149,PT+.0035] for k in(0,1)],vol=[MX+.142,yf-.026,z0+.092],pitch=[TX+.188,TY-.078,PT+.0085],lamp=[lx,ly,T+.24],pend=[px,py,pzz+.05],cones=[[list(a),r] for a,r,_ in SPK]),open(f'{WK}/{OUT}/scene.json','w'))
    import array
    pos=[];nor=[];mtl=[]
    for o,ro,mt,cl in ARM:
        ev=o.evaluated_get(dg);me=ev.to_mesh();me.calc_loop_triangles();M=o.matrix_world;Nm=M.to_3x3().inverted().transposed();cn=me.corner_normals
        for t in me.loop_triangles:
            for li in t.loops:
                pos+=[round(c,5) for c in M@me.vertices[me.loops[li].vertex_index].co];nor+=[round(c,2) for c in(Nm@cn[li].vector).normalized()];mtl+=[*cl,ro+(2 if mt else 0)]
    json.dump(dict(pos=pos,nor=nor,mtl=[round(x,3) for x in mtl]),open(f'{WK}/{OUT}/arm.json','w'),separators=(',',':'));print('arm verts',len(pos)//3)
if VIEW=='env':
    for o in rcd+[spn]:pass
S.view_settings.view_transform='Raw';S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_depth='16'
import time
for p in PASS.split(',') if PASS!='none' else []:
    t=time.time();mt=p.endswith('_mat');k0=p[:-4] if mt else p
    for o in rcd:o.hide_render=mt
    for k,v in em.items():
        for o in v:
            if isinstance(o,tuple):o[0].default_value=o[1] if k==k0 else 0
            else:o.hide_render=k!=k0
    if mt:
        S.render.use_border=S.render.use_crop_to_border=True;S.render.border_min_x,S.render.border_max_x,S.render.border_min_y,S.render.border_max_y=BORDER
    S.render.filepath=f'{WK}/{OUT}/{VIEW}_{p}.exr';bpy.ops.render.render(write_still=True);print('PASS',VIEW,p,round(time.time()-t),flush=True)
