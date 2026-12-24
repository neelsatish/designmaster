"""Set the type on the photographed sleeves, behind the object where it can be. usage: sleeves.py <work> <out folder>"""
import sys,os,urllib.request as u,numpy as np
from PIL import Image,ImageDraw,ImageFont
W,O=sys.argv[1:3];os.makedirs(O,exist_ok=True);os.makedirs(f'{W}/fonts',exist_ok=True);Z=1000
FONT={'shrik':'shrikhand/Shrikhand-Regular','anton':'anton/Anton-Regular','dela':'delagothicone/DelaGothicOne-Regular','abril':'abrilfatface/AbrilFatface-Regular','mono':'rubikmonoone/RubikMonoOne-Regular','monoton':'monoton/Monoton-Regular','press':'pressstart2p/PressStart2P-Regular','capra':'caprasimo/Caprasimo-Regular','right':'righteous/Righteous-Regular'}
for k,p in FONT.items():
    f=f'{W}/fonts/{k}.ttf'
    if not os.path.exists(f):open(f,'wb').write(u.urlopen(f'https://raw.githubusercontent.com/google/fonts/main/ofl/{p}.ttf').read())
def fit(d,t,f,w,h=9999):
    s=20
    while True:
        b=d.textbbox((0,0),t,font=ImageFont.truetype(f'{W}/fonts/{f}.ttf',s))
        if b[2]-b[0]>w or b[3]-b[1]>h:return ImageFont.truetype(f'{W}/fonts/{f}.ttf',s-2)
        s+=2
# text, font, colour, box (x,y,w), stretch to height or None, behind the object?
T={'sour':[('SOUR','anton','#ffe94a',(40,40,920),920,1)],
 'callback':[('Call','capra','#fff6e0',(50,45,900),380,1),('Back','capra','#fff6e0',(50,600,900),350,0)],
 'deepend':[('DEEP','dela','#f4efe2',(50,50,900),250,1),('END','dela','#f4efe2',(50,790,420),160,1)],
 'monobloc':[('MONO','mono','#ffd9b8',(45,45,910),250,1),('BLOC','mono','#ffd9b8',(45,315,910),250,1)],
 'adrift':[('adrift','right','#fff3d6',(50,45,900),None,1)],
 'loud':[('LOUD','anton','#d3261b',(40,-30,920),1060,1)],
 'playertwo':[('PLAYER','press','#ff5fa2',(50,60,560),None,1),('TWO','press','#ffd23f',(50,170,280),None,1)],
 'lowtide':[('Low','abril','#f3b9a4',(50,20,560),None,1),('Tide','abril','#f3b9a4',(330,640,620),None,1)]}
for n,L in T.items():
    im=np.asarray(Image.open(f'{W}/cov/{n}.png').convert('RGB').resize((Z,Z),1)).astype('f4')/255;mk=np.asarray(Image.open(f'{W}/cov/{n}_m.png').convert('RGBA').resize((Z,Z),1))[...,3:].astype('f4')/255
    bgp=im[(mk[...,0]<.01)];ref=np.percentile(bgp.max(1),70);sh=np.clip(im.max(2,keepdims=True)/ref,0,1.12);out=im
    for t,f,c,(x,y,w),h,beh in L:
        l=Image.new('L',(Z*2,Z*2));d=ImageDraw.Draw(l);ft=fit(d,t,f,w if h is None else 900);b=d.textbbox((0,0),t,font=ft);g=Image.new('L',(b[2]-b[0],b[3]-b[1]));ImageDraw.Draw(g).text((-b[0],-b[1]),t,255,font=ft)
        if h:g=g.resize((w,h),1)
        l=Image.new('L',(Z,Z));l.paste(g,(x,y));a=np.asarray(l)[...,None].astype('f4')/255;col=np.array([int(c[i:i+2],16)/255 for i in(1,3,5)],'f4')*sh
        if beh:a=a*(1-mk)
        out=out*(1-a)+col*a
    # a printed sleeve: slight wear at the edge and paper grain
    yy,xx=np.mgrid[0:Z,0:Z];e=np.minimum.reduce([xx,yy,Z-1-xx,Z-1-yy]);rng=np.random.default_rng(3);wn=np.asarray(Image.fromarray((rng.random((24,24))*255).astype('uint8')).resize((Z,Z),3)).astype('f4')/255
    wear=(np.clip(1-e/9,0,1)*np.clip(wn*2.2-1.1,0,1))[...,None]*.16;out=out*(1-wear)+.86*wear+(rng.random((Z,Z,1))-.5)*.018
    Image.fromarray((np.clip(out,0,1)*255).astype('uint8')).save(f'{O}/{n}.jpg',quality=88)
N=list(T);S=Image.new('RGB',(1920,960))
for i,n in enumerate(N):S.paste(Image.open(f'{O}/{n}.jpg').resize((480,480),1),(i%4*480,i//4*480))
S.save(f'{W}/s4.jpg')
