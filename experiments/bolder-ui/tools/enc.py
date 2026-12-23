import bpy,numpy as np,sys,json,os
from PIL import Image
d,o=sys.argv[1],sys.argv[2];os.makedirs(o,exist_ok=True)
for p in sys.argv[3].split(','):
    b=bpy.data.images.load(f'/home/user/work/{d}/{p}.exr');w,h=b.size;a=np.empty(w*h*4,'f');b.pixels.foreach_get(a);a=a.reshape(h,w,4)[::-1,:,:3].copy();bpy.data.images.remove(b)
    k=.12/np.percentile(a.max(2),80);a*=k;print(p,'k',k,np.percentile(a,[5,50,80,99,99.9]).round(3))
    a/=1+a;np.sqrt(a,out=a);a*=255;a+=np.random.rand(h,w,1)-.0;Image.fromarray(np.clip(a,0,255).astype('uint8')).save(f'{o}/{p}.jpg',quality=93,subsampling=0)
