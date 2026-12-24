"""Statyczne testy Bloomfy. Uruchom: python tools/check.py"""
import json
import re
import sys
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / 'docs'
VENDOR = {'three.js', 'core.js', 'loader.js', 'orbit.js', 'exporter.js', 'geometry.js', 'skeleton.js'}
failures = []


def fail(msg):
    failures.append(msg)


def read(name):
    return (DOCS / name).read_text(encoding='utf-8')


def sw_files():
    src = read('sw.js')
    block = re.search(r"const files=\[(.*?)\]", src, re.S).group(1)
    files = [f[2:] for f in re.findall(r"'(\./[^']*)'", block)]
    if 'rose' in src:
        files += [f'rose{s}{t}.webp' for s in (3, 7, 12) for t in range(6)]
    return [f for f in files if f]


def check_cache_complete():
    if "cacheName='bloomfy-v71'" not in read('sw.js'):
        fail("sw.js cacheName must be 'bloomfy-v71'")
    listed = set(sw_files())
    for path in DOCS.iterdir():
        if path.is_file() and path.suffix != '.txt' and path.name != 'sw.js' and path.name not in listed:
            fail(f'sw.js does not cache {path.name}')


def check_sw_files():
    for f in sw_files():
        if not (DOCS / f).is_file():
            fail(f'sw.js lists missing file: {f}')


def ids_in(page):
    return set(re.findall(r'\bid="([^"]+)"', read(page)))


def check_ids(page, ids):
    present = ids_in(page)
    for i in ids:
        if i not in present:
            fail(f'{page}: missing id="{i}"')


def check_absent(page, needle):
    if needle in read(page):
        fail(f'{page}: must not contain {needle!r}')


def check_contains(page, needle):
    if needle not in read(page):
        fail(f'{page}: must contain {needle!r}')


def check_absent_ci(page, needle):
    if needle.lower() in read(page).lower():
        fail(f'{page}: must not contain {needle!r} (any case)')


def check_tile(page, kind, href, image):
    m = re.search(rf'<a[^>]*data-kind="{kind}"[^>]*>(.*?)</a>\s*</li>', read(page), re.S)
    if not m:
        fail(f'{page}: missing data-kind="{kind}" link tile')
        return
    whole = m.group(0)
    for need in (f'href="{href}"', 'kind__go', image):
        if need not in whole:
            fail(f'{page}: {kind} tile must contain {need!r}')


START_TEXT = [
    "/^#v[1-8]\\./.test(h)?'dlaciebie.html':/^#v9\\./.test(h)?'lampiony.html':/^#v10\\./.test(h)?'galaktyka.html':''",
    'href="bukiet.html"', 'href="cards.html"', 'href="cards.html#zaproszenie"',
    'Co chcesz komuś', '<em>wysłać?</em>',
    'Wysyłasz linkiem, bez konta.',
    'Bukiet 3D', 'Róże, które obejrzy z każdej strony',
    'Kartka', 'Urodziny, podziękowanie, święta',
    'Zaproszenie', 'Ślub, urodziny, rocznica',
    'Lampiony', 'Lampion, który wróci z Twoim prezentem',
    'Galaktyka', 'Lot przez gwiazdy, który kończy się kwiatem',
]


def check_sw_fresh_install():
    # addAll goes through the HTTP cache (GitHub Pages: max-age=600), so a new
    # release could store the previous index.html. Fetch every file fresh.
    if "new Request(f,{cache:'reload'})" not in read('sw.js'):
        fail("sw.js must install files with new Request(f,{cache:'reload'})")


def check_start_columns():
    css = read('bloomfy.css')
    one = re.search(r'\.kinds\{[^}]*grid-template-columns:minmax\(0,1fr\)', css)
    two = re.search(r'\.kinds\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)', css)
    if not (one and two):
        fail('bloomfy.css: .kinds columns must use minmax(0,1fr) so long names wrap at 320px')


def check_start():
    check_sw_fresh_install()
    check_start_columns()
    for needle in START_TEXT:
        check_contains('index.html', needle)
    for needle in ('gift.js', 'bouquet.js', 'three.js'):
        check_absent('index.html', needle)
    check_absent_ci('index.html', 'wkrótce')
    check_tile('index.html', 'lanterns', 'bukiet.html?lampiony', 'lanterns.webp')
    check_tile('index.html', 'galaxy', 'galaktyka-kreator.html', 'galaxy-tile.webp')
    check_absent('index.html', 'Zawsze z listem')
    check_no_glyph_icons('index.html')


def check_no_glyph_icons(page):
    for m in re.finditer(r'<button[^>]*>(.*?)</button>', read(page), re.S):
        if any(g in m.group(1) for g in '↺←→⛶↓♥❦×↻↗↙'):
            fail(f'{page}: glyph icon in button: {m.group(1)[:40]!r}')


