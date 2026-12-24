# Galaktyka — projekt

## Po co

Druga po Lampionach animacja do wysłania. Odbiorca startuje z nocnej polany, leci przez
Drogę Mleczną nad galaktykę spiralną i dotyka gwiazdy, która zamienia się w kwiat.

Użytkownik dostał opinię, że dotychczasowe animacje wyglądają „boomersko”, i częściowo
się z nią zgadza. Dlatego Galaktyka ma **dwa style do wyboru przez nadawcę**:

- **Szkło** (domyślny): prawie czarne, jednobarwne niebo, ziarno filmowe. Po dotknięciu
  gwiazda zapada się w kroplę płynnego szkła, z której na oczach odbiorcy powstaje
  szklany kwiat.
- **Róża**: kolorowe mgławice, czerwona róża ze światła, słowa pisane gwiezdnym pyłem.

Oba style istnieją jako szkice poza repozytorium:

| Styl | Folder | Podgląd |
|---|---|---|
| Szkło | `Desktop/dev/galaktyka-nowa` | https://claude.ai/artifact/2EHBr3UyKhqBh3Dm6dw9KQ |
| Róża | `Desktop/dev/galaktyka-szkic` | https://claude.ai/artifact/1pJWZ5UEEa71ANq8ZuzoAk |

## Decyzje użytkownika

- Nadawca wybiera jeden z dwóch stylów.
- Bez listu i bez bukietu. Prezentem jest sam kwiat.
- W Szkle finałem jest animacja tworzenia kwiatu, a słowa nadawcy są opcjonalne.

Reszta dokumentu to moje propozycje. Najważniejsze są zebrane w „Do sprawdzenia”.

## Cele

- Kafelek „Galaktyka” na ekranie startowym.
- Kreator na jednym ekranie: styl, słowa, wyślij.
- Strona odbiorcy, która wygląda i działa jak zaakceptowane szkice.
- Nowy format linku `v10`.

## Poza zakresem

- Wybór koloru kwiatu. Link ma na niego zarezerwowane pole.
- Dźwięk, zapis filmu lub zdjęcia, eksport do PDF.
- Zmiana wyglądu Lampionów. To osobny temat, dopiero po opiniach o Szkle.
- Czujnik ruchu telefonu. Rozglądanie się palcem zostaje.

## Czego nie wolno zepsuć

- Lampiony, bukiety i kartki wyglądają i działają dokładnie jak dziś.
- Linki v1–v9 otwierają się bez zmian (`specs/fixtures/links.json`).
- Odbiorca nie może utknąć: kwiat pojawia się także wtedy, gdy nikt nie dotknie gwiazdy.
- Styl Szkło nie może „obrosnąć” ozdobami. Żadnego brokatu, świecącego pisma ani
  dodatkowych kolorów.

## Podejścia

### Kod strony odbiorcy

1. **Jedna strona i wspólne moduły, styl jako zestaw ustawień** — **wybrane**.
   - Droga lotu, niebo, chmury, polana i galaktyka to w obu szkicach ten sam kod. Różnią
     się kolorami, liczbą gwiazd i tempem, czyli liczbami. Trzy upieczone obrazy nieba są
     identyczne.
   - Osobne zostają tylko dwa finały: róża ze słowami i szklany kwiat.
   - Koszt: trzeba wyciągnąć różnice do ustawień i porównać kadry ze szkicami.
2. **Dwie osobne strony, po jednej na szkic.** Najszybsze, ale każdą poprawkę trzeba by
   robić dwa razy, a kopie z czasem zaczęłyby się różnić.

### Kreator

1. **Osobna, mała strona** — **wybrane**. Prezent ma dwa ustawienia, więc mieści się na
   jednym ekranie bez paska kroków.
2. **Kolejny tryb `bukiet.html`**, jak Lampiony. Odrzucone: ten kreator ładuje scenę
   bukietu, list, zdjęcia i podpis, z których Galaktyka nie korzysta, a `gift.js` ma już
   dwa tryby.

## Ustalenia

### Kafelek

- Piąty kafelek na `index.html`, po Lampionach: `data-kind="galaxy"`, link do
  `galaktyka-kreator.html`.
- Tytuł „Galaktyka”, opis „Lot przez gwiazdy, który kończy się kwiatem”.
- Obrazek: kadr szklanego kwiatu, mały WebP jak `lanterns.webp`.
- Zdanie pod nagłówkiem („Zawsze z listem pisanym odręcznie…”) przestaje być prawdziwe,
  bo Galaktyka nie ma listu. Nowa treść: „Wysyłasz linkiem, bez konta.”

