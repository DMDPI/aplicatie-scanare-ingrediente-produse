/* Analiza locală: fără rețea, fără AI. */
const ALERGENI={gluten:"Gluten",lapte:"Lapte / lactoză",ou:"Ou",soia:"Soia",arahide:"Arahide",nuci:"Fructe cu coajă",peste:"Pește",crustacee:"Crustacee",moluste:"Moluște",susan:"Susan",mustar:"Muștar",telina:"Țelină",sulfiti:"Sulfiți",lupin:"Lupin"};
const CONDITII={medicamente:["Iau medicamente","m","conține plante care pot influența tratamentul; întreabă medicul sau farmacistul"],diabet:["Diabet","z","conține zaharuri"],tensiune:["Hipertensiune","s h","conține sare sau plante care pot crește tensiunea"],rinichi:["Boală de rinichi","f k s","conține fosfați, potasiu sau sare"],piele:["Piele sensibilă sau eczemă","i parfum formaldehida","conține substanțe iritante sau alergene"],parfum:["Alergie la parfumuri","parfum","conține parfum sau alergeni din parfum"],sarcina:["Sarcină","p","conține ceva de evitat sau limitat în sarcină"],pku:["Fenilcetonurie","q","conține aspartam (sursă de fenilalanină)"],copil:["Pentru un copil","c p","conține ceva nerecomandat copiilor (coloranți, stimulente, alcool sau plante medicinale)"]};

const LITERE={"ı":"i","đ":"d","ł":"l","ß":"ss","ø":"o","æ":"ae","œ":"oe"};
const norm=s=>s.toLowerCase().replace(/[ıđłßøæœ]/g,c=>LITERE[c]).normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const DIA=Object.fromEntries("fir:fier,sulfi:sulfiți,sulfit:sulfiți,sulfiti:sulfiți,integrala:integrală,naturala:naturală,gris:griș,iodura:iodură,iodata:iodată,hidrogenata:hidrogenată,nehidrogenata:nehidrogenată,alba:albă,rosie:roșie,ciocolata:ciocolată,seminte:semințe,malt:malț,saruri:săruri,carbonati:carbonați,glucoza:glucoză,fructoza:fructoză,lecitina:lecitină,inulina:inulină,spirulina:spirulină,melasa:melasă,marar:mărar,nucsoara:nucșoară,cuisoare:cuișoare,naut:năut,cirese:cireșe,visine:vișine,lamai:lămâi,lamaie:lămâie,merisoare:merișoare,sorici:șorici,sange:sânge,membrana:membrană,untura:untură,cascaval:cașcaval,margarina:margarină,gelatina:gelatină,vanilina:vanilină,aroma:aromă,guma:gumă,ceara:ceară,maia:maia,fasole:fasole,zahir:zahăr,zahdr:zahăr,agenti:agenți,suprafata:suprafață,inalbitori:înălbitori,inalbitor:înălbitor,compusi:compuși,cuaternari:cuaternari,fosfonati:fosfonați,zeoliti:zeoliți,sapun:săpun,soda:sodă,caustica:caustică,stralucitori:strălucitori,butoxietanol:butoxietanol,clorura:clorură,zahar:zahăr,faina:făină,grau:grâu,grasime:grăsime,vegetala:vegetală,oua:ouă,branza:brânză,smantana:smântână,frisca:frișcă,lamaie:lămâie,rosii:roșii,capsuni:căpșuni,zmeura:zmeură,otet:oțet,carbune:cărbune,rosu:roșu,sfecla:sfeclă,ceara:ceară,secara:secară,ovaz:ovăz,gris:griș,telina:țelină,mustar:muștar,peste:pește,apa:apă,carbogazoasa:carbogazoasă,minerala:minerală,rapita:rapiță,masline:măsline,grasimi:grăsimi,fosfati:fosfați,difosfati:difosfați,polifosfati:polifosfați,cafeina:cafeină,taurina:taurină,chinina:chinină,aroma:aromă,celuloza:celuloză,mălai:mălai,malai:mălai,guma:gumă,capra:capră,scortisoara:scorțișoară,drojdie:drojdie,patrunjel:pătrunjel".split(",").map(x=>x.split(":")));
/* forma de comparat: fără cratime și cuvinte de legătură ("floarea-soarelui", "extract din/de malț") */
const canon=s=>s.replace(/-/g," ").replace(/\b(de|din|cu)\b/g," ").replace(/\s+/g," ").trim();
const frumos=s=>{const t=/[ăâîșț]/.test(s)?s:s.replace(/[a-z]+/g,w=>DIA[w]||w).replace("cera albă","cera alba").replace(/(vitamina )([a-z]\d*)$/,(m,a,b)=>a+b.toUpperCase());return t[0].toUpperCase()+t.slice(1)};
function construieste(db){
  // cuvintele scrise cu diacritice în baza de date le completează pe cele scrise fără
  for(const r of db) for(const w of r[1].split(/[ |-]/)) if(/[ăâîșț]/.test(w)&&w!=="în") DIA[norm(w)]??=w;
  const index=[],codes={};
  db.forEach(r=>{
    const o={cod:r[0],nume:r[1].split("|")[0],risc:r[2],rol:r[3],efecte:r[4],boli:r[5],dovezi:r[6],tags:(r[7]||"").split(" ").filter(Boolean)};
    r[0].split(" ").filter(Boolean).forEach(c=>codes[c.toLowerCase()]=o);
    r[1].split("|").forEach(n=>index.push([canon(norm(n)),o,/[ăâîșț]/.test(n)?n:norm(n)]));
  });
  index.sort((a,b)=>b[0].length-a[0].length);
  return {index,codes};
}
const SETURI={aliment:construieste(DB),cosmetic:construieste(DB_COS),detergent:construieste(DB_DET)};
function ghiceste(text){
  const t=norm(text);
  if(/agenti de suprafata|tensioactiv|surfactan|detergent|dezinfect|biocid|inalbitor|hipoclorit|hypochlorite|balsam de rufe/.test(t)) return "detergent";
  if(/\baqua\b|\bparfum\b|glycerin|cetearyl|\binci\b|sodium laur|\bci \d{5}/.test(t)) return "cosmetic";
  // "aqua" poate lipsi din poză: o listă plină de nume INCI, care nu sunt și alimente, e de la un cosmetic
  if(typeof INCI!=="undefined"){
    const s=t.replace(/^[^]*?(ingrediente?|ingredients)\s*:/,"").split(/[,;•·]/).map(x=>x.replace(/\([^)]*\)?/g," ").trim()).filter(x=>x.length>3);
    const n=s.filter(x=>x.length<90&&inci().has(cheieInci(x))&&!DIC.has(canon(x.replace(/[^a-z0-9]+/g," ")))&&!SETURI.aliment.index.some(y=>y[0]===canon(x))).length;
    if(n>=3&&n>=s.length*.4) return "cosmetic";
  }
  return "aliment";
}
/* Cosmetice și detergenți: bucata se împarte în cele mai lungi nume cunoscute, din baza de date sau din glosarul UE.
   Întoarce [nume găsite, cuvintele rămase]. */