def check_no_external_urls():
    for path in DOCS.iterdir():
        if path.suffix not in ('.html', '.css', '.js') or path.name in VENDOR:
            continue
        text = path.read_text(encoding='utf-8')
        text = re.sub(r'xmlns="http://www\.w3\.org/2000/svg"', '', text)
        for m in re.finditer(r'https?://[^\s\'")]+', text):
            fail(f'{path.name}: external URL {m.group(0)}')


BRAND_FILES = ['bloomfy.css', 'icons.js', 'inkphoto.js', 'letter3d.js', 'lanternlink.js', 'letterplace.js', 'logo.svg', 'favicon.svg', 'fraunces.woff2', 'fraunces-italic.woff2', 'inter.woff2',
               'ofl-fraunces.txt', 'ofl-inter.txt', 'maskable-512.png']


def check_brand():
    listed = set(sw_files())
    for f in BRAND_FILES:
        if f.endswith('.txt'):
            if not (DOCS / f).is_file():
                fail(f'missing {f}')
        elif f not in listed:
            fail(f'sw.js does not cache {f}')
    m = json.loads(read('app.webmanifest'))
    if m.get('theme_color') != '#F6F1E9' or m.get('background_color') != '#F6F1E9':
        fail('manifest colors must be #F6F1E9')
    if not any(i.get('src') == 'maskable-512.png' and i.get('purpose') == 'maskable' for i in m.get('icons', [])):
        fail('manifest lacks maskable-512.png icon')


REQUIRED_IDS = {
    'index.html': 'install guide kinds'.split(),
    'bukiet.html': 'desk stage petals skip reset hint envelope sizes colors papers to message from photo '
                  'removePhoto photoInfo pad undo clear initials sprig save copy inspect url longLink reading '
                  'garden sheetSlot memory autograph switchView finish install guide stepper tabText tabLook tabExtras messageCount extrasBadge '
                  'sealPreview typeface ink send summary sigMode sigCrop sigScan sigPhoto sigApply sigRecrop sigInfo withLetter places opening placeHint lantern lanternWords'.split(),
    'dlaciebie.html': 'desk stage petals reset hint envelope gift full reading garden sheetSlot memory '
                      'autograph switchView finish signoff'.split(),
    'cards.html': 'title body from colors save share install'.split(),
    'lampiony.html': 'stage still posy words loading hint back replay open near reading garden sheetSlot memory autograph again desk switchView finish'.split(),
    'galaktyka.html': 'stage still hint star words again broken loading'.split(),
    'galaktyka-kreator.html': 'still stillWords styles words wordsCount wordsHint send copy inspect url'.split(),
}


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    check_sw_files()
    check_cache_complete()
    check_no_external_urls()
    check_brand()
    check_absent('bukiet.html', '01 &nbsp; / &nbsp; 03')
    check_absent('bukiet.html', '<select')
    check_absent('bukiet.html', '<details')
    check_absent('bukiet.html', 'class="primary" data-open')
    check_absent('bukiet.html', 'gift.css')
    check_no_glyph_icons('bukiet.html')
    check_contains('bukiet.html', "/^#v[1-8]\\./.test(h)?'dlaciebie.html':/^#v9\\./.test(h)?'lampiony.html':/^#v10\\./.test(h)?'galaktyka.html':''")
    check_contains('start.js', "import {giftPage} from './lanternlink.js'")
    check_contains('bukiet.html', 'href="bukiet.html" aria-current="page">Bukiety 3D')
    check_contains('cards.html', '<a href="bukiet.html">Bukiety 3D</a>')
    check_start()
    check_absent('dlaciebie.html', 'gift.css')
    check_absent('dlaciebie.html', 'aby przeczytać list')
    check_contains('dlaciebie.html', 'id="beckon" aria-hidden="true"')
    check_absent('bloomfy.css', '.gift .scene-hint{position:absolute;left:50%')
    check_contains('bloomfy.css', '@keyframes beckon')
    check_absent('dlaciebie.html', 'id="skip"')
    check_contains('dlaciebie.html', 'id="again" hidden')
    check_contains('dlaciebie.html', 'Obejrzyj jeszcze raz')
    check_contains('bloomfy.css', '#reading .again{')
    check_absent('dlaciebie.html', 'scene-hint__text')
    check_absent('bloomfy.css', '.scene-hint.told')
    check_absent('dlaciebie.html', 'cards.html')
    check_absent('dlaciebie.html', 'href="./"')
    check_no_glyph_icons('dlaciebie.html')
    check_absent('cards.html', 'style.css')
    check_no_glyph_icons('cards.html')
    check_no_glyph_icons('galaktyka.html')
    check_no_glyph_icons('galaktyka-kreator.html')
    check_absent('lampiony.html', 'data-light')
    check_absent('lampiony.html', 'data-gift')
    if (DOCS / 'style.css').exists():
        fail('docs/style.css must be deleted')
    if (DOCS / 'gift.css').exists():
        fail('docs/gift.css must be deleted')
    for page, ids in REQUIRED_IDS.items():
        check_ids(page, ids)
    if failures:
        for f in failures:
            print('FAIL:', f)
        sys.exit(1)
    print('OK')


if __name__ == '__main__':
    main()
