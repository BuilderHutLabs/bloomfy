# Lampiony — projekt

## Po co

Kafelek „Gwiazdy” na ekranie startowym miał od początku zawierać piękne, romantyczne
animacje do wysłania. Pierwszą z nich są **Lampiony**:

- Para w łódce na jeziorze o zmierzchu zapala jeden lampion i razem go wypuszcza.
- Jezioro odpowiada setkami lampionów.
- Na koniec ich lampion wraca do odbiorcy z prezentem.

Lampion staje się sposobem doręczenia prezentu z Bloomfy. Może przynieść list, bukiet
3D złożony przez nadawcę, bukiet z listem albo tylko napis złotym tuszem.

Animacja powstała jako szkic poza repozytorium (`Desktop/dev/lampiony-szkic`, podgląd:
https://claude.ai/artifact/BRTzbqsECoGmWfwQF6ifvK). Projekt opisuje przeniesienie
szkicu do Bloomfy jako produktu.

## Cele

- **Kafelek „Lampiony”** w miejscu „Gwiazd” na `index.html`, prowadzący do kreatora.
- **Kreator** z krokami: co przynosi lampion → bukiet (jeśli wybrany) → list albo
  napis → wyślij.
- **Cztery opcje prezentu** (decyzja użytkownika):
  - List na wstążkach.
  - Bukiet.
  - Bukiet i list (koperta wsunięta ukośnie z boku papieru bukietu).
  - Napis (lampion wraca pusty, a na jego papierze widać tekst nadawcy złotym tuszem,
    odręczną czcionką Caveat).
- **Bukiet pod lampionem** jest dokładnie tym bukietem, który nadawca złożył
  w kreatorze: liczba róż, kolor płatków, papier, wstążka (decyzja użytkownika).
  Budowany jest na telefonie odbiorcy z przepisu w linku, tym samym kodem co strona
  bukietu.
- **Strona odbiorcy `lampiony.html`** z animacją ze szkicu, w tym:
  - Zamek na wzgórzu z balkonami, tarasami i latarniami, wodospad z kamiennym mostem,
    kwitnące wiśnie i płatki na wodzie.
  - Księżyc wschodzący zza gór.
  - Para z bryłą i kolorami ubrań, łódka w wersji v3 (pawęż, wiosła w środku, bukiecik
    na dziobie).
  - Rozglądanie się palcem; na iPhonie czujnik ruchu po zgodzie przy pierwszym dotknięciu.
  - Przywołanie lampionu podwójnym stuknięciem od 15. sekundy, samodzielny powrót
    w 45. sekundzie (decyzja użytkownika).
  - Na koniec „Obejrzyj jeszcze raz”.

## Poza zakresem

- **Inne tła** (zima, klif z latarnią, japońskie jezioro). Na razie jest jedno tło:
  zamek.
- **Pierwotna idea „Gwiazd”** (zdjęcie ułożone z Drogi Mlecznej). Kafelek zmienia
  przeznaczenie.
- **Prawdziwe postacie 3D** i dźwięk.
- **Narzędzia szkicu** (przyciski Złoto/Róż/Biel, „Od nowa”, przełącznik prezentu,
  parametry `?t=…&freeze`) nie trafiają do produktu. Kolor światła jest stały:
  złoto. Ukryty parametr diagnostyczny może zostać, jeśli wykonawca go potrzebuje.
- **Zmiany w obecnym kreatorze bukietu** poza tym, co wymaga tryb Lampionów.

## Czego nie wolno zepsuć (anty-cele)

- Strona bukietu (`bukiet.html`, `dlaciebie.html`) musi wyglądać i działać dokładnie
  tak jak dziś. Wydzielenie modułu bukietu nie może zmienić żadnego piksela ani
  kolejności ładowania, która wpływa na odbiorcę.
- Stare linki (v1–v8, `specs/fixtures/links.json`) otwierają się jak dotąd.
- Odbiorca nie może utknąć bez prezentu: przywołanie jest opcjonalne, a lampion i tak
  wraca sam.
- Animacja nie może „przycinać się” na zwykłym telefonie tak, że zepsuje to nastrój.
  Spadek jakości (rozdzielczość, mniej lampionów) jest lepszy niż szarpanie.

## Ograniczenia

- **Bloomfy:**
  - Statyczny PWA w `docs/`, bez builda i npm, Three.js 0.188 lokalnie, żadnych
    zewnętrznych zasobów (AGENTS.md).
  - Dane prezentu są tylko w hashu linku. Nie ma serwera, więc gotowego modelu bukietu
    nie da się wysłać: odbiorca zawsze buduje bukiet z przepisu.
  - Każda zmiana w `docs/` wymaga podbicia `cacheName` w `sw.js` (dziś `bloomfy-v59`),
    dopisania nowych plików do listy SW, `python tools/check.py` i
    `node --test tools/*.test.mjs`.
- **Format linku:** zmiana to nowa wersja. `v8` jest zajęte (pozycja zdjęcia), więc
  Lampiony dostają **`v9`**.
- **Teksty** są po polsku, a wygląd kreatora zgodny z Atelier (`bloomfy.css`).
- **Przeglądarki:** cel to iPhone z iOS 15.4+ (WebGL2) i Android z Chrome. Szkic
  sprawdzano dotąd tylko w przeglądarce na komputerze; wymagany jest test na
  prawdziwych telefonach.
- **Rozmiar pobierania strony odbiorcy:**
  - `three.js` i `core.js`: około 2,2 MB.
  - Tła: około 0,3 MB (2 × WebP + 2 × JPEG).
  - Łódka: 1,4 MB.
  - Róże `heads.glb`: 2,7 MB, tylko gdy lampion przynosi bukiet.
  - Wszystko jest w pamięci podręcznej SW po pierwszym otwarciu.
- **Codex** równolegle zmienia `main`. Przed scaleniem zawsze `git fetch` i scalenie
  `origin/main`.

## Podejścia do bukietu pod lampionem

1. **Wspólny moduł „złóż bukiet z przepisu”** — **wybrane (decyzja użytkownika)**.
   - Z `bouquet.js` wydzielamy budowę bukietu do nowego modułu:
     - materiały (papier, złoto, satyna wstążki, łodyga, aksamit płatków `translucent`);
     - `wrapping()`, `batch()`, `arrange()`, `recolor()`;
     - zieleń z `greenery.js`, róże z `heads.glb` przez `arrangement.js`.
   - `bouquet.js` korzysta z niego bez zmiany wyglądu. Lampiony korzystają z niego,
     żeby zawiesić bukiet pod lampionem.
   - Plus: jedno źródło wyglądu.
   - Koszt: przebudowa ważnego pliku, potwierdzona testami i porównaniem zrzutów.
2. **Pożyczenie sceny `bouquet.js`** w ukrytym pojemniku. Odrzucone: dwie sceny WebGL
   naraz, ukryty DOM tylko po to, żeby moduł się uruchomił, kruche przy zmianach.
3. **Kopia kodu bukietu w Lampionach.** Odrzucone: dwie kopie z czasem zaczną się
   różnić.

## Ustalenia

### Wspólny moduł bukietu

- **Nowy plik `docs/bouquetbuild.js`.** Eksportuje funkcję budującą grupę bukietu
  z przepisu `{count, tone, wrap, ribbon}` (jak dziś w `update()`: 3/7/12 róż, kolor
  0–5, papier 0–3, wstążka 0–4). Funkcja zwraca grupę Three.js gotową do dodania do
  dowolnej sceny oraz uchwyt do ponownego kolorowania i zwolnienia geometrii. Kształt
  API ustala wykonawca.
- **Bez zależności od strony:** moduł nie dotyka DOM-u, renderera ani kamery. Ładowanie
  `heads.glb` zostaje w nim albo jest przekazywane, ale na stronie bukietu odbywa się
  tak samo jak dziś (żadnego dodatkowego pobrania).
- **Światło aksamitu:** `translucent()` korzysta dziś z `directionalLights[0]` sceny.
  - Na stronie bukietu zostaje bez zmian.
  - W Lampionach scena dostarcza światło, które temu odpowiada (ciepłe światło lampionu
    lub jeziora), albo moduł przyjmuje kierunek światła z zewnątrz.
- **Bez zmian na stronie bukietu:** `bouquet.js` po zmianie robi dokładnie to samo.
  Weryfikacja:
  - `check.py` i wszystkie testy node;
  - porównanie zrzutów `bukiet.html` i `dlaciebie.html` przed i po dla co najmniej:
    7 róż Rubin domyślnie, 3 róże Puder, 12 róż Bez, każdego papieru i każdej wstążki;
  - eksport `.glb` i 18 podglądów 2D z `portrait()` działają jak dotąd.

### Kafelek i kreator

- **Kafelek na `index.html`:** w miejscu „Gwiazd” staje „Lampiony”, już jako link
  (strzałka, `data-kind="lanterns"`).
  - Obrazek: kadr ze szkicu, mały WebP jak `stars.webp`.
  - Opis kafelka, moja propozycja: „Lampion, który wróci z Twoim prezentem”.
- **Kreator jako tryb `bukiet.html`** (moja decyzja: korzysta z istniejących kroków,
  podglądu i wysyłki; osobna strona powielałaby kreator).
  - **Włączenie trybu** (moja decyzja): parametr zapytania `bukiet.html?lampiony`.
    - Nie koliduje z trasowaniem po hashu.
    - Przetrwa odświeżenie i powrót „wstecz”.
    - Zwykłe `bukiet.html` działa dokładnie jak dziś.
    - Z trybu wychodzi się logo albo kafelkiem na starcie. Przełączania wewnątrz
      kreatora na zwykły bukiet nie ma.
  - **Pasek kroków w trybie** (moja decyzja): Lampion → Bukiet → List → Wyślij.
    - Kroki niepotrzebne dla wybranej opcji są ukryte, a nie tylko wyłączone.
    - `go()`/`data-nav` przeskakują ukryte kroki.
  - Wejście z kafelka otwiera kreator z krokiem 0 „Lampion”: wybór co przynosi (List /
    Bukiet / Bukiet i list / Napis) oraz pole napisu dla opcji „Napis”.
  - Krok „Bukiet” pokazuje się tylko przy bukiecie. Krok „List” jest przy liście i przy
    bukiecie z listem.
  - „Napis” to jedno pole tekstowe z limitem, który ustala wykonawca. W szkicu
    „Kocham Cię” mieści się w dwóch liniach na ścianie lampionu.
  - Opcja „Napis” to tylko ten tekst (moja decyzja): bez podpisu, zdjęcia i wyboru
    czcionki. Zawsze jest Caveat złotym tuszem.
- **Podgląd w kreatorze:**
  - Kroki bukietu i listu wyglądają jak dziś.
  - W kroku 0 wystarczy statyczny kadr lampionu z wybraną opcją, bez uruchamiania
    animacji.
  - „Podgląd” w kroku Wyślij otwiera `lampiony.html` z gotowym linkiem.
- **Wyślij:** ten sam mechanizm linku i udostępniania co dziś, z linkiem `v9`.

### Link `v9`

- **Postać:** `#v9.<opcja><kolor róż><papier><wstążka><tło>.<napis>.<prezent v2/v3/v4 albo v8>`.
  - opcja: 0 list, 1 bukiet, 2 bukiet i list, 3 napis;
  - kolor róż: 0–5 jak w kreatorze (Rubin … Bez);
  - tło: 0 = zamek, miejsce na kolejne;
  - liczba róż jak dziś w payloadzie v2; payload v2 dalej niesie też kolor zastępczy
    `fallbackTone()` (0–2), jak w linkach v2–v7;
  - list i jego załączniki (podpis, zdjęcie) w wewnętrznym prezencie;
  - pusty list przy opcjach bez listu;
  - napis zakodowany tak, żeby nie zawierał kropki, pusty poza opcją 3.
- **Ustalenia co do pól** (moje decyzje):
  - Prefiks ma zawsze ten sam układ i kolejność pól, niezależnie od opcji.
  - Liczba róż jedzie zawsze w wewnętrznym v2 (przy opcjach bez listu z pustą treścią),
    a kolor płatków w prefiksie, bo pole koloru w v2 mieści tylko 0–2 (kolory 3–5
    jechały dotąd w prefiksie v6/v7, którego `v9` nie zawiera). Przepis bukietu
    `{liczba z v2, kolor, papier, wstążka z prefiksu}` jest więc kompletny w każdym
    linku.
  - `v9` zawiera tylko v2/v3/v4 albo v8 (zdjęcie) z v3/v4 w środku. Nigdy nie zawiera
    v5/v6/v7, bo ich pola sceny, papieru i wstążki dublowałyby się z prefiksem.
- **Kod:** parsowanie i tworzenie prefiksu w osobnym module, wzorem `letterplace.js`,
  z testem `tools/*.test.mjs`. Test obejmuje: każdą opcję, napis z polskimi znakami
  i kropką, prefiks z wewnętrznym v8 i odrzucenie błędnego prefiksu.
- **Przekierowanie:** `index.html` kieruje `#v9.` do `lampiony.html` (dziś kieruje
  `#v[1-7].` do `dlaciebie.html`).

### Strona odbiorcy `lampiony.html`

- **Kod ze szkicu:** wykonawca rozbija jeden duży `index.html` szkicu na moduły:
  - niebo i tła;
  - jezioro, mgła i płatki;
  - lampiony;
  - łódka i para;
  - prezent pod lampionem;
  - przebieg animacji i obsługa dotyku.
- **Pliki z szkicu do `docs/`:**
  - `plates/` (cztery pliki);
  - `boat.glb`;
  - `people.js`;
  - `three.js`, `core.js`, `loader.js`, `geometry.js`, `skeleton.js` — już są
    w `docs/`.
- **Pamięć podręczna** (moja decyzja): `lampiony.html`, jej moduły, `plates/`,
  `boat.glb` i `people.js` trafiają na listę SW, tak jak dziś `heads.glb` i
  `table.glb`. Po pierwszej wizycie wszystko działa bez sieci.
- **Skrypty Blendera** (`castle2.py`, `boat.py`, `pack.py`, `render_scenery2.sh`)
  trafiają do `tools/lampiony/`, tak jak `tools/table.py`, żeby tła i łódkę dało się
  odtworzyć.
- **Prezent pod lampionem:**
  - list: koperta ze szkicu;
  - bukiet: z `bouquetbuild.js`, zawieszony na dwóch wstążkach za tylny brzeg papieru,
    róże zwrócone do odbiorcy, kołysanie;
  - bukiet i list: mniejsza koperta wsunięta ukośnie;
  - napis: tekst z linku na ścianie lampionu, lampion obraca się nim do odbiorcy.
- **Dotknięcia po powrocie lampionu:**
  - **Koperta** otwiera list w oknie czytania jak na `dlaciebie.html`
    (`paper.js` → `renderLetter`, ten sam wygląd i odręczne pisanie).
  - **Bukiet** (decyzja użytkownika): zbliżenie na miejscu, bez opuszczania sceny.
    - Kamera płynnie podjeżdża do bukietu pod lampionem, tło rozmywa się mocniej.
    - Odbiorca obraca bukiet palcem w ograniczonym zakresie (obrót w poziomie, lekkie
      pochylenie, bez przybliżania szczypnięciem). Rozglądanie się wyłącza się na ten
      czas.
    - Przy opcji „Bukiet i list” koperta zostaje widoczna obok i można ją dotknąć.
    - Przycisk „Wróć” albo dotknięcie poza bukietem płynnie wraca do kadru z lampionem.
    - Lampion z bukietem cały czas wisi i kołysze się w scenie; animacja nie zaczyna
      się od nowa.
  - Wybór pada na to, co jest bliżej palca.
- **Koniec:** po zamknięciu listu lub przy opcji „Napis” po kilku sekundach pojawia się
  „Obejrzyj jeszcze raz”.
- **Start animacji** (moja decyzja): zegar opowieści rusza dopiero, gdy wczytane są
  wszystkie potrzebne pliki, łącznie z `heads.glb` i zbudowanym bukietem przy opcjach
  z bukietem.
  - Do tego czasu widać ekran ładowania w kolorach sceny z napisem
    „Zapalam lampiony…”.
  - Okna 15 s i 45 s liczą się od tego startu, więc lampion nigdy nie wraca przed
    prezentem.
  - `heads.glb` wstrzymuje start najwyżej 20 s. Jeśli do tej pory nie dotrze (albo
    od razu zwróci błąd), animacja rusza bez bukietu: przy „Bukiet i list” z samym
    listem, przy „Bukiet” z napisem „Twój bukiet czeka w Bloomfy”, a gdy i list się
    nie wczytał — z samym lampionem. Róże, które dotrą później, nie pojawiają się
    w trakcie animacji.
  - Zgodę na czujnik ruchu iPhone pyta przy pierwszym dotknięciu w trakcie animacji
    (jak w szkicu); start nie czeka na dotknięcie.
- **Jakość na telefonie:**
  - jak w szkicu: rozdzielczość spada automatycznie, gdy klatki są za wolne;
  - wykonawca dodaje próg mniejszej liczby lampionów dla słabych urządzeń;
  - punkt odniesienia (moja decyzja): iPhone 11 i Android ze średniej półki z 2021 r.
    Za szarpanie uznajemy utrzymujące się poniżej 30 klatek/s. Wtedy najpierw spada
    rozdzielczość, potem liczba dalekich lampionów;
  - `prefers-reduced-motion` pokazuje gotowy końcowy kadr (jak `motion` w szkicu).
- **Bez WebGL:** pokazujemy statyczny kadr i od razu prezent (list albo bukiet 2D jak
  w obecnym zapasowym podglądzie).

## Dla wykonawcy

- Dokładne API `bouquetbuild.js` i podział modułów strony Lampionów.
- Kodowanie napisu w linku, limit znaków i obsługa emoji.
- Wygląd kroku 0 w kreatorze (kafelki opcji zgodne z Atelier) i statyczny kadr
  podglądu.
- Kolejność ładowania na stronie odbiorcy: najpierw tła i scena, róże tylko gdy
  potrzebne.
- Testy przeglądarkowe kluczowych kadrów (zmierzch, puszczenie, rój, powrót z każdą
  opcją).
