# Bloomfy „Atelier” — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Przenieść kreator, widok odbiorcy i kartki 2D na nowy wygląd i układ „Atelier” z makiet, bez zmiany logiki 3D, PDF i formatu linków.

**Architecture:** Statyczna strona w `docs/` (GitHub Pages), bez etapu budowania. Jeden nowy arkusz `docs/bloomfy.css` zastępuje `gift.css` i `style.css`. HTML trzech stron jest przepisany według makiet. JS zmienia się tylko tam, gdzie kontrolki zmieniają typ (z `<select>` na przyciski) albo dochodzi akcja (Wyślij prezent). Ikony to inline SVG, a dla przycisków tworzonych w JS wspólny moduł `docs/icons.js`.

**Tech Stack:** HTML, CSS (custom properties), moduły ES, Three.js 0.188 (bez zmian), Service Worker. Narzędzia jednorazowe w `tools/` (Python 3: fonttools/brotli, cairosvg).

**Spec:** `specs/2026-12-21-redesign-atelier-design.md` · makiety: `specs/makiety/A-*.html`

## Global Constraints

- Brak zapytań sieciowych w czasie działania poza własnym hostem (żadnego Google Fonts z CDN).
- Stare linki `#v1.`, `#v2.`, `#v3.` otwierają się jak dziś. Skrypt przekierowania w `<head>` `index.html` zostaje dosłownie, jako pierwszy skrypt.
- Bez zmian logiki: `bouquet.js`, `keepsake.js`, render w `paper.js`, ruch w `ambience.js`, kodowanie w `extras.js` (`serialize`/`restore`). W `paper.js` i `ambience.js` wolno zmieniać tylko teksty i ikony przycisków.
- Kroje kartki listu (Caveat / klasyczne / proste) bez zmian.
- Kolory: `--bordo #7A1F35`, `--ink #2B1A1F`, `--ivory #F6F1E9`, `--paper #FFFCF7`, `--stage #EEE5D9`, `--muted #6B5B5F`, `--line #DCCFC0`, `--blush #E9C9C3`, `--sage #8A9A82`.
- Fonty: Fraunces (nagłówki, logotyp italic 500), Inter (UI), Caveat (tylko kartka).
- Cele dotyku ≥ 44 px, kontrast tekstu ≥ 4.5:1, zaznaczenie przez `aria-pressed`/`aria-selected`, `prefers-reduced-motion` wyłącza animacje.
- Ikony: inline SVG obrysowe, stroke 1.8–2, bez emoji i bez znaków ↺ ← → ⛶ ↓ ♥ ❦ w interfejsie.
- Widok odbiorcy bez linków do kreatora, z `noindex` i `no-referrer`.
- Tytuł udostępniania stały: „Kwiaty dla Ciebie”.
- Praca na gałęzi `redesign-atelier`. Do `main` dopiero po Task 9. Commity bez linii Co-Authored-By.
- Każdy commit zmieniający `docs/` uruchamia `python tools/check.py`, który musi przejść.

## Review Focus

1. **Linki sprzed redesignu** (v1, v2, v3 ze zdjęciem i podpisem) muszą otwierać się z poprawnym bukietem, papierem, pismem i dodatkami. Test: fixture'y z Task 1, sprawdzane w Task 7.
2. **Brak Web Share** (Firefox na komputerze) albo anulowanie udostępniania: przycisk „Wyślij prezent” kopiuje link. `AbortError` nie pokazuje komunikatu. Test w Task 5.
3. **Brak WebGL:** zastępczy obraz `rose{size}{color}.webp` mieści się w nowej scenie, `#reset` jest ukryty, kartka jest płaska. Test w Task 3 i Task 6.
4. **Wąskie i niskie ekrany** (320 × 568, telefon poziomo 844 × 390): pasek kroków, przełącznik 3/7/12 i belka w otwartym liście nie zawijają się ani nie wychodzą poza ekran. Test w Task 3 i Task 7.
5. **Długi list** (500 znaków, kilka stron) i maksymalna liczba dodatków: licznik pokazuje „500 / 500”, stronicowanie działa, link z dodatkami pokazuje notkę o długim linku. Test w Task 4 i Task 5.

---

## File Structure

