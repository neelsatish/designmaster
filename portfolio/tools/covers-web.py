"""Turns the cover renders (tools/covers.py) into the site's files.   python3 tools/covers-web.py <folder with the PNGs>"""
import os, sys
from PIL import Image
src, here = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
IDS = {'dash': 'interfaces-2', 'poster': 'brands-2', 'loop': 'motion-2', 'sprites': 'games-2'}
os.makedirs(f'{here}/covers', exist_ok=True)
for name, pid in IDS.items():
    for side in 'lr':
        Image.open(f'{src}/{name}-wide-{side}.png').convert('RGB').save(f'{here}/covers/{name}-wide-{side}.webp', quality=84, method=6)
    Image.open(f'{src}/{name}-card-l.png').convert('RGB').crop((48, 82, 552, 757)).resize((480, 643), Image.LANCZOS).save(f'{here}/formation/{pid}-1.webp', quality=88, method=6)
