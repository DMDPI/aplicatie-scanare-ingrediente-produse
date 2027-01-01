/* Varianta simplă: Acasă → cameră → rezultate → scor → detalii. Citirea și analiza sunt cele comune, din folderul de sus. */
const $=id=>document.getElementById(id);
const el=(tag,cls,...copii)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...copii.filter(x=>x!=null));return e};
const buton=(cls,f,...copii)=>{const b=el("button",cls,...copii);b.type="button";b.onclick=f;return b};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const svg=d=>{const t=document.createElement("template");t.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'+d+"</svg>";return t.content.firstChild};
const ICO_SCAN='<path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 8.5h10M7 12h10M7 15.5h6"/>',
ICO_CARTE='<path d="M5 3h14v18H7a2 2 0 0 1-2-2zM5 18.5A1.8 1.8 0 0 1 7 17h12"/><circle cx="11.5" cy="9" r="3"/><path d="M13.7 11.2l2.3 2.3"/>',
SAGEATA='<path d="M12 2v18M5 13.5l7 7 7-7" stroke-width="2.6"/>';
const VALORI=["kj","gras","sat","gluc","zah","prot","sare"];

let familie=citesteFamilia(),profil=profilScor(familie),produse=load("ce-contine",[]);   // "profil" e comun cu cealaltă variantă
let produs=null;      // {nume,nota,fel,text,v,r,poze}
let sesiune=0,primul=null;   // primul = produsul pus deoparte ca să fie comparat cu următorul scanat

/* ---------- coduri E ---------- */
Object.assign(DIA,{grasi:"grași"});
/* "sucraloza" → "sucraloză": numele chimice din listă sunt scrise fără diacritice */
const cuA=n=>n.replace(/([a-zăâîșț]{3,}(?:in|oz|on))a(?![a-zăâîșț]| [a-z]\d*$)/gi,"$1ă");
const COD_NUME=new Map();   // forma de comparat a numelui → codul lui exact
for(const [c,l] of Object.entries(NUME_E)) for(const n of l.split("|")) COD_NUME.set(canon(norm(n)),c);
const scrieCod=c=>c.toUpperCase().replace(/[A-J]$/,x=>x.toLowerCase());
const codBaza=c=>SETURI.aliment.codes[c.toLowerCase()];
const numeCod=c=>{
  if(UE[c]) return UE[c].replace(/\s*\([^)]*\)$/,"");
  return cuA(frumos((NUME_E[c]||codBaza(c).nume).split("|")[0].replace(/ e\d{3}$/,"")));
};
/* scrise fără cod, acestea sunt alimente, nu aditivi */
const ALIMENTE=new Set(["otet","sfecla","sfecla rosie"]);
/* un ingredient găsit de analiză poate aduna mai multe nume ("Acid citric, Citrat de sodiu"): fiecare devine un rând */
function desfa(i,tip){
  return i.afisat.split(", ").map(n=>{
    if(tip!=="aliment") return {cod:null,nume:n,o:i,singur:true};
    const m=n.match(/^(.*?)\s*\((E\d{3,4}[a-z]?)\)$/i);let cod=null,nume=n;
    if(m){cod=scrieCod(m[2]);nume=codBaza(cod)?numeCod(cod):m[1]}
    else if(tip==="aliment"&&i.cod){
      const k=canon(norm(n)),l=i.cod.split(" ").filter(Boolean);
      if(!ALIMENTE.has(norm(n))) cod=COD_NUME.get(k)||(l.length===1?l[0]:norm(n)==="amidon modificat"?"E14xx":null);
      if(cod&&!l.includes(cod)&&cod!=="E14xx") cod=null;
    }
    // "lecitină din soia" e și E322, și alergen
    if(!cod&&tip==="aliment"&&/^lecitin[ae]/.test(norm(n))) return {cod:"E322",nume,o:{...codBaza("E322"),tags:i.tags}};
    return {cod,nume:cuA(nume),o:i};
  });
}
function imparte(r){
  const e=[],alte=[],vazut=new Set();
  for(const x of r.ing.flatMap(i=>desfa(i,r.tip))){
    const k=x.cod&&x.cod!=="E14xx"?x.cod:norm(x.nume);if(vazut.has(k)) continue;vazut.add(k);
    (x.cod?e:alte).push(x);
  }
  return {e:e.sort((a,b)=>b.o.risc-a.o.risc),alte:alte.sort((a,b)=>b.o.risc-a.o.risc),nec:[...new Set(r.necunoscute)]};
}
const NIVEL=["fără risc cunoscut","cu moderație","de evitat"];
const randE=x=>{const b=buton("e",()=>mergi("detalii",x),el("span","c f"+x.o.risc,x.cod),el("span","n",x.nume));b.setAttribute("aria-label",x.cod+", "+x.nume+", "+NIVEL[x.o.risc]);return b};
const randAlt=x=>{const b=buton("alt",()=>mergi("detalii",x),el("span",null,x.nume),el("i","f"+x.o.risc));b.setAttribute("aria-label",x.nume+", "+NIVEL[x.o.risc]);return b};
const randProdus=(x,f)=>{
  const c=x.r.nota==null?"g":x.r.verdict==="periculos"?2:x.r.verdict==="atentie"?1:x.r.verdict==="sigur"?0:"g";
  return buton("e",f,el("span","c f"+c,x.r.nota==null?"?":x.r.nota+"/100"),el("span","n",x.nume));
};
const randNec=n=>el("div","e",el("span","c fg","?"),el("span","n",frumos(n)));

