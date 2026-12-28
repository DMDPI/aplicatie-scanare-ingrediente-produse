/* Cosmetice (nume INCI) și detergenți. Rând: [nume|sinonime, risc, ce este, efecte, boli, dovezi, etichete]
   etichete: i iritant, p de evitat în sarcină, c de evitat la copii, parfum, formaldehida */
const rand=([n,risc,rol,efecte="",boli="",dovezi="",tags=""])=>["",n,risc,rol,efecte,boli,dovezi,tags];
const EU="Permis în UE în concentrații limitate.",IRIT="Poate irita pielea și ochii.",ALP="Poate provoca alergie de contact.";
const DB_COS=[
["butylparaben|propylparaben",1,"Conservant (paraben)",ALP,"Suspiciune de efect hormonal",EU+" Concentrația a fost redusă din precauție."],
["isobutylparaben|isopropylparaben|phenylparaben|benzylparaben",2,"Conservant (paraben)","Suspiciune de efect hormonal.","Perturbare hormonală","Interzis în cosmetice în UE."],
["methylparaben|ethylparaben",0,"Conservant (paraben)","Rar alergii.","",EU+" Considerat sigur de comitetul științific UE."],
["methylisothiazolinone|methylchloroisothiazolinone|kathon",2,"Conservant",ALP+" Alergen frecvent.","Dermatită de contact","Interzis în UE în produsele care rămân pe piele (MI).","i"],
["benzisothiazolinone",1,"Conservant",ALP,"Dermatită de contact","Sensibilizant cunoscut.","i"],
["dmdm hydantoin|imidazolidinyl urea|diazolidinyl urea|bronopol|2-bromo-2-nitropropane-1.3-diol|2-bromo-2-nitropropane-1 3-diol|sodium hydroxymethylglycinate|quaternium-15",2,"Conservant care eliberează formaldehidă",ALP,"Formaldehida este cancerigenă (IARC grupa 1)","Cantitățile eliberate sunt mici; riscul principal este alergia. Quaternium-15 e interzis în UE.","i"],
["triclosan",2,"Antibacterian","Poate favoriza rezistența bacteriilor.","Suspiciune de efect hormonal","Restricționat în UE."],
["bha",2,"Antioxidant sintetic","","Posibil cancerigen (IARC 2B)","Dovezi din studii pe animale."],
["butylphenyl methylpropional|lilial",2,"Parfum (Lilial)",ALP,"Toxic pentru reproducere","Interzis în UE din 2022.","p parfum"],
["zinc pyrithione",2,"Antimătreață","","Toxic pentru reproducere","Interzis în cosmetice în UE din 2022.","p"],
["hydroquinone",2,"Depigmentant","Irită și poate păta pielea.","","Interzis în cosmetice în UE (cu excepții profesionale).","i p"],
["dibutyl phthalate|diethylhexyl phthalate",2,"Ftalat","","Toxic pentru reproducere","Interzis în cosmetice în UE.","p"],
["cyclotetrasiloxane",2,"Silicon (D4)","Persistă în mediu.","Toxic pentru reproducere","Restricționat în UE.","p"],
["cyclopentasiloxane|cyclohexasiloxane|cyclomethicone",1,"Silicon volatil","Persistă în mediu.","","Restricționat în UE în produsele care se clătesc."],
["benzophenone-3|oxybenzone|ethylhexyl methoxycinnamate|octocrylene|homosalate",1,"Filtru UV","Posibile alergii.","Suspiciune de efect hormonal",EU+" Protecția solară rămâne importantă."],
["p-phenylenediamine|toluene-2.5-diamine|toluene-2 5-diamine|resorcinol",2,"Substanță din vopseaua de păr","Alergii care pot fi grave.","Dermatită severă","Fă test pe piele înainte.","i p c"],
["retinol|retinyl palmitate|retinyl acetate|retinal",1,"Vitamina A","Irită și sensibilizează la soare.","Risc pentru făt la expunere mare","Evitat în sarcină din precauție.","p i"],
["salicylic acid",1,"Exfoliant","Poate irita.","",EU+" Nu se folosește la copii mici.","i p c"],
["sodium lauryl sulfate",1,"Agent de spălare","Usucă și irită pielea.","Agravează eczema","Efect iritant dovedit.","i"],
["sodium laureth sulfate|ammonium laureth sulfate|ammonium lauryl sulfate",1,"Agent de spălare","Poate usca pielea sensibilă.","","Mai blând decât SLS.","i"],
["alcohol denat|sd alcohol",1,"Alcool denaturat","Usucă pielea.","","","i"],
["talc",1,"Pulbere absorbantă","De evitat inhalarea.","Probabil cancerigen (IARC 2A, 2024)","Dovezi limitate la oameni.","c"],
["aluminum chlorohydrate|aluminium chlorohydrate|aluminum zirconium",1,"Antiperspirant","Poate irita pielea lezată.","","Comitetul UE îl consideră sigur în limitele stabilite."],
["parfum|fragrance",1,"Parfum (amestec nedeclarat)",ALP,"Dermatită de contact","Cauză frecventă de alergie la cosmetice.","parfum"],
["limonene|linalool|citronellol|geraniol|citral|coumarin|eugenol|hexyl cinnamal|benzyl salicylate|benzyl alcohol|alpha-isomethyl ionone|amyl cinnamal|cinnamal|isoeugenol|farnesol|hydroxycitronellal|benzyl benzoate",1,"Substanță parfumantă alergenă",ALP,"Dermatită de contact","UE obligă declararea ei.","parfum"],
["cocamidopropyl betaine|cocamide dea|cocamide mea",1,"Agent de spălare blând","La unii provoacă alergie.","","","i"],
["phenoxyethanol",0,"Conservant","Rar iritații.","",EU],
["sodium benzoate|potassium sorbate|sorbic acid|benzoic acid|dehydroacetic acid|sodium dehydroacetate|chlorphenesin|ethylhexylglycerin|caprylyl glycol|hexanediol",0,"Conservant sau ajutor de conservare","","",EU],
["ci 77891|titanium dioxide",0,"Pigment alb și filtru UV","De evitat inhalarea din spray sau pudră.","",EU],
["ci 77491|ci 77492|ci 77499|ci 77007|ci 75470|ci 19140|ci 16035|ci 42090|ci 17200|ci 15985|ci 14700|ci 47005|mica",0,"Colorant sau pigment","","",EU],
["aqua|water|eau|apa",0,"Apă"],
["glycerin|glycerine|propylene glycol|butylene glycol|pentylene glycol|propanediol|sorbitol|betaine|urea|sodium pca|hyaluronic acid|sodium hyaluronate|panthenol|allantoin|sodium lactate|lactic acid|glycolic acid",0,"Hidratant sau activ pentru piele"],
["cetearyl alcohol|cetyl alcohol|stearyl alcohol|behenyl alcohol|stearic acid|palmitic acid|glyceryl stearate|cetearyl glucoside|isopropyl myristate|isopropyl palmitate|caprylic capric triglyceride|caprylic/capric triglyceride|squalane|dimethicone|dimethiconol|paraffinum liquidum|mineral oil|petrolatum|cera alba|beeswax|lanolin",0,"Emolient: catifelează pielea"],
["butyrospermum parkii|shea butter|helianthus annuus|olea europaea|cocos nucifera|prunus amygdalus|argania spinosa|simmondsia chinensis|aloe barbadensis|chamomilla recutita|calendula officinalis",0,"Ulei sau extract din plante","Rar alergii."],
["tocopherol|tocopheryl acetate|ascorbic acid|sodium ascorbyl phosphate|niacinamide|caffeine|zinc oxide|ceramide np",0,"Vitamină sau activ pentru piele"],
["xanthan gum|carbomer|hydroxyethylcellulose|acrylates copolymer|polyquaternium|guar hydroxypropyltrimonium chloride|peg|ppg|ceteareth|steareth|laureth|polysorbate|coco-glucoside|decyl glucoside|lauryl glucoside|disodium laureth sulfosuccinate|sodium cocoyl isethionate|cetrimonium chloride|behentrimonium chloride",0,"Ajută textura, spumarea sau pieptănarea"],
["citric acid|sodium citrate|sodium chloride|sodium hydroxide|triethanolamine|disodium edta|tetrasodium edta",0,"Reglează aciditatea sau consistența"],
["sodium fluoride|sodium monofluorophosphate|stannous fluoride",0,"Fluor anticarie","Nu înghiți pasta.","Fluoroză dacă e înghițit des de copii",EU],
["hydrated silica|calcium carbonate|sodium saccharin",0,"Ingredient obișnuit în pasta de dinți"]
].map(rand);
const DB_DET=[
["hipoclorit de sodiu|sodium hypochlorite|inalbitor pe baza de clor|inalbitori pe baza de clor|clor activ",2,"Dezinfectant cu clor (clor, înălbitor)","Arde ochii, pielea și căile respiratorii. Nu-l amesteca cu acizi sau amoniac: degajă gaz toxic.","Arsuri, crize de astm","Pericol dovedit.","i c"],
["hidroxid de sodiu|sodium hydroxide|soda caustica|hidroxid de potasiu|potassium hydroxide",2,"Substanță foarte alcalină","Corozivă în concentrație mare.","Arsuri chimice","Pericol dovedit.","i c"],
["acid clorhidric|hydrochloric acid|acid sulfuric|sulfuric acid",2,"Acid puternic","Coroziv; vapori iritanți.","Arsuri, iritații respiratorii","Pericol dovedit.","i c"],
["amoniac|ammonia|ammonium hydroxide",2,"Degresant","Vapori foarte iritanți.","Iritații respiratorii","Pericol dovedit.","i c"],
["butoxietanol|2-butoxyethanol|butoxyethanol",1,"Solvent","Irită ochii și pielea.","","Aerisește când folosești.","i"],
["clorura de benzalconiu|benzalkonium chloride|compusi cuaternari de amoniu",1,"Dezinfectant","Irită pielea și ochii. Toxic pentru viața acvatică.","Posibil astm la expunere repetată","","i c"],
["methylisothiazolinone|methylchloroisothiazolinone|benzisothiazolinone|octylisothiazolinone",1,"Conservant",ALP,"Dermatită de contact","Sensibilizanți cunoscuți.","i"],
["fosfati|phosphates",1,"Dedurizant","Poluează apele (algele se înmulțesc).","","Restricționați în UE la detergenții de rufe."],
["fosfonati|phosphonates|edta|policarboxilati|polycarboxylates",1,"Leagă calcarul","Se degradează greu în mediu.","",""],
["agenti de suprafata anionici|surfactanti anionici|tensioactivi anionici|anionic surfactants|sodium laureth sulfate|sodium dodecylbenzenesulfonate",1,"Substanță de spălare","Usucă și irită pielea.","Agravează eczema","","i"],
["agenti de suprafata cationici|tensioactivi cationici|cationic surfactants",1,"Balsam sau dezinfectant","Poate irita. Toxic pentru viața acvatică.","","","i"],
["agenti de suprafata neionici|surfactanti neionici|tensioactivi neionici|nonionic surfactants|agenti de suprafata amfoteri|tensioactivi amfoteri|sapun|soap",0,"Substanță de spălare","Evită contactul cu ochii."],
["inalbitori pe baza de oxigen|percarbonat de sodiu|sodium percarbonate|peroxid de hidrogen|hydrogen peroxide|taed",1,"Înălbitor cu oxigen","Irită ochii.","","","i"],
["enzime|enzymes|proteaza|protease|amilaza|amylase|lipaza|lipase|celulaza|cellulase|subtilisin|mannanase",0,"Enzime care desfac petele","Nu inhala pulberea.","Rar alergie respiratorie"],
["inalbitori optici|stralucitori optici|optical brighteners",1,"Fac rufele să pară mai albe","Rămân pe haine; rar iritații.","",""],
["parfum|fragrance|parfumuri",1,"Parfum",ALP,"Dermatită de contact","","parfum"],
["limonene|linalool|citronellol|geraniol|citral|coumarin|eugenol|hexyl cinnamal|benzyl salicylate",1,"Substanță parfumantă alergenă",ALP,"Dermatită de contact","UE obligă declararea ei.","parfum"],
["zeoliti|zeolites|carbonat de sodiu|sodium carbonate|silicat de sodiu|sodium silicate|acid citric|citric acid|sare|sodium chloride|apa|aqua|etanol|ethanol",0,"Ingredient ajutător obișnuit"]
].map(rand);
/* completări INCI */
DB_COS.push(
["", "pinene|terpineol|linalyl acetate|geranyl acetate|acetyl cedrene|vanillin|camphor|methyl salicylate|rose ketones|tetramethyl acetyloctahydronaphthalenes|citrus limon peel oil|citrus aurantium dulcis peel oil|citrus aurantium peel oil|lavandula angustifolia oil|mentha piperita oil|eucalyptus globulus leaf oil|melaleuca alternifolia leaf oil|beta-caryophyllene|terpinolene|carvone|menthol", 1, "Substanță sau ulei parfumant, cu potențial alergen", "Poate provoca alergie de contact la persoanele sensibile.", "Dermatită de contact", "Regulamentul (UE) 2023/1545 a extins lista parfumurilor alergene care trebuie declarate.", ""],
["", "c15-19 alkane|c13-14 isoparaffin|isododecane|coco-caprylate|c12-15 alkyl benzoate|ethylhexyl palmitate|dicaprylyl ether|dicaprylyl carbonate|octyldodecanol|amodimethicone", 0, "Emolient: face produsul să se întindă ușor", "", "", "", ""],
["", "paraffin|cera microcristallina|polyethylene|hydrogenated castor oil|synthetic wax", 0, "Ceară sau agent de consistență", "", "", "", ""],
["", "ricinus communis seed oil|theobroma cacao seed butter|glycine soja oil|persea gratissima oil|camellia sinensis leaf extract|rosmarinus officinalis leaf extract|bisabolol", 0, "Ulei sau extract vegetal de îngrijire", "Rar, iritații la piele sensibilă.", "", "", ""],
["", "1,2-hexanediol|1.2-hexanediol", 0, "Umectant", "", "", "", ""],
["", "isopropyl alcohol", 1, "Solvent (alcool)", "Poate usca pielea.", "", "", ""],
["", "magnesium sulfate|kaolin|silica|potassium nitrate|acrylates c10-30 alkyl acrylate crosspolymer", 0, "Agent tehnic: consistență, absorbție sau reglare", "", "", "", ""],
["", "butyl methoxydibenzoylmethane|ethylhexyl salicylate", 0, "Filtru UV", "Rar, sensibilizare.", "", "Filtre autorizate în UE în limite stabilite.", ""],
["", "bht", 1, "Antioxidant sintetic", "Rar iritații; folosit în cantități mici.", "", "Comitetul științific al UE îl consideră sigur în limite stabilite.", ""]);
DB_COS.push(
["", "lanolin|lanolina|lanolin alcohol", 1, "Grăsime din lână, emolient", "Poate provoca alergie de contact.", "Dermatită de contact", "Alergen de contact cunoscut.", ""],
["", "arachis hypogaea oil|peanut oil", 1, "Ulei de arahide", "Uleiul rafinat rar dă reacții; atenție dacă ai alergie la arahide.", "Alergie la arahide", "", "arahide"],
["", "juglans regia leaf extract|juglans regia|daucus carota extract|daucus carota sativa|daucus carota|beta-carotene|beta carotene|calendula officinalis flower extract", 0, "Extract sau pigment vegetal de îngrijire", "Rar, iritații la piele sensibilă.", "", "", ""]);
DB_COS.push(
["", "sodium coco-sulfate|sodium myreth sulfate|ammonium lauryl sulfate", 1, "Agent de spălare", "Poate usca sau irita pielea sensibilă.", "", "", ""],
["", "sodium cocoamphoacetate|disodium cocoamphodiacetate|sodium lauroyl sarcosinate|sodium cocoyl glutamate|sodium lauroyl glutamate|caprylyl capryl glucoside|sodium cocoyl glycinate", 0, "Agent de spălare blând", "", "", "", ""],
["", "sodium glycolate|sodium lactate|sodium salicylate|sodium gluconate", 0, "Regulator de aciditate sau agent tehnic", "", "", "", ""]);
DB_DET.push(
["", "clorura de didecildimetilamoniu|didecildimetilamoniu|didecyldimethylammonium chloride|clorura de didecil dimetil amoniu", 1, "Dezinfectant (compus cuaternar de amoniu)", "Irită pielea și ochii; concentrat este coroziv. Toxic pentru viața acvatică. Nu pulveriza spre față și aerisește.", "Iritații ale pielii și căilor respiratorii", "Biocid autorizat în UE; folosit în concentrație mică în produsele gata de utilizare.", ""],
["", "alcool izopropilic|isopropanol|propan-2-ol|2-propanol|alcool etilic|alcool", 1, "Solvent sau dezinfectant", "Inflamabil; usucă pielea.", "", "", ""],
["", "acid lactic|acid glicolic|acid formic|acid sulfamic|acid fosforic|acid maleic", 1, "Acid pentru calcar", "Irită pielea și ochii.", "", "", ""],
["", "propilenglicol|butil diglicol|glicol eter|dipropilenglicol|glicerina|glycerin", 0, "Solvent", "", "", "", ""],
["", "sapun|conservanti|conservant|colorant|colorants|colorant alimentar|agent de ingrosare|gelifiant|hidroxid de calciu|bicarbonat de sodiu|sulfat de sodiu|sodium sulfate|clorura de sodiu", 0, "Ingredient obișnuit în detergenți", "", "", "", ""],
["", "benzisotiazolinona|metilizotiazolinona|metilcloroizotiazolinona|octilizotiazolinona|2-bromo-2-nitropropan-1,3-diol|bronopol", 1, "Conservant", "Poate provoca alergie de contact.", "Dermatită de contact", "", ""]);
