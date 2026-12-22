# Ekran startowy — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `index.html` staje się lekkim ekranem „Co chcesz komuś wysłać?” z czterema kafelkami, a kreator bukietu przenosi się do `bukiet.html`.

**Architecture:** Statyczne strony w `docs/` bez kroku budowania. Kreator to dotychczasowy `index.html` przeniesiony bez zmian działania. Nowy start ma własny mały moduł `start.js` (instalacja, Service Worker) i nie ładuje Three.js. Kartki dostają wybór wzoru z adresu (`cards.html#zaproszenie`).

**Tech Stack:** HTML, CSS (`bloomfy.css`), vanilla ES modules, Service Worker. Testy: `python tools/check.py`, `node --test tools/*.test.mjs`.

**Spec:** `specs/2026-12-22-ekran-startowy-design.md`

## Global Constraints

- Teksty dokładnie jak w projekcie: tytuł „Co chcesz komuś *wysłać?*” („wysłać?” kursywą, bordo), podtytuł „Zawsze z listem pisanym odręcznie. Wysyłasz linkiem, bez konta.”
- Kafelki i opisy: Bukiet 3D „Róże, które obejrzy z każdej strony”; Kartka „Urodziny, podziękowanie, święta”; Zaproszenie „Ślub, urodziny, rocznica”; Gwiazdy „Wasze zdjęcie ułożone z Drogi Mlecznej”.
- Nigdzie słowa „wkrótce” ani plakietek. Gwiazdy: bez strzałki, nie link, nie przycisk.
- Start nie ładuje `gift.js`, `bouquet.js` ani `three.js`.
- Każdy nowy plik w `docs/` dopisany do `sw.js`; cache podbity do `bloomfy-v45` (jedno wydanie dla całej gałęzi).
- Styl Atelier: zmienne i klasy z `bloomfy.css` (`--serif`, `.site-header`, `.brand`, `.btn`), kość słoniowa `#F6F1E9`, bordo `#7A1F35`.
- Bez zewnętrznych adresów URL.

## Review Focus

1. Link prezentu otwarty pod `./#v7…`, `index.html#v2…` albo `bukiet.html#v7…` musi trafić do `dlaciebie.html` z tym samym hashem — test w Zadaniu 1 i 2 (check.py: skrypt przekierowania w obu stronach).
2. Kafelek Gwiazdy nie może być fokusowalny ani klikalny i nie ma strzałki — test w Zadaniu 2 (check.py).
3. Zainstalowana aplikacja i stary Service Worker (v44) muszą pobrać nowy `index.html` — cache v45 w Zadaniu 1, sprawdzony przez check.py.
4. Wąski telefon (320 px) i komputer: brak poziomego przewijania, kafelki 1 kolumna / siatka 2×2 — sprawdzenie w przeglądarce w Zadaniu 2.
5. `cards.html` bez hasha ma działać jak dziś (pierwszy wzór „Bukiet”), z nieznanym hashem też — sprawdzenie w Zadaniu 3.

---

### Task 1: Kreator pod `bukiet.html`

**Files:**
- Rename: `docs/index.html` → `docs/bukiet.html` (`git mv`)
- Modify: `docs/bukiet.html` (nagłówek), `docs/cards.html` (nawigacja), `docs/sw.js`, `tools/check.py`, `AGENTS.md`, `README.md`

**Interfaces:**
- Produces: strona `bukiet.html` z tymi samymi id co dawny kreator; adres kreatora `bukiet.html` używany przez Zadanie 2.

- [ ] **Step 1: Zmień check.py (test najpierw)**
  - `REQUIRED_IDS`: klucz `'index.html'` → `'bukiet.html'` (te same id).
  - Wszystkie `check_absent('index.html', …)` i `check_no_glyph_icons('index.html')` → `bukiet.html`.
  - Nowe: `check_contains(page, needle)` (fail, gdy brak); `check_contains('bukiet.html', "/^#v[1-7]\\./.test(location.hash)")`, `check_contains('bukiet.html', 'href="bukiet.html" aria-current="page">Bukiety 3D')`, `check_contains('cards.html', '<a href="bukiet.html">Bukiety 3D</a>')`.
  - Cache: `bloomfy-v45`.
