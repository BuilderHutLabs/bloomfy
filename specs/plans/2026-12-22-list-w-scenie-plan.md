# List w scenie — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Cel:** list staje się przedmiotem w scenie 3D, czyli kopertą, bilecikiem albo kartką na stole. Otwiera się w krótkiej ceremonii, a nadawca wybiera, czy list jest, gdzie leży i jak się otwiera.

**Architektura:**
- Logika formatu `v7` i geometria rozmieszczenia trafiają do czystego, testowalnego modułu `docs/letterplace.js`.
- Obiekty 3D buduje `docs/letter3d.js`:
  - koperta i bilecik są przypięte do grupy bukietu;
  - kartka na stole jest w przebiegu tła stołu.
- `bouquet.js` wystawia kilka funkcji sterujących.
- `gift.js` prowadzi ceremonię: obiekt 3D podjeżdża, potem istniejąca animacja koperty w DOM, potem okno czytania.
- Kreator dostaje nowe ustawienia w kroku „List”.

**Technologie:** HTML/CSS, moduły ES, Three.js 0.188 (`docs/three.js`), `node --test`, `python tools/check.py`.

**Spec:** `specs/2026-12-22-list-w-scenie-design.md`, makiety H1–H8 na płótnie https://claude.ai/artifact/8caQ7943hQvcDJtG7Shq5J (strona „Runda 4: list w scenie”).

## Ograniczenia globalne

- Start dopiero po zatwierdzeniu bieżących zmian Codexa na `atelier-wieczor`, czyli po pustym `git status`. Pracujemy na nowej gałęzi `list-w-scenie` od tego commita.
- Bez builda, npm, CDN i zewnętrznych fontów. Każdy nowy plik w `docs/` trafia do listy w `docs/sw.js`, a `cacheName` jest podbijany przy każdej zmianie w `docs/`.
- Format linku:
  - nowy prefiks: `v7.<S><C><W><R><M><O><AA>.` + standardowy prezent v2/v3/v4;
  - zakresy: S 0–1, C 0–5, W 0–3, R 0–4, M 0–3, O 0–1, AA `00`–`35`;
  - parsowanie v1–v6 zostaje bez zmian.
- Domyślny list: M=1 (przy bukiecie), O=0 (z pieczęcią), AA=00. Kreator generuje v7 tylko dla ustawień innych niż domyślne.
- Na stole (M=3) jest dozwolone tylko przy S=1. Odbiorca zamienia M=3 przy S=0 na M=1.
- Napis na kopercie: powitanie bez końcowego przecinka i spacji, najwyżej 22 znaki. Dłuższe ucinamy do 21 znaków i dodajemy „…”.
- Bez listu: podpis „Od {podpis}, z miłością”, a przy pustym podpisie „Dla Ciebie”. PDF i PNG są bez stron listu.
- Czasy ceremonii: podjazd 0,8 s, otwarcie koperty to istniejące `.opening` (1,48 s), razem ok. 2,5 s. Przy ograniczonym ruchu: od razu czytanie, bez animacji.
- Teksty w UI po polsku, komponenty z `bloomfy.css`.

## Na co patrzeć przy przeglądzie

1. **Stare linki** v1–v6 z `specs/fixtures/links.json` otwierają się z kopertą przy bukiecie i z działającym czytaniem.
2. **Klawiatura i czytnik:** przycisk „Otwórz list” (podpowiedź na dole sceny) otwiera list przez Enter i Spację. Fokus wraca po „Odłóż list”.
3. **Obracanie bukietu przy otwartym lub otwieranym liście** nie psuje animacji. Ruch kamery jest zablokowany na czas ceremonii.
4. **Brak WebGL:** koperta w DOM nad obrazkiem i otwieranie jak dziś.
5. **Bez listu i pusta wiadomość:** brak koperty, podpis pod sceną, PDF bez stron listu, brak błędów w konsoli.

---

### Zadanie 1: Format `v7` i geometria rozmieszczenia

