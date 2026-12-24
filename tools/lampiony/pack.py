# Packs the Blender plates for the web: scenery as WebP with alpha, sky as small JPEG.
# Reads the PNGs that render_scenery2.sh leaves in tools/lampiony/out/ and writes docs/plates/.
# python tools/lampiony/pack.py        (needs Pillow)
import pathlib
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / 'out'
P = HERE.parent.parent / 'docs' / 'plates'
P.mkdir(parents=True, exist_ok=True)
for m in ('dusk', 'night'):
    sc = Image.open(SRC / f'scenery_{m}.png').convert('RGBA')
    # spread colour under transparent pixels so filtering leaves no dark fringe
    rgb = sc.convert('RGB'); a = sc.getchannel('A')
    blurred = rgb.resize((rgb.width // 8, rgb.height // 8), Image.BILINEAR).resize(rgb.size, Image.BILINEAR)
    filled = Image.composite(rgb, blurred, a.point(lambda v: 255 if v > 8 else 0))
    filled.putalpha(a)
    filled.save(P / f'scenery_{m}.webp', 'WEBP', quality=86, method=6)
    Image.open(SRC / f'sky_{m}.png').convert('RGB').save(P / f'sky_{m}.jpg', 'JPEG', quality=90)
    print(m, (P / f'scenery_{m}.webp').stat().st_size // 1024, 'KB', (P / f'sky_{m}.jpg').stat().st_size // 1024, 'KB')