| Plik | Odpowiedzialność |
|---|---|
| `tools/check.py` (nowy) | statyczne testy: pliki z `sw.js` istnieją, wymagane id w HTML, brak zewnętrznych URL, brak starych arkuszy |
| `tools/make_assets.py` (nowy) | jednorazowo: przycięcie fontów do woff2, rasteryzacja logo do PNG |
| `specs/fixtures/links.json` (nowy) | linki v1, v2 i v3 wygenerowane wersją sprzed redesignu |
| `docs/bloomfy.css` (nowy) | całe style: tokeny, fonty, komponenty, kreator, koperta, otwarty list, odbiorca, kartki |
| `docs/icons.js` (nowy) | `icon(name)` → string SVG dla przycisków tworzonych w JS |
| `docs/logo.svg`, `docs/favicon.svg`, `docs/192.png`, `docs/512.png`, `docs/maskable-512.png` | identyfikacja |
| `docs/fraunces.woff2`, `docs/fraunces-italic.woff2`, `docs/inter.woff2`, `docs/ofl-fraunces.txt`, `docs/ofl-inter.txt` | fonty i licencje |
| `docs/index.html`, `docs/dlaciebie.html`, `docs/cards.html` | nowy markup |
| `docs/gift.js` | przyciski pisma i atramentu, pasek kroków, `shareGift()`, licznik, plakietka dodatków |
| `docs/extras.js` | suszki jako przyciski, `paintSeal()` |
| `docs/paper.js`, `docs/ambience.js` | tylko teksty i ikony przycisków |
| `docs/app.js` | etykieta „Życzenia”, fonty canvasu Fraunces po `document.fonts.ready` |
| `docs/app.webmanifest`, `docs/sw.js` | kolory, ikona maskable, lista cache, `bloomfy-v9` |
| `docs/gift.css`, `docs/style.css` | usunięte (Task 7 i Task 8) |

### Słownik klas CSS (Task 3 je tworzy, kolejne tylko używają)

`.brand` (logo i logotyp) · `.site-header` · `.stepper` z `li[aria-current=step]` i `li.done` · `.btn` + `.btn--primary` / `.btn--secondary` / `.btn--ghost` · `.link` · `.icon-btn` (okrągły, 44 px) · `.pill-btn` (biała pigułka na scenie) · `.segmented` (kontener) z `button[aria-pressed]` · `.swatches` z `.swatch` (`button[aria-pressed]` + `<span class="swatch__dot">`) · `.tiles` z `.tile` (`button[aria-pressed]`, miniatura + etykieta) · `.tabs` (`[role=tablist]`) z `[role=tab][aria-selected]` i `.tabs__badge` · `.field` (label + input/textarea) z `.field__count` · `.notice` (kłódka + tekst) · `.eyebrow` · `.stage` (scena bukietu) · `.panel` (kolumna kontrolek) · `.chip` (suszki).

---

### Task 1: Punkt odniesienia — testy statyczne i fixture'y linków

**Files:**
- Create: `tools/check.py`, `specs/fixtures/links.json`

**Interfaces:**
- Produces: `python tools/check.py` → kod 0, gdy wszystkie sprawdzenia przejdą, inaczej wypisuje `FAIL: <opis>` i kod 1. Funkcje: `sw_files() -> list[str]`, `check_sw_files()`, `check_ids(page: str, ids: list[str])`, `check_no_external_urls()`, `check_absent(page: str, needle: str)`. Słownik `REQUIRED_IDS = {page: [ids]}` rozszerzają kolejne taski.
- Produces: `specs/fixtures/links.json` = `{"v1": "<hash>", "v2_plain": "<hash>", "v2_styled": "<hash>", "v3_extras": "<hash>"}`.

