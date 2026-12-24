# Lampiony — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kafelek „Lampiony” prowadzi do kreatora, który wysyła link `v9`. Link otwiera
animację lampionów, a ich lampion przynosi list, bukiet nadawcy, oba albo napis.

**Architecture:**
- Budowa bukietu wychodzi z `bouquet.js` do wspólnego modułu `bouquetbuild.js`. Korzysta
  z niego strona bukietu (bez zmian w wyglądzie) i scena Lampionów.
- Szkic (`Desktop/dev/lampiony-szkic/index.html`, jeden plik) zostaje przeniesiony do
  `docs/` jako `lampiony.html` z płaskimi modułami `lamp-*.js`. Płaskimi dlatego, że
  `syntax.test.mjs` sprawdza tylko pliki leżące bezpośrednio w `docs/`.
- Kreator to tryb `bukiet.html?lampiony` w `gift.js`.

**Tech Stack:**
- Statyczny PWA: HTML, CSS, moduły ES.
- Three.js 0.188 (`docs/three.js`, `core.js`, `loader.js`).
- Testy: `node --test`, `python tools/check.py`.
- Blender 5.3 tylko do skryptów w `tools/lampiony/`.

**Spec:** `specs/2026-12-24-lampiony-design.md`

## Global Constraints

- **Bez builda i zasobów z zewnątrz:** bez npm, CDN-ów i zewnętrznych fontów. Wszystko
  leży w `docs/`.
- **Każda zmiana w `docs/`:**
  - podbić `cacheName` w `docs/sw.js` (start: `bloomfy-v59`; jedno podbicie na
    zadanie, które zmienia `docs/`);
  - dopisać każdy nowy plik do listy SW;
  - uruchomić `python tools/check.py` i `node --test tools/*.test.mjs`.
- **Format linku:** nowa wersja to `v9`. Parsowania v1–v8 się nie zmienia, a
  `specs/fixtures/links.json` dalej się otwiera.
- **Teksty w UI** są po polsku. Wygląd kreatora z klas `bloomfy.css` (Atelier).
- **Strona bukietu** (`bukiet.html`, `dlaciebie.html`) wygląda i działa jak przed
  zmianą.
- **Okna czasu:** przywołanie podwójnym stuknięciem od 15 s, samodzielny powrót
  lampionu w 45 s. Oba liczone od startu animacji, czyli od wczytania wszystkiego.
- **Kolor światła lampionów** jest stały: złoto `[1,.36,.07]`.
- **Commity** bez linii `Co-Authored-By`. Push na `main` tylko na prośbę użytkownika.
  Przed scaleniem `git fetch` i scalenie `origin/main`.

## Review Focus

1. **Bukiet się nie wczyta** (błąd sieci przy `heads.glb`) → ekran „Zapalam lampiony…”
   nie wisi w nieskończoność. Po 20 s animacja rusza z opcją zastępczą: list albo
   napis, jeśli są w linku, a w ostateczności sam lampion. Test w zadaniu 6.
2. **Napis z emoji, długim słowem albo samymi spacjami** → `fitWords` dzieli go
   najwyżej na 2 linie i zmniejsza czcionkę. Pusty napis kreator blokuje. Test
   w zadaniu 2.
3. **Stary link wklejony na start albo na `bukiet.html`** nadal trafia do
   `dlaciebie.html`, a `#v9.` trafia do `lampiony.html`. Test w zadaniu 2
   (`giftPage`).
4. **Stuknięcia w złym momencie:**
   - podwójne stuknięcie w trakcie zbliżenia bukietu nie przywołuje niczego;
   - dotknięcie bukietu, zanim lampion doleci, nie otwiera zbliżenia.
   Test w zadaniu 7.
5. **Kreator w trybie Lampionów odświeżony na kroku „List” przy opcji „Bukiet”** →
   ląduje na kroku, który dla tej opcji istnieje. Test w zadaniu 8 (`lanternSteps`).

---

### Task 1: Wspólny moduł budowy bukietu

**Files:**
- Create: `docs/bouquetbuild.js`
- Modify: `docs/bouquet.js:98-290` (materiały, `mesh`, `surface`, `roseStem`, `polar`,
  `weave`, `wrapping`, `batch`, `arrange`, `recolor`, przygotowanie `heads.glb`)
- Modify: `docs/sw.js` (lista plików, cache `bloomfy-v60`)
- Test: `tools/syntax.test.mjs` (obejmie nowy plik automatycznie)