- [ ] **Step 2:** `python tools/check.py` → Expected: FAIL (brak `bukiet.html`, cache v44).
- [ ] **Step 3:** `git mv docs/index.html docs/bukiet.html`; w `bukiet.html` nawigacja „Bukiety 3D” → `href="bukiet.html" aria-current="page"`, logo zostaje `href="./"`; w `cards.html` „Bukiety 3D” → `bukiet.html`; `sw.js`: `'./bukiet.html'` zamiast `'./index.html'` (wpis `'./'` zostaje), `cacheName='bloomfy-v45'`. AGENTS.md / README: kreator to `bukiet.html`, cache v45.
- [ ] **Step 4:** `python tools/check.py` → Expected: `OK` (wpis `'./'` w `sw.js` nie jest sprawdzany jako plik; do Zadania 2 katalog nie ma `index.html`). `node --test tools/*.test.mjs` → wszystkie pass.
- [ ] **Step 5:** Commit: `Move the bouquet creator to bukiet.html`.

### Task 2: Ekran startowy

**Files:**
- Create: `docs/index.html`, `docs/start.js`, `docs/stars.webp` (kopia `C:\Users\Admin\AppData\Local\Temp\claude\s\284322575822\scratchpad\stars.webp`)
- Modify: `docs/bloomfy.css` (sekcja „Start”), `docs/sw.js` (`./start.js`, `./stars.webp`), `tools/check.py`

**Interfaces:**
- Consumes: `bukiet.html` (Zadanie 1), `cards.html#zaproszenie` (Zadanie 3 nadaje mu znaczenie; link działa i bez niego).
- Produces: `index.html` z `id="install"`, `id="guide"`, `id="kinds"`.

- [ ] **Step 1: check.py (test najpierw)**
  - `REQUIRED_IDS['index.html'] = 'install guide kinds'.split()`.
  - `check_contains('index.html', s)` dla: przekierowania `/^#v[1-7]\./`, `href="bukiet.html"`, `href="cards.html"`, `href="cards.html#zaproszenie"`, `Co chcesz komuś`, `Zawsze z listem pisanym odręcznie. Wysyłasz linkiem, bez konta.`, każdej nazwy i opisu kafelka z Global Constraints.
  - `check_absent('index.html', x)` dla `gift.js`, `bouquet.js`, `three.js`; oraz brak `wkrótce` (bez względu na wielkość liter: osobna funkcja `check_absent_ci`).
  - Gwiazdy: blok między `data-kind="stars"` a jego zamknięciem nie zawiera `<a `, `<button`, `tabindex` ani strzałki (`class="kind__go"`). Implementacja w check.py: regex na element z `data-kind="stars"`.
  - `check_no_glyph_icons('index.html')`.
- [ ] **Step 2:** `python tools/check.py` → Expected: FAIL (brak `index.html`).
- [ ] **Step 3: `docs/index.html`**
  - `<head>` jak w `bukiet.html` (meta, manifest, favicon, `bloomfy.css`, skrypt przekierowania pierwszy), `<title>Bloomfy — prezenty z listem</title>`, `<script type="module" src="start.js">`.
  - Nagłówek `.site-header`: `.brand` (to samo SVG i napis co w kreatorze, `href="./"`) i `<button id="install" class="btn btn--secondary btn--sm">Zainstaluj</button>`.
  - `<main class="start">`: `<h1>Co chcesz komuś <em>wysłać?</em></h1>`, `<p class="lead">…</p>`, `<ul id="kinds" class="kinds">` z czterema `<li>`:
    - trzy z `<a class="kind" data-kind="bouquet|card|invite" href="…">` zawierające `.kind__art`, `.kind__text` (`<b>` nazwa, `<span>` opis) i `<svg class="icon kind__go">` (chevron);
    - Gwiazdy: `<div class="kind kind--still" data-kind="stars">` z `.kind__art` (`<img src="stars.webp" alt="">` + sylwetka) i `.kind__text`, bez `kind__go`.
  - Obrazki: bukiet `<img src="rose120.webp" alt="" loading="eager">`; kartka i zaproszenie rysowane w HTML/CSS jak w makiecie G0 (kartka: biały prostokąt z małym `rose74.webp` i „Sto lat!” kursywą; zaproszenie: „Ola & Kuba”, linia złota, „12.06.2027”).
  - `<dialog id="guide">` — skopiowany z `bukiet.html`.