/* ---------- ecrane ---------- */
const ECRANE={
  acasa(p){
    p.append(el("p","acasa-t","AFLĂ REPEDE",el("b",null,"CE CONȚINE")),el("div","linie"),
      el("p","centru","Mâncare, dulciuri, băuturi, cosmetice sau detergenți."),
      el("p","centru","Fotografiază lista de ingrediente și vezi ce aditivi are produsul."),
      buton("mare verde",()=>{primul=null;camera(false)},"SCANNER",svg(ICO_SCAN)),
      el("p","centru","Caută un aditiv sau un ingredient și vezi ce riscuri are."),
      buton("mare rosu",()=>mergi("dictionar"),"DICȚIONAR",svg(ICO_CARTE)));
    if(produse.length) p.append(buton("link",()=>mergi("istoric"),"Produse scanate ("+produse.length+")"));
    if(produse.length>1) p.append(buton("link",()=>mergi("alege",null),"Compară două produse"));
    p.append(buton("link",()=>mergi("familie"),"Familia mea: alergii și boli"));
    return "- CE CONȚINE? -";
  },
  citire(p){
    p.append(el("div","rot"));const s=el("p","centru","Citesc eticheta…");s.id="etapa";s.setAttribute("role","status");p.append(s);
    return "Citesc eticheta";
  },
  eroare(p,mesaj){
    p.append(el("p","centru",mesaj),buton("but",()=>camera(!!(produs&&produs.adauga)),"Fă altă poză"));return "Nu am putut citi";
  },
  rezultate(p){
    const r=produs.r,{e,alte,nec}=imparte(r);
    p.append(el("p","nume",produs.nume));if(produs.fel) p.append(el("p",null,produs.fel));
    for(const x of pentruFamilie(r,familie)) p.append(el("p","cutie"+(x.interzis?"":" g"),x.text));
    if(primul&&primul.at!==produs.at){const a=primul,b=produs;p.append(buton("but",()=>mergi("compara",[a,b]),"Compară cu „"+a.nume+"”"))}
    if(r.alergeni.length) p.append(el("p","cutie g","Alergeni: "+r.alergeni.join(", ")));
    if(r.urme.length) p.append(el("p","cutie g","Poate conține urme de: "+r.urme.join(", ")));
    if(!e.length&&!alte.length){
      p.append(el("p","cutie b",produs.doarTabel?"În poză se vede tabelul, dar nu și ingredientele. Adaugă o poză cu lista.":"Nu am recunoscut niciun ingredient. Fă o poză mai de aproape."));
      const por=cardPortie(produs);if(por) p.append(el("h2",null,"Cât iei dintr-o porție"),por);
    }else{
      p.append(el("h2",null,"Aditivi, E-uri, ingrediente scanate"));
      if(e.length) p.append(...e.map(randE));else p.append(el("p",null,"Niciun aditiv E găsit."));
      if(alte.length) p.append(el("h2",null,"Alte ingrediente"),...alte.map(randAlt));
      if(nec.length) p.append(el("h2",null,"Nerecunoscute"),...nec.map(randNec));
      p.append(buton("but",()=>mergi("scor"),"Calculează scor produs"));
    }
    if(!produs.vechi) p.append(buton("but slab",()=>camera(true),"Adaugă o poză la acest produs"));
    if(r.ing.length||produs.doarTabel) p.append(buton("but slab",()=>mergi("alege",produs),"Compară cu alt produs"));
    return "Rezultate scanare";
  },
  scor(p){
    const r=produs.r,{e,alte}=imparte(r);p.classList.add("scor");
    p.append(el("h2",null,"SCOR PRODUS"),el("p","centru",produs.nume));
    if(r.nota==null) p.append(el("p","cutie b","Nu pot calcula scorul: nu am recunoscut ingredientele."));
    else{
      const b=el("div","bar"),s=svg(SAGEATA);s.style.left="clamp(17px,"+(100-r.nota)+"%,calc(100% - 17px))";b.append(s);b.setAttribute("role","img");b.setAttribute("aria-label","Scor "+r.nota+" din 100");
      p.append(b,el("div","cap",el("span",null,"bun"),el("span",null,"de evitat")),
        el("p","centru",el("b",null,r.nota+" din 100"),(r.orientativ?" (orientativ)":"")+" · "+{sigur:r.tip==="aliment"?"sigur de consumat":"sigur de folosit",atentie:"cu moderație",periculos:"mai bine evită",nestiut:"nu pot decide sigur"}[r.verdict]));
    }
    if(r.ns&&r.ns.litera){
      const n=el("div","ns");for(const l of "ABCDE") n.append(el("span",l===r.ns.litera?"ales":"",l));
      n.setAttribute("role","img");n.setAttribute("aria-label","Nutri-Score "+r.ns.litera);p.append(el("p","centru","Nutri-Score, calculat din tabel:"),n);
    }else if(r.ns&&!produs.vechi) p.append(el("p","centru",r.ns.suspect?"Nutri-Score: cifrele citite din tabel se contrazic. Adaugă o poză mai clară cu tabelul.":"Pentru Nutri-Score, adaugă o poză cu tot tabelul nutrițional."),buton("but slab",()=>camera(true),"Adaugă poza cu tabelul"));
    const por=cardPortie(produs);if(por) p.append(el("h2",null,"Cât iei dintr-o porție"),por);
    if(r.explicatie) p.append(el("h2",null,"De ce?"),el("p",null,r.explicatie));
    const rele=alte.filter(x=>x.o.risc);
    if(e.length||rele.length) p.append(el("p","centru","Apasă pe un ingredient pentru detalii"),...e.map(randE),...rele.map(randAlt));
    p.append(buton("but slab",()=>mergi("alege",produs),"Compară cu alt produs"));
    return "Scor produs";
  },
  /* alegerea produselor de comparat; a = primul, dacă e deja ales */
  alege(p,a){
    p.append(el("p",null,a?"Cu ce produs compar „"+a.nume+"”?":"Alege primul produs."));
    if(a) p.append(buton("but",()=>{primul=a;camera(false)},"Scanează alt produs"));
    const l=produse.filter(x=>!a||x.at!==a.at);
    if(a&&l.length) p.append(el("h2",null,"Sau alege unul deja scanat"));
    for(const x of l) p.append(randProdus(x,()=>a?mergi("compara",[a,x]):mergi("alege",x)));
    return "Compară produse";
  },
  compara(p,[a,b]){p.append(tabelComparat(a,b,familie));return "Comparație"},
  familie(p){
    p.append(el("p",null,"Bifează la fiecare ce trebuie să evite. La orice produs scanat îți spun pe nume pentru cine nu e bun. Rămâne doar în telefon."),
      editorFamilie(f=>{familie=f;profil=profilScor(f);if(produs&&produs.text&&!produs.vechi) judeca()}));
    return "Familia mea";
  },
  detalii(p,x){
    const o=x.o,f="banda f"+o.risc,cod=x.cod&&x.cod!=="E14xx"?x.cod:null;
    const banda=(t,...c)=>p.append(el("div",f,t),...c.map(y=>el("p",null,y)));
    p.append(el("div",f+" sus",x.cod||x.nume));
    const nume=x.singur?[]:[...(cod&&UE[cod]?[UE[cod]]:[]),...(cod&&NUME_E[cod]?NUME_E[cod]:(TOATE.get(o.nume)||o.nume)).split("|").map(n=>cuA(frumos(n.replace(/ e\d{3}$/,""))))].filter((n,i,l)=>l.findIndex(m=>norm(m)===norm(n))===i).filter(n=>x.cod||norm(n)!==norm(x.nume));
    if(x.cod&&!nume.some(n=>norm(n)===norm(x.nume))) nume.unshift(x.nume);
    if(nume.length){p.append(el("p",null,x.cod?"Denumiri:":"Alte denumiri:"),el("ul","den",...nume.slice(0,12).map(n=>el("li",null,n))))}
    if(o.rol) p.append(el("p",null,o.rol.replace(/\.?$/,".")));
    const risc=[o.efecte,o.boli&&"Boli asociate: "+o.boli.replace(/\.?$/,".")].filter(Boolean);
    banda("Riscuri",...(risc.length?risc:["Nu are riscuri cunoscute la cantitățile obișnuite."]));
    // "autorizat în UE" se spune mai jos, din lista oficială
    if(o.dovezi&&!/^Aditiv (permis|autorizat) în UE/.test(o.dovezi)) p.append(el("p",null,o.dovezi));
    if(cod&&DOZA[cod]) banda("Doza zilnică","Cel mult "+DOZA[cod]+" mg pe kg corp pe zi, adică "+String(Math.round(DOZA[cod].replace(",",".")*600)/10).replace(".",",")+" mg pentru un om de 60 kg.");
    const t=o.tags||[],restr=[t.includes("q")&&"Interzis persoanelor cu fenilcetonurie.",t.includes("p")&&"De evitat în sarcină.",t.includes("c")&&(/\bE(102|104|110|122|124|129)\b/.test(o.cod)?"Eticheta trebuie să avertizeze că poate afecta atenția copiilor.":"Nu este recomandat copiilor."),
      t.includes("sulfiti")&&"De evitat de cei cu astm sau sensibili la sulfiți.",t.includes("f")&&"Cei cu boli de rinichi trebuie să limiteze fosfații.",t.includes("m")&&"Dacă iei medicamente, întreabă medicul sau farmacistul.",
      ...t.filter(a=>ALERGENI[a]&&a!=="sulfiti").map(a=>"Alergen: "+ALERGENI[a].toLowerCase()+".")].filter(Boolean);
    if(restr.length) banda("Restricții",...restr);
    if(cod){
      const e=UE[cod]||UE[cod.replace(/[a-z]$/,"")];
      p.append(el("p","cutie "+(e?"b":"g"),e?"Pe lista UE de aditivi autorizați ("+UE_DATA+"), în limite stabilite.":"Nu apare sub acest număr pe lista UE de aditivi autorizați ("+UE_DATA+")."));
    }
    p.append(el("p","nota","Informații generale, din evaluări publice (EFSA, OMS, IARC). Nu înlocuiesc sfatul medicului."));
    return x.cod||x.nume;
  },
  dictionar(p){
    const c=el("input","cauta"),l=el("div");c.type="search";c.placeholder="Ex.: E330, aspartam, zahăr";c.setAttribute("aria-label","Caută un aditiv sau un ingredient");
    const umple=()=>{
      const q=canon(norm(c.value).trim()),e0=q.replace(/\s/g,"");cautat=c.value;
      const cod=/^e?\d/.test(e0)?(e0[0]==="e"?e0:"e"+e0):null;
      const E=ADITIVI.filter(x=>!q||(cod?x.cod.toLowerCase().startsWith(cod):x.cauta.some(n=>n.includes(q))));
      const k=cheieInci(c.value),A=q&&!cod&&q.length>1?ALTELE.filter(x=>x.cauta.some(n=>n.includes(q))).sort((a,b)=>a.nume.length-b.nume.length).slice(0,60):[];
      // și numele oficiale de pe cosmetice, cele care încep cu ce scrii întâi
      if(k.length>2&&!cod){
        const are=new Set(A.map(x=>cheieInci(x.nume))),g=[];
        for(const [s,n] of inci()) if(s.includes(k)&&!are.has(s)) g.push([s.startsWith(k)?0:1,n]);
        g.sort((a,b)=>a[0]-b[0]||a[1].length-b[1].length);
        for(const [,n] of g.slice(0,40)) A.push({cod:null,nume:scrieInci(n),o:detaliiInci(n),singur:true});
      }
      l.replaceChildren(...E.map(randE),...(A.length?[el("h2",null,"Alte ingrediente"),...A.map(randAlt)]:[]),...(E.length||A.length?[]:[el("p",null,"Nu am găsit. Încearcă un cuvânt mai scurt.")]));
    };
    c.value=cautat;c.oninput=umple;p.append(c,l);umple();return "Dicționar";
  },
  istoric(p){
    if(!produse.length) p.append(el("p",null,"Aici apar produsele scanate."));
    for(const x of produse){
      p.append(randProdus(x,()=>{produs={...x,vechi:true};mergi("rezultate")}));
    }
    if(produse.length){const s=buton("link",()=>{if(s.textContent==="Șterge tot"){s.textContent="Apasă din nou ca să ștergi tot";return}produse=[];store("ce-contine",produse);arata()},"Șterge tot");p.append(s)}
    return "Produse scanate";
  },
  info(p){
    p.append(el("h2",null,"Ce înseamnă culorile"),
      ...[["2","Roșu","de evitat"],["1","Galben","cu moderație"],["0","Verde","fără risc cunoscut la cantități obișnuite"],["g","Gri","nerecunoscut, nu l-am judecat"]].map(([c,a,b])=>el("div","e",el("span","c f"+c,a),el("span","n",b))),
      buton("but slab",()=>mergi("familie"),"Familia mea: alergii și boli"));
    p.append(el("p","nota","Citirea de pe poză poate greși. La alergii verifică mereu eticheta. Scorul este al acestei aplicații, nu unul oficial. Pozele rămân în telefon; dacă ai internet și se vede codul de bare, doar numărul lui este căutat în Open Food Facts, ca să aflu numele."),el("p","nota","Lista de aditivi: Regulamentul UE 1333/2008, varianta din "+UE_DATA+". Ingrediente cosmetice: glosarul UE (Decizia 2025/1175) și Regulamentul 1223/2009, varianta din "+COS_DATA+". Versiunea 39"));
    return "Informații";
  }
};
let cautat="";
/* lista dicționarului: fiecare cod E separat, apoi restul ingredientelor */
const ADITIVI=[],ALTELE=[],TOATE=new Map();
{
  const coduri=new Map(),nume=new Set();
  for(const [tip,db] of [["aliment",DB],["cosmetic",DB_COS],["detergent",DB_DET]]) for(const r of db){
    const l=tip==="aliment"?r[0].split(" ").filter(Boolean):[],toate=r[1],o={nume:toate.split("|")[0],risc:r[2],rol:r[3],efecte:r[4],boli:r[5],dovezi:r[6],tags:(r[7]||"").split(" ").filter(Boolean)};
    if(!TOATE.has(o.nume)) TOATE.set(o.nume,toate);
    for(const c of l) if(!coduri.has(c)){const n=NUME_E[c]||toate;coduri.set(c,{cod:c,nume:numeCod(c),o,cauta:(n+"|"+(UE[c]||"")).split("|").map(x=>canon(norm(x))).filter(Boolean)})}
    // la cosmetice și detergenți un rând adună substanțe diferite: fiecare nume apare separat
    if(!l.length&&tip!=="aliment"){for(const n of toate.split("|")) if(!nume.has(norm(n))){nume.add(norm(n));const s=inci().get(cheieInci(norm(n)));ALTELE.push({cod:null,nume:s?scrieInci(s):frumos(n),o,cauta:[canon(norm(n))],singur:true})}}
    else if(!l.length&&!nume.has(norm(o.nume))){nume.add(norm(o.nume));ALTELE.push({cod:null,nume:frumos(o.nume),o,cauta:toate.split("|").map(x=>canon(norm(x)))})}
  }
  ADITIVI.push(...[...coduri.values()].sort((a,b)=>parseInt(a.cod.slice(1))-parseInt(b.cod.slice(1))||a.cod.localeCompare(b.cod)));
}