**Interfaces:**
- Produces:
  `createBouquetBuilder({T, heads, anisotropy, translucent}) -> {group, arrange(count), recolor({tone, wrap, ribbon}), materials, dispose()}`.
  - `heads` to scena z `heads.glb`, wczytana przez wywołującego.
  - `translucent(mat, rose, gyps)` to funkcja wywołującego, bo zależy od świateł jego
    sceny. `bouquet.js` przekazuje swoją obecną.
  - `group` to `THREE.Group` z bukietem, w tych samych jednostkach i orientacji co
    dziś (róże do góry, węzeł wstążki w `(0,-4.37,1.2)`).
  - `arrange(count)` przyjmuje 3, 7 albo 12 i robi to samo co dzisiejsze `arrange()`.
  - `recolor` robi to samo co dzisiejsze `recolor(wrap, ribbon)` przy `tone`.

- [ ] **Step 1: Zrzuty wzorcowe przed zmianą.** Uruchom podgląd `bloomfy-list`
  (port 8081). Zapisz zrzuty sceny w `specs/fixtures/bouquet-before/`:
  - `bukiet.html`: 7 róż Rubin domyślnie, 3 róże Puder, 12 róż Bez;
  - każdy papier 0–3 i każda wstążka 0–4 przy 7 różach;
  - `dlaciebie.html` dla linku z `specs/fixtures/links.json`.
  Zrzuty rób z ukrytym tłem stołu i tym samym rozmiarem okna 1009×768.
- [ ] **Step 2: Wydziel kod do `createBouquetBuilder` w `docs/bouquetbuild.js`.**
  Przenieś go bez zmiany logiki. `bouquet.js` tworzy builder, dodaje `group` do swojej
  sceny pod nazwą `bouquet` i woła `arrange`/`recolor` tam, gdzie dziś. `model()`,
  `portrait()` i `castShadow` dalej działają na tej grupie. Cienie (`castShadow`,
  `receiveShadow`) ustawia builder jak dziś.
- [ ] **Step 3: Testy.**
  Run: `node --test tools/*.test.mjs && python tools/check.py`
  Expected: wszystkie testy przechodzą, a `check.py` kończy się bez błędów.
- [ ] **Step 4: Porównaj zrzuty po zmianie z zestawem ze Step 1.**
  - Expected: obrazy identyczne. Dopuszczalna jest różnica szumu antyaliasingu poniżej
    0,5% pikseli, liczona przez `python -c` z PIL (`ImageChops.difference`).
  - Dodatkowo „Pobierz model 3D (.glb)” daje plik, a podgląd bez WebGL pokazuje
    `rose*.webp` jak dotąd.
- [ ] **Step 5: Commit** — `git commit -m "Build the bouquet in a shared module so other scenes can hang it"`
  (z `docs/bouquetbuild.js`, `docs/bouquet.js`, `docs/sw.js`).

### Task 2: Link `v9`, dopasowanie napisu i trasowanie

**Files:**
- Create: `docs/lanternlink.js`
- Create: `tools/lanternlink.test.mjs`
- Modify: `docs/index.html:7`, `docs/start.js:6`, `docs/bukiet.html` (ta sama linia
  przekierowania) — użyć `giftPage`
- Modify: `tools/check.py` (zamienić `check_contains('bukiet.html', "/^#v[1-7]\\./...")`
  na sprawdzenie importu `giftPage`)
- Modify: `docs/sw.js` (`bloomfy-v61`)

**Interfaces:**
- Produces (z `docs/lanternlink.js`):
  - `GIFT = {LETTER:0, BOUQUET:1, BOTH:2, WORDS:3}`, `WORDS_MAX = 28`
  - `v9Prefix({gift, color, wrap, ribbon, scene}, words) -> string` (np.
    `'v9.15230.' + enc + '.'`; `color` to kolor róż 0–5, bo v2 mieści tylko 0–2)
  - `parseV9(hash) -> {gift, color, wrap, ribbon, scene, words, rest} | null`. Rzuca
    `Error` dla złego prefiksu. `rest` zaczyna się od `#v2.`/`#v3.`/`#v4.`/`#v8.`.
  - `fitWords(text) -> {lines: string[], size: number}`: najwyżej 2 linie, cięcie po
    spacjach. `size` to wielkość czcionki w px dla płótna 512×384: 172 dla tekstu do
    7 znaków w linii, mniej proporcjonalnie, nie mniej niż 84.
  - `giftPage(hash) -> 'dlaciebie.html' | 'lampiony.html' | null`
