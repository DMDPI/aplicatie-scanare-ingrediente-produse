# Scaner de ingrediente

Scanează lista de ingrediente de pe alimente, cosmetice și detergenți și arată un verdict, cu explicații.

## Aplicația offline (folderul principal)
Citește eticheta pe telefon (Tesseract.js) și o compară cu lista din `db.js` și `db2.js`. Fără AI și fără server.
Trebuie servită prin HTTPS o singură dată; după aceea merge fără internet.
Lista de ingrediente nu a fost încă verificată cu sursele oficiale și nu înlocuiește sfatul medicului.

Când schimbi un fișier, mărește versiunea `V` din `sw.js`, ca telefoanele să ia varianta nouă.

## `versiune-claude/`
Prima variantă, care folosește Claude pentru analiză și rulează doar ca artifact în claude.ai.

## Biblioteci incluse în `lib/`
[tesseract.js](https://github.com/naptha/tesseract.js) și tesseract.js-core 5.1.1, plus datele de limbă `ron` și `eng` din `@tesseract.js-data` (licență Apache 2.0).
