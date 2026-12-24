"""Turn the raw renders into what the page loads. usage: pack.py <work> <page folder>"""
import sys,os,json,base64,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(__file__))
import OpenEXR
W,P=sys.argv[1:3];O=f'{P}/plates';os.makedirs(O,exist_ok=True);LT='sun sky lamp pend wash amp'.split();rng=np.random.default_rng(1)
def load(f):c=OpenEXR.File(f).channels();return (c.get('RGB') or c.get('RGBA')).pixels[...,:3].astype('f4')
def enc(a,k):a=np.sqrt(np.maximum(a*k/(1+a*k),0))*255;return Image.fromarray(np.clip(a+rng.random(a.shape[:2]+(1,)),0,255).astype('uint8'))
K={}
for l in LT:
    a=load(f'{W}/out/room_{l}.exr');K[l]=float(.12/np.percentile(a.max(2),80 if l!='amp' else 97));enc(a,K[l]).save(f'{O}/room_{l}.jpg',quality=90,subsampling=0)
    enc(load(f'{W}/out/deck_{l}.exr'),K[l]).save(f'{O}/deck_{l}.jpg',quality=90,subsampling=0)
m=[enc(load(f'{W}/out/deck_{l}_mat.exr'),K[l]) for l in LT];w,h=m[0].size;A=Image.new('RGB',(w*2,h*3))
for i,x in enumerate(m):A.paste(x,(i%2*w,i//2*h))
A.save(f'{O}/mat.jpg',quality=88)
E=Image.new('RGB',(256,128*6))
for i,l in enumerate(LT):E.paste(enc(load(f'{W}/out/env_{l}.exr'),K[l]),(0,128*i))
E.save(f'{O}/env.png')
S=json.load(open(f'{W}/geo/scene.json'));S['cam']={v:json.load(open(f'{W}/geo/cam_{v}.json')) for v in('room','deck')};a=json.load(open(f'{W}/geo/arm.json'))
q=np.concatenate([np.array(a['pos']).reshape(-1,3)*1e5,np.array(a['nor']).reshape(-1,3)*30000,np.array(a['mtl']).reshape(-1,4)*8000],1).round().astype('<i2')
S['arm']=base64.b64encode(q.tobytes()).decode()
r=lambda x:round(x,5) if isinstance(x,float) else [r(y) for y in x] if isinstance(x,list) else {k:r(y) for k,y in x.items()} if isinstance(x,dict) else x
json.dump(r(S),open(f'{P}/scene.json','w'),separators=(',',':'));print(K,sum(os.path.getsize(f'{O}/{f}') for f in os.listdir(O))/1e6,'MB')