- Napis kodowany jako base64url z UTF-8, bez `=` i bez kropki. Prefiks jest dopasowany
  wyrażeniem `^#v9\.([0-3])([0-5])([0-3])([0-4])(0)\.([A-Za-z0-9_-]*)\.(?=v[2348]\.)`.

- [ ] **Step 1: Write the failing tests** w `tools/lanternlink.test.mjs`:

```js
test('v9Prefix round-trips every gift through parseV9',()=>{
  for(const gift of [0,1,2,3]){
    const p=parseV9('#'+v9Prefix({gift,wrap:2,ribbon:4,scene:0},gift===3?'Kocham Cię.':'')+'v2.X')
    assert.deepEqual(p,{gift,wrap:2,ribbon:4,scene:0,words:gift===3?'Kocham Cię.':'',rest:'#v2.X'})
  }
})
test('the words never put a dot into the prefix',()=>{
  assert.equal(v9Prefix({gift:3,wrap:0,ribbon:0,scene:0},'a.b.c').split('.').length,4)
})
test('parseV9 keeps a photo gift inside',()=>{
  assert.equal(parseV9('#'+v9Prefix({gift:0,wrap:0,ribbon:0,scene:0},'')+'v8.170.v3.A.B').rest,'#v8.170.v3.A.B')
})
test('parseV9 rejects bad prefixes and scene wrappers inside',()=>{
  for(const h of ['#v9.4000..v2.A','#v9.0050..v2.A','#v9.0001..v2.A','#v9.0000.v2.A','#v9.0000..v6.1030.v2.A','#v9.0000..v7.10302100.v2.A'])
    assert.throws(()=>parseV9(h),Error,h)
  assert.equal(parseV9('#v7.10302100.v2.A'),null)
})
test('v9Prefix refuses words longer than WORDS_MAX',()=>{
  assert.throws(()=>v9Prefix({gift:3,wrap:0,ribbon:0,scene:0},'x'.repeat(WORDS_MAX+1)))
})
test('fitWords splits into at most two lines and shrinks long words',()=>{
  assert.deepEqual(fitWords('Kocham Cię').lines,['Kocham','Cię'])
  assert.equal(fitWords('Kocham Cię').size,172)
  const long=fitWords('Najukochańsza na świecie')
  assert.equal(long.lines.length,2); assert.ok(long.size<172&&long.size>=84)
  assert.deepEqual(fitWords('  💛  ').lines,['💛'])
})
test('giftPage sends old gifts to dlaciebie and lantern gifts to lampiony',()=>{
  for(const h of ['#v1.A','#v2.A','#v5.1.v2.A','#v7.10302100.v2.A'])assert.equal(giftPage(h),'dlaciebie.html')
  assert.equal(giftPage('#v9.0000..v2.A'),'lampiony.html')
  assert.equal(giftPage('#zaproszenie'),null)
})
```

- [ ] **Step 2: Run** `node --test tools/lanternlink.test.mjs`
  Expected: FAIL (brak modułu `docs/lanternlink.js`).
- [ ] **Step 3: Zaimplementuj `docs/lanternlink.js`** z interfejsem powyżej. Długość
  napisu licz w znakach (`[...text]`). `giftPage` łapie `#v[1-8].` jak dziś
  (`/^#v[1-8]\./`; v8 nie trafiało przez start, ale jest prezentem bukietu) oraz `#v9.`.
- [ ] **Step 4: Przepnij przekierowania** w `index.html`, `start.js` i `bukiet.html`
  na `giftPage(location.hash)`. Zaktualizuj `check.py`.
- [ ] **Step 5: Run** `node --test tools/*.test.mjs && python tools/check.py`
  Expected: PASS.
- [ ] **Step 6: Commit** — `git commit -m "Add v9 lantern links, fit the lantern's words and route gift links by version"`

### Task 3: Scena Lampionów na stronie odbiorcy (bez prezentu)