### Kreator `galaktyka-kreator.html`

Jeden ekran w stylu Atelier, zbudowany z klas z `bloomfy.css`:

```
┌────────────────────────────┐
│ bloomfy                    │
│ ┌────────────────────────┐ │
│ │   kadr wybranego       │ │
│ │   kwiatu + słowa       │ │
│ └────────────────────────┘ │
│ Styl                       │
│ [ Szkło ]  [ Róża ]        │
│ Słowa (opcjonalnie)  0/40  │
│ [ hej, myślę o tobie     ] │
│ [      Wyślij prezent    ] │
│ [ Kopiuj link ]            │
│ Zobacz, co zobaczy odbiorca│
└────────────────────────────┘
```

- **Styl:** dwa kafelki, Szkło wybrane na start. Zmiana stylu podmienia kadr.
- **Słowa:** jedno pole, najwyżej 40 znaków, może być puste. „hej, myślę o tobie” to
  tylko podpowiedź w polu i nigdy nie trafia do linku.
  - Pod polem: „Pojawią się na końcu, pod kwiatem. Bez nich odbiorca nie zobaczy, od kogo
    jest prezent.”
- **Kadr:** statyczny obraz stylu z nałożonymi słowami: w Szkle krojem Inter, w Róży
  pismem Caveat. Bez uruchamiania 3D.
- **Wyślij / Kopiuj link / Zobacz, co zobaczy odbiorca:** to samo zachowanie co w
  kreatorze bukietu, także pokazanie linku w polu, gdy kopiowanie się nie uda. Tytuł przy
  udostępnianiu: „Gwiazda dla Ciebie”.
- Styl i słowa przetrwają odświeżenie strony (`sessionStorage`, jak w Lampionach).
- Informacja jak dziś: prezent jest zapisany tylko w linku.

### Link `v10`

- **Postać:** `galaktyka.html#v10.<styl><kolor>.<słowa>`
  - styl: `0` szkło, `1` róża;
  - kolor: na razie zawsze `0`, miejsce na przyszły wybór;
  - słowa: base64url z UTF-8, jak napis w v9, mogą być puste.
- Każda inna wartość to błędny link. Bez wewnętrznego prezentu v2–v8.
- Długość liczona w znakach Unicode, więc emoji nie zostanie przecięte.
- **Kod:** `docs/galaxylink.js` z testem `tools/galaxylink.test.mjs`. Kodowanie tekstu
  i czyszczenie słów współdzielone z Lampionami, a nie skopiowane; wynik dla v9 nie może
  się zmienić.
- **Przekierowania:** `#v10.` prowadzi do `galaktyka.html` w `giftPage` oraz w kopiach
  w `<head>` `index.html` i `bukiet.html`. Wzorce dla v1–v9 zostają bez zmian (`v10.` nie
  pasuje do `v[1-8]\.`).
- Przykładowe linki trafiają do `specs/fixtures/links.json`: szkło bez słów, szkło
  ze słowami, róża ze słowami i emoji.

### Strona odbiorcy `galaktyka.html`

- **Przebieg:**

  | | Szkło | Róża |
  |---|---|---|
  | Lot do gwiazdy | ok. 16 s | 36 s |
  | Po dotknięciu | ok. 10 s tworzenia kwiatu | ok. 8 s rozkwitu, potem pył pisze słowa |
  | Słowa | napis Inter pod gotowym kwiatem | gwiezdny pył, Caveat |

- **Bez słów:** w Szkle zostaje sam kwiat. W Róży pył nie układa się w napis, a róża nie
  unosi się, żeby zrobić na niego miejsce.
- **Gwiazda sama się otwiera** po 12 sekundach czekania, jeśli nikt jej nie dotknie.
- **Klawiatura i czytnik ekranu:** podpowiedź „dotknij” jest prawdziwym przyciskiem.
  Słowa nadawcy są w stronie jako tekst także wtedy, gdy rysuje je pył.
- **Po finale:** obracanie kwiatu palcem i „jeszcze raz”.
- **Ładowanie:** ciemny ekran, bez napisu w Szkle i z „Zapalam gwiazdy…” w Róży. Zegar
  rusza, gdy wszystko jest gotowe. Kwiat jest narysowany raz za ekranem ładowania, żeby
  nie przyciął się przy dotknięciu.
- **Błędny lub pusty link:** krótki komunikat „Ten link jest niepełny. Poproś nadawcę
  o wysłanie go jeszcze raz.”, bez animacji.

### Pliki

Płasko w `docs/`, z przedrostkiem `gx-`:

