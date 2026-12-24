"""Compares two folders of frames from shots.mjs: python tools/galaktyka/compare.py <dir-a> <dir-b>
Prints each pair's mean absolute difference (0-255) and exits 1 if one is above 0.5 or missing.
The film's grain differs between two runs of the same page, so frames are compared averaged over 8x8 pixels."""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

a, b = (Path(p) for p in sys.argv[1:3])
bad = 0
names = sorted({p.name for d in (a, b) for p in d.glob('*.png')})
for name in names:
    if not ((a / name).is_file() and (b / name).is_file()):
        print(name, 'missing'); bad += 1; continue
    x, y = (Image.open(d / name)
            .convert('RGB').reduce(8) for d in (a, b))
    diff = 255 if x.size != y.size else sum(ImageStat.Stat(ImageChops.difference(x, y)).mean) / 3
    bad += diff > 0.5
    print(f'{name} {diff:.3f}{"  <-- differs" if diff > 0.5 else ""}')
sys.exit(1 if bad or not names else 0)