**Files:**
- Create: `docs/lampiony.html`
- Create:
  - `docs/lamp-shared.js`: `NOISE`, `SKYCOL`, `U`, `lampU`, `petalU`, `ease`, `keys`,
    `rnd`;
  - `docs/lamp-sky.js`: sfera nieba z tłami i `FALLS`;
  - `docs/lamp-lake.js`: woda, odbicie, mgła, płatki;
  - `docs/lamp-swarm.js`: lampiony, punkty, świetliki;
  - `docs/lamp-boat.js`: łódka, para, wierzba;
  - `docs/lamp-film.js`: HDR, bloom, rozmycie, `pass`.
- Create: `docs/lampiony.js` (renderer, rozmiar, zegar opowieści, kamera, dotyk,
  przywołanie, pętla)
- Copy z `Desktop/dev/lampiony-szkic`:
  - `plates/sky_dusk.jpg`, `plates/sky_night.jpg`, `plates/scenery_dusk.webp`,
    `plates/scenery_night.webp`;
  - `boat.glb`;
  - `people.js` (z `drawParts`).
- Modify: `docs/sw.js` (wszystkie nowe pliki, `bloomfy-v62`)
- Modify: `tools/check.py`
  - dodać `'lampiony.html': 'stage loading hint'.split()` do
    `REQUIRED_IDS`;
  - `check_absent('lampiony.html', 'data-light')`;
  - `check_absent('lampiony.html', 'data-gift')`.

**Interfaces:**
- Consumes: `parseV9` z zadania 2. Sama strona na razie czyta tylko `gift` i
  ignoruje bukiet.
- Produces:
  - `lampiony.js` eksportuje
    `startStory({gift, words, letterReady: Promise}) -> {callAt(): number|null, sinceCall(t): number, onArrive(fn)}`.
  - `lamp-shared.js` eksportuje stałe `CALL_FROM=15` i `AUTO_CALL=45`.
  - Scena udostępnia `giftPivot` (`THREE.Group` pod lampionem, wahadło ze szkicu) dla
    zadań 5–7.

- [ ] **Step 1: Przenieś kod szkicu do modułów** według listy plików. Bez zmian
  w wyglądzie.
  - Usuń: przyciski Złoto/Róż/Biel, „Od nowa”, przełącznik prezentu, `window.lampiony`.
  - Zostaw: `?t=&freeze` jako ukryty tryb diagnostyczny.
- [ ] **Step 2: Bramka startu.**
  - `#loading` w kolorach sceny pokazuje „Zapalam lampiony…”.
  - Zegar opowieści rusza dopiero po wczytaniu teł, łódki i fontu oraz po
    rozstrzygnięciu `letterReady`.
- [ ] **Step 3: Sprawdź w podglądzie 375×812** kadry `?t=3`, `6.5`, `10.5`, `16`
  i `24` (`&freeze`) przeciw zrzutom szkicu. Mają być ten sam układ i światło.
  - Bez parametrów: od ~16 s widać podpowiedź przywołania.
  - Podwójne kliknięcie ściąga lampion.
  - W 45 s lampion wraca sam (sprawdzić przez `window` przyspieszony zegar albo
    odczekać).
  - Brak błędów w konsoli.
- [ ] **Step 4: Run** `node --test tools/*.test.mjs && python tools/check.py`
  Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Bring the lantern scene into Bloomfy as the recipient page"`

### Task 4: Skrypty Blendera w repozytorium

**Files:**
- Create: `tools/lampiony/castle2.py`, `boat.py`, `pack.py`, `render_scenery2.sh`,
  `boat_views.py`, `glb_stats.py`, `glb_slim.py` (kopie ze szkicu)

- [ ] **Step 1: Skopiuj skrypty.** Ścieżki wyjścia w `pack.py` i
  `render_scenery2.sh` wskazują `docs/plates/`, a w `boat.py` wywołanie zapisuje do
  `docs/boat.glb`. Dopisz w nagłówkach komentarz z poleceniem uruchomienia.
- [ ] **Step 2: Zweryfikuj** `blender -b --factory-startup --python tools/lampiony/boat.py -- %TEMP%\boat.glb`.
  Expected: `DONE`. Plik ma podobny rozmiar co `docs/boat.glb`.
- [ ] **Step 3: Commit** — `git commit -m "Keep the Blender scripts that make the lantern scene's backdrops and boat"`

### Task 5: List pod lampionem i czytanie listu

**Files:**
- Create: `docs/lamp-gift.js` (koperta, wstążki, napis, bukiet — tu tylko koperta)
- Modify: `docs/lampiony.html` (`<dialog id="reading">` jak w `dlaciebie.html`:
  `garden`, `sheetSlot`, `memory`, `autograph`, `again`)