**Pliki:**
- Utwórz: `docs/letterplace.js`
- Utwórz test: `tools/letterplace.test.mjs`

**Interfejsy:**
- Wystawia:
  - `DEFAULT_LETTER = {mode:1, open:0, angle:0}`;
  - `parseV7(hash: string) -> null | {evening, color, wrap, ribbon, letter:{mode,open,angle}, rest: string}`. Zwraca null, gdy hash nie zaczyna się od `#v7.`, a rzuca `Error` przy złym prefiksie. `rest` to `'#v2.…'`, `'#v3.…'` albo `'#v4.…'`.
  - `v7Prefix({evening,color,wrap,ribbon}, letter) -> string`, np. `'v7.10302105.'`.
  - `isDefaultLetter(letter) -> boolean`.
  - `normalizeLetter(letter, evening) -> letter`.
  - `envelopeLabel(greeting: string) -> string`.
  - `aroundBouquet(angle, radius, y) -> [x, y, z]`, gdzie kąt to `angle*10°` od osi +Z w stronę +X.

- [ ] **Krok 1: napisz testy, które na razie nie przechodzą.** Testy w `tools/letterplace.test.mjs` (`node:test`, `assert/strict`):
  - `parseV7` zwraca dla `'#v7.10302105.v2.AAA'` obiekt `{evening:1,color:0,wrap:3,ribbon:0,letter:{mode:2,open:1,angle:5},rest:'#v2.AAA'}`. Cyfry to kolejno S C W R M O i dwucyfrowe AA.
  - `parseV7('#v6.1030.v2.AAA') === null`.
  - Rzucają błąd: `'#v7.16302100.v2.A'` (kolor 6), `'#v7.10302136.v2.A'` (kąt 36), `'#v7.10302100.v5.A'` (zła reszta), `'#v7.1030210.v2.A'` (za mało cyfr).
  - Złożenie w obie strony: `parseV7('#'+v7Prefix(s,l)+'v2.X')` zwraca te same `s` i `l` dla `s={evening:1,color:5,wrap:2,ribbon:4}` i `l={mode:3,open:0,angle:35}`.
  - `isDefaultLetter(DEFAULT_LETTER) === true`, a `isDefaultLetter({mode:0,open:0,angle:0}) === false`.
  - `normalizeLetter({mode:3,open:1,angle:4},0)` daje `{mode:1,open:1,angle:4}`. Przy `evening=1` wynik się nie zmienia.
  - `envelopeLabel('Kochana Aniu,') === 'Kochana Aniu'`, `envelopeLabel('  Mamo ,  ') === 'Mamo'`, a `envelopeLabel('a'.repeat(30))` ma 22 znaki i kończy się na `'…'`.
  - `aroundBouquet(0,2,1)` daje `[0,1,2]`, a `aroundBouquet(9,2,1)` daje `[2,1,0]` z dokładnością 1e-9.
- [ ] **Krok 2: uruchom testy.** `node --test tools/letterplace.test.mjs`. Oczekiwane: FAIL z powodu braku modułu.
- [ ] **Krok 3: zaimplementuj `docs/letterplace.js`.** Zwykły moduł ES bez zależności. Regex prefiksu: `/^#v7\.([01])([0-5])([0-3])([0-4])([0-3])([01])([0-2]\d|3[0-5])\.(?=v[234]\.)/`.
- [ ] **Krok 4: uruchom testy ponownie.** Oczekiwane: PASS dla wszystkich.
- [ ] **Krok 5: zacommituj.** `git add docs/letterplace.js tools/letterplace.test.mjs`, potem `git commit -m "Add v7 letter prefix and placement helpers"`.

### Zadanie 2: Obiekty listu w scenie 3D

**Pliki:**
- Utwórz: `docs/letter3d.js`
- Zmień: `docs/bouquet.js` (nowe eksporty obok `update`, zaczepienie przy budowie kokardy w `weave()` i stołu w `makeTable()`)