/* ---------- mersul înainte și înapoi (și cu butonul telefonului) ---------- */
let stiva=[{nume:"acasa"}],baza=0;
function arata(sens){
  const s=stiva[stiva.length-1],p=el("div","pag "+(sens||""));
  const t=ECRANE[s.nume](p,s.date);
  $("titlu").textContent=t;$("bara").className=s.nume==="acasa"?"acasa":"";
  // pe prima pagină titlul rămâne centrat, cu "i" în dreapta
  $("inapoi").style.visibility=s.nume==="acasa"?"hidden":"";$("info").style.visibility=s.nume==="info"?"hidden":"";
  $("ecran").replaceChildren(p);$("ecran").scrollTop=sens==="inapoi"&&s.sus||0;
}
function mergi(nume,date){
  stiva[stiva.length-1].sus=$("ecran").scrollTop;stiva.push({nume,date});history.pushState({n:stiva.length},"");arata("inainte");
}
/* înlocuiește ecranul curent, fără pas în plus la "înapoi" */
function schimba(nume,date){stiva[stiva.length-1]={nume,date};arata()}
history.replaceState({n:1},"");
addEventListener("popstate",e=>{
  if(!$("cam").hidden){opreste();return}
  const n=Math.min(e.state&&e.state.n||1,stiva.length);
  // pași rămași de la o poză adăugată: ecranul nu s-ar schimba, deci se sare peste ei
  if(n===stiva.length&&n>1){history.back();return}
  if(stiva[stiva.length-1].nume==="citire") sesiune++;   // a renunțat la citire
  stiva.length=Math.max(1,n);arata("inapoi");
});
$("inapoi").onclick=()=>history.back();
$("info").onclick=()=>mergi("info");