const DUPA_CHEIE={};
/* un nume oficial mai lung ("Aluminum Zirconium Tetrachlorohydrex GLY") păstrează avertizarea celui explicat de mână pe care îl conține */
function mostenit(n,tip){
  const o=detaliiInci(n),c=" "+canon(n.replace(/[^a-z0-9]+/g," "))+" ";
  const h=SETURI[tip].index.find(([k,x])=>x.risc>o.risc&&k.includes(" ")&&k.length>11&&c.includes(" "+k+" "));
  return h?h[1]:o;
}
function numeInci(seg,tip){
  const mana=DUPA_CHEIE[tip]??=new Map([...SETURI[tip].index].reverse().map(([,o,n])=>[cheieInci(norm(n)),[o,n]]));
  const w=seg.split(" ").filter(Boolean),g=[];
  for(let k=Math.min(12,w.length);k;k--) for(let i=0;i+k<=w.length;i++){
    if(w.slice(i,i+k).includes("·")) continue;
    const s=cheieInci(w.slice(i,i+k).join("")),h=mana.get(s),n=!h&&s.length>3&&inci().get(s);
    if(!h&&!n) continue;
    const of=n||inci().get(s);   // numele oficial, scris ca pe etichetă
    g.push({i,o:h?h[0]:mostenit(n,tip),n:of?scrieInci(of):h[1],inci:!!of});
    w.splice(i,k,...Array(k).fill("·"));
  }
  return [g.sort((a,b)=>a.i-b.i),w.filter(x=>x!=="·").join(" ")];
}
/* nume INCI citit cu o literă-două greșite; dacă se potrivesc două la fel de bine, nu ghicim */
function aproapeInci(seg){
  const s=cheieInci(seg);if(s.length<8) return null;
  const max=s.length>=15?2:1;let dmin=max+1,best=null,dublu=false;
  for(const [c,n] of inci()){
    if(Math.abs(c.length-s.length)>max||(c[0]!==s[0]&&c[c.length-1]!==s[s.length-1])) continue;
    const d=distanta(s,c);
    if(d<dmin){dmin=d;best=n;dublu=false}else if(best&&d===dmin) dublu=true;
  }
  return best&&!dublu?best:null;
}
/* ce trebuie să știe un om cu alergiile și bolile lui; r = rezultatul analizei, și unul vechi din istoric */
function avertizari(r,profil){
  const are=(l,k)=>l.includes(ALERGENI[k]),tags=new Set(r.ing.flatMap(i=>i.tags||[])),mesaje=[];let interzis=false;
  for(const p of profil){
    if(ALERGENI[p]){
      const n=ALERGENI[p].toLowerCase();
      if(are(r.alergeni,p)){
        if(r.tip==="aliment"){mesaje.push("NU consuma: conține "+n+".");interzis=true}
        else mesaje.push("Atenție: are ingrediente din "+n+".");
      }else if(are(r.urme,p)) mesaje.push("Atenție: poate conține urme de "+n+".");
    }else if(CONDITII[p]){
      const [nume,need,msg]=CONDITII[p];
      if(need.split(" ").some(x=>tags.has(x))) mesaje.push(nume+": "+msg+".");
    }
  }
  return {mesaje,interzis};
}

