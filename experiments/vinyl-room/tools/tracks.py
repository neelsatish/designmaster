"""Eight short stand-in tracks, written as code so nothing is borrowed. usage: tracks.py <out folder> [names]"""
import sys,os,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from concurrent.futures import ProcessPoolExecutor
SR=44100;rng=np.random.default_rng(5)
hz=lambda m:440*2**((m-69)/12)
def filt(x,f,k='low',o=2):return sosfilt(butter(o,np.clip(f,20,SR*.45),k,fs=SR,output='sos'),x,axis=0)
def T(d):return np.arange(int(d*SR))/SR
def env(t,a,d,s=0,r=.03,L=None):
    L=L or t[-1];e=np.minimum(t/max(a,1e-4),1)*(s+(1-s)*np.exp(-np.maximum(t-a,0)/d));return e*np.clip((L-t)/r,0,1)
def saw(f,t,n=1,det=.0):
    o=0
    for i in range(n):
        q=f*(1+det*(i-(n-1)/2));H=int(min(40,16000/q));p=2*np.pi*q*t+rng.random()*6
        o=o+sum(np.sin(p*k)/k for k in range(1,H+1))
    return o*.6/n
def sq(f,t,w=.5):H=int(min(31,15000/f));return sum(np.sin(2*np.pi*f*k*t)*np.sin(np.pi*k*w)/k for k in range(1,H+1))*.8
def rhodes(m,d,v=1):t=T(d+.4);f=hz(m);return v*(np.sin(2*np.pi*f*t+1.5*v*np.exp(-t*3.2)*np.sin(2*np.pi*f*t))+.10*np.exp(-t*16)*np.sin(2*np.pi*f*14*t))*env(t,.003,1.1,.0,.25)*(1+.12*np.sin(2*np.pi*4.7*t))
def pluck(m,d,b=.5):
    n=int((d+.5)*SR);p=int(SR/hz(m));x=np.zeros(n);x[:p]=filt(rng.random(p)*2-1,2500+5000*b);k=np.array([.5,.5])*.996
    for i in range(p,n,p):s=x[i-p:i];q=np.convolve(np.concatenate([[x[i-p-1] if i>p else 0],s]),k,'valid');x[i:i+p]=q[:min(p,n-i)]
    return x*np.clip((n-np.arange(n))/(.2*SR),0,1)
def bass(m,d,c=700,kind='saw'):t=T(d);f=hz(m);x=(saw(f,t)*.7+np.sin(2*np.pi*f*t)) if kind=='saw' else np.sin(2*np.pi*f*t+.6*np.sin(2*np.pi*f*t));return filt(x,c)*env(t,.004,.5,.45,.03)
def pad(m,d,c=1400,n=5):t=T(d+.6);return filt(saw(hz(m),t,n,.004),c)*np.minimum(t/.5,1)*np.clip((d+.6-t)/.6,0,1)
def bell(m,d,r=3.5,i=2):t=T(d+1.2);f=hz(m);return np.sin(2*np.pi*f*t+i*np.exp(-t*4)*np.sin(2*np.pi*f*r*t))*np.exp(-t*2.4)*np.clip((d+1.2-t)/.3,0,1)
def lead(m,d,w=.5):t=T(d);f=hz(m)*(1+.004*np.sin(2*np.pi*5.5*t)*np.minimum(t*4,1));H=20;p=2*np.pi*np.cumsum(f)/SR;return sum(np.sin(p*k)*np.sin(np.pi*k*w)/k for k in range(1,H))*env(t,.006,.4,.5,.03)
def kick(p=48,l=.34,c=.5):t=T(l);return np.tanh(1.6*np.sin(2*np.pi*(p*t+ (150-p)*.028*(1-np.exp(-t/.028))))*np.exp(-t/(l*.33)))+c*filt(rng.random(len(t))*2-1,3000)*np.exp(-t*300)
def nz(l,f,k='high',d=.05):t=T(l);return filt(rng.random(len(t))*2-1,f,k)*np.exp(-t/d)
def snare(l=.22,tone=190):t=T(l);return nz(l,1400,'high',.07)*.7+np.sin(2*np.pi*tone*t)*np.exp(-t*24)*.7
def clap():
    x=np.zeros(int(.25*SR))
    for o in(0,.011,.022):i=int(o*SR);q=nz(.2,[900,5000],'band',.045 if o==.022 else .008);x[i:i+len(q)]+=q[:len(x)-i]
    return x*1.4
