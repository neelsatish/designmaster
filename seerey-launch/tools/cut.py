# Cuts the browser captures of seerey-blr.in's own photos into the files the page uses.
import sys,glob
from PIL import Image
src=sys.argv[1]; out='public/img/'
def shot(tag): return Image.open(glob.glob(f'{src}/*{tag}*')[0]).convert('RGB')
def save(im,n,q=86): im.save(out+n+'.webp',quality=q,method=6)
def join(a,b,w,h,x=0):
    c=Image.new('RGB',(w,h)); hw=w//2
    c.paste(shot(a).crop((0,0,hw,h)),(0,0)); c.paste(shot(b).crop((0,0,hw,h)),(hw,0)); return c
save(join('p802q2','y69jbq',2172,724),'cloth-crimson',88)
save(join('usambw','37pfmp',2172,724),'cloth-jasmine',88)
lav=Image.new('RGB',(2400,1600))
lav.paste(join('piw09y','2k8xh7',2400,800),(0,0)); lav.paste(join('wgt8iu','52fo82',2400,800),(0,800))
save(lav.crop((0,60,2400,1560)).resize((2048,1280),Image.LANCZOS),'cloth-lavender',88)
pairs=dict(kscpkgr0012='3vk43r',kscgrlv0009='nky7qd',kssbk0024='ydmoon',ksspr0014='a085v5',kxcprtl0018='crpfre',kxccryl0017='iitdzf',kxcbltl0016='4jx2t4',kxcnvrd0015='yvgsmi',gscgrmg0010='asd5uw',gscgrbk0009='8gvmpl',gscolmg0008='ycjxhs',gscylbk0007='if5ksl',iscgrpr0019='m3vgum',iscgypr0018='5eeoba',iscrdpr0017='q67cf6',iscrdtl0016='wn2kc3')
for k,t in pairs.items():
    i=shot(t); save(i.crop((0,0,640,800)),k+'-a'); save(i.crop((640,0,1280,800)),k+'-b')
i=shot('k5db2a'); save(i.crop((0,0,640,800)),'s-mysore'); save(i.crop((640,0,1262,800)),'s-paithani')
i=shot('r3qw0w'); save(i.crop((0,0,640,750)),'s-cotton'); save(i.crop((640,28,1238,800)),'s-gadwal')
save(shot('2r5al4').crop((0,0,636,800)),'s-ilkal')
save(shot('2u94o4').crop((450,0,1180,800)),'s-kanchi')
import numpy as np
l=Image.open('/tmp/logo-lockup.webp').convert('RGBA'); l.save('public/img/logo.webp',quality=92)
a=np.array(l).astype(float); dark=(a[...,:3].sum(-1)<330)
a[dark,:3]=[255,244,226]; Image.fromarray(a.astype('uint8')).save('public/img/logo-light.webp',quality=92)