/* distanța dintre două cuvinte: câte litere trebuie schimbate */
function distanta(a,b){
  let r=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){let d=r[0];r[0]=i;for(let j=1;j<=b.length;j++){const t=r[j];r[j]=Math.min(t+1,r[j-1]+1,d+(a[i-1]===b[j-1]?0:1));d=t}}
  return r[b.length];
}
/* "Cynarae folium", și citit cu o literă greșită sau lipsă ("Cynarae foliu") */
const PARTI_LATIN="folium folia radix fructus flos flores herba semen aetheroleum cortex rhizoma pericarpium stipites strobulus".split(" ");
function numeLatin(seg){
  const w=seg.split(" "),u=w.pop();
  if(w.length<1||w.length>3) return PARTI_LATIN.includes(u)&&w.length>0;
  if(w.length===1&&/(ae|i)$/.test(w[0])&&distanta(u,"flos")<=1) return true;
  return PARTI_LATIN.some(p=>u===p||(p.length>=5&&/(ae|i|is|um|us|e)$/.test(w[w.length-1])&&distanta(u,p)<=(p.length>=8?2:1)));
}
/* nume citit cu mici greșeli; dacă se potrivesc la fel de bine două substanțe diferite, nu ghicim */
function aproape(seg,index){
  const w=seg.split(" ");let best=null,dmin=9,dublu=false;
  for(const [n,o,nume] of index){
    if(n.length<7) continue;
    const k=n.split(" ").length,max=n.length>=18?3:n.length>=12?2:1;
    for(let i=0;i+k<=w.length;i++){
      const s=w.slice(i,i+k).join(" ");
      if(/^ne/.test(s)!==/^ne/.test(n)) continue;
      const d=distanta(s,n);
      if(d>max) continue;
      if(d<dmin){dmin=d;best=[nume,o,n];dublu=false}else if(d===dmin&&o!==best[1]&&!best[2].includes(n)) dublu=true;
    }
  }
  return dublu?null:best;
}

/* valorile din tabelul nutrițional (prima coloană, la 100 g sau 100 ml).
   "perechi" = rândurile etichetă + cifre reconstruite din poziții; "text" = tot textul citit. */
function valori(text,perechi){
  const curat=x=>norm(x||"").replace(/(\d)\s*,\s*(\d)/g,"$1.$2");
  const t=curat(text),p=curat(perechi);
  if(!/(medii|per|pe|la|pentru)\W{0,4}100|100\s*(g|m[l1|]|£)/.test(t)) return {};
  const v={},intreg={};
  // i, l și 1 se confundă des la citire ("Grăsiml")
  const NUME=[["gras","\\bgras[il1]m[il1]\\b"],["sat","satura\\w*"],["gluc","\\b[gc][il1]uc[il1]de\\b"],["zah","zaharur[il1]\\b"],["fibre","\\bf[il1]bre\\b"],["prot","\\bprote[il1]ne\\b"],["sare","\\bsare\\b"]];
  for(const sursa of [p,t]) for(const [k,re] of NUME){
    if(v[k]!=null) continue;
    const m=sursa.match(new RegExp(re+(k==="sare"?"[\\s:.|/]{0,20}":"[^\\d\\n]{0,30}?")+"(\\d{1,3}(?:\\.\\d{1,3})?)(\\s*[gq]\\b)?"));
    if(!m) continue;
    let x=m[1];
    if(!m[2]){ // fără "g": motorul îl citește adesea ca 8 sau 9 lipit de număr
      if(/\.\d+[89]$/.test(x)&&!(typeof douaZecimale!=="undefined"&&douaZecimale)) x=x.slice(0,-1);
      else if(/^0[69]$/.test(x)) x="0";
      else if(sursa!==p) continue; // în rândurile de tabel cifra de lângă etichetă e sigură și fără "g"
    }
    if(+x<=100){v[k]=+x;intreg[k]=!x.includes(".")}
  }
  // energia: prima valoare din tabel; 8400 kJ / 2000 kcal e nota despre consumul de referință
  for(const sursa of [p,t]){
    const kj=[...sursa.matchAll(/(\d{1,4}(?:\.\d)?)\s*k\s?j(?![a-z])/g)].map(m=>+m[1]).find(x=>x!==8400&&x<=3900);
    const kcal=[...sursa.matchAll(/(\d{1,3}(?:\.\d)?)\s*k\s?cal(?![a-z])/g)].map(m=>+m[1]).find(x=>x<=900);
    if(v.kj==null&&kj!=null) v.kj=kj; else if(v.kj==null&&kcal!=null) v.kj=Math.round(kcal*4.184);
  }
  repara(v,intreg);
  if(/100\s*m[l1|]/.test(t)&&!/100\s*g\b/.test(t)) v.bautura=true;
  return v;
}
/* o virgulă pierdută (2,7 citit 27) se vede din suma peste 100 g sau din energia care nu se potrivește */
const suma=v=>["gras","gluc","prot","fibre","sare"].reduce((s,k)=>s+(v[k]||0),0);
function abatere(v){
  if(!v.kj||v.gras==null||v.gluc==null||v.prot==null) return null;
  return Math.abs(37*v.gras+17*(v.gluc+v.prot)+8*(v.fibre||0)-v.kj)/v.kj;
}
function repara(v,intreg){
  const mari=Object.keys(intreg).filter(k=>v[k]>=10);
  for(const k of ["fibre","sare","prot","sat","zah","gras","gluc"]){
    if(!intreg[k]||v[k]<10) continue;
    // dacă și alte valori mari sunt scrise fără zecimale (42 g, 29 g), așa e tabelul: nu e o virgulă pierdută
    if(mari.some(x=>x!==k&&intreg[x])) continue;
    const alt={...v,[k]:v[k]/10},a=abatere(v),b=abatere(alt);
    if(suma(v)>101||(a!=null&&b<.05&&a-b>.05)) v[k]=alt[k];
  }
}
/* valori care se contrazic: mai bine fără Nutri-Score decât unul greșit */
function suspecte(v){
  const a=abatere(v);
  // unele tabele includ fibrele în glucide, deci nu le adunăm aici
  return suma({...v,fibre:0})>101||v.sat>v.gras||v.zah>v.gluc||(a!=null&&a>.3&&v.kj>200);
}
/* praguri "mult / mediu" la 100 g (ghidul britanic de etichetare); la băuturi se înjumătățesc */
const PRAGURI={gras:["Grăsimi",17.5,3,8],sat:["Grăsimi saturate",5,1.5,15],zah:["Zaharuri",22.5,5,15],sare:["Sare",1.5,.3,15]};
function evalueaza(v){
  return Object.entries(PRAGURI).filter(([k])=>Number.isFinite(v[k])&&v[k]>=0&&v[k]<=100).map(([k,[nume,mult,putin,pen]])=>{
    const f=v.bautura?.5:1,nesat=k==="gras"&&v.sat!=null&&v.sat<v.gras*.2,
      nivel=v[k]>mult*f?(nesat?1:2):v[k]>putin*f?1:0; // grăsimi aproape toate nesaturate (nuci, semințe): nu trec de "mediu"
    return {nume,g:v[k],nivel,pen:nivel===2?pen:nivel===1?Math.round(pen/3):0};
  });
}