- [ ] **Step 1: Napisz `tools/check.py`** z: parsowaniem listy `files` w `docs/sw.js` (regex na `'./…'` plus pętla `rose{3,7,12}{0,1,2}.webp`). `check_sw_files` sprawdza, że każdy plik istnieje. `check_no_external_urls` szuka `https?://` w `docs/*.html|*.css|*.js` z wyjątkiem `three.js`, `core.js`, `loader.js`, `orbit.js`, `exporter.js`, `geometry.js`, `skeleton.js` i komentarzy licencyjnych. `REQUIRED_IDS` na start zawiera id używane dziś przez skrypty: index → `desk stage petals skip reset hint envelope sizes colors papers to message from photo removePhoto photoInfo pad undo clear initials sprig save copy inspect url longLink reading garden sheetSlot memory autograph switchView finish install guide`, dlaciebie → `desk stage petals skip reset hint envelope gift full reading garden sheetSlot memory autograph switchView finish`, cards → `title body from colors save share install`.
- [ ] **Step 2: Uruchom na obecnym kodzie.** Run: `python tools/check.py`. Expected: `OK` (punkt odniesienia przechodzi). Jeśli nie, popraw skrypt, nie aplikację.
- [ ] **Step 3: Zbierz linki wersją sprzed zmian.** Uruchom serwer `bloomfy` (`.claude/launch.json` w katalogu nadrzędnym, port 8080). W przeglądarce na `http://localhost:8080/` podmień `window.open=u=>window.__u=u` i dla każdego wariantu przejdź kreator, a potem kliknij „Zobacz widok odbiorcy ↗”: (a) v2_plain: 3 róże, Pudrowy, papier Czysty, pola domyślne; (b) v2_styled: 12 róż, Kremowy, papier Ogród, pismo Klasyczne, atrament Zieleń, treść 500 znaków; (c) v3_extras: 7 róż, Rubin, papier Opalany, suszki Lawenda, inicjały „AO”, zdjęcie (dowolny JPG < 1 MB z dysku), dwie kreski podpisu. v1: zakoduj ręcznie `'#v1.'+btoa(unescape(encodeURIComponent(JSON.stringify([7,0,"Dla Ciebie","Stary link v1","Ola"]))))`. Zapisz same części `#…`.
- [ ] **Step 4: Sprawdź fixture'y na obecnej wersji.** Otwórz `http://localhost:8080/dlaciebie.html<hash>` dla każdego. Expected: bukiet się ładuje, list otwiera się bez komunikatu „Link do prezentu jest niepełny”.
- [ ] **Step 5: Commit.** `git add tools/check.py specs/fixtures/links.json && git commit -m "Add static checks and pre-redesign link fixtures"`

### Task 2: Identyfikacja — fonty, logo, ikony, manifest

**Files:**
- Create: `tools/make_assets.py`, `docs/logo.svg`, `docs/favicon.svg`, `docs/fraunces.woff2`, `docs/fraunces-italic.woff2`, `docs/inter.woff2`, `docs/ofl-fraunces.txt`, `docs/ofl-inter.txt`, `docs/maskable-512.png`
- Modify: `docs/192.png`, `docs/512.png`, `docs/app.webmanifest`, `docs/sw.js`, `tools/check.py`

**Interfaces:**
- Produces: rodziny CSS `Fraunces` (normal, italic, wagi 400–600) i `Inter` (400–600) dostępne z `docs/`. Plik `docs/logo.svg` (koło i spirala, viewBox `0 0 48 48`).

- [ ] **Step 1: Test.** Dodaj do `check.py`: `check_sw_files` obejmuje nowe pliki. Dodaj `check_manifest()`: `theme_color == background_color == "#F6F1E9"` oraz ikona `maskable-512.png` z `"purpose": "maskable"`. Run: `python tools/check.py`. Expected: FAIL (brak plików / zły kolor).
- [ ] **Step 2: Pobierz fonty.** **Przed pobraniem zapytaj użytkownika o zgodę**, podając pliki i źródło: `github.com/google/fonts` → `ofl/fraunces/Fraunces[SOFT,WONK,opsz,wght].ttf`, `Fraunces-Italic[SOFT,WONK,opsz,wght].ttf`, `OFL.txt`, `ofl/inter/Inter[opsz,wght].ttf`, `OFL.txt`. Pobierz do pustego katalogu tymczasowego poza repo.
- [ ] **Step 3: `tools/make_assets.py`.** Funkcja `subset(src, dst)`: `pyftsubset` z `--unicodes=U+0000-00FF,U+0100-017F,U+2013-2014,U+2018-201E,U+2022,U+2026,U+20AC --flavor=woff2 --layout-features=*`, dla Fraunces z instancją osi `SOFT=0,WONK=0` (fontTools `instancer`) i zachowaną osią `wght` (oraz `opsz`). Funkcja `icons()`: SVG logo z makiety `specs/makiety/A-Marka.html` (koło `#7A1F35` r=23, ścieżka spirali, stroke `#F6F1E9` 2.6, `stroke-linecap=round`) → `192.png`, `512.png` przez cairosvg. `maskable-512.png`: tło `#7A1F35` na całym kwadracie, spirala w środkowych 60%. `favicon.svg` = `logo.svg`.
- [ ] **Step 4: Uruchom skrypt i skopiuj licencje** jako `ofl-fraunces.txt` i `ofl-inter.txt`. Sprawdź rozmiar: `ls -l docs/*.woff2`. Expected: suma ≤ ~250 KB.
- [ ] **Step 5: Manifest i `sw.js`.** Kolory `#F6F1E9`, ikony 192, 512 i maskable. W `sw.js` dopisz nowe pliki do `files` (bez zmiany `cacheName`, to robi Task 9).
- [ ] **Step 6: Run** `python tools/check.py`. Expected: `OK`.
- [ ] **Step 7: Commit.** `git commit -m "Add Atelier brand assets, fonts and icons"`

