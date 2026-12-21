"""Jednorazowe generowanie zasobów marki.

Użycie: python tools/make_assets.py <katalog z pobranymi TTF i OFL>
Tworzy w docs/: fraunces.woff2, fraunces-italic.woff2, inter.woff2, ofl-*.txt,
logo.svg, favicon.svg, 192.png, 512.png, maskable-512.png.
"""
import io
import math
import shutil
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image, ImageDraw

DOCS = Path(__file__).resolve().parent.parent / 'docs'
BORDO, IVORY = '#7A1F35', '#F6F1E9'
SPIRAL = 'M24 21.5a2.5 2.5 0 1 1-2.5 2.5a5 5 0 0 1 5-5a7.5 7.5 0 0 1 7.5 7.5a10 10 0 0 1-10 10a12.5 12.5 0 0 1-12.5-12.5'
# Ten sam łuk co w SPIRAL: (rx, flaga dużego łuku, flaga kierunku, dx, dy)
ARCS = [(2.5, 1, 1, -2.5, 2.5), (5, 0, 1, 5, -5), (7.5, 0, 1, 7.5, 7.5), (10, 0, 1, -10, 10), (12.5, 0, 1, -12.5, -12.5)]
UNICODES = 'U+0000-00FF,U+0100-017F,U+2013-2014,U+2018-201E,U+2022,U+2026,U+20AC'


def subset_font(src, dst, axes):
    font = TTFont(src)
    font = instancer.instantiateVariableFont(font, axes)
    buf = io.BytesIO()
    font.save(buf)  # przeładowanie: subsetter nie radzi sobie z leniwymi tabelami po instancerze
    buf.seek(0)
    font = TTFont(buf)
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = ['*']
    options.unicodes = subset.parse_unicodes(UNICODES)
    sub = subset.Subsetter(options)
    sub.populate(unicodes=options.unicodes)
    sub.subset(font)
    font.flavor = 'woff2'
    font.save(dst)


def arc_points(x0, y0, r, large, sweep, dx, dy, steps=64):
    """Punkty łuku SVG o promieniu r (rx == ry, bez obrotu)."""
    x1, y1 = x0 + dx, y0 + dy
    mx, my = (x0 - x1) / 2, (y0 - y1) / 2
    d2 = mx * mx + my * my
    r = max(r, math.sqrt(d2))
    k = math.sqrt(max(0.0, (r * r - d2) / d2)) * (-1 if large == sweep else 1)
    cx, cy = k * my + (x0 + x1) / 2, -k * mx + (y0 + y1) / 2
    a0 = math.atan2(y0 - cy, x0 - cx)
    a1 = math.atan2(y1 - cy, x1 - cx)
    delta = a1 - a0
    if sweep and delta < 0:
        delta += 2 * math.pi
    if not sweep and delta > 0:
        delta -= 2 * math.pi
    return [(cx + r * math.cos(a0 + delta * i / steps), cy + r * math.sin(a0 + delta * i / steps)) for i in range(1, steps + 1)]


def spiral_points():
    x, y = 24.0, 21.5
    pts = [(x, y)]
    for r, large, sweep, dx, dy in ARCS:
        seg = arc_points(x, y, r, large, sweep, dx, dy)
        pts += seg
        x, y = seg[-1]
    return pts


def draw_icon(size, *, maskable=False):
    s = 4  # supersampling
    big = size * s
    img = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    g = ImageDraw.Draw(img)
    raw = spiral_points()
    if maskable:
        # Spirala wyśrodkowana w bezpiecznej strefie (środkowe 60%).
        g.rectangle([0, 0, big, big], fill=BORDO)
        xs, ys = [p[0] for p in raw], [p[1] for p in raw]
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        span = max(max(xs) - min(xs), max(ys) - min(ys)) + 2.6
        scale = big * 0.5 / span
        pts = [(big / 2 + (px - cx) * scale, big / 2 + (py - cy) * scale) for px, py in raw]
    else:
        g.ellipse([big / 48, big / 48, big * 47 / 48, big * 47 / 48], fill=BORDO)
        scale = big / 48
        pts = [(px * scale, py * scale) for px, py in raw]
    radius = 2.6 * scale / 2
    # Pędzel: gęsto stawiane koła dają gładką kreskę z zaokrąglonymi końcami.
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / (radius / 4)))
        for i in range(n + 1):
            x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
            g.ellipse([x - radius, y - radius, x + radius, y + radius], fill=IVORY)
    return img.resize((size, size), Image.LANCZOS)


def write_svgs():
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">'
           f'<circle cx="24" cy="24" r="23" fill="{BORDO}"/>'
           f'<path d="{SPIRAL}" fill="none" stroke="{IVORY}" stroke-width="2.6" stroke-linecap="round"/></svg>\n')
    (DOCS / 'logo.svg').write_text(svg, encoding='utf-8')
    (DOCS / 'favicon.svg').write_text(svg, encoding='utf-8')


def main(src_dir):
    src = Path(src_dir)
    ttf = {p.name: p for p in src.glob('*.ttf')}
    roman = next(p for n, p in ttf.items() if n.startswith('fraunces_Fraunces%5B'))
    italic = next(p for n, p in ttf.items() if 'Italic' in n)
    inter = next(p for n, p in ttf.items() if n.startswith('inter_'))
    pins = {'SOFT': 0, 'WONK': 0, 'opsz': 72, 'wght': (400, 600)}
    subset_font(roman, DOCS / 'fraunces.woff2', pins)
    subset_font(italic, DOCS / 'fraunces-italic.woff2', pins)
    subset_font(inter, DOCS / 'inter.woff2', {'opsz': 14, 'wght': (400, 600)})
    shutil.copy(src / 'fraunces_OFL.txt', DOCS / 'ofl-fraunces.txt')
    shutil.copy(src / 'inter_OFL.txt', DOCS / 'ofl-inter.txt')
    write_svgs()
    draw_icon(192).save(DOCS / '192.png')
    draw_icon(512).save(DOCS / '512.png')
    draw_icon(512, maskable=True).save(DOCS / 'maskable-512.png')


if __name__ == '__main__':
    main(sys.argv[1])