- [ ] **Step 4: `docs/start.js`** — `install.onclick` → `guide.showModal()`; rejestracja `./sw.js` z `.catch(console.warn)`. Nic więcej.
- [ ] **Step 5: CSS** w `bloomfy.css`, sekcja `/* Start */`: `.start` (max 720 px na telefonie, 1040 px na komputerze), `h1` Fraunces ~40 px / 56 px na komputerze, `em` bordo kursywa; `.kinds` lista bez punktów, 1 kolumna, od 768 px siatka 2×2; `.kind` karta (tło `#FFFCF7`, ramka `--line`, promień 22 px, obrazek 120×120 w zaokrąglonym polu `#EFE4D8`), `.kind:hover`/`:focus-visible` obrys bordo; `.kind--still` bez kursora wskazującego i bez efektu hover; Gwiazdy: pole obrazka granatowe, `stars.webp` jako tło.
- [ ] **Step 6:** `docs/sw.js`: dopisz `./start.js`, `./stars.webp`.
- [ ] **Step 7:** `python tools/check.py` → OK; `node --test tools/*.test.mjs` → pass (syntax test obejmuje `start.js`).
- [ ] **Step 8: Przeglądarka** (serwer `bloomfy-list`, port 8081; przed sprawdzeniem wyrejestruj SW i wyczyść cache): telefon 375×812 i 320×640 — brak poziomego przewijania, cztery kafelki w kolumnie; komputer — siatka 2×2; dotknięcie Bukietu → `bukiet.html` z działającym 3D; Kartki → `cards.html`; Gwiazdy → nic, Tab je pomija; „Zainstaluj” otwiera okno; `./#v7.10002009.v2.…` przekierowuje do `dlaciebie.html`; w zakładce Sieć brak `three.js`.
- [ ] **Step 9:** Commit: `Add the start screen: what do you want to send?`.

### Task 3: `cards.html#zaproszenie`

**Files:**
- Modify: `docs/app.js` (funkcja `choices` i jej wywołanie dla rodzaju projektu)
- Test: `tools/cards.test.mjs` (nowy)

**Interfaces:**
- Produces: `export function modeFromHash(hash: string, names: string[]): string` w nowym `docs/cardmode.js` — zwraca `'Zaproszenie'` dla `'#zaproszenie'` (bez względu na wielkość liter), w przeciwnym razie `names[0]`.

- [ ] **Step 1: Test** `tools/cards.test.mjs`:
  - `modeFromHash('#zaproszenie', ['Bukiet','Życzenia','List','Zaproszenie']) === 'Zaproszenie'`
  - `modeFromHash('#ZAPROSZENIE', names) === 'Zaproszenie'`
  - `modeFromHash('', names) === 'Bukiet'`
  - `modeFromHash('#cos', names) === 'Bukiet'`
- [ ] **Step 2:** `node --test tools/cards.test.mjs` → FAIL (brak modułu).
- [ ] **Step 3:** `docs/cardmode.js` z `modeFromHash`; `app.js`: `choices(parent, options, select, initial)` klika przycisk o nazwie `initial` zamiast `firstChild`; wywołanie dla rodzaju projektu przekazuje `modeFromHash(location.hash, Object.keys(templates))`; reakcja na `hashchange` niepotrzebna. `sw.js`: `./cardmode.js`. `app.js` jest dziś zwykłym skryptem (`defer`), więc w `cards.html` zmień go na `<script type="module" src="app.js">` i dodaj w nim `import {modeFromHash} from './cardmode.js'`. Kolejność z `flowers.js` (`defer`) zostaje zachowana; `cards.html` nie ma atrybutów `on…=` odwołujących się do funkcji z `app.js`.
- [ ] **Step 4:** `node --test tools/*.test.mjs` → pass; `python tools/check.py` → OK.
- [ ] **Step 5: Przeglądarka:** `cards.html#zaproszenie` → podświetlony „Zaproszenie”, pola z tekstem ślubnym; `cards.html` → „Bukiet” jak dziś; z ekranu startowego kafelek Zaproszenie otwiera ten wzór.
- [ ] **Step 6:** Commit: `Open the invitation template from cards.html#zaproszenie`.