### Task 3: Fundament `bloomfy.css` i kreator — nagłówek, pasek kroków, krok Bukiet

**Files:**
- Create: `docs/bloomfy.css`, `docs/icons.js`
- Modify: `docs/index.html` (nagłówek, pasek kroków, sekcja `#flowers`, `<link>` arkuszy), `docs/gift.js` (pasek kroków), `docs/sw.js`, `tools/check.py`

**Interfaces:**
- Produces: klasy ze Słownika (wyżej). Zmienne CSS z Global Constraints. `@font-face` dla Fraunces, Fraunces italic, Inter i Caveat (Caveat przenieść z `gift.css`).
- Produces: `docs/icons.js` → `export function icon(name: 'arrowLeft'|'arrowRight'|'rotate'|'replay'|'play'|'share'|'send'|'link'|'download'|'eye'|'lock'|'close'|'expand'|'collapse'|'menu'|'spiral'): string`. Zwraca `<svg … aria-hidden="true">`. Ścieżki jak w makietach, `spiral` = ścieżka logo.
- Produces: `index.html` ma `<ol class="stepper">` z trzema `li` zawierającymi `button[data-go=flowers|letter|preview]`. `gift.js` w `show(step)` ustawia `aria-current="step"` na bieżącym kroku i `class="done"` na wcześniejszych, a przyciski przyszłych kroków dostają `disabled`.
- Na tym etapie `index.html` ładuje `gift.css`, a po nim `bloomfy.css`, żeby nieprzeniesione części (koperta, list) dalej działały.

- [ ] **Step 1: Test.** `check.py`: `REQUIRED_IDS['index']` + `stepper`. `check_absent('index.html', '01 &nbsp; / &nbsp; 03')`. Do `sw.js` musi trafić `bloomfy.css` i `icons.js`. Run. Expected: FAIL.
- [ ] **Step 2: `bloomfy.css` — tokeny, `@font-face`, reset, typografia** (`h1` Fraunces 400, 32 px na telefonie / 52 px od 821 px, `letter-spacing:-1px`) i komponenty ze Słownika. Wymiary i kolory z `specs/makiety/A-Kreator.html` i `A-Desktop.html`: przycisk główny 56 px, promień 28 px; segmented z tłem `#EDE4D8`, promieniem 14 px, wybrany element na `--paper` z cieniem; swatch 44 px (52 px na komputerze) z pierścieniem `0 0 0 3px var(--ivory), 0 0 0 5px var(--bordo)`.
- [ ] **Step 3: Nagłówek i układ kreatora w `index.html`.** `.site-header` z `.brand` (inline SVG logo + „bloomfy”) oraz nawigacją: link „Bukiety 3D” (`aria-current=page`), link „Kartki” → `cards.html`, `button#install` „Zainstaluj”. Pod nagłówkiem `.stepper`. Wspólny dla wszystkich kroków kontener sceny (dziś `.studio`, poza sekcjami, bo `gift.js` ukrywa `section`) zachowuje klasę `.studio` (używa jej `gift.js`: `.showing`, `.waiting`), dostaje dodatkowo `.stage` i zachowuje w środku `#desk #stage #petals #skip #reset #hint #envelope` w tej samej kolejności i z tymi samymi id (`#reset` jako `.icon-btn` z inline SVG obrotu). Panel `.panel` z sekcjami. Okno `#guide` (instalacja) w nowym stylu, z przyciskiem zamknięcia `.icon-btn`. Sekcja `#flowers`: `h1` „Wybierz róże”, `.segmented#sizes` (3 róże / 7 róż / 12 róż), `.swatches#colors` (Rubin `#A3122F`, Pudrowy `#EBB3BC`, Kremowy `#F4E6CC`), `.btn--primary[data-go=letter]` „Dalej: napisz list” z ikoną strzałki, `.link#save` „Pobierz model 3D (.glb)”. Komputer (≥ 821 px): `.stage` elastyczna (`flex:999 1 560px`, wysokość `clamp(530px,78dvh,720px)`), `.panel` 360–440 px. Telefon: `.stage` 300 px. Usuń znaki ↺ i →.
- [ ] **Step 4: Pasek kroków w `gift.js`.** Rozszerz `show(step)` jak w Interfaces. Kliknięcie `.stepper [data-go]` działa przez istniejącą pętlę `[data-go]`.
- [ ] **Step 5: Run** `python tools/check.py`. Expected: `OK`.
- [ ] **Step 6: Sprawdzenie w przeglądarce.** 1440 × 900, 390 × 844 i 320 × 568: zmiana liczby i koloru róż przebudowuje bukiet. Pasek kroków nie zawija się przy 320 px. Brak błędów w konsoli. Bez WebGL (w konsoli przed załadowaniem: `HTMLCanvasElement.prototype.getContext=()=>null`, potem przeładuj): obraz zastępczy mieści się w `.stage`, `#reset` ukryty. Zrzut 390 × 844 porównaj z `specs/makiety/A-Kreator.html`.
- [ ] **Step 7: Commit.** `git commit -m "Add bloomfy.css foundation and restyle bouquet step"`

