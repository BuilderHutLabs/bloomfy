# Bloomfy: notatka dla agentów (Codex i inni)

Statyczny PWA w `docs/` (GitHub Pages z `main:/docs`). Bez builda, bez npm: czysty HTML/CSS, moduły ES, Three.js 0.188 w `docs/three.js`.

## Co się zmieniło od wersji z Codexa (grudzień 2026)

1. **Redesign „Atelier”** (scalony do `main`, 81d877f):
   - Nowy wygląd całej aplikacji: kreator (`bukiet.html`; od gałęzi ekran-startowy `index.html` to ekran startowy), widok odbiorcy (`dlaciebie.html`) i kartki 2D (`cards.html`).
   - Jeden arkusz stylów `docs/bloomfy.css`. Stare `style.css` i `gift.css` są usunięte.
   - Ikony są w `docs/icons.js` (`icon(name)`).
   - Doszły logo i favicon (`logo.svg`, `favicon.svg`, ikony PNG) oraz lokalne fonty Fraunces i Inter (woff2) obok Caveat.
2. **Kreator:**
   - Ma pasek kroków Bukiet → List → Wyślij. Kroki działają przez `data-nav` i `go()` w `gift.js`.
   - List ma zakładki Treść / Wygląd / Dodatki.
   - `data-go` zostaje dla przycisków wewnątrz sekcji. `extras.js` blokuje pierwszy `[data-go=preview]`, kiedy przetwarza zdjęcie.
3. **Podpis ze zdjęcia białej kartki** (gałąź `podpis-ze-zdjecia`):
   - W zakładce Dodatki są tryby „Narysuj / Z kartki”.
   - `docs/inkphoto.js` (port z DuckFix) usuwa papier i zostawia atrament w kolorze długopisu. Udostępnia też ramkę przycinania i dopasowanie rozmiaru.
   - Testy: `node --test tools/inkphoto.test.mjs`.
4. **Format linku** (dane prezentu są tylko w hashu URL, nic na serwerze):
   - `v2.<payload>`, gdzie payload to `[size,color,to,msg,from,paper,font,ink]`.
   - `v3.<payload>.<załączniki>`, gdzie załączniki to `sprig.initials.strokes.photo.format`.
   - `v6.SCPW.<v2/v3/v4 wraz z danymi>`: sceneria, kolor róż, papier bukietu, wstążka. Model generuje Blender ze skryptu tools/table.py.
   - `v5.1.<v2/v3/v4 wraz z danymi>`: wariant przy świecy (evening.js). Atelier nadal generuje v2–v4.
   - `v4`: to samo co v3 plus 6. pole `('w'|'p')+base64`, czyli przezroczysty obraz podpisu.
   - `v7.SCWRMOAA.<v2/v3/v4>`: sceneria, kolor róż, papier, wstążka, miejsce listu (0 brak, 1 przy bukiecie, 2 na wstążce, 3 na stole), otwieranie (0 z pieczęcią, 1 od razu), kąt 00–35. Logika i testy: `docs/letterplace.js`, `tools/letterplace.test.mjs`; obiekty 3D: `docs/letter3d.js`. Kreator wysyła v7 tylko dla ustawień listu innych niż domyślne.
   - `v8.AH.<v3–v7>`: pozycja zdjęcia w liście, A wyrównanie 0–2, H wysokość 0–100. `parseGift` w `docs/letterplace.js` dekoduje v1–v8 dla obu stron odbiorcy.
   - `v9.GCWRS.<napis>.<v2/v3/v4 albo v8>`: Lampiony. G prezent (0 list, 1 bukiet, 2 bukiet i list, 3 napis), C kolor róż 0–5, W papier, R wstążka, S tło (na razie 0). Napis to base64url z UTF-8 (bez kropki, najwyżej 28 znaków), pusty poza G=3. Liczba róż i kolor zastępczy 0–2 jadą w wewnętrznym v2; przy prezencie bez listu jego treść jest pusta. v9 nigdy nie zawiera v5/v6/v7. Logika i testy: `docs/lanternlink.js`, `tools/lanternlink.test.mjs`.
   - `v10.SC.<słowa>`: Galaktyka. S styl (0 szkło, 1 róża), C kolor kwiatu (na razie 0). Słowa jak napis w v9 (kodowanie: `docs/wordscode.js`), najwyżej 40 znaków, mogą być puste. Bez prezentu w środku. Logika i testy: `docs/galaxylink.js`, `tools/galaxylink.test.mjs`.
   - Starsze linki (v1–v9) muszą dalej działać. Przykłady, także złote linki v9, są w `specs/fixtures/links.json` (test: `tools/giftlink.test.mjs`).
