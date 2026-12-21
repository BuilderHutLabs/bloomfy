# Bloomfy: redesign „Atelier” — projekt

Data: 2026-12-21 · Makiety: https://claude.ai/artifact/8caQ7943hQvcDJtG7Shq5J (rząd A)
· Źródła makiet kierunku A (HTML z inline CSS i SVG) w repo: `specs/makiety/`. To one są wzorem układów, kolorów i logo.

> Uwaga o lokalizacji: dokument leży w `specs/` w katalogu głównym repo, a nie w `docs/`, bo GitHub Pages publikuje cały katalog `docs/`.

## 1. Po co

Bloomfy działa (bukiet 3D, list, koperta, link, PDF), ale wygląda generycznie i niespójnie:
kreator 3D i kartki 2D mają dwa różne style, ważne opcje chowają się w zwijanych sekcjach,
pismo i atrament wybiera się z list bez podglądu, a na ostatnim kroku główną akcją jest
„Otwórz list”, a nie wysłanie prezentu. Właściciel chce gruntownego redesignu: produkt ma
wyglądać profesjonalnie i dobrze, z nowym logo. Wybrany kierunek wizualny to **A „Atelier”**:
elegancki butik florystyczny.

## 2. Cele, czego nie robimy, czego nie wolno zepsuć

**Cele**
- Nowa identyfikacja: logo (spiralna róża), paleta, typografia, ikony PWA i favicony.
- Jeden system stylów dla wszystkich stron: `index.html` (kreator), `dlaciebie.html` (odbiorca), `cards.html` (kartki 2D).
- Nowy układ według makiet: pasek kroków, zakładki w kroku listu, ekran wysyłki z „Wyślij prezent”, minimalistyczny widok odbiorcy, kartki 2D w tym samym stylu.
- Wersja na telefon jest najważniejsza, ale komputer też ma wyglądać jak na makiecie.

**Nie robimy (non-goals)**
- Bez frameworka i bez etapu budowania. Dalej czyste HTML, CSS i moduły JS w `docs/`.
- Nie zmieniamy formatu linków ani logiki sceny 3D, renderu kartki (`paper.js`), PDF (`keepsake.js`) ani kodowania dodatków.
- Nie zmieniamy krojów na samej kartce listu (Caveat, klasyczne, proste), bo zmieniłoby to wygląd już wysłanych prezentów i PDF-ów.
- Nie robimy nowych funkcji (konta, serwer, płatności, nowe gatunki kwiatów).
- Projekt Capacitor i Google Play to osobny temat.

**Nie wolno zepsuć (anti-goals)**
- Stare linki `#v1.`, `#v2.`, `#v3.` muszą otwierać się tak jak dziś, łącznie z przekierowaniem z `index.html#v…` na `dlaciebie.html`.
- Działanie offline (PWA): wszystkie nowe pliki, w tym fonty i ikony, trafiają do cache w `sw.js`, a nazwa cache rośnie.
- Dostępność: wybrane opcje oznaczone przez `aria-pressed`/`aria-selected`, cele dotyku ≥ 44 px, kontrast ≥ 4.5:1, obsługa `prefers-reduced-motion` jak dziś.
- Widok odbiorcy nie może prowadzić do kreatora (świadoma decyzja z obecnej wersji). Zostaje też `noindex` i `no-referrer`.

## 3. Ograniczenia

- Hosting: GitHub Pages z `main:/docs`. Zero zależności sieciowych w czasie działania: żadnego Google Fonts z CDN. Fonty trzymamy lokalnie jako `woff2`, z licencją OFL w repo, jak dziś `caveat.txt`.
- Three.js 0.188 jest w repo i zostaje bez zmian.
- Skrypty zależą od konkretnych identyfikatorów DOM, więc nowy HTML musi je zachować albo trzeba dostosować kod (szczegóły w sekcji 6).
- Brak testów automatycznych. Weryfikacja ręczna w przeglądarce według listy z sekcji 8.

## 4. Rozważone podejścia