def rim():t=T(.05);return np.sin(2*np.pi*1700*t)*np.exp(-t*130)+.5*np.sin(2*np.pi*480*t)*np.exp(-t*90)
hat=lambda d=.03:nz(max(.05,d*4),7500,'high',d)
class Mix:
    def __init__(s,bpm,bars,sw=0):s.b=60/bpm;s.n=bars;s.sw=sw;s.L=int(bars*4*s.b*SR);s.d=np.zeros((s.L+SR*4,2));s.w=np.zeros_like(s.d);s.k=[]
    def at(s,bar,st,x,g=.5,pan=0,rev=0,hum=.004):
        "bar, sixteenth step, sound, level, pan, how much goes to the reverb"
        t=(bar*4+st/4+(s.sw/4 if st%2==1 else 0))*s.b+rng.normal(0,hum) if hum else (bar*4+st/4+(s.sw/4 if st%2==1 else 0))*s.b
        i=max(0,int(t*SR));y=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*g*1.3;e=min(len(s.d),i+len(y));s.d[i:e]+=y[:e-i];s.w[i:e]+=y[:e-i]*rev
    def kick(s,bar,st,x,g=.9):s.at(bar,st,x,g,0,0,0);s.k.append((bar*4+st/4)*s.b)
    def out(s,name,rt=1.8,duck=0,lp=None,drive=1,bus=None):
        n=int(rt*SR);ir=rng.normal(size=(n,2))*np.exp(-np.arange(n)/SR/(rt/5))[:,None];ir=filt(filt(ir,5500),250,'high');ir/=np.sqrt((ir**2).sum(0))
        wet=np.stack([fftconvolve(s.w[:,c],ir[:,c])[:len(s.w)] for c in(0,1)],1);x=s.d+wet
        if lp:x=filt(x,lp)
        x[:SR*4]+=x[s.L:s.L+SR*4];x=x[:s.L]           # tails wrap round, so the side loops cleanly
        x=filt(x,28,'high');x=x/np.percentile(np.abs(x),99.7)*.8;x=np.tanh(x*drive*1.15)/np.tanh(1.15*drive)
        x=x/np.abs(x).max()*.93;f=f'{OUT}/{name}.wav';import wave;w=wave.open(f,'wb');w.setparams((2,2,SR,0,'NONE',''));w.writeframes((x*32767).astype('<i2').tobytes());w.close()
        subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-af','loudnorm=I=-15:TP=-1.2:LRA=11','-ar','44100','-b:a','160k',f'{OUT}/{name}.mp3'],check=True);os.remove(f);return name,round(s.L/SR,1)
def chop(ch):return [ch]*1
def sour():                                             # bright house, 122
    m=Mix(122,24,.08);C=[(57,60,64,67),(53,57,60,64),(60,64,67,71),(55,59,62,65)];B=[33,29,36,31]
    for b in range(24):
        c=C[b%4];r=B[b%4]
        for s in(0,4,8,12):
            if b<20 or b>21:m.kick(b,s,kick(50))
        for s in(4,12):b>3 and m.at(b,s,clap(),.38,0,.25)
        for s in range(2,16,4):m.at(b,s,hat(.06),.26,.2)
        for s in range(16):b>7 and m.at(b,s,hat(.015),.10+.05*(s%4==2),-.3)
        for s in(0,3,6,10,13):[m.at(b,s,filt(saw(hz(n),T(.17),3,.006),900+min(b,16)*170)*env(T(.17),.003,.12,0),.17,(i-1.5)*.3,.35) for i,n in enumerate(c)]
        for s,o in((2,0),(3,12),(6,0),(10,0),(11,12),(14,7)):b>3 and m.at(b,s,bass(r+o,.18,900),.5)
        if b>=8:
            for s,n in((0,76),(3,74),(6,72),(8,71),(11,72),(14,67)) if b%2==0 else ((2,74),(6,76),(10,79)):m.at(b,s,bell(n,.2,2,1.5),.17,.25,.5)
    return m.out('sour',1.5,drive=1.2)
