# Bloomfy

[Otwórz aplikację](https://builderhutlabs.github.io/bloomfy/)

Polski kreator bukietów, listów, zaproszeń i kartek. Wybierz szablon i paletę, wpisz tekst i pobierz PNG (1200 × 1560 px). Na urządzeniach obsługujących udostępnianie plików możesz przekazać obraz bezpośrednio do innej aplikacji.

Treść pozostaje w pamięci karty przeglądarki do odświeżenia lub zamknięcia. Zapisz obraz przed wyjściem. Po pierwszym pełnym załadowaniu aplikacja działa również offline.

## Uruchomienie

W katalogu repozytorium wykonaj `python -m http.server 8080 --directory docs --bind 127.0.0.1` i otwórz http://127.0.0.1:8080/. Aplikacja używa HTML, CSS i Canvas 2D bez zewnętrznych bibliotek.

GitHub Pages publikuje katalog `docs` z gałęzi `main`. Przy każdej zmianie plików zwiększ wersję pamięci podręcznej w `docs/sw.js`.

## Wersja mobilna

Instalacja PWA z menu Chrome na Androidzie lub menu udostępniania Safari na iOS. W przyszłości można wykorzystać katalog `docs` jako webDir projektu Capacitor. Przed wydaniem na Google Play trzeba przygotować projekt Android, przetestować zapis i udostępnianie w WebView oraz zbudować podpisany Android App Bundle.