5. **Poprawki z przeglądu:** układ odbiorcy w poziomie, podgląd na niskich telefonach w trakcie pisania, Home/End w zakładkach, „Wyślij” mieszczący się na ekranie przy 320 px.
6. **Lampiony** (gałąź `lampiony`, projekt: `specs/2026-12-24-lampiony-design.md`):
   - Kafelek na `index.html` prowadzi do kreatora `bukiet.html?lampiony` (tryb w `gift.js`). Kroki Lampion → Bukiet → List → Wyślij, ukryte zależnie od prezentu: `docs/lanternsteps.js`. Kadr kroku Lampion to `lantern-<G>.webp`; przy napisie `docs/lanternstill.js` pisze słowa nadawcy na pustym pasie `lantern-3.webp`.
   - Strona odbiorcy `lampiony.html`: `lampiony.js` (przebieg i dotyk) oraz moduły `lamp-*.js` (niebo, jezioro, lampiony, łódka, film, prezent). Pliki leżą płasko w `docs/`, bo `syntax.test.mjs` parsuje tylko `docs/*.js` (bez podkatalogów). Bukiet pod lampionem buduje `bouquetbuild.js`, ten sam co na `bukiet.html`.
   - Napis rozkłada i maluje `wordsLayout`/`paintWords` w `lanternlink.js`, wspólne dla lampionu i kadru w kreatorze.
   - List czyta się w tym samym oknie co na `dlaciebie.html`: `docs/reading.js` (`readGift`, `writeLetter`) dla obu stron, dekodowanie przez `parseGift`.
   - Przekierowanie w `<head>` `index.html` i `bukiet.html` kieruje `#v1.`–`#v8.` do `dlaciebie.html`, `#v9.` do `lampiony.html`, a `#v10.` do `galaktyka.html` (kopia `giftPage` z `lanternlink.js`, pilnuje jej test).
7. **Galaktyka** (gałąź `galaktyka`, projekt: `specs/2026-12-24-galaktyka-design.md`):
   - Kafelek na `index.html` prowadzi do kreatora `galaktyka-kreator.html` (`galaktyka-kreator.js`, jeden ekran: styl i słowa). Wysyłanie, kopiowanie i podgląd: `docs/send.js`, wspólne z `gift.js`.
   - Strona odbiorcy `galaktyka.html`: `galaktyka.js` wybiera styl i zakończenie, `gx-flight.js` prowadzi lot (kamera, zegar, dotyk z `gx-touch.js`), warstwy to `gx-sky.js`, `gx-nebula.js`, `gx-meadow.js`, `gx-film.js`. Różnice między stylami są w tabeli `gx-look.js`; zakończenia to `gx-glass.js` oraz `gx-rose.js` z `gx-words.js`.
   - Bez WebGL, przy ograniczonym ruchu i po utracie kontekstu `gx-still.js` pokazuje kadr `gx-still-<styl>[-wide].webp` ze słowami. Gwiazda otwiera się sama po 12 s.
   - `rand()` w `gx-shared.js` ma stałe ziarno: zmiana kolejności tworzenia warstw zmienia niebo.
   - Klatki do porównań i wypiekania: `tools/galaktyka/shots.mjs`, `compare.py` (parametry strony `?t=&open=&freeze`, `?bake`, `?blank`).
   - **Stara pamięć:** u powracającego gościa stary Service Worker podaje stare kopie plików, które zna. Nowa strona odbiorcy może więc ładować tylko pliki nowe albo niezmienione od ostatniej publikacji. Zmieniasz coś w opublikowanym `gx-*.js`? Sprawdź pierwszą wizytę ze starą pamięcią.

Liście i gipsówkę generuje docs/greenery.js, ze stałym ziarnem dla danego rozmiaru. Modele róż generuje Blender przez tools/heads.py. Podglądy 2D to 18 ujęć portrait() z bouquet.js (3 rozmiary × 6 kolorów).

## Zasady

- **Service Worker** (`docs/sw.js`):
  - Każda zmiana pliku w `docs/` wymaga podbicia `cacheName` (teraz `bloomfy-v71`).
  - Nowy plik dopisz do listy w `sw.js`.
- **Testy:**
  - `python tools/check.py` sprawdza listę plików SW, wymagane id, brak zewnętrznych URL-i i nazwę cache. Uruchom po każdej zmianie.
  - `node --test tools/*.test.mjs` po każdej zmianie w `docs/*.js`. `syntax.test.mjs` parsuje każdy skrypt jako moduł ES: błąd składni (np. zdublowany `const` po scaleniu) po cichu przełącza stronę na nieruchomy podgląd 2D. Samo `node --check plik.js` tego nie wykrywa.
- **Bez zewnętrznych zasobów:** żadnych CDN-ów i zewnętrznych fontów. Wszystko leży lokalnie w `docs/`.
- **Format linku:** zmiana formatu to nowa wersja (`v5`…). Starego parsowania się nie zmienia.
- **Teksty w UI** są po polsku.
- **Design:** tokeny i komponenty są w `bloomfy.css` (`--bordo`, `--ivory`, `.btn--primary`, `.swatch`, `.tile`, `.chip`…). Nowe elementy buduj z tych klas.
- **Projekt i plan redesignu:** `specs/2026-12-21-redesign-atelier-design.md`, `specs/plans/`.
