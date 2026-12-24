"""Contact sheet of raw passes. usage: sheet.py <folder> <prefix> <out.jpg>"""
import sys,cv2,numpy as np,glob,OpenEXR
def load(f):
    c=OpenEXR.File(f).channels();a=c.get('RGB') or c.get('RGBA');return a.pixels[...,2::-1].astype('f4')
L=[]
for f in sorted(glob.glob(f'{sys.argv[1]}/{sys.argv[2]}_*.exr')):
    a=load(f);k=.18/max(1e-6,np.percentile(a.max(2),70));print(f,'k',round(k,3));a=a*k;a=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);a=np.clip(a,0,1)**(1/2.2);a=cv2.resize(a,(960,540) if len(sys.argv)<5 else tuple(map(int,sys.argv[4].split('x'))));L.append((a*255).astype('uint8'))
c=2 if len(L)>1 else 1
while len(L)%c:L.append(L[0]*0)
cv2.imwrite(sys.argv[3],np.vstack([np.hstack(L[i:i+c]) for i in range(0,len(L),c)]))
