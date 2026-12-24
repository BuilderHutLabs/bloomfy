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
   - Starsze linki (v1–v3) muszą dalej działać. Przykłady są w `specs/fixtures/links.json`.
5. **Poprawki z przeglądu:** układ odbiorcy w poziomie, podgląd na niskich telefonach w trakcie pisania, Home/End w zakładkach, „Wyślij” mieszczący się na ekranie przy 320 px.

Liście i gipsówkę generuje docs/greenery.js, ze stałym ziarnem dla danego rozmiaru. Modele róż generuje Blender przez tools/heads.py. Podglądy 2D to 18 ujęć portrait() z bouquet.js (3 rozmiary × 6 kolorów).

## Zasady

- **Service Worker** (`docs/sw.js`):
  - Każda zmiana pliku w `docs/` wymaga podbicia `cacheName` (teraz `bloomfy-v68`).
  - Nowy plik dopisz do listy w `sw.js`.
- **Testy:**
  - `python tools/check.py` sprawdza listę plików SW, wymagane id, brak zewnętrznych URL-i i nazwę cache. Uruchom po każdej zmianie.
  - `node --test tools/*.test.mjs` po każdej zmianie w `docs/*.js`. `syntax.test.mjs` parsuje każdy skrypt jako moduł ES: błąd składni (np. zdublowany `const` po scaleniu) po cichu przełącza stronę na nieruchomy podgląd 2D. Samo `node --check plik.js` tego nie wykrywa.
- **Bez zewnętrznych zasobów:** żadnych CDN-ów i zewnętrznych fontów. Wszystko leży lokalnie w `docs/`.
- **Format linku:** zmiana formatu to nowa wersja (`v5`…). Starego parsowania się nie zmienia.
- **Teksty w UI** są po polsku.
- **Design:** tokeny i komponenty są w `bloomfy.css` (`--bordo`, `--ivory`, `.btn--primary`, `.swatch`, `.tile`, `.chip`…). Nowe elementy buduj z tych klas.
- **Projekt i plan redesignu:** `specs/2026-12-21-redesign-atelier-design.md`, `specs/plans/`.
