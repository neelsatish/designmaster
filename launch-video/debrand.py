# Paints out real maker names baked into two Poly Haven textures. python3 debrand.py assets
import sys
from PIL import Image, ImageDraw, ImageFont
A = sys.argv[1]
def fix(p, boxes, text=None):
    im = Image.open(p).convert('RGB'); d = ImageDraw.Draw(im)
    for b, c in boxes: d.rectangle(b, fill=c)
    if text:
        for (x, y), s in text: d.text((x, y), s, fill=(225, 225, 225), font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 11))
    im.save(p, quality=95)
fix(f'{A}/Camera_01/textures/Camera_01_lens_body_diff_1k.jpg', [((18, 212, 600, 231), (13, 12, 12))], [((24, 215), 'TAGALONG'), ((130, 215), 'REPAIR 417  1:1.4/50'), ((420, 215), 'E 46')])
fix(f'{A}/Camera_01/textures/Camera_01_body_diff_1k.jpg', [((750, 582, 872, 645), (12, 11, 11)), ((632, 652, 728, 676), (12, 11, 11))])
fix(f'{A}/Television_01/textures/Television_01_diff_1k.jpg', [((380, 712, 474, 730), (150, 150, 148)), ((511, 770, 534, 850), (52, 51, 50))])
# The strap has a red stitched maker's name: turn its red pixels into plain leather.
p = f'{A}/Camera_01/textures/Camera_01_strap_diff_1k.jpg'; im = Image.open(p).convert('RGB')
im.putdata([(int(g * 1.15), g, b) if r > 1.7 * g + 6 else (r, g, b) for r, g, b in im.getdata()]); im.save(p, quality=95)