**Interfejsy:**
- Korzysta z: `aroundBouquet`, `envelopeLabel` (zadanie 1).
- `letter3d.js` wystawia `createLetterObjects(T, {label, initials}) -> {envelope: Group, tag: Group, folded: Group, setLabel(label, initials)}`:
  - etykieta i pieczęć są rysowane na `CanvasTexture` (pismo Caveat, pieczęć jak `paintSeal` z `extras.js`);
  - każdy obiekt ma `userData.letter = true`.
- `bouquet.js` wystawia:
  - `setLetter(letter, label, initials)`: pokazuje lub ukrywa właściwy obiekt i ustawia go według trybu i kąta.
    - M=1: koperta przy podstawie, `aroundBouquet(angle, R*0.55, yPodstawy)`, pochylona w stronę łodyg.
    - M=2: bilecik zawieszony pod węzłem kokardy, obrót wokół osi bukietu o `angle*10°`.
    - M=3: kartka w scenie stołu `room`, przesunięta wzdłuż stołu o `angle`.
    - M=0: nic.
  - `letterAt(clientX, clientY) -> boolean`: raycasting kamerą bukietu dla M=1 i M=2. Dla M=3 sprawdzenie prostokąta rzutowanego kamerą `lens` stołu, który render tła zwraca obok `tip`.
  - `liftLetter() -> Promise<DOMRect>`:
    - blokuje `controls`;
    - przesuwa obiekt w 0,8 s przed kamerę (easing jak w `reveal`);
    - dodaje klasę `.dimmed` na `#stage`;
    - rozwiązuje się prostokątem ekranu obiektu.
  - `restLetter() -> Promise<void>`: odwraca ruch, zdejmuje `.dimmed` i odblokowuje `controls`.
  - Obiekty listu są w `bouquet`, więc trafiają do `portrait()`, `filmCamera()` i GLB.

- [ ] **Krok 1: zaimplementuj `letter3d.js` i eksporty w `bouquet.js`.** Bez testu jednostkowego, bo to grafika. Geometrię sprawdzają `aroundBouquet` (zadanie 1) i przeglądarka.
- [ ] **Krok 2: dodaj tymczasowe sterowanie z konsoli.** W konsoli kreatora `(await import('./bouquet.js')).setLetter({mode:M,open:0,angle:A},'Kochana Aniu','')` dla M=1,2,3 i A=0,9,18 przy 3, 7 i 12 różach, w obu sceneriach.
  - Oczekiwane: koperta stoi przy łodygach, bilecik wisi pod kokardą, kartka leży na stole przy świecy.
  - Obiekt obraca się razem z bukietem (M=1 i M=2), a przy M=3 stoi w miejscu.
  - Zrzut ekranu każdego trybu.
- [ ] **Krok 3: sprawdź wykrywanie dotknięcia.** `letterAt` zwraca `true` na środku obiektu i `false` na różach. Sprawdź w konsoli z koordynatami ze zrzutu.
- [ ] **Krok 4: sprawdź eksporty.** `portrait()` i GLB zawierają kopertę, a `python tools/check.py` daje OK (dopisz `letter3d.js` i `letterplace.js` do `sw.js`, podbij `cacheName`).
- [ ] **Krok 5: zacommituj.** `git commit -m "Place the letter as an envelope, tag or folded note in the 3D scene"`.

### Zadanie 3: Ceremonia otwarcia u odbiorcy

**Pliki:**
- Zmień: `docs/gift.js` (`loadGift`, `openLetter`, `displayLetter`, `dialog.onclose`, `present`)
- Zmień: `docs/dlaciebie.html`
- Zmień: `docs/bloomfy.css`

**Interfejsy:**
- Korzysta z: `parseV7`, `normalizeLetter`, `envelopeLabel` (zadanie 1), `setLetter`, `letterAt`, `liftLetter`, `restLetter` (zadanie 2).
- Stan w `gift.js`: `let letter = {...DEFAULT_LETTER}`.