/* ---------- camera ---------- */
let flux=null,adauga=false;
function opreste(){if(flux) flux.getTracks().forEach(t=>t.stop());flux=null;$("video").srcObject=null;$("cam").hidden=true}
async function camera(inca){
  if(!$("cam").hidden) return;
  adauga=inca;history.pushState({n:stiva.length,cam:1},"");$("cam").hidden=false;$("blit").hidden=true;$("shot").disabled=true;
  $("sfat").textContent=inca?"Fotografiază restul listei, tabelul nutrițional sau fața ambalajului.":"Apropie telefonul până lista de ingrediente umple ecranul.";
  try{
    const f=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:2560},height:{ideal:1440}}});
    if($("cam").hidden){f.getTracks().forEach(t=>t.stop());return}
    flux=f;$("video").srcObject=f;await $("video").play();$("shot").disabled=false;
    const c=f.getVideoTracks()[0].getCapabilities?.()||{};$("blit").hidden=!c.torch;$("blit").setAttribute("aria-pressed","false");
  }catch(e){if(!$("cam").hidden) $("sfat").textContent="Nu am acces la cameră. Permite accesul sau alege poza din galerie, cu butonul din stânga jos."}
}
$("inchide").onclick=()=>history.back();
$("blit").onclick=async()=>{
  const v=$("blit").getAttribute("aria-pressed")!=="true";
  try{await flux.getVideoTracks()[0].applyConstraints({advanced:[{torch:v}]});$("blit").setAttribute("aria-pressed",v)}catch(e){}
};
$("shot").onclick=async()=>{
  if(!flux||!$("video").videoWidth) return;
  $("shot").disabled=true;const c=await fotografie(flux,$("video"));
  if(!$("cam").hidden) citeste([c]);
};
$("gal").onchange=async()=>{
  const f=[...$("gal").files].slice(0,3);$("gal").value="";if(!f.length) return;
  try{const l=[];for(const x of f) l.push(await incarca(x));if(!$("cam").hidden) citeste(l)}
  catch(e){$("sfat").textContent="Nu pot deschide poza. Alege alta."}
};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&flux){flux.getTracks().forEach(t=>t.stop());flux=null;$("shot").disabled=true;$("sfat").textContent="Camera s-a oprit. Închide-o și apasă din nou."}});