/* alergenii din "poate conține": cuvintele obișnuite de pe etichete, cu toleranță la i/l și la o literă greșită */
const CUVINTE_ALERGENI={gluten:"gluten|grau|orz|secara|ovaz|cereale",lapte:"lapte|lactoza|lactate|produse lactate",ou:"ou|oua",soia:"soia",
  arahide:"arahide|arahida|alune de pamant",nuci:"fructe cu coaja|fructe coaja|fructe cu coji|coaja lemnoasa|nuci|nuca|migdale|alune|caju|fistic",
  peste:"peste",crustacee:"crustacee|creveti",moluste:"moluste|scoici",susan:"susan",mustar:"mustar",telina:"telina",
  sulfiti:"sulfiti|dioxid de sulf|bioxid de sulf|metabisulfit",lupin:"lupin"};
function alergeniIn(text){
  const f=s=>canon(norm(s).replace(/[^a-z0-9]+/g," ")).replace(/[l1]/g,"i"),tot=f(text),gasiti=[];
  for(const [cheie,lista] of Object.entries(CUVINTE_ALERGENI)){
    // "alune de pământ" sunt arahide, nu fructe cu coajă
    const w=(cheie==="nuci"?tot.replace(/aiune pamant/g," "):tot).split(" ");
    if(lista.split("|").some(c=>{
      c=f(c);const k=c.split(" ").length;
      for(let i=0;i+k<=w.length;i++){const s=w.slice(i,i+k).join(" ");if(s===c||(c.length>=7&&distanta(s,c)<=1)) return true}
    })) gasiti.push(cheie);
  }
  return gasiti;
}

/* === alte limbi: dictionar.js duce numele străine la numele din baza de date === */
const DIC=new Map(),ALG_NUME=new Map();
if(typeof DICT!=="undefined"){
  const dupa=new Map(SETURI.aliment.index.map(([c,o,n])=>[c,[o,n]]));
  for(const l of DICT.split("\n")){
    const [a,b]=l.split("\t"),[cheie,et]=a.split(">"),r=a==="!"?[null,""]:dupa.get(canon(norm(cheie)));
    if(r) for(const n of b.split("|")) DIC.set(n,[r[0],et||r[1]]);
  }
  for(const [k,l] of Object.entries(DICT_ALERGENI)) for(const n of l.split("|")) ALG_NUME.set(n,k);
}
const ANTET=/\b(sastojci|sestavine|osszetevok|icindekiler|icinde\s?\w{0,4}ler|icerik|ingredienti|ingredients|ingredientes|ingredienten|zutaten|inhaltsstoffe|skladniki|sklad|slozeni|zlozenie|perberesit?|sastav)\b\s*[:;.]?/;
const URME=/moze da sadrz\w*|moze sadrz\w*|(?:lahko|lako) vsebuje(?: sledi)?|moze zawierac|muze obsahovat|moze obsahovat|may contain|puo contenere|peut contenir|traces eventuelles|kann (?=.{0,80}enthalten)|puede contener|mund te permbaje/;
const GATA=/conditions de stockage|muhafaza|saklay|saklama|serin ve|tavsiye|son tuketim|(?:storage|reservation|storing) condition|\bkeep (?:in|cool|dry|refrig|away|out)|erhaltung|lager(?:n|ung|hinweis)|aufbewahr|\bkuhl\w* und trocken|tarolas|tarolja|tarolando|szaraz|conditions de conservation|modo de conserv|conservacion|cuvajte|cuva se|hranite|shranjuj|besin ogeleri|najbolje upotr|uporabno|cuvati|hraniti|uvoznik|uvozeno|proizved|proizvajalec|zemlja|drzava pore|najbolj|uretic|ureti[rn]|adres|store in|best before|produced|conservare|da consumarsi|prodotto (?:in|da)|mindestens|hergestellt|minoseg|forgalmaz|a conserver|a consommer|conservar|przechowyw|najlepiej|wyprod|skladuj|skladovat|minimalni trv|minimalna trv|prodhues|ne perdorim|mensei|\brainforest\b|vec informacij|za vise inform/;
const RADACINI=[[/^(mlij?e[kcč]|mlec|mliec|mleko|mleczn|latt[ei]|milch|milk|lait|leche|tej(?!f)|qumesht|sut(u|lu)?$)/,"lapte"],[/^(soj|szoj|soya|soia)/,"soia"],
  [/^(psenic|pszen|bugday|buza|weizen|wheat|jecm|jeczm|razen|frument|trigo|gluten)/,"gluten"],[/^(sezam|sesam|susam|szezam)/,"susan"],[/^(kikirik|arasid|arachid|erdnus|foldimogyor|peanut|cacahu)/,"arahide"],
  [/^(ljesnj|lesnik|badem|orah|orasast|oresk|orzech|orech|jezgrast|findik|mogyor|mandul|dio(t|felek)?$|nuss|haselnus|mandel|noisett|amande|nocciol|mandorl|pistac|almond|hazelnut|walnut|nuts?$|almendr|avellan|arra$)/,"nuci"],
  [/^(jaj|yumurt|tojas|eier|uov[ao]|oeuf|eggs?$|huevo|vejc|vajec)/,"ou"],[/^(celer|zeller|sellerie|seler)/,"telina"],[/^(gorusic|gorcic|hardal|senf|senap|mustar|moutard|gorczyc|horcic|horcice)/,"mustar"],[/sul[fp]h?it|solfit/,"sulfiti"],[/^(ryb|rib[aeu]$|hal(at)?$|fisch|pesce|poisson|pescado|balik)/,"peste"],[/^(lupin|csillagfurt|lubin)/,"lupin"]];
