# EXR light pictures -> new/house/<room>_<light>.jpg (2560) and _lo (1280)
import bpy,numpy as np,sys,os
from PIL import Image
# light so close to a wall that 8 bits band: hold its peak down
CAP={'kitchen_sconce':3.5,'study_desk':1.6,'study_lantern':3}
for a_ in sys.argv[2:]:
    src=a_;name=a_
    if '=' in a_:src,name=a_.split('=')
    b=bpy.data.images.load(f'/home/user/work/{sys.argv[1]}/{src}.exr');w,h=b.size;a=np.empty(w*h*4,'f');b.pixels.foreach_get(a);a=a.reshape(h,w,4)[::-1,:,:3].copy();bpy.data.images.remove(b)
    k=.12/np.percentile(a.max(2),80);a*=k
    if name in CAP:c=CAP[name];m=a.max(2,keepdims=True)+1e-6;a*=c*(1-np.exp(-m/c))/m
    print(name,'k',k,np.percentile(a,[50,99,99.9]).round(2))
    def sv(a,p,q):
        a=a/(1+a);np.sqrt(a,out=a);a*=255;a+=np.random.rand(*a.shape[:2],1);Image.fromarray(np.clip(a,0,255).astype('uint8')).save(p,quality=q,subsampling=0)
    if w>=2560:
        sv(a,f'new/house/{name}.jpg',93);sv(a.reshape(h//2,2,w//2,2,3).mean((1,3)),f'new/house/{name}_lo.jpg',90)
    else:
        for s,x,y in(('',2560,1440),('_lo',1280,720)):
            c=np.sqrt(a/(1+a))*255;im=Image.fromarray(np.clip(c,0,255).astype('uint8')).resize((x,y));im.save(f'new/house/{name}{s}.jpg',quality=88)