| Plik | Co robi |
|---|---|
| `galaktyka.html`, `galaktyka.js`, `galaktyka.css` | strona odbiorcy: link, teksty, tryby zapasowe |
| `gx-flight.js`, `gx-touch.js`, `gx-film.js` | przebieg, kamera, dotyk, obraz filmowy |
| `gx-look.js` | wszystkie różnice między stylami: kolory, liczby, tempo |
| `gx-shared.js`, `gx-sky.js`, `gx-nebula.js`, `gx-meadow.js` | wspólny lot |
| `gx-glass.js` | finał Szkło |
| `gx-rose.js`, `gx-words.js` | finał Róża |
| `gx-sky.webp`, `gx-galaxy.webp`, `gx-clouds.webp` | upieczone obrazy, razem ok. 115 KB |
| `galaktyka-kreator.html`, `galaktyka-kreator.js` | kreator |
| `galaxylink.js`, `wordscode.js` | link v10, kodowanie słów |
| `send.js` | wysyłanie i kopiowanie, wspólne z kreatorem bukietu |
| kadry stylów i kafelka | WebP: kreator, tryb bez WebGL, ekran startowy |

- Ładuje się tylko finał wybranego stylu.
- `three.js`, `core.js`, `lamp-film.js` i `lamp-shared.js` już są w `docs/`.
- **`lamp-film.js` zostaje bez zmian.** Szkło ma inne ziarno, nasycenie i cienie; nakłada je
  nowy `gx-film.js`, więc obraz Lampionów nie może się zmienić.
- **Stara pamięć podręczna** (ustalone przy planowaniu): kto otwierał już Bloomfy, przy
  pierwszym wejściu w link v10 dostaje stare wspólne pliki od starego Service Workera.
  Dlatego strony Galaktyki korzystają tylko z plików nowych albo niezmienionych. Ich style są
  w `galaktyka.css`, a wspólne kodowanie słów w `wordscode.js`.
- Narzędzie do pieczenia obrazów nieba trafia do `tools/galaktyka/`. Parametry
  diagnostyczne szkicu (`t`, `open`, `freeze`) zostają jako ukryte.

### Jakość i zapas

- **Telefony odniesienia:** iPhone 11 i Android ze średniej półki z 2021 r. Gdy klatek
  jest stale mniej niż 30/s, spada rozdzielczość, jak w szkicu.
- **Bez WebGL albo po jego utracie:** kadr gotowego kwiatu i słowa nadawcy jako tekst.
- **`prefers-reduced-motion`:** od razu ten sam kadr gotowego kwiatu i słowa, bez lotu.
- **Karta w tle:** animacja czeka, zamiast przeskoczyć dalej.
- **Bez sieci:** nowe pliki są na liście SW, `cacheName` podbity.

## Jak sprawdzimy

- `node --test tools/*.test.mjs` i `python tools/check.py`. Do `check.py` dochodzą nowe
  strony, kafelek i przekierowanie; test `giftPage` obejmuje v10.
- **Kadry obu stylów** obok kadrów ze szkiców: polana, lot, dolot, każdy etap finału,
  w pionie i w poziomie.
- **Pliki Lampionów** (`lamp-*.js`) bez żadnej zmiany.
- **Pierwsze wejście ze starą pamięcią podręczną** działa dla obu stylów.
- **Przejście całości** w Chrome: kreator → link → odbiorca, dla obu stylów, ze słowami,
  bez słów i z 40 znakami, na ekranie o szerokości 320 px i większych.
- **Prawdziwe telefony** (iPhone i Android) przed publikacją. Szkice sprawdzano tylko
  na komputerze, więc to największa niewiadoma.

## Kolejność

1. Link v10 z testami.
2. Wspólny lot z ustawieniami stylu, najpierw Szkło, potem Róża.
3. Strona odbiorcy: samoczynne otwarcie, dostępność, tryby zapasowe.
4. Kreator i kafelek.
5. Sprawdzenie na telefonach, potem publikacja po zgodzie użytkownika.

Praca na nowej gałęzi `galaktyka` od `origin/main`. Wypchnięcie na `main` od razu
publikuje stronę, więc wymaga osobnej zgody.

## Do sprawdzenia przez użytkownika

- Szkło jest stylem domyślnym.
- Limit 40 znaków na słowa w obu stylach.
- Gwiazda otwiera się sama po 12 sekundach.
- Lot w Róży zostaje dłuższy (36 s), jak w zaakceptowanym szkicu.
- Nowe zdanie na ekranie startowym, bez wzmianki o liście.
- Bez wyboru koloru w pierwszej wersji.