### Task 4: Krok List — zakładki Treść / Wygląd / Dodatki

**Files:**
- Modify: `docs/index.html` (sekcja `#letter`), `docs/gift.js:13-22`, `docs/extras.js:25,84`, `docs/bloomfy.css`, `tools/check.py`

**Interfaces:**
- Consumes: klasy ze Słownika, `icon()`.
- Produces: `#typeface` i `#ink` stają się kontenerami `.tiles` (pismo, 3 przyciski) i `.swatches` (atrament, 4 przyciski) w tej samej kolejności co dawne `<option>`. `gift.js` ustawia `settings[1]` i `settings[2]` = indeks klikniętego przycisku i odświeża `aria-pressed`. Wartości 0..n bez zmian.
- Produces: `#sprig` staje się kontenerem 3 `.chip` (Bez / Lawenda / Rumianek). W `extras.js` `sprig` = indeks klikniętego przycisku. Przy `restore()` zaznaczenie jest odświeżane.
- Produces: `extras.js` → `export function paintSeal(el: HTMLElement, initials: string): void`: przy pustych inicjałach wstawia `icon('spiral')`, inaczej tekst inicjałów. Zastępuje linię 25 (`$('.seal').textContent=initials||'♥'`) i jest używana dla `.seal` koperty oraz podglądu pieczęci w zakładce Dodatki (`#sealPreview`).
- Produces: `#messageCount` (`.field__count`) pokazuje `${len} / 500` przy każdym `input`. `#extrasBadge` (`.tabs__badge`) pokazuje liczbę użytych dodatków (zdjęcie, suszki ≠ 0, inicjały, podpis), a przy 0 jest ukryte. Wywołanie w tym samym miejscu co `changed()`.
- Zakładki: `[role=tablist]` z trzema `[role=tab]` (`aria-controls` → `#tabText`, `#tabLook`, `#tabExtras`). Panele mają `role=tabpanel` i `hidden`. Strzałki ←/→ przełączają zakładki.

- [ ] **Step 1: Test.** `REQUIRED_IDS['index']` + `tabText tabLook tabExtras messageCount extrasBadge sealPreview typeface ink sprig`. `check_absent('index.html','<select')` i `check_absent('index.html','<details')`. Run. Expected: FAIL.
- [ ] **Step 2: Markup `#letter`** według `specs/makiety/A-List.html`, `A-Wyglad.html` i `A-Dodatki.html`. Link wstecz „Bukiet” (`data-go=flowers`). Podgląd `#desk` zostaje w `.stage`: na telefonie wysokość 214 px i `position:sticky; top:0`, na komputerze kolumna lewa. Treść: `.field` dla `#to`, `#message` (z `#messageCount`) i `#from`. Wygląd: `#papers` jako `.tiles` (miniatury jak dziś, przeniesione do `bloomfy.css`), `#typeface` (próbka „Ania” w Caveat / Fraunces / Inter + etykieta), `#ink` (Grafit `#3B3B3D`, Bordo `#7A1F35`, Granat `#22355E`, Zieleń `#2F5A44`). Dodatki: kafelek zdjęcia (`label` z `#photo`, `#removePhoto` jako „Usuń”, `#photoInfo`), `#sprig`, `#initials` z `#sealPreview`, `#pad` z `#undo` „Cofnij” i `#clear` „Wyczyść”. Przycisk `.btn--primary[data-go=preview]` „Dalej: zaklej kopertę”.
- [ ] **Step 3: JS** według Interfaces (`gift.js`, `extras.js`, obsługa zakładek w `gift.js`).
- [ ] **Step 4: Run** `python tools/check.py`. Expected: `OK`.
- [ ] **Step 5: Sprawdzenie w przeglądarce.** Każdy papier, pismo i atrament zmienia podgląd. Suszki i inicjały zmieniają podgląd i plakietkę. Wklej 520 znaków: licznik pokazuje „500 / 500”, kartka dzieli się na strony. Zdjęcie: w trakcie przygotowania przycisk „Dalej” jest wyłączony. Klawiatura: Tab dochodzi do zakładek, strzałki je przełączają. Zrzuty 390 × 844 porównaj z trzema makietami.
- [ ] **Step 6: Commit.** `git commit -m "Restyle letter step with tabs and button-based controls"`