def callback():                                         # funk, 104
    m=Mix(104,20,.22);R=[40,40,45,43]
    for b in range(20):
        r=R[b%4]
        for s in(0,7,10):m.kick(b,s,kick(56,.25))
        for s in(4,12):m.at(b,s,snare(),.55,0,.12)
        for s in(9,15):b%2 and m.at(b,s,snare(.1),.13)
        for s in range(0,16):m.at(b,s,hat(.05 if s==14 else .02),.2 if s%2==0 else .09,.25)
        for s,o,d in((0,0,.2),(3,12,.08),(4,10,.1),(6,0,.12),(8,7,.12),(10,10,.1),(11,12,.12),(14,3,.1),(15,4,.09)):m.at(b,s,bass(r+o,d+.05,1300),.55)
        for s in(2,5,6,9,13,14):b>1 and [m.at(b,s,pluck(r+24+n,.05,.9)*np.exp(-T(.55)*26)[:len(pluck(40,.05))] if 0 else filt(pluck(r+24+n,.03,.95)*env(T(.53),.001,.035,0),700,'high'),.42,-.45+.02*i,.15) for i,n in enumerate((0,4,10,14))]
        if b%4>1 and b>3:
            for s,n in((0,7),(2,10),(3,12),(6,10),(8,7),(12,5),(14,7)):[m.at(b,s,filt(saw(hz(r+24+n+o),T(.16),2,.005),3200)*env(T(.16),.01,.2,.4),.12,.35+.1*o/12,.3) for o in(0,12)]
        elif b>7:[m.at(b,s,rhodes(r+24+n,.4,.6),.10,.2,.2) for s in(0,8) for n in(0,4,10)]
    return m.out('callback',1.1,drive=1.4)
def deepend():                                          # dub techno, 118
    m=Mix(118,24);
    for b in range(24):
        for s in(0,4,8,12):m.kick(b,s,kick(43,.42,.2),1)
        for s in(2,6,10,14):b>3 and m.at(b,s,hat(.05),.16,.15,.1)
        for s in range(16):b>7 and m.at(b,s,nz(.04,9000,'high',.012),.05+.05*rng.random(),-.4)
        for s in(4,12):b>11 and m.at(b,s,rim(),.22,.3,.6)
        for s,n in((0,29),(3,29),(6,32),(11,27),(14,29)):b>1 and m.at(b,s,bass(n,.24,260,'sine'),.75)
        cf=350+1500*(.5-.5*np.cos(b/24*2*np.pi*1.5))
        for h,g in((3,1),(6,.62),(9,.4),(12,.26),(15,.16)):[m.at(b,h,filt(saw(hz(n),T(.22),3,.007),cf*(.6+g*.6))*env(T(.22),.004,.09,0),.30*g,(-1)**h*.5*(1-g*.6),.9) for n in(53,56,60,63)]
        if b%8==4:m.at(b,0,filt((rng.random(int(4*SR))*2-1)*np.sin(np.pi*T(4)/4)**2,[400,1800],'band'),.10,0,1)
    return m.out('deepend',4.5,drive=1.1)
