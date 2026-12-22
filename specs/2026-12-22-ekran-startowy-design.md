# Ekran startowy „Co chcesz komuś wysłać?” — projekt (krótki)

## Po co

Dziś wejście na stronę od razu otwiera kreator bukietu na kroku „Wybierz róże”.
Ekran startowy ma od pierwszej chwili pokazać, czym jest Bloomfy (prezent z listem
pisanym odręcznie, wysyłany linkiem) i że to więcej niż bukiet. Wzór: makieta G0
z płótna (Runda 3).

## Cele

- Lekki, szybki ekran: nagłówek z logo i „Zainstaluj”, tytuł „Co chcesz komuś
  *wysłać?*”, podtytuł „Zawsze z listem pisanym odręcznie. Wysyłasz linkiem, bez konta.”,
  cztery kafelki.
- Kafelki (obrazek, nazwa, opis, strzałka):
  - **Bukiet 3D** — „Róże, które obejrzy z każdej strony” → kreator bukietu.
  - **Kartka** — „Urodziny, podziękowanie, święta” → `cards.html`.
  - **Zaproszenie** — „Ślub, urodziny, rocznica” → `cards.html` od razu na wzorze
    „Zaproszenie”. Bez wzmianki o SMS-ach, dopóki ich nie ma.
  - **Gwiazdy** — „Wasze zdjęcie ułożone z Drogi Mlecznej” → bez reakcji: bez strzałki,
    nie jest przyciskiem ani linkiem.
- Bez żadnych plakietek „wkrótce” (decyzja użytkownika).

## Poza zakresem

- Przebudowa kartek i zaproszeń (zostają w starym wyglądzie), potwierdzanie SMS-em,
  animacja gwiazd.
- Zgodność starych linków: użytkownik zdecydował, że linki sprzed obecnej wersji nie
  muszą się otwierać. Nic jednak nie usuwamy w tej zmianie; przekierowanie obejmuje
  formaty, które aplikacja generuje dziś (v2–v7).

## Podejścia

1. **Osobna strona startowa** (wybrana): `index.html` = ekran startowy, kreator
   przenosi się do `bukiet.html`. Start nie ładuje Three.js, „wstecz” działa naturalnie,
   zainstalowana aplikacja otwiera się na starcie. Koszt: przepięcie odnośników.
2. Krok 0 w kreatorze: mniej plików, ale start ładuje całe 3D i „wstecz” trzeba
   obsługiwać ręcznie. Odrzucone, bo start ma być szybki.

## Ustalenia techniczne

- `docs/index.html`: nowa treść (ekran startowy) z przekierowaniem linków prezentu
  `#v[1-7].` do `dlaciebie.html`, jak dziś. Mały skrypt `start.js` obsługuje
  „Zainstaluj” (to samo okno instrukcji co w kreatorze).
- `docs/bukiet.html`: dotychczasowy kreator bez zmian w działaniu. W nagłówku logo
  prowadzi do `./`, a nawigacja „Bukiety 3D” wskazuje `bukiet.html`.
- `docs/cards.html` + `app.js`: `cards.html#zaproszenie` wybiera wzór „Zaproszenie”.
  Nawigacja „Bukiety 3D” wskazuje `bukiet.html`.
- Obrazki kafelków statyczne: bukiet — istniejący render róż (`rose*.webp`); kartka
  i zaproszenie — rysowane w CSS jak w makiecie; gwiazdy — `stars.webp` (wygenerowany
  do makiet, ~42 KB).
- Service Worker: dopisać `bukiet.html`, `start.js`, `stars.webp`; podbić cache.
  `check.py`: wymagane id dla nowej strony, kreator sprawdzany pod `bukiet.html`.
- Manifest bez zmian (`start_url: ./` to teraz ekran startowy).
- Wygląd zgodny ze stylem Atelier (kość słoniowa, bordo, Fraunces + Inter); układ
  jednokolumnowy na telefonie, na komputerze kafelki w siatce 2×2.

## Dla wykonawcy

Dokładne odstępy, cienie i wersja na komputer — według stylu Atelier i makiety G0.
