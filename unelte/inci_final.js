/* Ce este un ingredient cosmetic, după felul în care e construit numele INCI. [expresie, ce este, efecte, risc, etichete] */
const CLASE_INCI=[
[/^ci \d{5}|^(acid|basic|disperse|solvent|direct|pigment|hc) (red|blue|yellow|orange|violet|green|black|brown)/,"Colorant"],
[/^(p|m|o)-phenylenediamine|phenylenediamine|toluene-.*diamine|aminophenol|amino-.*cresol/,"Substanță din vopseaua de păr","Poate provoca alergii puternice. Fă test pe piele înainte.",1,"i c"],
[/paraben$/,"Conservant (paraben)","Rar, alergii."],
[/isothiazolinone/,"Conservant","Poate provoca alergie de contact.",1,"i"],
[/phthalate$/,"Plastifiant (ftalat)"],
[/^(peg|ppg)-?\d*$|^(peg|ppg)-\d+(m)?$/,"Agent de hidratare și solvent (polimer)"],
[/perfluor|polyperfluor|fluoro.*(phosphate|dimethicone|ether)|^ptfe$/,"Compus cu fluor (PFAS sau înrudit): film rezistent la apă","Se degradează foarte greu în mediu.",1],
[/(ferment|\blysate|culture|filtrate|vesicles|exosome)/,"Ingredient obținut prin fermentare sau din culturi de celule, pentru îngrijire"],
[/^(peg|ppg)-\d+ .*(oil|glycer|butter)/,"Emulgator: amestecă apa cu uleiul"],
[/hydrolyzed .*(protein|collagen|keratin|silk|elastin|gluten|milk|casein)|hydrolyzed (collagen|keratin|elastin|silk|milk|conchiolin|fibronectin)/,"Proteină hidrolizată: hidratează pielea și părul","Rar, alergie la sursa proteinei."],
[/\b(tri|tetra|penta|hexa|hepta|octa|nona|deca|di|oligo|poly)?peptide-\d+|peptide\b/,"Peptidă: ajută fermitatea pielii"],
[/\b(protein|collagen|keratin|elastin|albumen|casein|silk|fibroin|sericin)\b/,"Proteină de îngrijire"],
[/\b(butter|butyrum)\b/,"Unt vegetal: hrănește și înmoaie pielea"],
[/lanolin/,"Grăsime din lână sau derivat: înmoaie pielea","Poate provoca alergie de contact.",1],
[/\b(wax|cera|cire)\b/,"Ceară: dă consistență și protejează"],
[/peel oil|^(?!.*seed oil)(lavandula|mentha|eucalyptus|citrus|rosmarinus|melaleuca|cananga|pelargonium|pogostemon|cymbopogon|eugenia|cinnamomum|juniperus|cedrus|thymus|origanum|rosa|jasminum|santalum|vetiveria|anthemis|salvia|illicium|pimpinella|ocimum|litsea|cupressus|abies|pinus|picea|laurus|myrtus).* oil$/,"Ulei esențial sau parfumant","Uleiurile esențiale pot da alergii la pielea sensibilă.",1,"parfum"],
[/ (seed|kernel|fruit|nut|germ|bran|pulp|leaf|flower|root|bark)?\s?oil\b|^[a-z]+ oil$|\boil\b(?!.*(peg|ester|glycer))/,"Ulei: înmoaie și hrănește pielea"],
[/\boil\b.*(ester|glycer|peg)|\bpeg.*(glycerides|ester)/,"Derivat de ulei: emulgator sau emolient"],
[/\b(extract|oleoresin|resin|absolute|concrete|tincture|resinoid|sap|exudate|gel)\b/,"Extract de îngrijire","Rar, iritații la pielea sensibilă."],
[/\b(water|hydrosol)\b/,"Apă aromată din plante sau apă minerală"],
[/\bjuice\b/,"Suc din plante, pentru îngrijire"],
[/\b(powder|flour|meal|shell|seed|leaf|root|fruit|flower|bark|husk|pit|granules|starch|kernel|herb|bran)s?\b/,"Pulbere sau parte de plantă: exfoliază, absoarbe sau îngrijește"],
[/hydroxycinnam|cinnamate$|benzophenone-\d|triazone|camphor sulf|benzotriazolyl/,"Filtru sau absorbant UV"],
[/siloxane|methicone|silicone|silsesquioxane|silane|siloxy|silanol|dimethiconol/,"Silicon: face pielea și părul netede","Se degradează greu în mediu."],
[/acrylate|acrylic|acrylamide|copolymer|crosspolymer|carbomer|polymer|polyurethane|^poly|nylon|vinyl|\bpvp\b|\bpva\b|povidone|carboxyvinyl|polyester/,"Polimer: îngroașă, leagă sau formează o peliculă","Polimerii sintetici se degradează greu în mediu."],
[/cellulose|\bgum\b|xanthan|carrageenan|pectin|algin|agar|dextrin|glucan|gellan|maltodextrin|pullulan|chitosan|inulin|starch|polysaccharide/,"Îngroșător sau agent de legare din plante"],
[/hyaluron/,"Acid hialuronic: hidratează pielea"],
[/ceramide|sphingo|cerebroside|cholester|phospholipid|lecithin|phosphatidyl|lysophosph|sterol/,"Grăsime asemănătoare celor din piele: reface bariera pielii"],
[/retin(ol|al|yl|oic|oate)|retinoate/,"Derivat de vitamina A","Poate irita și sensibiliza la soare.",1,"p i"],
[/tocopher|tocotrien/,"Vitamina E sau derivat: antioxidant"],
[/ascorb/,"Vitamina C sau derivat: antioxidant"],
[/niacin|panthen|pantothen|biotin|folic|riboflavin|pyridox|thiamin|cobalamin|menadione|phytonadione|calciferol|ubiquin|inositol|carotene|lycopene|lutein|astaxanthin/,"Vitamină sau antioxidant de îngrijire"],
[/^(sodium|ammonium|magnesium|potassium|tea|mipa|dea|mea|zinc|tipa|lithium|calcium).*(laureth|lauryl|coco|myreth|pareth|deceth|oleth|trideceth|cetyl|stearyl|cetearyl|c\d+-\d+.*).*(sulfate|sulfonate)|sulfosuccinate|alkylbenzene|olefin sulfonate|benzenesulfonate|sulfoacetate/,"Agent de spălare","Poate usca sau irita pielea sensibilă.",1,"i"],
[/sarcosin|glutamate$|taurate|isethionate|glycinate$|alaninate$|betaine|sultaine|ampho|amine oxide|glucoside|polyglucose|glucamide|carboxylate$|lactylate/,"Agent de spălare blând sau emulgator"],
[/^quaternium|^polyquaternium|trimonium|dimonium|conium|onium|amidopropyl.*(amine|chloride)|methosulfate|ethosulfate|quat\b/,"Balsam și antistatic pentru păr","Poate irita ochii."],
[/\b(mea|dea|mipa|tea)\b|ethanolamine|amidopropyl|amide$|amine$/,"Agent tehnic: spumă, aciditate sau consistență"],
[/^(peg|ppg)|\bpeg\b|\bppg\b|ceteth|steareth|laureth|oleth|ceteareth|beheneth|trideceth|pareth|poloxam|polysorbate|polyglyceryl|sorbitan|sucrose|steareth|isoceteth|nonoxynol|octoxynol|eth-\d+|glyceryl .*(stearate|laurate|oleate|caprylate|citrate)/,"Emulgator: amestecă apa cu uleiul"],
[/triglyceride|glycerides?$|glyceryl|glycerin/,"Emolient sau umectant din grăsimi"],
[/^(magnesium|zinc|calcium|aluminum|sodium|potassium|lithium|ammonium) .*(stearate|palmitate|myristate|laurate|oleate|behenate|cocoate|tallowate|palm.*ate|olivate|castorate)|^(sodium|potassium) .*ate$|soap/,"Săpun, sare sau agent de consistență"],
[/(stearate|isostearate|palmitate|myristate|laurate|oleate|linoleate|behenate|caprylate|caprate|cocoate|ricinoleate|erucate|ethylhexanoate|neopentanoate|isononanoate|adipate|sebacate|succinate|malate|heptanoate|pelargonate|olivate|maleate|citrate|benzoate|carbonate|dilinoleate|undecylenate|lanolate|esters?)$/,"Emolient: face produsul să se întindă ușor"],
[/(alkane|paraffin|dodecane|hexadecane|squalan|squalene|polyisobutene|polydecene|petrolatum|paraffinum|ozokerite|ceresin|decene|eicosane|undecane|tridecane|isoparaffin|microcrystallin)/,"Ulei sau ceară minerală: protejează și înmoaie pielea"],
[/^(alcohol|sd alcohol)/,"Alcool","Poate usca pielea.",1,"i"],
[/ alcohols?$|sterols?$|dodecanol/,"Alcool gras: înmoaie și dă consistență (nu usucă)"],
[/glycol|diol$|sorbitol|xylitol|mannitol|erythritol|trehalose|glucose|fructose|sucrose|maltose|lactose|saccharide|mel$|honey|urea$|\bpca\b|betain/,"Umectant: ține apa în piele"],
[/\b(serine|glycine|proline|alanine|arginine|lysine|histidine|valine|leucine|threonine|glutamic|aspartic|cysteine|cystine|methionine|tyrosine|taurine|carnitine|ornithine|citrulline|creatine|amino acids)\b/,"Aminoacid: hidratează pielea"],
[/edta|etidron|phytic|phosphonat|gluconate|pentetic|pentetate|disuccinate/,"Leagă metalele, ca produsul să nu se strice"],
[/bht|bha$|gallate|ferul|resveratrol|quercetin|rutin|flavon|polyphenol|catechin|tannic|hydroxytyrosol|erythorb/,"Antioxidant"],
[/fluoride|fluorophosphate|fluorosilicate/,"Fluor anticarie","Nu înghiți pasta.",0,"c"],
[/^(ammonium|sodium|potassium|calcium|magnesium|zinc|aluminum|copper|iron|manganese|strontium|barium|bismuth|silver|gold|tin|stannous|cerium|lithium|titanium|silica|mica|kaolin|talc|bentonite|hectorite|montmorillonite|clay|illite|zeolite|perlite|pumice|charcoal|synthetic fluorphlogopite|alumina|boron|maris|sea salt|diatomaceous|loess|tourmaline|ruby|sapphire|pearl|amber|glass|platinum|stearalkonium|disteardimonium|quartz|malachite|hematite)\b/,"Mineral, sare sau pigment"],
[/^(magnesium|sodium|calcium|potassium|disodium|trisodium|dipotassium|tetrasodium|dicalcium|tricalcium|tetrapotassium)/,"Sare: reglează aciditatea sau consistența"],
[/\bacids?$/,"Acid: reglează aciditatea sau exfoliază","Acizii exfolianți pot irita și sensibiliza la soare."],
[/(hcl|chloride|sulfate|phosphate|acetate|lactate|nitrate|hydroxide|oxide|silicate|borate|tartrate)$/,"Sare sau agent tehnic"],
[/(al|one|ene|yl|ate|ol|in|ide|ine|an|ether|ester|phenol)$/,"Ingredient cosmetic (substanță parfumantă, activă sau ajutătoare)"]
];
const ALERG_INCI=[[/^arachis/,"arahide"],[/^(prunus (amygdalus|dulcis)|corylus|juglans|macadamia|anacardium|pistacia vera|bertholletia|carya)|almond|hazelnut|walnut/,"nuci"],[/^(glycine (soja|max)|soy)|soybean| soy /,"soia"],[/^sesamum|sesame/,"susan"],[/^(triticum|hordeum|secale|avena)|wheat|barley|gluten/,"gluten"],[/\b(milk|lac|casein|whey|lactoglobulin|yogurt)\b/,"lapte"],[/\b(ovum|egg|albumen)\b/,"ou"],[/^lupinus|lupine/,"lupin"],[/^apium/,"telina"]];
/* numele se compară fără spații și semne: la citire cuvintele se lipesc sau se despart greșit */
const cheieInci=s=>s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g,"");
let indexInci=null;
function inci(){
  if(!indexInci){indexInci=new Map();for(const n of INCI.split("|")) indexInci.set(cheieInci(n),n)}
  return indexInci;
}
const MARI=/^(peg|ppg|ci|pca|tea|mea|dea|mipa|tipa|edta|hdi|ipdi|smdi|pvp|va|bht|bha|hc|dna|rna|dmdm|aha|bis-peg|pvm|ma|ptfe|pei|egf|np|ap|ag|ns|ng|eop|eos|c\d+-\d+|cd)(?=$|-|\/)/;
const scrieInci=n=>n.replace(/[^\s/]+/g,(w,i)=>MARI.test(w)?w.replace(MARI,x=>x.toUpperCase()):w.replace(/^[^a-z]*[a-z]/,x=>x.toUpperCase())).replace(/\bHcl\b/g,"HCl");
const memoInci=new Map();
function detaliiInci(n){
  let o=memoInci.get(n);if(o) return o;
  const c=CLASE_INCI.find(([re])=>re.test(n))||[0,"Ingredient cosmetic"],p=PLANTE[n.split(" ").slice(0,2).join(" ")],
    tags=(c[4]||"").split(" ").filter(Boolean);
  for(const [re,a] of ALERG_INCI) if(re.test(n)&&!tags.includes(a)) tags.push(a);
  o={cod:"",nume:scrieInci(n),risc:c[3]||0,rol:c[1]+(p?" · din "+p:""),efecte:c[2]||"",boli:"",dovezi:"Nume oficial din glosarul UE de ingrediente cosmetice. Nu l-am găsit pe listele UE de substanțe interzise sau restricționate ("+COS_DATA+").",tags,inci:true};
  memoInci.set(n,o);return o;
}