- Modify: `docs/lampiony.js`
- Modify: `docs/sw.js` (`bloomfy-v63`)
- Modify: `tools/check.py` (dopisać `reading garden sheetSlot memory autograph again`
  do `REQUIRED_IDS` dla `lampiony.html`)

**Interfaces:**
- Consumes: `giftPivot`, `startStory` (zadanie 3), `parseV9(hash).rest` (zadanie 2),
  `renderLetter(text, settings, reading)` z `paper.js`.
- Produces:
  `mountGift(pivot, {gift, words, recipe}) -> {targets(): Array<{object, open()}>, update(t, sinceCall, ignite)}`.
  - `targets()` zwraca obiekty do dotknięcia.
  - Dotknięcie wybiera najbliższy palcowi obiekt w promieniu 110 px (koperta) albo
    130 px (bukiet).

- [ ] **Step 1: Odczytaj prezent** z `rest`: treść, ustawienia i załączniki tym samym
  kodem, którym robi to `gift.js` dla odbiorcy. Wydziel wspólną funkcję odczytu, jeśli
  trzeba.
- [ ] **Step 2: Koperta na wstążkach ze szkicu.** Dotknięcie otwiera `#reading`
  z `renderLetter(..., true)` i odręcznym pisaniem. Zamknięcie pokazuje „Obejrzyj
  jeszcze raz”, które restartuje opowieść.
- [ ] **Step 3: Sprawdź w podglądzie** link z listem z podpisem i zdjęciem (v8 w v9):
  list wygląda jak na `dlaciebie.html`. Bez błędów w konsoli.
- [ ] **Step 4: Run** `node --test tools/*.test.mjs && python tools/check.py`
  Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Let their lantern bring the letter and open it as Bloomfy does"`

### Task 6: Bukiet nadawcy pod lampionem

**Files:**
- Modify: `docs/lamp-gift.js`, `docs/lampiony.js`
- Modify: `docs/sw.js` (`bloomfy-v64`)

**Interfaces:**
- Consumes: `createBouquetBuilder` (zadanie 1), `mountGift` (zadanie 5).
- Produces: bukiet pod `giftPivot` dla `gift` 1 i 2 (`recipe = {count, tone, wrap, ribbon}`:
  `count` z v2, `tone`, `wrap` i `ribbon` z prefiksu v9).

- [ ] **Step 1: Zbuduj bukiet** przez `createBouquetBuilder`. Wartości ze szkicu:
  - skala 0,055, uchwyt bukietu w `(0,-0.48,0)`, nachylenie `rotation.x = 0.62`;
  - dwie wstążki do punktów modelu `(±2.7, 1.2, -1.7)`;
  - kołysanie `0.03`/`0.05`/`0.04` rad;
  - światła: lampion `PointLight(0xffb070, ignite*.55, 4, 2)`, jezioro
    `DirectionalLight(0xff9a50, .9*swarm)`, niebo `HemisphereLight(0x8a7ab0, 0x2a1a10, .45)`;
  - `translucent` dostaje kierunek światła lampionu.
  Przy `gift=2` koperta ma skalę 0,40, położenie `(.13,-.585,.10)` i obrót `z=-0.42`.
- [ ] **Step 2: Dodaj wczytanie `heads.glb` do bramki startu.** Po 20 s bez wczytania
  animacja rusza bez bukietu: przy `gift=2` z samym listem, przy `gift=1` z napisem
  „Twój bukiet czeka w Bloomfy”, jak w Review Focus 1.
- [ ] **Step 3: Sprawdź w podglądzie** linki dla 3 róż Puder (papier 1, wstążka 2)
  i 12 róż Bez. Bukiet pod lampionem ma te same kolory i liczbę róż co w kreatorze
  dla tych ustawień. Zrzuty obok siebie.
- [ ] **Step 4: Zablokuj `heads.glb`** w DevTools (Network → Block request URL).
  Expected: po 20 s animacja rusza z opcją zastępczą.
- [ ] **Step 5: Commit** — `git commit -m "Hang the sender's own bouquet under their lantern"`

### Task 7: Zbliżenie bukietu i napis na lampionie

**Files:**
- Modify: `docs/lamp-gift.js`, `docs/lampiony.js`, `docs/lampiony.html`
  (przycisk `#back` „Wróć”), `docs/bloomfy.css` (styl `#back` na scenie)