/* toate alergenele dintr-un text în altă limbă */
function alergeniStraini(text){
  const w=canon(norm(text).replace(/[^a-z0-9]+/g," ")).split(" "),g=new Set();
  for(let k=Math.min(6,w.length);k;k--) for(let i=0;i+k<=w.length;i++){
    const s=w.slice(i,i+k).join(" "),d=s.length>3&&DIC.get(s);
    if(ALG_NUME.has(s)) g.add(ALG_NUME.get(s)); else if(d&&d[0]) d[0].tags.forEach(x=>ALERGENI[x]&&g.add(x)); else continue;
    w.splice(i,k,...Array(k).fill("·"));
  }
  for(const x of w) for(const [re,a] of RADACINI) if(re.test(x)) g.add(a);
  return [...g];
}
/* după listă urmează orice alt text: ne oprim la prima propoziție în care nu recunoaștem aproape nimic */
function doarIngrediente(t){
  const P=t.split(/\.\s+(?=\p{L})/u);let n=1;
  for(;n<P.length;n++){
    const s=P[n].split(/[,;:()]/).map(x=>canon(x.replace(/[^a-z0-9]+/g," "))).filter(x=>x.length>2);
    const bune=s.filter(x=>DIC.has(x)||/^e ?\d{3}/.test(x)).length;
    if(s.length&&bune*2<s.length) break;
  }
  return P.slice(0,n).join(". ");
}
/* un ingredient străin: numele întreg, apoi cea mai lungă bucată cunoscută, apoi numele cu o literă greșită */
function dinDictionar(seg){
  const c=canon(seg.replace(/[^a-z0-9]+/g," "));
  if(DIC.has(c)) return [DIC.get(c)];
  const w=c.split(" "),g=[];
  for(let k=Math.min(6,w.length);k;k--) for(let i=0;i+k<=w.length;i++){
    const s=w.slice(i,i+k).join(" ");
    if(s.length>3&&DIC.has(s)){g.push(DIC.get(s));w.splice(i,k,...Array(k).fill("·"))}
  }
  if(g.some(x=>x[0])) return g;
  if(c.length>=6){
    let best=null,dmin=c.length>=12?3:2,dublu=false;
    for(const [n,r] of DIC){
      if(!r[0]||Math.abs(n.length-c.length)>=dmin||n.length<6) continue;
      const d=distanta(c,n);
      if(d<dmin){dmin=d;best=r;dublu=false}else if(best&&d===dmin&&r[0]!==best[0]) dublu=true;
    }
    if(best&&!dublu) return [best];
  }
  return g;
}

