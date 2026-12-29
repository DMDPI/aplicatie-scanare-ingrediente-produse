/* Analiza locală: fără rețea, fără AI. */
const ALERGENI={gluten:"Gluten",lapte:"Lapte / lactoză",ou:"Ou",soia:"Soia",arahide:"Arahide",nuci:"Fructe cu coajă",peste:"Pește",crustacee:"Crustacee",moluste:"Moluște",susan:"Susan",mustar:"Muștar",telina:"Țelină",sulfiti:"Sulfiți",lupin:"Lupin"};
const CONDITII={diabet:["Diabet","z","conține zaharuri"],tensiune:["Hipertensiune","s","conține sare adăugată"],rinichi:["Boală de rinichi","f k s","conține fosfați, potasiu sau sare"],piele:["Piele sensibilă sau eczemă","i parfum formaldehida","conține substanțe iritante sau alergene"],parfum:["Alergie la parfumuri","parfum","conține parfum sau alergeni din parfum"],sarcina:["Sarcină","p","conține ceva de evitat sau limitat în sarcină"],pku:["Fenilcetonurie","q","conține aspartam (sursă de fenilalanină)"],copil:["Pentru un copil","c p","conține coloranți sau stimulente nerecomandate copiilor"]};

const norm=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const DIA=Object.fromEntries("fir:fier,sulfi:sulfiți,sulfit:sulfiți,integrala:integrală,naturala:naturală,gris:griș,iodura:iodură,iodata:iodată,hidrogenata:hidrogenată,nehidrogenata:nehidrogenată,alba:albă,rosie:roșie,ciocolata:ciocolată,seminte:semințe,malt:malț,saruri:săruri,carbonati:carbonați,glucoza:glucoză,fructoza:fructoză,lecitina:lecitină,inulina:inulină,spirulina:spirulină,melasa:melasă,marar:mărar,nucsoara:nucșoară,cuisoare:cuișoare,naut:năut,cirese:cireșe,visine:vișine,lamai:lămâi,lamaie:lămâie,merisoare:merișoare,sorici:șorici,sange:sânge,membrana:membrană,untura:untură,cascaval:cașcaval,margarina:margarină,gelatina:gelatină,vanilina:vanilină,aroma:aromă,guma:gumă,ceara:ceară,maia:maia,fasole:fasole,zahir:zahăr,zahdr:zahăr,agenti:agenți,suprafata:suprafață,inalbitori:înălbitori,inalbitor:înălbitor,compusi:compuși,cuaternari:cuaternari,fosfonati:fosfonați,zeoliti:zeoliți,sapun:săpun,soda:sodă,caustica:caustică,stralucitori:strălucitori,butoxietanol:butoxietanol,clorura:clorură,zahar:zahăr,faina:făină,grau:grâu,grasime:grăsime,vegetala:vegetală,oua:ouă,branza:brânză,smantana:smântână,frisca:frișcă,lamaie:lămâie,rosii:roșii,capsuni:căpșuni,zmeura:zmeură,otet:oțet,carbune:cărbune,rosu:roșu,sfecla:sfeclă,ceara:ceară,secara:secară,ovaz:ovăz,gris:griș,telina:țelină,mustar:muștar,peste:pește,apa:apă,carbogazoasa:carbogazoasă,minerala:minerală,rapita:rapiță,masline:măsline,grasimi:grăsimi,fosfati:fosfați,difosfati:difosfați,polifosfati:polifosfați,cafeina:cafeină,taurina:taurină,chinina:chinină,aroma:aromă,celuloza:celuloză,mălai:mălai,malai:mălai,guma:gumă,capra:capră,scortisoara:scorțișoară,drojdie:drojdie,patrunjel:pătrunjel".split(",").map(x=>x.split(":")));
/* forma de comparat: fără cratime și cuvinte de legătură ("floarea-soarelui", "extract din/de malț") */
const canon=s=>s.replace(/-/g," ").replace(/\b(de|din|cu)\b/g," ").replace(/\s+/g," ").trim();
const frumos=s=>{const t=s.replace(/[a-z]+/g,w=>DIA[w]||w).replace("cera albă","cera alba").replace(/(vitamina )([a-z]\d*)$/,(m,a,b)=>a+b.toUpperCase());return t[0].toUpperCase()+t.slice(1)};
function construieste(db){
  const index=[],codes={};
  db.forEach(r=>{
    const o={cod:r[0],nume:r[1].split("|")[0],risc:r[2],rol:r[3],efecte:r[4],boli:r[5],dovezi:r[6],tags:(r[7]||"").split(" ").filter(Boolean)};
    r[0].split(" ").filter(Boolean).forEach(c=>codes[c.toLowerCase()]=o);
    r[1].split("|").forEach(n=>index.push([canon(norm(n)),o,norm(n)]));
  });
  index.sort((a,b)=>b[0].length-a[0].length);
  return {index,codes};
}
const SETURI={aliment:construieste(DB),cosmetic:construieste(DB_COS),detergent:construieste(DB_DET)};
function ghiceste(text){
  const t=norm(text);
  if(/agenti de suprafata|tensioactiv|surfactan|detergent|dezinfect|biocid|inalbitor|hipoclorit|hypochlorite|balsam de rufe/.test(t)) return "detergent";
  if(/\baqua\b|\bparfum\b|glycerin|cetearyl|\binci\b|sodium laur|\bci \d{5}/.test(t)) return "cosmetic";
  return "aliment";
}