- Modify: `tools/check.py` (`back` w `REQUIRED_IDS` dla `lampiony.html`)
- Modify: `docs/sw.js` (`bloomfy-v65`)

**Interfaces:**
- Consumes: `mountGift`, `fitWords` (zadanie 2).
- Produces: `closeUp.enter()`, `closeUp.leave()`, `closeUp.active`.

- [ ] **Step 1: Zbliżenie.** Dotknięcie bukietu (tylko gdy `sinceCall > 8`) otwiera
  zbliżenie:
  - kamera w 1,2 s przesuwa się do 0,9 m od bukietu, a rozmycie tła rośnie do 1,0;
  - przeciąganie obraca `posy` w poziomie ±60° i pochyla ±15°, a rozglądanie się jest
    wyłączone;
  - koperta (przy `gift=2`) dalej da się dotknąć;
  - „Wróć” albo dotknięcie poza bukietem wraca w 1,2 s do kadru;
  - w trakcie zbliżenia podwójne stuknięcie nic nie przywołuje.
- [ ] **Step 2: Napis.** `fitWords(words)` rysuje tekst na płótnie 512×384 czcionką
  Caveat 700 z obrysem 9 px. Lampion przy `gift=3` obraca się płaską ścianą do
  odbiorcy (`yaw` jak w szkicu), bez podpowiedzi dotyku. Po 6 s od przylotu pojawia się
  „Obejrzyj jeszcze raz”.
- [ ] **Step 3: Sprawdź w podglądzie:**
  - zbliżenie i powrót przy `gift=1` i `gift=2`;
  - napis „Kocham Cię” oraz 28-znakowy napis z polskimi znakami;
  - stuknięcia w złym momencie z Review Focus 4.
- [ ] **Step 4: Run** `node --test tools/*.test.mjs && python tools/check.py`
  Expected: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Look at the bouquet up close in the lantern scene, and write words on the lantern"`

### Task 8: Kreator w trybie Lampionów

**Files:**
- Create: `docs/lanternsteps.js`
- Create: `tools/lanternsteps.test.mjs`
- Modify: `docs/bukiet.html`
  - krok `<li><button data-nav="lantern"><b>0</b>Lampion</button></li>` widoczny tylko
    w trybie;
  - `<section id="lantern" hidden>` z kafelkami opcji (`.tile`) i polem
    `#lanternWords` (`maxlength` = `WORDS_MAX`);
  - statyczny kadr podglądu `lantern-<opcja>.webp`.
- Modify: `docs/gift.js` (tryb z `new URLSearchParams(location.search).has('lampiony')`,
  `go()` przeskakuje ukryte kroki, `giftURL()` buduje link do `lampiony.html` z
  `v9Prefix`)
- Create: `docs/lantern-0.webp` … `lantern-3.webp` (kadry ze szkicu z każdą opcją,
  ≤ 40 KB każdy)
- Modify: `tools/check.py` (`lantern lanternWords` w `REQUIRED_IDS` dla `bukiet.html`),
  `docs/sw.js` (`bloomfy-v66`)

**Interfaces:**
- Consumes: `v9Prefix`, `WORDS_MAX`, `GIFT` (zadanie 2).
- Produces: `lanternSteps(gift) -> string[]`, gdzie gift to 0–3:

```js
test('lanternSteps shows only the steps each gift needs',()=>{
  assert.deepEqual(lanternSteps(0),['lantern','letter','preview'])
  assert.deepEqual(lanternSteps(1),['lantern','flowers','preview'])
  assert.deepEqual(lanternSteps(2),['lantern','flowers','letter','preview'])
  assert.deepEqual(lanternSteps(3),['lantern','preview'])
})
test('a step the gift does not have falls back to the nearest earlier one',()=>{
  assert.equal(nearestStep(1,'letter'),'flowers')
  assert.equal(nearestStep(3,'flowers'),'lantern')
})
```

- [ ] **Step 1: Write the failing tests** (powyżej, z `nearestStep(gift, step) -> string`).
- [ ] **Step 2: Run** `node --test tools/lanternsteps.test.mjs`
  Expected: FAIL (brak modułu).
