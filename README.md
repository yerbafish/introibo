# Introibo

Mszalik dnia: Msza trydencka (łacina + polski) na 28.11.2026–27.11.2027, rubryki „przed 1955” i „1962”.

Statyczna strona (index.html, app.js, data/, med/). Teksty: Divinum Officium, Biblia Wujka, rozmyślania bp. R. Challonera (1759, domena publiczna); fragmenty oznaczone „AI” są tłumaczeniem wygenerowanym przez AI.

Zakładka „Książki”: spis w `books/index.json`, okładka `books/<id>/okladka.jpg`, tekst w `books/<id>/<nr>.json` (pole `html`), nagrania w `books/<id>/audio/<nr>.m4a`, obsługa w `books.js`. Tylko teksty z domeny publicznej i własne przekłady.

Po zmianie `app.js`, `books.js` lub `styles.css` podnieś numer `?v=` w `index.html`, żeby telefony pobrały nową wersję.
