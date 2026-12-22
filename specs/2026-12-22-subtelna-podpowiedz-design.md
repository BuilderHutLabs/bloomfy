# Subtelna podpowiedź listu — krótki projekt

**Po co:** pasek „Dotknij pieczęci, aby przeczytać list” zasłania dół sceny prezentu,
a koperta z pieczęcią sama zaprasza do kliknięcia. Odbiorca ma najpierw zobaczyć bukiet.

**Co robimy (wariant 1, wybrany przez użytkownika):**
- Pieczęć (bilecik, złożony list) delikatnie „oddycha” ciepłym światłem, dopóki list
  nie zostanie otwarty. Światło podąża za listem przy obracaniu bukietu i znika,
  gdy list jest zasłonięty kwiatami.
- Wejście do listu to mały, okrągły, półprzezroczysty przycisk z ikonką koperty w rogu
  sceny — zawsze dostępny (klawiatura, czytnik ekranu, list schowany za bukietem).
- Jeśli przez **10 s** od końca intro nikt nie otworzył listu, przy ikonce wysuwa się
  krótki, mały napis („Dotknij pieczęci” / „Dotknij bilecika” / „Dotknij listu”).
- Po pierwszym przeczytaniu napis już się nie pojawia; ikonka zostaje jako
  „Przeczytaj ponownie” (etykieta dla czytnika i podpowiedź po najechaniu).
- „Ogranicz ruch” w systemie: bez pulsowania, reszta bez zmian.

**Odrzucone:** sam napis znikający po kilku sekundach (pierwsze wrażenie nadal zasłonięte);
całkowity brak podpowiedzi (ryzyko, że ktoś nie znajdzie listu).

**Zostawione wykonawcy:** dokładny wygląd poświaty i położenie ikonki w rogu.
