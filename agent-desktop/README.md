# Echipa de Agenti

Aplicatie pentru Windows: un coordonator imparte sarcina, agentii lucreaza in paralel,
iar un verificator controleaza fiecare rezultat si il trimite inapoi la corectat (cel mult 2 ori).

## Instalare
Ruleaza `EchipaDeAgenti-Setup-0.1.0.exe`. Nu este semnat digital, deci Windows SmartScreen
va avertiza: "Mai multe informatii" -> "Ruleaza oricum".

## Prima utilizare
1. Alege furnizorul, pune cheia API si apasa "Salveaza si incarca modelele".
2. Alege modelul coordonatorului, al verificatorului si al agentilor.
3. Alege un folder de lucru (ideal o copie, nu originalele).
4. Scrie sarcina si porneste. Scrierea de fisiere, comenzile si accesul web cer aprobare.

## Limite
- Citeste doar fisiere text (inclusiv DXF). DWG, PDF, Word si Excel nu pot fi citite direct.
- Nu are cautare web; poate doar descarca o adresa data.
- Comenzile aprobate ruleaza cu drepturile tale si nu sunt limitate la folderul de lucru.
- Costul il platesti fiecarui furnizor, dupa consum. Verificarea creste consumul.

## Dezvoltare
`npm install`, `npm start`, `npm test`, `npm run dist` (creeaza installerul in `dist/`).
