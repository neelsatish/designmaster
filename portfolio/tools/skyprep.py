# Crop Poly Haven's "Belfast Sunset (Pure Sky)" (CC0) for the hero: 180 degrees of azimuth around the sun at full
# resolution, from 3 degrees below the horizon to 62 above, plus a small full panorama for the boat's reflections.
import sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); W, H = im.size
U_SUN = 0.6426
u0 = U_SUN - 130 / 360
x0 = round(u0 * W); y0 = round((0.5 - 62 / 180) * H); y1 = round((0.5 + 3 / 180) * H)
crop = im.crop((x0, y0, x0 + W // 2, y1))
crop.save(f'{out}/sunset.webp', quality=92, method=6)
im.resize((1024, 512), Image.LANCZOS).save(f'{out}/sunset-env.jpg', quality=88)
print(crop.size, 'u0', u0, 'rows', y0, y1)