def monobloc():                                         # bossa, 128 (half feel)
    m=Mix(132,24);C=[(45,(60,64,67,71)),(50,(60,65,69,76)),(43,(59,65,69,74)),(48,(59,64,67,74)),(53,(57,60,64,72)),(47,(57,62,65,69)),(40,(56,62,65,71)),(45,(60,64,67,71))]
    mel=[(76,0,6),(74,6,2),(72,8,6),(71,14,2),(72,16,10),(69,28,4),(71,32,6),(74,38,2),(77,40,8),(76,48,12),(67,60,4),(69,64,6),(72,70,2),(76,72,8),(74,80,10),(69,92,4),(68,96,6),(71,102,2),(74,104,8),(72,112,14)]
    for b in range(24):
        r,c=C[b%8]
        for s,o in((0,0),(6,7),(8,7),(14,0)):m.at(b,s,bass(r-0+o if r+o<55 else r+o-12,.3,420,'sine'),.6)
        for s in((0,3,6,10,12) if b%2==0 else (2,5,8,11,14)):[m.at(b,s,pluck(n,.28,.35),.42,-.25+.04*i,.22) for i,n in enumerate(c)]
        for s in range(16):b>1 and m.at(b,s,nz(.07,6000,'high',.02),.07+.07*(s%4==0),.45)
        for s in((0,3,6,10,13) if b%2==0 else (2,6,8,11,14)):b>1 and m.at(b,s,rim(),.20,.2,.25)
        for s in(0,8):m.kick(b,s,kick(52,.2,.1),.35)
        for s in(6,14):m.kick(b,s,kick(52,.16,.1),.2)
    for k in(1,2):
        for n,s,d in mel:m.at(k*8+s//16,s%16,filt(lead(n+(0 if k==1 else 0),d*m.b/4*.95,.35),1800 if k==1 else 2600),.17,.12,.4,.008)
    return m.out('monobloc',1.3)
def adrift():                                           # slow and beatless, 70
    m=Mix(70,12);C=[(38,54,57,61,66),(43,55,59,62,69),(47,54,59,62,66),(45,52,57,61,64)]
    for b in range(0,12):
        c=C[(b//1)%4]
        for i,n in enumerate(c):m.at(b,0,pad(n+(12 if i==0 else 0),4*m.b,700+260*np.sin(b)),.13,(i-2)*.35,.9)
        m.at(b,0,bass(c[0],3.6*m.b,240,'sine')*np.minimum(T(3.6*m.b)*3,1),.42)
        for k in range(7):s=int(rng.choice([0,2,3,5,6,8,10,11,13,14]));m.at(b,s,bell(int(rng.choice(c[1:]))+12*int(rng.integers(1,3)),.5,3.99,.9),.085,rng.uniform(-.8,.8),1.3,.03)
        t=T(4*m.b);m.at(b,0,filt((rng.random(len(t))*2-1),900)*np.sin(np.pi*t/t[-1])**2,.10,(-1)**b*.5,.3)
    return m.out('adrift',6)
def loud():                                             # breakbeat, 136
    m=Mix(136,24,.06);
    for b in range(24):
        P=(0,2,10,11) if b%2==0 else (0,3,10)
        if b%8!=7 or 1:
            for s in P:m.kick(b,s,kick(55,.24,.9))
            for s in(4,12):m.at(b,s,snare(.2,210),.75,0,.15)
            for s in(7,9,15):m.at(b,s,snare(.09,230),.2)
            for s in range(0,16,2):m.at(b,s,hat(.04),.25,.2)
        for s,n,d in((0,28,.3),(3,28,.1),(6,31,.15),(8,28,.2),(11,34,.1),(14,33,.15)):b>1 and m.at(b,s,np.tanh(3*bass(n,d,1500 if b%4<2 else 2600)),.38)
        if b>7:
            for s in((0,3,6) if b%2==0 else (0,6,12)):[m.at(b,s,np.tanh(2*filt(saw(hz(n),T(.2),4,.01),2600))*env(T(.2),.004,.13,0),.14,p,.25) for n,p in((52,-.6),(55,.6),(59,-.2),(64,.2))]
        if b%8==7:
            for k in range(8,16):m.at(b,k,snare(.1,200+k*12),.14+.04*(k-8))
        if b%4==3 and b>3:t=T(.45);m.at(b,8,np.sin(2*np.pi*np.cumsum(600+500*np.sin(2*np.pi*7*t))/SR)*env(t,.01,.4,.5),.13,.3,.5)
    return m.out('loud',.9,drive=2)
def playertwo():                                        # chip tune, 150
    m=Mix(150,24);C=[(57,60,64),(53,57,60),(48,52,55),(55,59,62)];M=[(69,0),(72,2),(76,4),(81,6),(79,8),(76,10),(72,12),(74,14),(77,16),(76,18),(72,20),(69,22),(72,24),(71,28),(67,30),(76,32),(79,34),(84,36),(83,38),(79,40),(76,44),(74,48),(71,50),(74,52),(79,54),(78,56),(79,58),(83,60),(81,62)]
    t1=T(60/150/4*.95)
    for b in range(24):
        c=C[b%4]
        for s in range(16):b>1 and m.at(b,s,sq(hz(c[s%3]+12*(s//6%2)),t1,.25)*env(t1,.001,.09,.1),.13,-.4 if s%2 else .4,.12,0)
        for s in range(0,16,2):m.at(b,s,2/np.pi*np.arcsin(np.sin(2*np.pi*hz(c[0]-24+12*(s%4==2))*T(.16)))*env(T(.16),.001,.3,.6),.5,0,0,0)
        for s in(0,8,10):m.kick(b,s,kick(60,.13,.6),.7)
        for s in(4,12):m.at(b,s,np.sign(nz(.12,1500,'high',.04))*np.exp(-T(.12)*28)*.5,.35,0,.05,0)
        for s in range(2,16,4):m.at(b,s,hat(.012),.2,0,0,0)
    for r in(1,3,4):
        for n,s in M:m.at(r*4+s//16,s%16,lead(n+(12 if r==3 else 0),.19,.5 if r!=4 else .125),.20,.1,.3,0)
    return m.out('playertwo',.8,drive=1.2)
def lowtide():                                          # dusty and slow, 78
    m=Mix(78,16,.34);C=[(41,(56,60,63,67)),(46,(56,60,62,65)),(39,(55,58,62,65)),(44,(55,60,63,70))]
    for b in range(16):
        r,c=C[b%4]
        for s in((0,7,10) if b%2==0 else (0,9)):m.kick(b,s,kick(50,.3,.25),.85)
        for s in(4,12):m.at(b,s,filt(snare(.2,175),4200),.55,0,.2,.008)
        for s in range(0,16,2):m.at(b,s,filt(hat(.025),9000),.13+.05*rng.random(),.2,0,.008)
        for i,n in enumerate(c):m.at(b,0,rhodes(n,1.7,.7),.26,(i-1.5)*.25,.3,.01);m.at(b,7 if b%2 else 10,rhodes(n,.8,.45),.18,(i-1.5)*.25,.3,.01)
        for s,o in((0,0),(6,0),(10,7),(15,12)):m.at(b,s,bass(r-0+o-(12 if r+o>47 else 0),.42,320,'sine'),.65)
        if b>3:
            for s in rng.choice([1,2,3,5,6,8,11,13,14],4,replace=False):m.at(b,int(s),rhodes(int(rng.choice([68,70,72,75,77,79])),.5,.9),.16,.3,.6,.015)
    return m.out('lowtide',1.6,lp=6500,drive=1.5)
OUT=sys.argv[1]
def go(n):return globals()[n]()
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);N=sys.argv[2].split(',') if len(sys.argv)>2 else 'sour callback deepend monobloc adrift loud playertwo lowtide'.split()
    with ProcessPoolExecutor(4) as p:print(list(p.map(go,N)))