/* ---------- citirea și judecata ---------- */
function judeca(){
  const p=produs,t=p.text||"-";
  p.r=analizeaza(t,profil,p.doarTabel?"aliment":"",p.v);
  if(p.doarTabel){p.r.ing=[];p.r.necunoscute=[];p.r.nota=null;p.r.verdict="nestiut";p.r.explicatie=""}
  const din=p.text&&numeDinIngrediente(p.r,p.text);
  if(!p.numeGasit) p.nume=din||{cosmetic:"Cosmetic",detergent:"Detergent"}[p.r.tip]||"Produs scanat";
  else if(din&&norm(din).startsWith(norm(p.numeGasit)+" ")) p.nume=din; // numele mai exact, din listă
  else p.nume=p.numeGasit;
  pastreaza();
}
function pastreaza(){
  const p=produs;produse=[{at:p.at,nume:p.nume,fel:p.fel,r:p.r,v:p.v,cant:p.cant},...produse.filter(x=>x.at!==p.at)].slice(0,60);store("ce-contine",produse);
}
async function citeste(poze){
  const inca=adauga&&produs,vechi=inca?produs:null,eu=++sesiune;
  opreste();
  // camera a pus un pas în istoric; ecranul de citire îi ia locul. O poză în plus înlocuiește rezultatele de dinainte
  if(inca) while(stiva.length>1&&["rezultate","scor","detalii","eroare","alege","compara"].includes(stiva[stiva.length-1].nume)) stiva.pop();
  else stiva.length=1;
  stiva.push({nume:"citire"});history.replaceState({n:stiva.length},"");arata("inainte");
  const scrie=t=>{const s=$("etapa");if(s) s.textContent=t+"…"};
  try{
    const c=await citesteProdus(poze,{adauga:!!inca,cant:vechi?vechi.cant:null,text:vechi?vechi.text:"",v:vechi?vechi.v:{},den:vechi&&vechi.numeGasit?{nume:vechi.numeGasit,nota:vechi.nota}:null,tip:""},
      t=>{if(eu!==sesiune) throw new Error("oprit");scrie(t)},()=>{});
    if(eu!==sesiune) return;
    const cifre=VALORI.some(k=>c.v[k]!=null);
    const gol=!cifre&&!inca&&!(c.text&&analizeaza(c.text,[],"").ing.length);
    if(gol||!c.text&&!cifre){schimba("eroare","Apropie telefonul până eticheta umple ecranul, ține-l drept și ferește-te de reflexii.");return}
    produs={at:vechi?vechi.at:Date.now(),text:c.text,v:c.v,cant:c.cant,doarTabel:!c.text,numeGasit:c.den?c.den.nume:"",nota:c.den?c.den.nota:0,fel:vechi?vechi.fel:""};
    judeca();schimba("rezultate");numeDinCod(poze,eu);
  }catch(e){
    if(eu===sesiune){console.error(e);schimba("eroare","Ceva nu a mers la citire. Încearcă din nou.")}
  }
}
/* dacă se vede codul de bare și există internet, numele exact vine din Open Food Facts */
async function numeDinCod(poze,eu){
  const p=produs;
  try{
    for(const c of poze){
      const cod=await codDinPanza(c);if(!cod) continue;
      const g=await cautaProdus(cod);if(eu!==sesiune||produs!==p||!g||!g.nume) return;
      if(p.numeGasit&&norm(p.numeGasit)!==norm(g.nume)) p.fel=p.numeGasit;
      p.nume=p.numeGasit=g.nume;p.nota=20;pastreaza();
      const s=stiva[stiva.length-1];if(s.nume==="rezultate"&&$("ecran").querySelector(".nume")) $("ecran").querySelector(".nume").textContent=p.nume;
      return;
    }
  }catch(e){console.warn(e)}
}

arata();
// modelele se încarcă din timp, ca prima poză să fie citită mai repede
setTimeout(()=>porneste().catch(()=>{}),300);
if("serviceWorker" in navigator){
  const avea=navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if((avea||!self.crossOriginIsolated)&&stiva.length===1&&$("cam").hidden) location.reload()});
  navigator.serviceWorker.register("../sw.js").catch(()=>{});
}