/* scorul nu poate contrazice Nutri-Score: un produs cu D sau E nu primește notă mare doar pentru că are listă scurtă */
const PLAFON={C:79,D:54,E:34};
const plafonat=(nota,ns)=>nota==null||!ns||!PLAFON[ns.litera]?nota:Math.min(nota,PLAFON[ns.litera]);
const CATEGORII="emulgator emulgatori emulsifiant conservant conservanti colorant coloranti antioxidant antioxidanti stabilizator stabilizatori acidifiant acidifianti indulcitor indulcitori ingrosator umectant potentiator".split(" ");
function analizeaza(text,profil,tip,nutritie){
  tip=SETURI[tip]?tip:ghiceste(text);
  const {index:INDEX,codes:CODES}=SETURI[tip];
  let t=norm(text).replace(/-\s*\n\s*/g,"").replace(/\s+/g," ");
  const start=t.search(/(ingrediente?|ingredients|inci|compozitie)\s*:/);
  const ro=t.search(/ingrediente\s*:/),start0=ro>=0?ro:start;
  // "lapte praf 50% - origine UE": locul de origine nu e ingredient
  t=t.replace(/[-–(]*\s*\b(?:origin[ea]?:? (?:non )?(?:ue|eu)|(?:non )?eu ?-? ?(?:origin|ursprung)|ab mensei)\b\)?/g," ");
  // lista e în altă limbă doar dacă nu există una în română
  const antet=tip==="aliment"&&ro<0&&DIC.size?t.match(ANTET):null,strain=!!antet;
  let urmeStraine="",declarat="";
  if(strain){
    t=t.slice(antet.index+antet[0].length).replace(/\bmin\.?\s*(?=\d)/g,"");
    // "Contains milk.", "Enthält Milch", "Süt içerir": alergeni siguri, scriși separat, după listă
    for(const m of t.matchAll(/(?:^|[.\n;:]\s*)((?:contains|contiene|contem|contient|enthalt|sadrzi|vsebuje|zawiera|obsahuje|bevat|permban|allerg\w*|alerg\w*)\b(?!\s*(?:no|keine?|nema|brak)\b)[^.]*|[^.]*\b(?:tartalmaz|icerir)\b)/g)) declarat+=" "+m[1];
    // în turcă și maghiară "poate conține" stă la sfârșitul propoziției
    t=t.replace(/[^.]*\b(icerebilir|tartalmazhat\w*)[^.]*\.?/g,m=>{urmeStraine+=" "+m;return "."});
    const u=t.search(URME),g2=t.slice(3).search(GATA);
    if(u>=0){const r=t.slice(u).replace(URME," "),e=r.search(GATA);urmeStraine+=" "+(e>=0?r.slice(0,e):r).split(/\.\s/)[0];t=t.slice(0,u)}
    else if(g2>=0) t=t.slice(0,g2+3);
    t=doarIngrediente(t);
  }else if(start>=0) t=t.slice(start0).replace(/^(ingrediente?|ingredients|inci|compozitie)\s*:/,"");
  // urmele de alergeni pot fi scrise după alte texte ("Țara de origine… Poate conține…")
  const urmeDupa=(t.match(/poate contine[^.]*/g)||[]).join(" ");
  t=t.split(/produs nestandardizat|procentul de|tara de orig|dupa deschidere|expira la/)[0];
  t=t.split(/declaratie nutritionala|valori nutritionale|informatii nutritionale|a se pastra|a se consuma|produs de|fabricat de|importator|distribuit de|condit\w* de (?:depozit|pastr)|a se depozita|a se tine|pastrati |depozitati |temperatura de/)[0];
  t=t.split(/(?:& |a )?se \w{4,8} de preferint|(?:a )?se (?:con[s5]um|pastr|astra)|(?:\ba[s5]t )?consum\w* de preferint/)[0];
  // "Substanță uscată de cacao: min. 30%. Total lactate: 32%": cifre despre ciocolată, nu ingrediente
  t=t.replace(/\bsubstan\w{0,3} uscat\w{0,2} (?:de|din|totala)\b(?:[^.]|\.(?=\s*\d))*(?:\.|$)/g,". ").replace(/\btotal\w? (?:lactat|lapte|constituen|cacao)\w*(?:[^.]|\.(?=\d))*(?:\.|$)/g,". ");
  // alergenul scris cu majuscule se citește des așa: "SOlA", "SO1A"
  t=t.replace(/\bso[l1|]a\b/g,"soia");
  // după listă vin capitole ca "Mod de preparare:", "Atenționări:": nu mai sunt ingrediente
  if(start>=0&&!strain){
    const g=t.slice(10).search(/\bmod(?:ul)? de (?:prepar|util|folos|admin|intreb|consum|pastr)|\b(?:instructiuni|sfaturi|recomandari|indicatii)(?: de| pentru)? (?:prepar|util|folos|admin|consum)|\b(?:preparare|utilizare|administrare|conservare|pastrare|depozitare|atentionari|avertismente?|avertizari|precautii|contraindicatii|recomandari|indicatii|informatii)\s*:/);
    if(g>=0) t=t.slice(0,g+10);
  }
  // "peste un plic", "peste 18 ani", "se toarnă peste": prepoziția, nu peștele
  t=t.replace(/\bpeste (?=(?:un|o|doi|doua|trei|\d+ ?(?:ml|l|ani|luni|zile|ore|minute|grade|°)|noapte|cele|cei|acest\w*|limita|doza|tot|toat[ae])(?![a-z]))|\b(toarna|presara|adauga|pune)( \w+)? peste\b/g," ");
  // nume de aditivi care au virgule în ele
  t=t.replace(/(?:1 ?, ?2-? ?propandiol|propan-? ?1 ?, ?2-? ?diol(?:ului)?)/g,"propilenglicol").replace("alginat de propilenglicol","alginat de propilen glicol").replace(/esteri(?:i)? ai propilenglicol cu acizii? grasi/,"esteri de propilen glicol").replace(/saruri(?: de)? sodiu, potasiu si calciu ale acizilor grasi/g,"e470a").replace(/(ceara de albine),? alba si galbena/g,"$1");
  // "vitamine (B3, B5, D)" → numele fiecărei vitamine
  t=t.replace(/vitamin[ae]\w*\s*\(([^)]*)\)?/g,(m,l)=>l.split(/[,;]/).map(x=>x.trim()).filter(Boolean).map(x=>/^[a-z]\d{0,2}$/.test(x)?"vitamina "+x:x).join(", "));
  t=t.split(/certif\w*c|produs in romania|locul de proven|pentru detalii|vizitati|\bra\.org/)[0];
  t=t.replace(/\*?\s*origine\s*:?\s*din[^.]*(\.|$)/g," ");
  // "Butyrospermum Parkii (Shea) Butter": numele comun din mijloc desparte numele oficial
  if(tip==="cosmetic") t=t.replace(/\(([a-z .'-]{3,30})\)\s*(?=(?:seed|kernel|fruit|nut|leaf|flower|root|bark|peel|herb|germ|bran|butter|oil|extract|water|juice|powder|wax|protein|gum|starch)\b)/g," ");
  const parts=t.split(/poate contine|produs intr-o (?:unitate|fabrica)/);
  const main=parts[0].replace(/\be\s?150[1l]\b/g,"e150d").replace(/[<>]?\s*\d+\s*(-\s*\d+\s*)?%( sau mai mult)?/g,",").replace(/\b(peg|ppg|ceteareth|steareth|laureth|polyquaternium)-\d+/g,tip==="cosmetic"?"$&":"$1").replace(/\//g,strain?",":" ").replace(/\be[\s-]?(\d{3,4})\s?([a-f])?(?![a-z0-9])/g,"e$1$2").replace(/(\d),(\d)/g,"$1.$2");
  const urme=parts.slice(1).join(" ")+" "+urmeDupa;

  const found=new Map(),necunoscute=[],dinNume=new Set();
  let pos=0;
  const add=(o,label,exact)=>{
    const g=found.get(o);
    if(!g) return found.set(o,{...o,afisat:exact?label:frumos(label),pos:pos});
    // fiecare nume din listă rămâne vizibil, chiar dacă explicația e comună ("sare" nu se repetă după "sare iodată")
    const nou=frumos(label),are=g.afisat.toLowerCase().split(", ");
    if(!are.some(x=>x.includes(nou.toLowerCase()))) g.afisat+=", "+nou;
  };
  const bucati=main.split(/[,;:()\[\]{}•·|*]|\.(?=\s|$)| si (?=e\d)/);let nr=0,coada;
  for(let seg of bucati){
    coada=false;nr++;
    seg=seg.replace(/\d+(\.\d+)?\s*%/g," ").replace(/[^a-z0-9 .-]/g," ").replace(/([a-z]{3})\.(?=[a-z]{2})/g,"$1 ").replace(/\s+/g," ").trim();
    if(seg.replace(/[^a-z]/g,"").length<2 && !/e\d{3}/.test(seg)) continue;
    if(/\bfara\b/.test(seg)||(tip==="aliment"&&!DIC.has(seg)&&numeLatin(seg))) continue; // denumirea latină a plantei deja numite
    // "(non-hydrogenated)" descrie grăsimea dinainte, nu e ingredient
    if(strain&&/^((non|un|nicht|ne|nie)[ -]?(hydrog|hidrog|gehart|uwodorn|utwardz)[a-z]*|hidrojene edilmemis)$/.test(seg)) continue;
    if(strain&&!/\be\d{3}/.test(seg)){
      const g=dinDictionar(seg);
      g.forEach(([o,n])=>o&&add(o,n));
      if(!g.length){necunoscute.push(seg);alergeniStraini(seg).forEach(x=>dinNume.add(x))}
      pos++;continue;
    }
    if(tip!=="aliment"&&typeof INCI!=="undefined"){
      const [g,rest]=numeInci(seg,tip);
      g.forEach(x=>add(x.o,x.n,x.inci));
      if(g.length){
        const l=rest.replace(/\b(si|and|et|und|de|din|cu|the|of|may|contain|contains|contine|nano|bio|organic|ingredients?|ingrediente?)\b/g," ").replace(/[^a-z]/g,"");
        // după ultimul ingredient urmează numele producătorului sau alt text
        if(l.length>3){seg=rest;coada=bucati.slice(nr).every(x=>x.replace(/[^a-z]/g,"").length<3)}else{pos++;continue}
      }
    }
    // "frunze de senna", "fructe de fenicul": contează planta
    if(tip==="aliment"&&!INDEX.some(x=>x[0]===canon(seg))) seg=seg.replace(/^(frunze|radacin[ai]|rizomi?|flori|fructe|scoarta|planta|partea aeriana|parti(?:le)? aeriene)( uscate?)? de (?!padure|mare\b)/,"");
    let rest=" "+canon(seg)+" ",hit=false;
    rest=rest.replace(/ (e\d{3,4}[a-j]?)(?= )/g,(m,c)=>{
      const o=CODES[c]||CODES[c.replace(/[a-j]$/,"")];
      if(!o) return m;
      add(o,o.nume+" ("+c.toUpperCase().replace(/[A-J]$/,x=>x.toLowerCase())+")");hit=true;return " ";
    });
    for(const [n,o,nume] of INDEX){
      const k=" "+n+" ";
      if(rest.includes(k)){add(o,nume);hit=true;rest=rest.split(k).join(" ")}
    }
    if(!hit){ // cuvinte lipite la citire sau despărțite între rânduri ("beta-/carotene")
      const lipit=x=>norm(x).replace(/[ -]/g,""),l=lipit(seg),g=l.length>=7&&INDEX.find(([,,nume])=>lipit(nume)===l);
      if(g){add(g[1],g[2]);hit=true}
    }
    if(!hit&&tip==="aliment"){const d=DIC.get(canon(seg.replace(/[^a-z0-9]+/g," ")));if(d&&d[0]){add(d[0],d[1]);hit=true}}
    if(!hit){const a=aproape(canon(seg),INDEX);if(a){add(a[1],a[0]);hit=true}}
    if(!hit&&tip!=="aliment"&&typeof INCI!=="undefined"){const n=aproapeInci(seg);if(n){add(mostenit(n,tip),scrieInci(n),true);hit=true}}
    // o paranteză lipită de cuvânt se citește ca literă: "(palmier, shea)" → "sheal"
    if(tip==="aliment") rest=rest.replace(/[a-z]{4,}[lij1](?= )/g,w=>{const g=INDEX.find(x=>x[0]===w.slice(0,-1));if(!g) return w;add(g[1],g[2]);hit=true;return " "});
    // "emuigator": numele categoriei, citit cu o literă greșită
    rest=rest.replace(/[a-z]{8,}/g,w=>CATEGORII.some(c=>distanta(w,c)<=1)?" ":w);
    // categorii ("conservant", "colorant") fără nume nu sunt ingrediente
    const left=rest.replace(/\b(substant\w*|deshidratat\w*|maruntit\w*|uscat\w*|macinat\w*|tocat\w*|propri[eu]|consumului|uman|folium|radix|fructus|herba|semen|flos|aetheroleum|mineral[ae]|vitamin[ae]|nehidrogenat\w*|(?:ne)?omogenizat\w*|(?:ne)?pasteurizat\w*|(?:ne)?standardizat\w*|sterilizat\w*|uht|la|temperatura|blanda|inalta|joasa|scazuta|ridicata|vaca|bio|ecologic\w*|extravirgin|conservanti?|coloranti?|antioxidanti?|emulgatori?|stabilizatori?|acidifianti?|emulsifianti?|umezire|macinata|prajita|decofeinizata|corectori?|regulatori?|de|aciditate|agenti?|afanare|ingrosare|ingrosatori?|gelifianti?|potentiatori?|gust|indulcitori?|umectanti?|antiaglomeranti?|glazurare|din|si|cu|in|proportie|variabila|minim|maxim|contine|sursa|fenilalanina)\b/g," ").replace(/[^a-z0-9]/g,"");
    if(!hit && !coada && left.length>2 && !/^agent/.test(seg)) necunoscute.push(seg);
    pos++;
  }
  // diacriticele numelor vin din rândul bazei de date
  const ing=[...found.values()].sort((a,b)=>b.risc-a.risc||a.pos-b.pos);

  const alergeni=new Set(),posibile=new Set();
  ing.forEach(i=>i.tags.forEach(x=>ALERGENI[x]&&alergeni.add(x)));
  dinNume.forEach(x=>alergeni.add(x));
  if(strain) alergeniStraini(declarat).forEach(x=>alergeni.add(x));
  if(strain) for(const x of alergeniStraini(urmeStraine)) if(!alergeni.has(x)) posibile.add(x);
  for(const x of alergeniIn(urme)) if(!alergeni.has(x)) posibile.add(x);

  const rele=ing.filter(i=>i.risc===2),medii=ing.filter(i=>i.risc===1);
  // toate substanțele de parfum se penalizează o singură dată
  const par=medii.filter(i=>i.tags.includes("parfum")).length;
  let nota=100-35*rele.length-8*(medii.length-Math.max(0,par-1));
  if(tip==="aliment"&&ing.some(i=>i.pos<2&&i.tags.includes("z"))) nota-=20; // zahăr printre primele = cantitate mare
  const tabel=tip==="aliment"?evalueaza(nutritie||{}):[];
  nota-=tabel.reduce((s,x)=>s+x.pen,0);
  const mult=tabel.filter(x=>x.nivel===2);
  nota=Math.max(0,nota);

  const numeAl=s=>[...s].map(a=>ALERGENI[a]),{mesaje:pentruTine,interzis}=avertizari({tip,ing,alergeni:numeAl(alergeni),urme:numeAl(posibile)},profil);

  const total=ing.length+necunoscute.length;
  // fără niciun ingredient de evitat, verdictul nu trece de "cu moderație"
  if(!rele.length) nota=Math.max(nota,tabel.length?25:45);
  // plante care schimbă efectul medicamentelor: niciodată "sigur"
  if(ing.some(i=>i.risc&&i.tags.includes("m"))) nota=Math.min(nota,70);
  // la ceaiuri și suplimente din plante nu se calculează Nutri-Score
  const ceai=ing.some(i=>/^(Plantă|Laxativ)/.test(i.rol)&&i.pos<2)&&(nutritie||{}).kj==null;
  const ns=tip==="aliment"&&!ceai&&typeof nsProdus==="function"?nsProdus(text,nutritie||{}):null;
  const inainte=nota;nota=plafonat(nota,ns);
  let verdict=interzis||rele.length?"periculos":nota<80||mult.length||pentruTine.length?"atentie":"sigur";
  // nu spunem "sigur" dacă prea mult din listă nu e cunoscut
  if(verdict!=="periculos"&&(!ing.length||necunoscute.length/total>0.25)) verdict="nestiut";

  const motive=[];
  if(interzis) motive.push("Conține un alergen pe care l-ai bifat.");
  if(rele.length) motive.push("De evitat: "+rele.map(i=>i.afisat+(i.boli?" ("+i.boli+")":"")).join("; ")+".");
  if(medii.length) motive.push((tip==="aliment"?"De consumat cu moderație: ":"De folosit cu atenție: ")+medii.map(i=>i.afisat).join(", ")+".");
  if(!rele.length&&!medii.length&&ing.length) motive.push("Nu am găsit ingrediente problematice între cele recunoscute.");
  const med=ing.filter(i=>i.tags.includes("m"));
  if(med.length) motive.push("Dacă iei medicamente, întreabă întâi medicul sau farmacistul: "+med.map(i=>i.afisat).join(", ")+".");
  if(strain) motive.push("Eticheta nu are listă în română, așa că am tradus ingredientele.");
  if(mult.length) motive.push("La 100 g are mult la: "+mult.map(x=>x.nume.toLowerCase()+" ("+String(x.g).replace(".",",")+" g)").join(", ")+".");
  if(nota<inainte) motive.push("Scorul e limitat la "+nota+" pentru că are Nutri-Score "+ns.litera+".");
  if(necunoscute.length) motive.push(necunoscute.length+" ingrediente nu sunt în baza de date, deci nu le-am judecat.");
  return {tip,tabel,ns,verdict,nota:!ing.length?null:interzis?0:nota,orientativ:necunoscute.length>0,explicatie:motive.join(" "),pentruTine,ing,necunoscute,alergeni:[...alergeni].map(a=>ALERGENI[a]),urme:[...posibile].map(a=>ALERGENI[a])};
}
if(typeof module!=="undefined") module.exports={analizeaza};