| Podejście | Co daje | Koszt / ryzyko | Decyzja |
|---|---|---|---|
| 1. Sam nowy wygląd (kolory, fonty, logo) na obecnym HTML | szybko, minimalne ryzyko | nie wchodzą zmiany układu z makiet | odrzucone |
| **2. Nowy wygląd i nowy układ, bez narzędzi do budowania** | wszystko z makiet, logika zostaje | trzeba przepisać HTML/CSS i przepiąć kilka kontrolek w JS | **wybrane przez właściciela** |
| 3. Przepisanie na framework (Vite + komponenty) | najczystszy kod na przyszłość | etap budowania, przenoszenie logiki 3D, PDF i animacji, duże ryzyko regresji | odrzucone, koszt się nie zwróci |

## 5. System wizualny (ustalone na makietach)

**Kolory (zmienne CSS)**

| Token | Wartość | Użycie |
|---|---|---|
| `--bordo` | `#7A1F35` | główny akcent, przyciski główne, logo |
| `--ink` | `#2B1A1F` | tekst |
| `--ivory` | `#F6F1E9` | tło stron |
| `--paper` | `#FFFCF7` | karty, pola, przyciski wtórne |
| `--stage` | `#EEE5D9` | tło sceny z bukietem |
| `--muted` | `#6B5B5F` | etykiety i opisy (kontrast na `--ivory` ≥ 4.5:1) |
| `--line` | `#DCCFC0` | obramowania |
| `--blush` | `#E9C9C3` | plakietki i dodatki |
| `--sage` | `#8A9A82` | detale roślinne |

**Typografia**
- Fraunces (zmienny, z kursywą): nagłówki, logotyp „bloomfy” (kursywa 500), nagłówki odbiorcy.
- Inter: cały interfejs.
- Caveat zostaje tylko na kartce listu.

**Logo**
- Znak to róża widziana z góry, narysowana jedną spiralną linią w bordowym kole (SVG z makiet).
- Logotyp: „bloomfy” małymi literami, Fraunces italic.
- Pochodne: `192.png`, `512.png`, wersja maskable z marginesem bezpiecznym, favicon SVG, pieczęć na kopercie (spirala zamiast ♥, gdy brak inicjałów).

**Komponenty wspólne**
Przycisk główny (pigułka 56 px, bordo), przycisk wtórny (obramowany), link tekstowy, przełącznik segmentowy (liczba róż), próbki kolorów (koło 44–52 px z pierścieniem zaznaczenia), kafelki wyboru z miniaturą (papier, pismo), zakładki z podkreśleniem, pasek kroków (1 Bukiet · 2 List · 3 Wyślij), notka prywatności z kłódką, okrągły przycisk-ikona na scenie.

Ikony to inline SVG obrysowe (1.8–2 px), bez emoji. Znaki ↺ ← → ⛶ ↓ ♥ ❦ z obecnego HTML zastępujemy SVG.

## 6. Ekrany i zmiany w kodzie

### 6.1 Kreator (`index.html` + `gift.js`)
- **Nagłówek:** logo i nawigacja „Bukiety 3D · Kartki · Zainstaluj”. Na telefonie nawigacja zwija się do menu albo skraca. Link „Jak to działa” z makiety komputerowej nie istnieje dziś jako strona, więc go pomijamy (decyzja projektanta).
- **Pasek kroków:** zastępuje napis „01 / 03”. Ukończone kroki są klikalne i wykonują to samo co obecne `data-go`, przyszłe są nieaktywne.
- **Krok 1 · Bukiet:** scena (`#stage`, `#reset`, `#hint`), przełącznik segmentowy 3/7/12 (`#sizes button`, kolejność bez zmian), próbki kolorów (`#colors button`), przycisk „Dalej: napisz list”. Link „Pobierz model 3D (.glb)” (`#save`) zostaje jako link tekstowy.
- **Krok 2 · List:** u góry podgląd kartki (`#desk`, bez zmian logiki). Na telefonie zostaje widoczny przy przewijaniu, tak jak teraz na komputerze. Pod nim zakładki:
  - **Treść:** `#to`, `#message` (z licznikiem znaków, nowy drobny skrypt), `#from`.
  - **Wygląd:** papier jako kafelki (`#papers button`, bez zmian). **Pismo** i **atrament** zmieniają się z `<select>` na grupy przycisków. W `gift.js` zamiast `selectedIndex` z `change` będzie indeks klikniętego przycisku (`settings[1]` i `settings[2]`, te same wartości 0..n).
  - **Dodatki:** zdjęcie (`#photo`, `#removePhoto`, `#photoInfo`), suszone kwiaty jako 3 przyciski zamiast `#sprig` `<select>` (w `extras.js` zmiana z `onchange/selectedIndex` na kliknięcie, wartość `sprig` 0/1/2 bez zmian), inicjały z podglądem pieczęci (`#initials`), podpis palcem (`#pad`, `#undo`, `#clear`). Na zakładce plakietka z liczbą użytych dodatków.
  - Przycisk „Dalej: zaklej kopertę” (`data-go="preview"`).
