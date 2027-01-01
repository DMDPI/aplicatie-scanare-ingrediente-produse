# Scaner de ingrediente

Scanează lista de ingrediente de pe alimente, cosmetice și detergenți și arată un verdict, cu explicații.

## Aplicația offline (folderul principal)
Citește eticheta pe telefon (PaddleOCR PP-OCRv6 prin ONNX Runtime), o compară cu lista din `db.js` și `db2.js` și calculează Nutri-Score 2023 (`nutriscore.js`). Fără AI și fără server.
Trebuie servită prin HTTPS o singură dată; după aceea merge fără internet.
Lista de ingrediente nu a fost încă verificată cu sursele oficiale și nu înlocuiește sfatul medicului.

Când schimbi un fișier, mărește versiunea `V` din `sw.js`, ca telefoanele să ia varianta nouă.

## `versiune-claude/`
Prima variantă, care folosește Claude pentru analiză și rulează doar ca artifact în claude.ai.

## Biblioteci și modele incluse în `pp/`
[ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.22 (licență MIT) și modelele PP-OCRv6 small din
[PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR), în forma ONNX din pachetul [RapidOCR](https://github.com/RapidAI/RapidOCR) (licență Apache 2.0, `pp/LICENSE`).

## Codul de bare
`cod.js` citește codul cu `BarcodeDetector` sau, unde nu există, cu [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) (MIT) din `cod/`. Numărul se caută în [Open Food Facts](https://world.openfoodfacts.org) și apoi în [Open Beauty Facts](https://world.openbeautyfacts.org) (date sub licența ODbL); căutarea cere internet, iar produsele găsite rămân pe telefon.

## Dicționarul de ingrediente

`dictionar.js` conține nume de ingrediente în mai multe limbi și provine din taxonomiile
[Open Food Facts](https://world.openfoodfacts.org), © contribuitorii Open Food Facts, sub licența
[Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Fișierul derivat este oferit sub aceeași licență.

Ingredientele noi se adaugă în `unelte/ingrediente.txt`, apoi se rulează `python3 unelte/genereaza.py FOLDER_CU_TAXONOMII`,
care reface `db3.js` și `dictionar.js`. `unelte/verifica_alergeni.py` verifică alergenii din dicționar.

## Numele produsului

`nume.js` ia denumirea de pe ambalaj (de obicei chiar înainte de „Ingrediente:”). Dacă într-o poză se vede codul de bare și există internet,
numărul codului (doar el, nu poza) se caută în aceleași baze de date și de acolo vin marca și numele.

## A doua variantă: `ce-contine/`

Aceeași citire și aceeași bază de date, cu ecrane mai simple: Scanner → rezultate cu coduri E colorate → scor → detalii, plus dicționar de aditivi.
Adresa: https://dmdpi.github.io/aplicatie-scanare-ingrediente-produse/ce-contine/

- `citire.js` – citirea pozelor, comună celor două variante
- `aditivi.js` – numele exact al fiecărui cod E și doza zilnică acceptabilă
- `euri.js` – toate codurile E: lista oficială UE (Regulamentul 1333/2008) și cele retrase sau folosite în alte țări. Se reface cu `python3 unelte/euri.py AAAALLZZ`, unde data e cea a ultimei variante consolidate; codurile din afara listei se scriu în `unelte/euri_in_plus.txt`
- `inci.js` – glosarul UE de ingrediente cosmetice (Decizia 2025/1175) și listele de interzise, restricționate, coloranți, conservanți și filtre UV din Regulamentul 1223/2009. Se reface cu `python3 unelte/inci.py AAAALLZZ`; numele românești ale plantelor sunt în `unelte/plante_ro.txt`, iar regulile „ce este” în `unelte/inci_final.js`
- `extra.js`, `extra.css` – familia, cantitatea pe porție și compararea a două produse, comune celor două variante