- [ ] **Step 3: Zaimplementuj `docs/lanternsteps.js`.**
- [ ] **Step 4: Podłącz tryb w `gift.js` i `bukiet.html`.**
  - Bez `?lampiony` nic się nie zmienia: kroki „Bukiet → List → Wyślij” jak dziś
    (zrzut porównawczy z zadania 1).
  - W trybie podgląd w kroku Wyślij otwiera `lampiony.html` z gotowym linkiem.
  - Przy opcjach bez listu w v2 idzie pusta treść, ale liczba róż i kolor zostają.
  - Przy „Napisie” pusty tekst blokuje „Dalej”.
- [ ] **Step 5: Sprawdź w podglądzie** każdą opcję od kafelka do otwartego linku.
  Odśwież stronę na kroku „List” przy opcji „Bukiet” (Review Focus 5).
- [ ] **Step 6: Run** `node --test tools/*.test.mjs && python tools/check.py`
  Expected: PASS.
- [ ] **Step 7: Commit** — `git commit -m "Compose a lantern gift in the creator and send it as a v9 link"`

### Task 9: Kafelek „Lampiony” na starcie

**Files:**
- Modify: `docs/index.html:23` (kafelek „Gwiazdy” → link
  `<a class="kind" data-kind="lanterns" href="bukiet.html?lampiony">` z obrazkiem
  `lanterns.webp`, nazwą „Lampiony”, opisem „Lampion, który wróci z Twoim prezentem”
  i strzałką `kind__go`)
- Create: `docs/lanterns.webp` (kadr ze szkicu, kwadrat ≤ 40 KB)
- Delete: `docs/stars.webp` (jeśli nic innego go nie używa; usunąć też z `sw.js`)
- Modify: `tools/check.py` (`check_start` sprawdza link Lampionów zamiast nieruchomego
  kafelka), `docs/sw.js` (`bloomfy-v67`)

- [ ] **Step 1: Zmień kafelek** i obrazek. Usuń klasę `kind--still`, jeśli nic jej
  już nie używa.
- [ ] **Step 2: Run** `node --test tools/*.test.mjs && python tools/check.py`
  Expected: PASS.
- [ ] **Step 3: Sprawdź w podglądzie** start w 375 px i na komputerze: cztery
  kafelki, a Lampiony prowadzą do kreatora w trybie Lampionów.
- [ ] **Step 4: Commit** — `git commit -m "Turn the Gwiazdy tile into Lampiony"`

### Task 10: Zapas, ruch ograniczony i jakość

**Files:**
- Modify: `docs/lampiony.js`, `docs/lamp-swarm.js`, `docs/lampiony.html`
- Modify: `docs/sw.js` (`bloomfy-v68`)

- [ ] **Step 1: Bez WebGL** (`WebGLRenderer` rzuca wyjątek) strona pokazuje
  `lanterns.webp` na całym ekranie i od razu prezent:
  - list: otwierany jak w zadaniu 5;
  - bukiet: obrazek `rose<size><color>.webp`;
  - napis: tekst na obrazku.
- [ ] **Step 2: `prefers-reduced-motion`** pokazuje gotowy końcowy kadr z prezentem
  (jak `motion` w szkicu: `t=23.5`), bez przywołania.
- [ ] **Step 3: Progi jakości.** Po 160 klatkach ze średnią poniżej 30 klatek/s:
  - najpierw `pixelRatio` × 0,7 (jak w szkicu);
  - przy dalszym spadku `FAR` z 560 na 280 i `SKYL` z 320 na 160.
- [ ] **Step 4: Sprawdź** w DevTools z CPU throttling 6× i bez WebGL
  (`--disable-webgl` albo podmiana `getContext`).
- [ ] **Step 5: Commit** — `git commit -m "Keep the lantern gift working on slow phones and without WebGL"`

### Task 11: Weryfikacja całości

- [ ] **Step 1:** `git fetch` i scal `origin/main`. Rozwiąż konflikty, podbij cache.
- [ ] **Step 2: Run** `node --test tools/*.test.mjs && python tools/check.py`
  Expected: PASS.
- [ ] **Step 3: Przejdź w podglądzie** (375×812 i 1280×800) całość dla każdej opcji
  od kafelka do „Obejrzyj jeszcze raz”. Otwórz też wszystkie linki z
  `specs/fixtures/links.json`.
- [ ] **Step 4: Poproś użytkownika o test na prawdziwym iPhonie i Androidzie:** płynność,
  zgoda na czujnik ruchu, podwójne stuknięcie. Wynik zapisz w notatce do PR.