- **Krok 3 · Wyślij:** scena z kopertą. Przycisk „Odtwórz animację” na scenie (`data-replay`). Nagłówek „Prezent gotowy” i podsumowanie (liczba i kolor róż).
  - Główny przycisk **„Wyślij prezent”** (nowy): `navigator.share({url, title})`. Gdy Web Share jest niedostępne albo zawiedzie (poza `AbortError`), robi to samo co dzisiejsze kopiowanie linku.
  - Wtórne: „Kopiuj link” (`#copy`), „Pobierz PDF” (`data-pdf`), link „Zobacz, co zobaczy odbiorca” (`#inspect`).
  - „Otwórz list” (`data-open`) przestaje być główną akcją. Otwieranie zostaje przez kliknięcie koperty, a jako link tekstowy „Przeczytaj list” obok podglądu.
  - Notka prywatności i `#longLink` łączą się w jedną notkę z kłódką. Komunikaty stanu (`[role=status]`) zostają.
- **Komputer (≥ 821 px):** scena po lewej (elastyczna), panel po prawej (360–440 px), jak na makiecie „Kreator na komputerze”.

### 6.2 Widok odbiorcy (`dlaciebie.html`)
- **Ekran koperty:** napis „PRZESYŁKA DLA CIEBIE” i nagłówek Fraunces italic „Ktoś o Tobie dziś pomyślał” (zamiast „Kwiaty dla Ciebie”). Bukiet i koperta ze spiralną pieczęcią. Główny przycisk „Otwórz list”, pod nim „Powtórz” i „Zachowaj jako PDF”. „Pełny ekran” (`#full`) w rogu jako przycisk z ikoną. Na komputerze układ dwukolumnowy z makiety.
- **Otwarty list** (`#reading`): zostaje obecna mechanika (tryb kartki 3D i tryb czytania, rozmyty bukiet w tle, pochylanie, spadające płatki, „Pokaż całość”). Zmieniamy wygląd elementów sterujących: biała pływająca belka, okrągły przycisk zamknięcia, typografia Inter i ikony SVG. `paper.js` i `ambience.js` tworzą część przycisków same (`#savePage`, `.pagebar`, `#tilt`, `#sensorStatus`). Wolno zmienić w tych plikach **tylko teksty i znaczniki ikon tych przycisków**. Logika renderu i ruchu zostaje bez zmian, reszta wyglądu idzie przez CSS.
- Komunikat o niepełnym linku dostaje styl karty, treść bez zmian.

### 6.3 Kartki 2D (`cards.html`, `app.js`, `flowers.js`)
- Ten sam nagłówek, kolory, fonty i komponenty co kreator. Usuwamy `style.css` i przenosimy wszystko do wspólnych stylów.
- Rodzaj kartki jako 4 kafelki: Bukiet / Życzenia / List / Zaproszenie. „Kartka” zmienia nazwę na „Życzenia” tylko w etykiecie, klucz w `templates` zostaje albo mapujemy go na nową etykietę.
- Palety jako próbki kolorów (rysowane jak dziś w `choices()`), pola, duży podgląd i przyciski „Pobierz PNG” (główny) oraz „Udostępnij”.
- Render na canvasie (`render()`, `bouquet()`) zostaje. Opcjonalnie fonty canvasu z Georgia na Fraunces, jeśli wczytają się przed rysowaniem (`document.fonts.ready`). Decyzja projektanta: tak, z Georgia jako zapasowym.
- Okno instalacji (`dialog`) dostaje nowy styl i ikony zamiast „⋮”.