- [ ] **Krok 1: dodaj odczyt `v7` w `loadGift`.** Przed obsługą v6:
  - `const v7 = parseV7(hash)`;
  - jeśli jest, ustaw `evening`, `color`, `wrap`, `ribbon` i `letter = normalizeLetter(v7.letter, evening)`, a potem `hash = v7.rest`;
  - złe v7 trafia do istniejącego `catch`, czyli komunikatu o niepełnym linku.
  - Regex przekierowania w `index.html` zmień na `/^#v[1-7]\./`.
- [ ] **Krok 2: przebuduj `dlaciebie.html`.**
  - `[data-open]` staje się dyskretną pigułką na dole sceny: „Dotknij pieczęci, aby przeczytać list”, a przy O=1 „Dotknij listu, aby go przeczytać”. Element pozostaje `<button>`.
  - Nowy `<p id="signoff" hidden>` na podpis w trybie bez listu.
  - W `#reading` przycisk zamknięcia ma etykietę „Odłóż list”, a `#garden` znika z układu czytania.
- [ ] **Krok 3: dodaj obsługę dotknięcia sceny.** `pointerup` na `#stage` bez przeciągnięcia (przesunięcie < 6 px) i `letterAt(x,y)` wywołuje `openLetter()`.
- [ ] **Krok 4: przebuduj `openLetter`.**
  - Przy O=0: `await liftLetter()`, potem `#envelope.opening` w miejscu obiektu, a po 1,48 s `displayLetter()`.
  - Przy O=1: `await liftLetter()` i od razu `displayLetter()`.
  - Przy ograniczonym ruchu: od razu `displayLetter()`.
  - Przy M=0: `[data-open]` jest ukryty, `#signoff` widoczny, a obiekt 3D nie istnieje.
- [ ] **Krok 5: zmień układ czytania (CSS).**
  - Tło dialogu przezroczyste, scena pod spodem przygaszona przez `.dimmed` (`filter: brightness(.6)`).
  - Telefon: list od 30% wysokości w dół, bukiet widoczny nad nim.
  - Komputer (`min-width:821px`): list po prawej, szerokość `min(500px, 40vw)`.
  - Płatki z `enterLetter` zostają.
- [ ] **Krok 6: dodaj powrót listu.** `dialog.onclose` wywołuje `restLetter()`, a fokus wraca na `[data-open]`.
- [ ] **Krok 7: sprawdź w przeglądarce.** Telefon 375×812 i komputer 1280×800 dla linku v7 z M=1,2,3 oraz O=0,1, plus fixture v2 i v6.
  - Oczekiwane: bukiet widoczny przed otwarciem, ceremonia ok. 2,5 s, list czytelny, bukiet widoczny podczas czytania, „Odłóż list” odkłada list na miejsce.
  - Klawiatura: Tab do „Otwórz list”, Enter otwiera, Esc zamyka.
  - Ograniczony ruch: od razu czytanie.
  - Zrzuty ekranu każdego stanu.
- [ ] **Krok 8: zacommituj.** `git commit -m "Open the letter from the scene with a short sealed-envelope ceremony"`.

### Zadanie 4: Ustawienia listu w kreatorze

**Pliki:**
- Zmień: `docs/index.html` (zakładki `#tabText` i `#tabLook`)
- Zmień: `docs/gift.js` (`giftURL`, `update`, nowe `bindLetterOptions`, `bindOccasions` zostawia ustawienia listu)
- Zmień: `docs/bloomfy.css`, `tools/check.py` (nowe wymagane id)

**Interfejsy:**
- Korzysta z: `v7Prefix`, `isDefaultLetter`, `normalizeLetter` (zadanie 1), `setLetter` (zadanie 2).
- Nowe id: `#withLetter` (przełącznik `role="switch"`), `#places` (kafelki `.tile`: Przy bukiecie, Na wstążce, Na stole), `#opening` (`.segmented`: Z pieczęcią / Od razu).