/* distanța dintre două cuvinte: câte litere trebuie schimbate */
function distanta(a,b){
  let r=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){let d=r[0];r[0]=i;for(let j=1;j<=b.length;j++){const t=r[j];r[j]=Math.min(t+1,r[j-1]+1,d+(a[i-1]===b[j-1]?0:1));d=t}}
  return r[b.length];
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
      if(/\.\d+[89]$/.test(x)) x=x.slice(0,-1);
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

function analizeaza(text,profil,tip,nutritie){
  tip=SETURI[tip]?tip:ghiceste(text);
  const {index:INDEX,codes:CODES}=SETURI[tip];
  let t=norm(text).replace(/-\s*\n\s*/g,"").replace(/\s+/g," ");
  const start=t.search(/(ingrediente?|ingredients|inci|compozitie)\s*:/);
  const ro=t.search(/ingrediente\s*:/),start0=ro>=0?ro:start;
  if(start>=0) t=t.slice(start0).replace(/^(ingrediente?|ingredients|inci|compozitie)\s*:/,"");
  t=t.split(/declaratie nutritionala|valori nutritionale|informatii nutritionale|a se pastra|a se consuma|produs de|fabricat de|importator|distribuit de/)[0];
  t=t.split(/(?:& |a )?se \w{4,8} de preferint|(?:a )?se (?:con[s5]um|pastr|astra)|(?:\ba[s5]t )?consum\w* de preferint/)[0];
  // "vitamine (B3, B5, D)" → numele fiecărei vitamine
  t=t.replace(/vitamin[ae]\w*\s*\(([^)]*)\)?/g,(m,l)=>l.split(/[,;]/).map(x=>x.trim()).filter(Boolean).map(x=>/^[a-z]\d{0,2}$/.test(x)?"vitamina "+x:x).join(", "));
  t=t.split(/certif\w*c|pentru detalii|vizitati|\bra\.org/)[0];
  t=t.replace(/\*?\s*origine\s*:?\s*din[^.]*(\.|$)/g," ");
  const parts=t.split(/poate contine|produs intr-o (?:unitate|fabrica)/);
  const main=parts[0].replace(/\be\s?150[1l]\b/g,"e150d").replace(/[<>]?\s*\d+\s*(-\s*\d+\s*)?%( sau mai mult)?/g,",").replace(/\b(peg|ppg|ceteareth|steareth|laureth|polyquaternium)-\d+/g,"$1").replace(/\//g," ").replace(/\be[\s-]?(\d{3,4})\s?([a-f])?(?![a-z0-9])/g,"e$1$2").replace(/(\d),(\d)/g,"$1.$2");
  const urme=parts.slice(1).join(" ");

  const found=new Map(),necunoscute=[];
  let pos=0;
  const add=(o,label)=>{
    const g=found.get(o);
    if(!g) return found.set(o,{...o,afisat:frumos(label),pos:pos});
    // fiecare nume din listă rămâne vizibil, chiar dacă explicația e comună ("sare" nu se repetă după "sare iodată")
    const nou=frumos(label),are=g.afisat.toLowerCase().split(", ");
    if(!are.some(x=>x.includes(nou.toLowerCase()))) g.afisat+=", "+nou;
  };
  for(let seg of main.split(/[,;:()\[\]{}•·|*]|\.(?=\s|$)| si (?=e\d)/)){
    seg=seg.replace(/\d+(\.\d+)?\s*%/g," ").replace(/[^a-z0-9 .-]/g," ").replace(/\s+/g," ").trim();
    if(seg.replace(/[^a-z]/g,"").length<2 && !/e\d{3}/.test(seg)) continue;
    if(/\bfara\b/.test(seg)) continue;
    let rest=" "+canon(seg)+" ",hit=false;
    rest=rest.replace(/ (e\d{3,4}[a-f]?)(?= )/g,(m,c)=>{
      const o=CODES[c]||CODES[c.replace(/[a-f]$/,"")];
      if(!o) return m;
      add(o,o.nume+" ("+c.toUpperCase().replace(/[A-F]$/,x=>x.toLowerCase())+")");hit=true;return " ";
    });
    for(const [n,o,nume] of INDEX){
      const k=" "+n+" ";
      if(rest.includes(k)){add(o,nume);hit=true;rest=rest.split(k).join(" ")}
    }
    if(!hit){ // cuvinte lipite la citire sau despărțite între rânduri ("beta-/carotene")
      const lipit=x=>x.replace(/[ -]/g,""),l=lipit(seg),g=l.length>=7&&INDEX.find(([,,nume])=>lipit(nume)===l);
      if(g){add(g[1],g[2]);hit=true}
    }
    if(!hit){const a=aproape(canon(seg),INDEX);if(a){add(a[1],a[0]);hit=true}}
    // categorii ("conservant", "colorant") fără nume nu sunt ingrediente
    const left=rest.replace(/\b(substant\w*|mineral[ae]|vitamin[ae]|nehidrogenat\w*|extravirgin|conservanti?|coloranti?|antioxidanti?|emulgatori?|stabilizatori?|acidifianti?|emulsifianti?|umezire|macinata|prajita|decofeinizata|corectori?|regulatori?|de|aciditate|agenti?|afanare|ingrosare|ingrosatori?|gelifianti?|potentiatori?|gust|indulcitori?|umectanti?|antiaglomeranti?|glazurare|din|si|cu|in|proportie|variabila|minim|maxim|contine|sursa|fenilalanina)\b/g," ").replace(/[^a-z0-9]/g,"");
    if(!hit && left.length>2 && !/^agent/.test(seg)) necunoscute.push(seg);
    pos++;
  }
  // diacriticele numelor vin din rândul bazei de date
  const ing=[...found.values()].sort((a,b)=>b.risc-a.risc||a.pos-b.pos);

  const alergeni=new Set(),posibile=new Set();
  ing.forEach(i=>i.tags.forEach(x=>ALERGENI[x]&&alergeni.add(x)));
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

  const tags=new Set(ing.flatMap(i=>i.tags)),pentruTine=[];
  let interzis=false;
  for(const p of profil){
    if(ALERGENI[p]){
      if(alergeni.has(p)){pentruTine.push("NU consuma: conține "+ALERGENI[p].toLowerCase()+".");interzis=true}
      else if(posibile.has(p)) pentruTine.push("Atenție: poate conține urme de "+ALERGENI[p].toLowerCase()+".");
    }else if(CONDITII[p]){
      const [nume,need,msg]=CONDITII[p];
      if(need.split(" ").some(x=>tags.has(x))) pentruTine.push(nume+": "+msg+".");
    }
  }

  const total=ing.length+necunoscute.length;
  // fără niciun ingredient de evitat, verdictul nu trece de "cu moderație"
  if(!rele.length) nota=Math.max(nota,tabel.length?25:45);
  let verdict=interzis||rele.length?"periculos":nota<80||mult.length||pentruTine.length?"atentie":"sigur";
  // nu spunem "sigur" dacă prea mult din listă nu e cunoscut
  if(verdict!=="periculos"&&(!ing.length||necunoscute.length/total>0.25)) verdict="nestiut";

  const motive=[];
  if(interzis) motive.push("Conține un alergen pe care l-ai bifat.");
  if(rele.length) motive.push("De evitat: "+rele.map(i=>i.afisat+(i.boli?" ("+i.boli+")":"")).join("; ")+".");
  if(medii.length) motive.push((tip==="aliment"?"De consumat cu moderație: ":"De folosit cu atenție: ")+medii.map(i=>i.afisat).join(", ")+".");
  if(!rele.length&&!medii.length&&ing.length) motive.push("Nu am găsit ingrediente problematice între cele recunoscute.");
  if(mult.length) motive.push("La 100 g are mult la: "+mult.map(x=>x.nume.toLowerCase()+" ("+String(x.g).replace(".",",")+" g)").join(", ")+".");
  if(necunoscute.length) motive.push(necunoscute.length+" ingrediente nu sunt în baza de date, deci nu le-am judecat.");
  return {tip,tabel,ns:tip==="aliment"&&typeof nsProdus==="function"?nsProdus(text,nutritie||{}):null,verdict,nota:!ing.length?null:interzis?0:nota,orientativ:necunoscute.length>0,explicatie:motive.join(" "),pentruTine,ing,necunoscute,alergeni:[...alergeni].map(a=>ALERGENI[a]),urme:[...posibile].map(a=>ALERGENI[a])};
}
if(typeof module!=="undefined") module.exports={analizeaza};