### Task 5: Krok Wyślij — „Wyślij prezent” i nowa hierarchia akcji

**Files:**
- Modify: `docs/index.html` (sekcja `#preview`), `docs/gift.js:563-576`, `docs/bloomfy.css`, `tools/check.py`

**Interfaces:**
- Consumes: `giftURL()` z `gift.js` (bez zmian).
- Produces: `gift.js` → `async function shareGift(): Promise<void>`, podpięta pod `#send`. Gdy `navigator.share` istnieje: `await navigator.share({title:'Kwiaty dla Ciebie', url: giftURL().href})`. Przy `AbortError` nic nie robi. Przy innym błędzie albo braku API wywołuje istniejącą obsługę `#copy` (wydziel ją do `copyLink()`).
- Produces: `#summary` z tekstem `${size} ${odmiana róż} · ${nazwa koloru}` (np. „7 róż · Rubin”), ustawianym w `show('preview')`.

- [ ] **Step 1: Test.** `REQUIRED_IDS['index']` + `send summary`. `check_absent('index.html','class="primary" data-open')` (otwieranie przestaje być główną akcją). Run. Expected: FAIL.
- [ ] **Step 2: Markup** według `specs/makiety/A-Wyslij.html`: link wstecz „Edytuj list” (`data-go=letter`), `.stage` z kopertą i `.pill-btn[data-replay]` „Odtwórz animację”, `h1` „Prezent gotowy”, `#summary`, `.btn--primary#send` „Wyślij prezent”, rząd `.btn--secondary#copy` „Kopiuj link” + `.btn--secondary[data-pdf]` „Pobierz PDF”, `.link#inspect` „Zobacz, co zobaczy odbiorca”, `.link[data-open]` „Przeczytaj list”, `.notice` z tekstem: „List jest zapisany tylko w linku. Nie trzymamy go na serwerze, więc wyślij go tylko adresatowi.”, `#longLink` w tej samej notce, `[role=status]`, `#url`.
- [ ] **Step 3: JS** według Interfaces.
- [ ] **Step 4: Run** `python tools/check.py`. Expected: `OK`.
- [ ] **Step 5: Sprawdzenie w przeglądarce.** (a) Z Web Share (Chrome w trybie telefonu albo `navigator.share=async d=>window.__shared=d`): `__shared.title === 'Kwiaty dla Ciebie'`, a `url` zaczyna się od `/dlaciebie.html#v`. (b) Bez API (`delete navigator.share`): status „Link skopiowany…”. (c) `navigator.share=async()=>{throw new DOMException('x','AbortError')}`: brak komunikatu. (d) Link z dodatkami: widoczna notka `#longLink`. Kliknięcie koperty otwiera list.
- [ ] **Step 6: Commit.** `git commit -m "Make sending the gift the primary action"`

### Task 6: Koperta i otwarty list w nowym stylu, odłączenie `gift.css` od kreatora

**Files:**
- Modify: `docs/bloomfy.css` (sekcje: koperta, płatki, `#reading`, `.pagebar`, `#tilt`, `#sensorStatus`, `#garden`, `#kept`), `docs/index.html` (usunąć `<link href="gift.css">`; `#reading` z ikonami SVG; `#envelope .seal` z inline spiralą), `docs/paper.js:123-129`, `docs/ambience.js:9,65,82`, `tools/check.py`