### 6.4 Struktura CSS
- Nowy `docs/bloomfy.css`: tokeny, reset, typografia, komponenty, układ kreatora, układ odbiorcy, `#reading`, kartki.
- `gift.css` i `style.css` znikają. Wszystkie trzy strony ładują `bloomfy.css`.
- Każda reguła jest napisana raz, bez nadpisywania tego samego selektora w kilku miejscach.

### 6.5 Pliki statyczne
- Logo: ścieżkę SVG spirali bierzemy dosłownie z `specs/makiety/A-Marka.html`: `M24 21.5a2.5 2.5 0 1 1-2.5 2.5a5 5 0 0 1 5-5a7.5 7.5 0 0 1 7.5 7.5a10 10 0 0 1-10 10a12.5 12.5 0 0 1-12.5-12.5`, viewBox 48, koło `#7A1F35`, kreska `#F6F1E9`. PNG generujemy jednorazowo skryptem (np. Python + cairosvg albo zrzut z przeglądarki). Skrypt nie trafia do `docs/`.
- Fonty: pobieramy oficjalne pliki OFL (Fraunces, Inter) z repozytorium Google Fonts na GitHubie i przycinamy `pyftsubset` do Latin + Latin Extended-A (polskie znaki) do woff2. Fraunces w dwóch plikach: `fraunces.woff2` i `fraunces-italic.woff2`. Cel: łącznie ≤ ~250 KB.
- Nowe: `fraunces.woff2`, `fraunces-italic.woff2`, `inter.woff2`, `ofl-fraunces.txt`, `ofl-inter.txt`, `logo.svg`, `favicon.svg`, nowe `192.png` i `512.png` oraz `maskable-512.png`.
- `app.webmanifest`: `theme_color` i `background_color` na `#F6F1E9`, ikona maskable.
- `sw.js`: lista plików zaktualizowana o nowe pliki i bez usuniętych, `cacheName` na `bloomfy-v9`.

### 6.6 Decyzje uzupełniające (po przeglądzie dokumentu)
- **Wdrożenie:** praca na osobnej gałęzi z commitami etapami (kreator → odbiorca → kartki). Do `main` trafia raz, gdy wszystkie trzy strony są przeniesione, więc `sw.js` nie obsługuje stanów pośrednich.
- **Przekierowanie `#v…`** w `<head>` `index.html` zostaje dosłownie, jako pierwszy skrypt.
- **Pasek kroków wstecz** działa dokładnie jak obecne przyciski `data-go`: stan bukietu, listu i dodatków zostaje, a trwająca animacja koperty jest anulowana (`cancelPresentation`).
- **Tytuł udostępniania** jest stały: „Kwiaty dla Ciebie”, bez imion i treści listu, żeby nic prywatnego nie trafiało do podglądu w komunikatorze.

## 7. Co zostaje projektantowi

- Dokładne odstępy i rozmiary na pośrednich szerokościach (tablet), w duchu makiet.
- Animacje przejść między krokami i zakładkami (krótkie, wyłączane przy reduced-motion).
- Wygląd kroku „List” na komputerze: podgląd kartki po lewej (jak dziś `#desk`), zakładki po prawej.
- Czy pasek kroków na telefonie pokazuje nazwy kroków, czy tylko numery.

## 8. Jak sprawdzamy, że działa

Ręcznie, w Chrome na komputerze (1440 px) i w trybie telefonu (390 px):
1. Przejście całej ścieżki: bukiet → list (wszystkie zakładki i dodatki) → wyślij. Podgląd kartki zmienia się na żywo.
2. „Kopiuj link”, „Wyślij prezent” (z Web Share i bez), „Pobierz PDF”, „Pobierz model 3D”, PNG strony.
3. Linki: nowy v2 bez dodatków, v3 ze zdjęciem i podpisem oraz przygotowane wcześniej linki v1, v2 i v3 wygenerowane **obecną** wersją przed zmianami. Wszystkie otwierają się poprawnie.
4. Widok odbiorcy: koperta, otwarcie, tryb czytania i kartki, zamknięcie z animacją powrotu, pełny ekran.
5. Kartki 2D: wszystkie rodzaje i palety, PNG 1200 × 1560.
6. Tryb offline po pierwszej wizycie (Service Worker) i reduced-motion.
7. Brak błędów w konsoli i brak zapytań sieciowych poza własnym hostem.