- [ ] **Krok 1: dodaj przełącznik „Dołącz list”.** Na górze `#tabText` z podpowiedzią „Bez listu bukiet będzie podpisany „Od {podpis}””. Wyłączony ukrywa pola „Powitanie” i „Wiadomość” oraz ustawia `letter.mode=0`. Włączony przywraca ostatnie miejsce.
- [ ] **Krok 2: dodaj grupy w `#tabLook`.** „Gdzie leży list” (`#places`) i „Jak się otwiera” (`#opening`). Kafelek „Na stole” jest `disabled` przy scenerii Atelier i ma podpowiedź „Dostępne przy świecy”.
- [ ] **Krok 3: dodaj przeciąganie na podglądzie.** Przy M=1,2,3 poziome przeciągnięcie zaczęte na obiekcie listu (`letterAt`) zmienia `letter.angle` o 1 na każde 12 px i nie obraca bukietu. Przy M=1,2 kąt zawija się w zakresie 0–35, przy M=3 jest przycinany do 0–35.
- [ ] **Krok 4: przekaż ustawienia do sceny.** `update()` wywołuje `scene.setLetter(normalizeLetter(letter,evening), envelopeLabel(values()[0]), extras.initials)`. Jeśli `extras` nie wystawia inicjałów, dodaj getter `initials`.
- [ ] **Krok 5: rozszerz `giftURL`.** Gdy `!isDefaultLetter(letter)`, hash to `v7Prefix({evening,color,wrap,ribbon},letter)` + standardowy prezent (bez v5/v6). W przeciwnym razie link powstaje tak jak dziś. Przy M=0 wiadomość i powitanie idą puste.
- [ ] **Krok 6: sprawdź w przeglądarce.** Dla każdej kombinacji M i O link otwarty przez „Zobacz, co zobaczy odbiorca” pokazuje to samo miejsce i ten sam kąt. Ustawienia domyślne dają link v2–v6 identyczny jak przed zmianą (porównaj z linkiem z `main` dla tego samego zestawu).
- [ ] **Krok 7: zacommituj.** `python tools/check.py` OK, potem `git commit -m "Let the sender choose whether and where the letter lies and how it opens"`.

### Zadanie 5: Brak WebGL, eksporty bez listu, porządki

**Pliki:**
- Zmień: `docs/gift.js` (gałąź `catch` ładowania `bouquet.js`), `docs/gallery.js` i `docs/keepsake.js` (pomijanie stron listu przy M=0)
- Zmień: `docs/sw.js`, `tools/check.py`, `specs/fixtures/links.json` (dodaj `v7_tag`, `v7_none`, `v7_table`), `README.md`, `AGENTS.md`

- [ ] **Krok 1: dodaj kopertę dla braku WebGL.** Gdy import `bouquet.js` się nie uda, `#envelope` jest statyczną kopertą w prawym dolnym rogu `#stage` (przy M≠0), a dotknięcie wywołuje dotychczasowe otwarcie DOM. Sprawdzenie: w konsoli `HTMLCanvasElement.prototype.getContext=()=>null` przed załadowaniem i przeładowanie.
- [ ] **Krok 2: obsłuż eksporty bez listu.** Przy M=0 `pages()` w `bindGallery` i `downloadGift` nie odwiedzają stron listu. Sprawdzenie: PDF z linku `v7_none` ma tylko stronę bukietu.
- [ ] **Krok 3: dodaj fixtures i dokumentację.**
  - Fixtures `v7_*` wygeneruj kreatorem i wklej do `specs/fixtures/links.json`.
  - Opisz v7 w `README.md` i w sekcji formatu linku w `AGENTS.md`.
  - Podbij `cacheName`.
- [ ] **Krok 4: przejdź wszystko na końcu.**
  - `python tools/check.py` OK.
  - `node --test tools/letterplace.test.mjs tools/inkphoto.test.mjs` PASS.
  - W przeglądarce otwórz każdy fixture v1–v7 na telefonie i komputerze. Konsola bez nowych błędów (znany błąd ResizeObserver z `paper.js` może zostać).
- [ ] **Krok 5: zacommituj.** `git commit -m "Support the letter without WebGL and without a letter, document v7"`.