**Interfaces:**
- Consumes: `icon()`.
- `paper.js:123`: przyciski `#prev` i `#next` zawierają `icon('arrowLeft')` / `icon('arrowRight')` (aria-label bez zmian). `paper.js:127`: `download.innerHTML=icon('download')+' PNG'`. `ambience.js`: teksty `#tilt` bez zmian, do przycisku dochodzi tylko klasa `pill-btn`. Żadnych innych zmian w tych plikach.

- [ ] **Step 1: Test.** `check_absent('index.html','gift.css')`. Dodaj `check_no_glyph_icons(page)`: w treści przycisków HTML nie ma znaków `↺←→⛶↓♥❦×`. Run. Expected: FAIL.
- [ ] **Step 2: Przenieś do `bloomfy.css` wszystkie reguły `gift.css` dla koperty, płatków, `#reading`, trybu kartki, trybu czytania, `#garden`, `.quiet`, `.returning`, pochylania i ich media queries.** Każdy selektor ma być zapisany raz. Animacje (`arrive`, `deliver`, `bloom`, `unfold`, `crease`, `ink`, `float-down`, `sway`, `recede`, `focus-in`) przenieś bez zmian w czasie i krzywych. Nowy wygląd według `specs/makiety/A-Czytanie.html`: belka `.extras` jako biała pigułka `--paper` z cieniem `0 6px 20px #2B0F1830`, `.close` jako `.icon-btn`, akcent przycisku PDF `--bordo`, kolory koperty `#E7C3B8 / #DDB3A7 / #F1D4CA`, pieczęć `--bordo` ze spiralą. Typografia list bez zmian.
- [ ] **Step 3: Zmiany w `paper.js` i `ambience.js`** według Interfaces.
- [ ] **Step 4: Run** `python tools/check.py`. Expected: `OK`.
- [ ] **Step 5: Sprawdzenie w przeglądarce** na 390 × 844, 844 × 390 i 1440 × 900: odtworzenie animacji, otwarcie koperty, pisanie listu, „Pokaż całość”, przełączenie trybu kartki i czytania, strony ←/→, „PNG”, „PDF”, zamknięcie z animacją powrotu i płatek na kopercie (`#kept`). Z `prefers-reduced-motion: reduce` (emulacja): list od razu w całości. Bez WebGL: kartka płaska. Brak błędów w konsoli.
- [ ] **Step 6: Commit.** `git commit -m "Restyle envelope and open letter, drop gift.css from creator"`

### Task 7: Widok odbiorcy (`dlaciebie.html`) i usunięcie `gift.css`

**Files:**
- Modify: `docs/dlaciebie.html`, `docs/bloomfy.css` (sekcja odbiorcy), `docs/sw.js` (usunąć `gift.css`), `tools/check.py`
- Delete: `docs/gift.css`

**Interfaces:**
- Consumes: wszystko z Task 3–6. `gift.js` bez zmian w tym tasku (`#gift`, `#full`, `data-open`, `data-replay`, `data-pdf` zostają).

- [ ] **Step 1: Test.** `check_absent('dlaciebie.html','gift.css')`, `check_absent('dlaciebie.html','cards.html')`, `check_absent('dlaciebie.html','href="./"')`. Plik `docs/gift.css` nie istnieje. Run. Expected: FAIL.
- [ ] **Step 2: Markup** według `specs/makiety/A-Odbiorca.html` (telefon) i `A-OdbiorcaPC.html` (≥ 821 px, dwie kolumny): `.eyebrow` „PRZESYŁKA DLA CIEBIE”, `h1` Fraunces italic „Ktoś o Tobie dziś pomyślał”, scena z bukietem i kopertą, `.btn--primary[data-open]` „Otwórz list”, `.btn--ghost[data-replay]` „Powtórz” i `.btn--ghost[data-pdf]` „Zachowaj jako PDF” (`white-space:nowrap`), `#full` jako `.pill-btn` z ikoną `expand` / `collapse` (zmień teksty w `gift.js:560`: „Pełny ekran” / „Zmniejsz” z ikoną). Orientacja pozioma (`max-height:520px`): dwie kolumny. Komunikat o niepełnym linku jako `.notice` na środku. Favicon: `favicon.svg`. `meta theme-color` `#F6F1E9`. Usuń `gift.css`.
- [ ] **Step 3: Run** `python tools/check.py`. Expected: `OK`.
- [ ] **Step 4: Sprawdzenie linków.** Dla każdego hasha z `specs/fixtures/links.json` otwórz `http://localhost:8080/dlaciebie.html<hash>` oraz `http://localhost:8080/<hash>` (przekierowanie z index). Expected: właściwa liczba i kolor róż. v2_styled ma papier Ogród, pismo Klasyczne i atrament Zieleń. v3_extras ma zdjęcie, lawendę, pieczęć „AO” i podpis. v1 otwiera się w trybie czytania. Link ucięty w połowie pokazuje komunikat o niepełnym linku. Pełny ekran działa. Układy 390 × 844, 844 × 390 i 1440 × 900 bez nachodzenia elementów.
- [ ] **Step 5: Commit.** `git commit -m "Redesign recipient view and remove gift.css"`

