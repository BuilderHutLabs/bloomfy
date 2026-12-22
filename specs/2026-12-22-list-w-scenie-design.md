# List w scenie — projekt

Makiety: płótno „Bloomfy — kierunki redesignu”, strona „Runda 4: list w scenie” (H1–H8):
https://claude.ai/artifact/8caQ7943hQvcDJtG7Shq5J

## Po co

Odbiorca ma widzieć bukiet i list razem. Ma to wyglądać profesjonalnie i romantycznie.

Dwa wcześniejsze rozwiązania nie działały:
- **List u dołu bukietu:** zasłaniał bukiet.
- **List pod przyciskiem:** z ekranu znikał list, a po otwarciu karta zasłaniała cały bukiet.

Nowe podejście:
- List jest **przedmiotem w scenie**: kopertą, bilecikiem albo złożoną kartką.
- Otwiera się w krótkiej **ceremonii**.
- **Nadawca** decyduje, czy list w ogóle jest i gdzie leży.

To pierwszy element „wspólnej ramy” Bloomfy (koperta → odsłona → list). Później tę samą ramę dostaną kartka, zaproszenie i gwiazdy.

## Cele

- Bukiet jest zawsze widoczny w całości, a list go nie zasłania.
- List leży tam, gdzie wybrał nadawca:
  - **przy bukiecie**: koperta oparta o łodygi;
  - **na wstążce**: bilecik na sznureczku przy kokardzie;
  - **na stole**: złożona kartka obok bukietu, tylko w scenerii „Przy świecy”.
- Nadawca może przesunąć list wokół bukietu, przeciągając go na podglądzie.
- Nadawca może wyłączyć list. Wtedy pod bukietem jest tylko podpis „Od Oli, z miłością”.
- Otwarcie ma trzy chwile i trwa ok. 2,5 s:
  1. Koperta podjeżdża, a scena przygasa.
  2. Pieczęć pęka i list się wysuwa.
  3. List jest na pierwszym planie, bukiet widać w tle, opadają płatki.
- „Odłóż list” odwraca animację i list wraca na swoje miejsce.
- Nadawca może wybrać otwieranie „od razu”, bez pieczęci.
- Stare linki (v1–v6) działają i pokazują kopertę w domyślnym miejscu, przy bukiecie.

## Czego nie robimy teraz

- Ekran startowy „Co chcesz komuś wysłać?” to osobny, następny plan.
- Kartka, zaproszenie i gwiazdy przyjdą później.
- Wejściowa koperta na cały ekran (G1) odpada. Dublowałaby kopertę w scenie (decyzja Claude'a).

## Czego nie wolno zepsuć

- Animacja pisania listu, PDF, PNG, film i GLB nadal działają.
- Ograniczony ruch (`prefers-reduced-motion`): list otwiera się od razu, bez animacji.
- List da się otworzyć z klawiatury i czytnika ekranu. Dotyk na kopercie nie jest jedyną drogą.

## Ograniczenia

- Statyczny PWA bez builda i bez zewnętrznych zasobów. Wszystko jest w linku, nic na serwerze.
- Zmiana formatu linku to nowa wersja: `v7`. Parsowanie v1–v6 zostaje bez zmian.
- Testy:
  - `python tools/check.py` po każdej zmianie;
  - `node --test` dla czystych modułów;
  - wygląd i ruch sprawdzamy w przeglądarce.
- Prace startują po zatwierdzeniu bieżących zmian Codexa na gałęzi `atelier-wieczor`.

## Rozważone podejścia

**1. List jako obiekt 3D w scenie Three.js (wybrane).**
- Koperta i bilecik to obiekty przypięte do bukietu, więc obracają się razem z nim. Kartka na stole należy do nieruchomego tła stołu.
- Trafiają same do filmu, PNG i GLB.
- Koszt: obiekty 3D, wykrywanie dotknięcia przez raycasting i przejście 3D → DOM przy otwieraniu.

**2. List jako element HTML nałożony na scenę, przypięty do punktu 3D.**
- Prostszy wygląd, ostre teksty.
- Odpada:
  - nie trafia do filmu ani PNG;
  - przy obracaniu bukietu „pływa” nad nim, bo nie zasłania go poprawnie płatek przed kopertą.

**3. Stała, płaska kompozycja bez obracania (jak makieta D2).**
- Najprostsza, ale zabiera obracanie bukietu, które jest wyróżnikiem aplikacji. Odpada.

Użytkownik określił efekt („profesjonalnie i romantycznie”) i zostawił wybór techniki. Podejście 1 to decyzja Claude'a.

## Ustalenia

### Format linku `v7`

- Prefiks: `v7.<S><C><W><R><M><O><AA>.` i dalej standardowy prezent v2/v3/v4, tak jak w v6.
- Znaczenie pól:
  - **S**: sceneria, 0–1.
  - **C**: kolor róż, 0–5.
  - **W**: papier, 0–3.
  - **R**: wstążka, 0–4.
  - **M**: miejsce listu: 0 bez listu, 1 przy bukiecie, 2 na wstążce, 3 na stole.
  - **O**: otwieranie: 0 z pieczęcią, 1 od razu.
  - **AA**: kąt albo przesunięcie listu, `00`–`35`, w krokach co 10°.
- Kreator generuje v7 tylko wtedy, gdy ustawienia listu różnią się od domyślnych (M=1, O=0, AA=00). W pozostałych przypadkach link zostaje taki jak dziś (v2–v6).
- Na stole (M=3) bez scenerii przy świecy linku nie da się zbudować. Kreator na to nie pozwala, a odbiorca w takim przypadku pokazuje kopertę przy bukiecie.

### Napis na kopercie

- Na kopercie jest powitanie bez końcowego przecinka, odręcznym pismem, maksymalnie 22 znaki. Dłuższe kończy się wielokropkiem. Osobnego pola „imię odbiorcy” nie ma (decyzja Claude'a).
- Pieczęć pokazuje inicjały z dodatków, a bez inicjałów logo Bloomfy.

### Bez listu

- Treść listu jest pusta. Pod sceną jest podpis „Od {podpis}, z miłością”, a bez podpisu „Dla Ciebie”.
- Strony listu znikają z PDF i PNG. Zostaje bukiet.

### Czytanie

- **Telefon:** bukiet przygaszony u góry, list poniżej.
- **Komputer:** scena po lewej, list po prawej.
- Dotychczasowa animacja pisania zostaje.

### Kreator

- Nowe ustawienia są w kroku „List”:
  - na górze zakładki „Treść”: przełącznik „Dołącz list”, który ukrywa pola powitania i wiadomości;
  - w zakładce „Wygląd”: grupy „Gdzie leży list” i „Jak się otwiera”.
- Przeciąganie koperty na podglądzie zmienia AA.

### Bez WebGL

Koperta jest elementem HTML w rogu statycznego obrazka bukietu, a otwarcie działa jak dziś.

## Do decyzji wykonawcy

- Dokładne kształty i materiały koperty, bilecika i kartki.
- Krzywe animacji przy zachowaniu czasów.
- Punkty zaczepienia przy różnej liczbie róż.
