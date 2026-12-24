"""Draw 128 record spines side by side, 16 px each. usage: spines.py <work folder>"""
import sys,random
from PIL import Image,ImageDraw,ImageFont
W=sys.argv[1];random.seed(4)
F=['bahnschrift','arialbd','georgiab','impact','trebucbd','timesbi','calibrib','framd']
C='#e9e2d0 #ded6c4 #f1efe8 #17171a #1d2126 #2a2320 #b3261c #d8472b #e58b1f #e9b824 #23415f #2f6f8c #7fa9b5 #35543f #6d7f3b #7a2742 #c96f86 #59402c #a8835a #8b8b86 #cfcac0 #101820 #f4f1ea #3b2a4a'.split()
A='Quiet Hours,Second Post,Tin Roof,Local Train,Hold Music,Night Bus,Salt Flats,Soft Machine Shop,Parallel Lines Out,Orchard,Long Division,Paper Round,Ferry Times,Blue Hour,Small Engines,Field Notes,Window Seat,Low Season,Spare Key,Rain Check,Left Luggage,Slow Clap,Corner Shop,Half Day'.split(',')
S=Image.new('RGB',(16*128,1024))
for i in range(128):
    c=random.choice(C);v=[int(c[k:k+2],16) for k in(1,3,5)];v=[max(0,min(255,x+random.randint(-14,14))) for x in v]
    s=Image.new('RGB',(1024,16),tuple(v));d=ImageDraw.Draw(s);lum=sum(v)/3
    ink=random.choice(['#f3eee2','#e9b824','#f3eee2']) if lum<125 else random.choice(['#17171a','#17171a','#8d1f18','#23415f'])
    f=ImageFont.truetype(f'C:/Windows/Fonts/{random.choice(F)}.ttf',random.choice([10,11,12]))
    t=random.choice(A);u=random.choice([str.upper,str])(t);x=random.choice([40,60,120])
    d.text((x,8),u,ink,font=f,anchor='lm');d.text((980,8),f'{random.choice("ABDKLMSX")}{random.choice("CLNRST")} {random.randint(100,9900)}',ink,font=f,anchor='rm')
    if random.random()<.25:d.rectangle((0,0,random.choice([20,30]),16),ink)
    if random.random()<.4:
        for _ in range(60):q=random.randint(0,1023);d.point((q,random.choice([0,1,14,15])),tuple(min(255,x+40) for x in v))
    S.paste(s.rotate(90,expand=True),(i*16,0))
S.save(f'{W}/spines.png')