### Task 8: Kartki 2D (`cards.html`) i usunięcie `style.css`

**Files:**
- Modify: `docs/cards.html`, `docs/app.js`, `docs/bloomfy.css` (sekcja kartek), `docs/sw.js` (usunąć `style.css`), `tools/check.py`
- Delete: `docs/style.css`

**Interfaces:**
- `app.js`: `choices()` tworzy przyciski z klasą `.tile` dla rodzajów i `.swatch` dla palet. W `templates` klucz `'Kartka'` zmienia się na `'Życzenia'` (dotyczy tylko etykiety i tablicy `templates`, a `switch` w `render()` dostaje `case 'Życzenia'`). W `render()` kroje `Georgia, serif` → `Fraunces, Georgia, serif`. Pierwsze `render()` po `await document.fonts.ready` (zamiast natychmiast) i ponownie po `document.fonts.onloadingdone`.
- `#share` (Web Share plików) zostaje jak dziś. Dialog instalacji dostaje opis bez „⋮” i przycisk `.btn--primary` „Zamknij”.

- [ ] **Step 1: Test.** `check_absent('cards.html','style.css')`. Plik `docs/style.css` nie istnieje. `REQUIRED_IDS['cards']` bez zmian. Run. Expected: FAIL.
- [ ] **Step 2: Markup** według `specs/makiety/A-Kartki.html`: wspólny `.site-header` (aktywny link „Kartki”), lewa kolumna z `h1` „Kartka w minutę”, podtytułem „Do druku albo wysłania jako obraz PNG, 1200 × 1560 px.”, `nav[aria-label="Rodzaj projektu"]` jako `.tiles`, `#colors` jako `.swatches`, pola `.field` dla `#title`, `#body` i `#from`. Prawa kolumna: `.stage` z canvasem i rząd `.btn--primary#save` „Pobierz PNG” + `.btn--secondary#share` „Udostępnij”. `[role=status]` pod podglądem.
- [ ] **Step 3: JS** według Interfaces.
- [ ] **Step 4: Run** `python tools/check.py`. Expected: `OK`.
- [ ] **Step 5: Sprawdzenie w przeglądarce.** Wszystkie 4 rodzaje i 5 palet. Pobrany PNG ma 1200 × 1560 i krój Fraunces (sprawdź wizualnie po pierwszym załadowaniu z pustym cache). Za długi tekst pokazuje komunikat i wyłącza „Pobierz PNG”. Układ 390 × 844 i 1440 × 900.
- [ ] **Step 6: Commit.** `git commit -m "Redesign 2D cards and remove style.css"`

### Task 9: Cache, README i pełna weryfikacja

**Files:**
- Modify: `docs/sw.js` (`cacheName='bloomfy-v9'`), `README.md` (nowe pliki fontów i licencji, opis „Wyślij prezent”, `tools/`), `tools/check.py`

- [ ] **Step 1: Test.** `check.py`: `cacheName == 'bloomfy-v9'`, a lista `files` zawiera dokładnie istniejące pliki `docs/` potrzebne aplikacji (bez `gift.css` i `style.css`). Run. Expected: FAIL, a po zmianie `OK`.
- [ ] **Step 2: Zmiany w `sw.js` i `README.md`.**
- [ ] **Step 3: Pełna lista ze specyfikacji (sekcja 8), punkty 1–7**, w trybach 1440 × 900 i 390 × 844. Dodatkowo offline: po pierwszej wizycie zaznacz „Offline” w narzędziach i przeładuj index, dlaciebie z hashem v3 oraz cards. Sieć: `read_network_requests` pokazuje tylko `localhost:8080`.
- [ ] **Step 4: Commit.** `git commit -m "Bump cache to v9 and document the redesign"`
- [ ] **Step 5: Przegląd całej gałęzi** (superpowers:requesting-code-review), potem pytanie do użytkownika o scalenie do `main` i wypchnięcie (publikacja na GitHub Pages).
