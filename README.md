# Bloomfy

[Otwórz aplikację](https://builderhutlabs.github.io/bloomfy/)

Wybierz 3, 7 lub 12 róż, ustaw kolor i napisz list. Kreator (`bukiet.html`) ma trzy kroki: Bukiet, List i Wyślij. Na ostatnim kroku przycisk „Wyślij prezent” otwiera systemowe udostępnianie, a gdy go nie ma, kopiuje link do prezentu. Plik GLB zawiera sam bukiet. Urządzenia bez WebGL otrzymują nieruchomy podgląd.

Treść listu i wybór bukietu są zakodowane w części linku po znaku #. Każdy z linkiem ma dostęp do treści. Link nie wygasa i może trafić do historii przeglądarki. Aplikacja nie przechowuje listów w bazie danych.

Prezent rozpoczyna się od animacji bukietu i koperty. Możesz ją pominąć lub odtworzyć ponownie. Widok odbiorcy działa w przeglądarce bez instalacji i bez odsyłaczy do kreatora. List zajmuje całe okno. Przycisk pełnego ekranu jest dostępny w obsługujących go przeglądarkach. Ustawienie ograniczenia ruchu w systemie pozwala od razu wyświetlić cały list. Kroje Caveat, Fraunces i Inter są dołączone z licencją SIL OFL ([Caveat](docs/caveat.txt), [Fraunces](docs/ofl-fraunces.txt), [Inter](docs/ofl-inter.txt)).

W kroku List są trzy zakładki: Treść, Wygląd (papier, pismo, atrament) i Dodatki. Przeciągnij kartkę 3D, by ją przechylić. Dłuższy tekst dzieli się na strony. Tryb czytania wyświetla cały tekst w przewijanym widoku. Na urządzeniach bez WebGL kartka jest płaska. Linki v2 zawierają ustawienia listu, a starsze linki v1 otwierają się w trybie czytania.

Linki v3 mogą zawierać zdjęcie, suszone kwiaty, inicjały i odręczną parafkę. Podpis można też dodać ze zdjęcia białej kartki (Dodatki → Podpis → Z kartki): aplikacja wyrównuje światło, usuwa papier i zostawia atrament w kolorze długopisu, a ramką przycinasz sam podpis. Taki podpis trafia do linku jako przezroczysty obraz i link dostaje wersję v4. Zdjęcie jest zmniejszane lokalnie do maksymalnie 420 pikseli na dłuższym boku. Każdy z linkiem może skopiować zdjęcie i podpis. Jeśli komunikator ucina długi link, pobierz i prześlij plik Dla-Ciebie.pdf. Plik zawiera statyczny widok bukietu oraz wszystkie strony listu jako obrazy. Działa bez sieci. Możesz też zapisać każdą stronę osobno przyciskiem „PNG” pod kartką (900 × 1200 px).

List leży w scenie jako przedmiot: koperta przy bukiecie, bilecik na wstążce albo złożona kartka na stole (tylko przy świecy). Nadawca wybiera to w kroku List (Wygląd → Gdzie leży list, Jak się otwiera), może przeciągnąć kopertę na podglądzie albo wyłączyć list przełącznikiem „Dołącz list”. Odbiorca dotyka pieczęci: koperta podjeżdża, strona przygasa, pieczęć pęka i otwiera się list, a „Odłóż list” odkłada go na miejsce. Ustawienia inne niż domyślne trafiają do linku v7 (`v7.<sceneria><kolor><papier><wstążka><miejsce><otwieranie><kąt 00–35>.` i dalej zwykły prezent v2–v4). Starsze linki pokazują kopertę przy bukiecie.

[Kartki 2D](https://builderhutlabs.github.io/bloomfy/cards.html) obsługują listy, zaproszenia i eksport PNG (1200 × 1560 px). Projekty robocze znikają po odświeżeniu. Po zakończeniu instalacji pamięci podręcznej aplikacja działa offline.

## Uruchomienie

W katalogu repozytorium wykonaj `python -m http.server 8080 --directory docs --bind 127.0.0.1` i otwórz http://127.0.0.1:8080/. Pliki Three.js 0.188.0 z lokalnymi ścieżkami importu są w katalogu docs razem z [licencją MIT](docs/three.txt).

GitHub Pages publikuje katalog `docs` z gałęzi `main`. Przy każdej zmianie plików zwiększ wersję pamięci podręcznej w `docs/sw.js`. Wszystkie style są w `docs/bloomfy.css`.

`python tools/check.py` sprawdza statycznie, czy pliki z listy pamięci podręcznej istnieją, czy strony mają wymagane identyfikatory i czy nie odwołują się do zewnętrznych adresów. `tools/make_assets.py` jednorazowo generuje fonty woff2 i ikony z pobranych plików OFL. Testy: `node --test tools/*.test.mjs` (w tym sprawdzenie składni wszystkich modułów w `docs/`). Projekt redesignu i makiety są w katalogu `specs/`.

## Wersja mobilna

Instalacja PWA z menu Chrome na Androidzie lub menu udostępniania Safari na iOS. W przyszłości można wykorzystać katalog `docs` jako webDir projektu Capacitor. Przed wydaniem na Google Play trzeba przygotować projekt Android, przetestować zapis i udostępnianie w WebView oraz zbudować podpisany Android App Bundle.
