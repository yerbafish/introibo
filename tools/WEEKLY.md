# Cotygodniowe uzupełnianie treści (Introibo)

Zadanie odpala się co czwartek rano. Cel: dopisać treści na kolejne dni do przodu, zawsze co najmniej 14 dni od dnia uruchomienia (daty w formacie RRRR-MM-DD), zacząć od pierwszej daty, której jeszcze brakuje.

## Co dopisać
1. `med/desurmont.json` – klucz = data. Pola: `metoda` ("Desurmont / św. Alfons"), `rozmyslanie` (lista 1–2 obiektów `{zrodlo, punkty:[3 teksty]}`; źródło: Ewangelia dnia lub inny tekst z propriów dnia, z `data/RRRR-MM.json`), `uczucia` (3 obiekty `{uczucie, dla, tekst}`), `prosby` (2–3), `postanowienie`. Wzór: wpis `2026-11-28`. Teksty po polsku, w metodzie z „Katechizmu modlitwy wewnętrznej” o. A. Desurmonta; cytaty biblijne ostrożnie, najlepiej z Biblii Wujka.
2. `data/saints.json` – klucz = data, wartość = 2–3 zdania o świętym/święcie dnia (tylko pewne fakty, bez zmyślania).
3. `med/challoner.json` – klucz = data, `{tytul, punkty:[3], wniosek}`. Tylko dla dni, które ma tom II (lipiec–grudzień), z pliku `tools/source/challoner-vol2-1815.txt` (angielski, 1815, OCR – szukaj nagłówków dnia, np. „DECEMBER 8”). Tłumaczenie WIERNE, pełne, bez streszczeń i swobodnych opracowań. Cytaty biblijne zamieniaj na Biblię Wujka tylko tam, gdzie Challoner cytuje dosłownie i brzmienie Wujka znasz z pewnością; w razie wątpliwości przetłumacz wiernie sam. Dla dni styczeń–czerwiec (tom I) źródłem jest `tools/source/challoner-vol1-1815.txt` (pobrane z archive.org, ConsiderationsUponChristianV1; OCR z Google Books, 1815). Nagłówki mają postać „Jan. 2.”, „June 14.” (z zakłóceniami OCR, np. „Jan. 1 1.”, „Jan.  7*”); część nagłówków może być zniekształcona lub brakować – wtedy szukaj po sąsiednich dniach i treści, a gdy dnia nie da się rzetelnie odnaleźć, pomiń go i wspomnij o tym w podsumowaniu. Zasady tłumaczenia jak dla tomu II.

## Zasady
- Nie zmieniaj istniejących wpisów, tylko dopisuj nowe klucze.
- Oznaczenia „AI” i opis źródeł są w aplikacji (Kalendarz, „Źródła i uwagi”), nic w tekście nie dopisuj.
- Po zmianach sprawdź składnię JSON (`python3 -m json.tool`), zrób commit na `main` i wypchnij. GitHub Pages odświeży stronę sam.
- Na końcu napisz po polsku krótkie podsumowanie: jakie daty dopisano i czego nie dało się dopisać.
