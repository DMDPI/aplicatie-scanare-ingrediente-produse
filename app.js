const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const LABEL={sigur:"Sigur de consumat",atentie:"Cu moderație",periculos:"Mai bine evită",nestiut:"Nu pot decide"};
const TAG={sigur:"Sigur",atentie:"Atenție",periculos:"Risc",nestiut:"?"};
const R=["sigur","atentie","periculos"];
let items=load("istoric",[]),familie=citesteFamilia(),profil=profilScor(familie);

$("familie").append(editorFamilie(f=>{familie=f;profil=profilScor(f);if(vizibil&&!$("result").hidden) show(vizibil)}));

let lot=[],poza=null,zona={x:0,y:0,w:1,h:1},curent=null,adauga=false;
const CHEI=["kj","gras","sat","gluc","zah","fibre","prot","sare"];
function punValori(v){
  CHEI.forEach(k=>$("v_"+k).value=v[k]==null?"":String(v[k]).replace(".",","));
  $("v_bautura").checked=!!v.bautura;
}
function iauValori(){
  const v={bautura:$("v_bautura").checked};
  CHEI.forEach(k=>{const s=$("v_"+k).value.trim().replace(",",".");if(s!==""&&!isNaN(s))v[k]=+s});return v;
}
function deseneaza(){
  const c=$("preview"),g=c.getContext("2d");
  c.width=poza.width;c.height=poza.height;g.drawImage(poza,0,0);
  const {x,y,w,h}=zona,W=c.width,H=c.height;
  if(w<1||h<1){
    g.fillStyle="rgba(0,0,0,.55)";g.beginPath();g.rect(0,0,W,H);g.rect(x*W,y*H,w*W,h*H);g.fill("evenodd");
    g.strokeStyle="#4fc99c";g.lineWidth=Math.max(3,W/180);g.strokeRect(x*W,y*H,w*W,h*H);
  }
}
async function alege(input){
  const fisiere=[...input.files].slice(0,3);input.value="";if(!fisiere.length)return;
  $("status").textContent="Deschid "+(fisiere.length>1?"pozele":"poza")+"…";
  try{
    lot=[];
    for(const f of fisiere) lot.push(await incarca(f));
  }catch(e){$("status").textContent="Nu pot deschide poza. Alege alta.";return}
  poza=lot[0];
  pregatit();
}
function pregatit(){
  const pastrat=adauga?$("text").value:"";
  if(!adauga){punValori({});curent=null;cant=null;if($("nume").value===numeAuto)$("nume").value="";numeAuto="";numeNota=0}
  zona={x:0,y:0,w:1,h:1};deseneaza();$("crop").hidden=false;$("text").value=pastrat;$("result").hidden=true;
  $("crop").scrollIntoView({behavior:"smooth"});
  $("read").onclick(); // citește și analizează singură
}
function altaPoza(){
  adauga=true;
  porneste_camera(1);
}
$("cam").onchange=e=>alege(e.target);

/* camera în aplicație: nu deschide altă aplicație, deci telefonul nu rămâne fără memorie */
let flux=null;
function inchideCamera(){modCod=false;if(flux)flux.getTracks().forEach(t=>t.stop());flux=null;$("video").srcObject=null;$("camera").hidden=true}
let cerute=1,cadre=[],modCod=false;
async function porneste_camera(n){
  cerute=n;cadre=[];
  $("shot").hidden=!n;$("sfat").textContent=n?"Ține telefonul drept, cât mai aproape de listă, fără reflexii.":"Ține codul de bare în mijlocul imaginii. Se citește singur.";
  $("indiciu").textContent=n>1?"Poza 1 din 2: lista de ingrediente":"";
  try{
    flux=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:2560},height:{ideal:1440}}});
    $("video").srcObject=flux;$("camera").hidden=false;await $("video").play();
  }catch(e){inchideCamera();$("status").textContent="Nu am acces la cameră. Permite accesul sau alege pozele din galerie.";$("native").hidden=false}
}
$("open").onclick=()=>{adauga=false;porneste_camera(1)};
$("cod").onclick=async()=>{
  adauga=false;
  try{await pregatesteCititor()}catch(e){$("status").textContent="Nu pot porni cititorul de coduri. Scrie numărul de sub cod.";return}
  await porneste_camera(0);
  if(!flux) return;
  modCod=true;
  const v=$("video"),c=document.createElement("canvas");let ultim="";
  while(modCod&&!$("camera").hidden){
    if(v.videoWidth){
      c.width=Math.min(1280,v.videoWidth);c.height=Math.round(v.videoHeight*c.width/v.videoWidth);
      c.getContext("2d",{willReadFrequently:true}).drawImage(v,0,0,c.width,c.height);
      let cod=null;try{cod=await codDinPanza(c)}catch(e){}
      // același număr de două ori la rând, ca să fie sigur citit corect
      if(cod&&cod===ultim&&modCod){inchideCamera();if(navigator.vibrate)navigator.vibrate(80);$("numar").value=cod;cauta(cod);return}
      if(cod) ultim=cod;
    }
    await new Promise(r=>setTimeout(r,150));
  }
};
async function cauta(cod){
  cod=String(cod).replace(/\D/g,"");
  if(!codValid(cod)){$("status").textContent="Numărul codului de bare nu e corect. Verifică cifrele.";return}
  $("status").textContent="Caut produsul "+cod+"…";
  let p;
  try{p=await cautaProdus(cod)}
  catch(e){console.error(e);$("status").textContent="Nu pot ajunge la baza de date. Verifică internetul sau fotografiază eticheta.";return}
  if(!p){$("status").textContent="Produsul nu e în nicio bază de date. Fotografiază eticheta.";return}
  poza=null;lot=[];curent=null;$("crop").hidden=true;
  $("text").value=p.text;$("nume").value=p.nume;const tip=p.tip||"aliment";
  $("tip").value=tip;punValori(tip==="aliment"?p.valori:{});
  const r=rezultatCod(p,profil,tip,iauValori());
  cant=p.cant;
  const it={at:Date.now(),nume:p.nume||"Produs "+cod,r,cod,v:iauValori(),cant};
  curent=it;show(it);items=[it,...items].slice(0,100);store("istoric",items);drawHistory();
  $("status").textContent="Date din "+(tip==="cosmetic"?"Open Beauty Facts":"Open Food Facts")+", completate de voluntari: compară cu ambalajul.";
  $("result").scrollIntoView({behavior:"smooth"});
}
$("cauta").onclick=()=>cauta($("numar").value);
$("open2").onclick=()=>{adauga=false;porneste_camera(2)};
$("close").onclick=inchideCamera;
$("shot").onclick=async()=>{
  if(!$("video").videoWidth||$("shot").disabled)return;
  $("shot").disabled=true;
  cadre.push(await fotografie(flux,$("video")));
  $("shot").disabled=false;
  if($("camera").hidden) return;
  if(cadre.length<cerute){$("indiciu").textContent="Prima poză e gata. Acum poza 2: tabelul nutrițional";return}
  lot=cadre;poza=lot[0];inchideCamera();pregatit();
};
document.addEventListener("visibilitychange",()=>{if(document.hidden)inchideCamera()});
$("gal").onchange=e=>alege(e.target);
$("gal").onclick=$("cam").onclick=e=>{if(e.isTrusted) adauga=false};

let start=null;
const punct=e=>{const r=$("preview").getBoundingClientRect(),f=v=>Math.max(0,Math.min(1,v));return [f((e.clientX-r.left)/r.width),f((e.clientY-r.top)/r.height)]};
$("preview").onpointerdown=e=>{start=punct(e);$("preview").setPointerCapture(e.pointerId)};
$("preview").onpointermove=e=>{
  if(!start)return;const [x,y]=punct(e);
  zona={x:Math.min(x,start[0]),y:Math.min(y,start[1]),w:Math.abs(x-start[0]),h:Math.abs(y-start[1])};deseneaza();
};
$("preview").onpointerup=$("preview").onpointercancel=()=>{
  start=null;if(zona.w<.05||zona.h<.02){zona={x:0,y:0,w:1,h:1};deseneaza()}
};
$("rotate").onclick=()=>{poza=rotit(poza,1);zona={x:0,y:0,w:1,h:1};deseneaza()};
let anulat=false,ceas=null,sesiune=0;
function lock(v){["open","open2","cod","cauta","cam","gal","go","read","rotate"].forEach(i=>$(i).disabled=v);$("stop").hidden=!v}
$("stop").onclick=()=>{anulat=true;sesiune++;clearInterval(ceas);lock(false);$("status").textContent="Oprit."};
$("read").onclick=async()=>{
  anulat=false;lock(true);const eu=++sesiune;
  let etapa="Pregătesc citirea";const t0=Date.now(),
  scrie=()=>$("status").textContent=etapa+"… "+Math.round((Date.now()-t0)/1000)+" s";
  scrie();ceas=setInterval(scrie,1000);
  try{
    // dacă ai tras un dreptunghi, se citește doar acea parte; altfel toate pozele alese
    const taiata=zona.w<1||zona.h<1;
    let poze=lot.length&&!taiata?lot:[poza];
    if(taiata){
      const c=document.createElement("canvas");
      c.width=Math.max(32,Math.round(poza.width*zona.w));c.height=Math.max(32,Math.round(poza.height*zona.h));
      c.getContext("2d").drawImage(poza,Math.round(poza.width*zona.x),Math.round(poza.height*zona.y),c.width,c.height,0,0,c.width,c.height);
      poze=[c];
    }
    const {text,v,den,col,cant:g}=await citesteProdus(poze,{adauga,cant,text:$("text").value,v:iauValori(),den:numeAuto?{nume:numeAuto,nota:numeNota}:null,tip:$("tip").value},
      e=>{if(eu!==sesiune) throw new Error("oprit");etapa=e;scrie()},
      n=>{if(eu===sesiune&&!taiata){poza=rotit(poza,n);if(lot.length) lot[0]=poza;deseneaza()}});
    if(eu!==sesiune) return;
    adauga=false;cant=g;
    $("text").value=text;
    punValori(v);
    if(den) puneNume(den.nume,den.nota);
    if(text){
      lock(false);$("go").onclick();
      $("status").textContent="Gata în "+Math.round((Date.now()-t0)/1000)+" s."+(col?"":" N-am găsit cuvântul „Ingrediente”, deci verifică textul citit.");
    }else if(["kj","gras","sat","gluc","zah","prot","sare"].some(k=>v[k]!=null)){
      const r=analizeaza("-",profil,"aliment",iauValori());
      r.ing=[];r.necunoscute=[];r.nota=null;r.verdict="nestiut";r.explicatie="În poză se vede tabelul, dar nu și ingredientele. Apasă „Mai fă o poză la același produs” și fotografiază lista.";
      curent={at:Date.now(),nume:$("nume").value.trim()||"Produs "+(items.length+1),r,v:iauValori(),cant};
      show(curent);items=[curent,...items].slice(0,100);store("istoric",items);drawHistory();
      $("status").textContent="Gata în "+Math.round((Date.now()-t0)/1000)+" s. Am citit doar tabelul nutrițional.";
    }else $("status").textContent="N-am putut citi. Apropie telefonul până eticheta umple ecranul și fă altă poză.";
  }catch(e){
    if(eu===sesiune){console.error(e);$("status").textContent="Nu am putut citi poza. Închide aplicația și încearcă din nou."}
  }
  if(eu===sesiune){clearInterval(ceas);lock(false);numeDinCod(eu)}
};
/* numele găsit singur; ce scrie omul în câmp rămâne neatins */
let numeAuto="",numeNota=0;
function puneNume(n,nota){
  const c=$("nume");if(c.value.trim()&&c.value!==numeAuto) return false;
  c.value=numeAuto=n;numeNota=nota;return true;
}
/* dacă se vede codul de bare în poză, marca și numele exact vin din Open Food Facts, după afișarea rezultatului */
async function numeDinCod(eu){
  const it=curent;if(!it) return;
  try{
    for(const c of lot.length?lot:[poza]){
      const cod=await codDinPanza(c);if(!cod) continue;
      const p=await cautaProdus(cod);if(eu!==sesiune||curent!==it) return;
      if(!p||!p.nume) return;
      const vechi=numeAuto;
      if(!puneNume(p.nume,20)) return;
      it.nume=p.nume;it.ghicit=false;if(vechi&&norm(vechi)!==norm(p.nume)) it.fel=vechi;
      show(it);store("istoric",items);drawHistory();return;
    }
  }catch(e){console.warn(e)} // fără internet rămâne numele citit de pe ambalaj
}
$("clear").onclick=()=>{$("text").value=$("nume").value=$("status").textContent="";$("tip").value="";$("result").hidden=$("crop").hidden=true;$("comp").hidden=true;poza=null;curent=null;cant=null;primul=null;punValori({})};

function cardNS(n){
  const d=el("div","ns");d.append(el("p","ns-titlu","Nutri-Score"));
  if(n.suspect){d.append(el("p","mute","Nu îl calculez: cifrele citite din tabel se contrazic. Deschide „Valorile citite din tabel”, compară cu ambalajul, corectează și apasă Analizează."));return d}
  if(!n.litera){d.append(el("p","mute","Nu îl pot calcula: în poză nu se văd "+n.lipsa.join(", ")+" din tabelul nutrițional. Fă o poză în care se vede tot tabelul."));return d}
  const sc=el("div","ns-scara");for(const l of "ABCDE") sc.append(el("span","ns-"+l+(l===n.litera?" ales":""),l));
  sc.setAttribute("aria-label","Nutri-Score "+n.litera);d.append(sc);
  const note=[n.off?"din baza de date Open Food Facts":"calculat din tabel cu formula din 2023"];
  if(n.puncte!=null) note.push(n.puncte+" puncte (mai puține e mai bine)");
  if(n.grasimeNuci) note.push("categoria grăsimi, nuci și semințe");
  if(n.bautura) note.push("categoria băuturi");
  if(n.branza) note.push("categoria brânzeturi");
  if(n.carneRosie) note.push("categoria carne roșie");
  if(n.fructe) note.push("fructe și legume: "+n.fructe+"%");
  if(n.faraFibre) note.push("fibrele nu sunt în tabel, deci s-au luat 0");
  d.append(el("p","mute",note.join(" · ")+"."));return d;
}
let cant=null,vizibil=null,primul=null;   // cantitatea din pachet, produsul de pe ecran, produsul pus deoparte pentru comparare
function aratComparat(a,b){
  const c=$("comp"),s=el("section","card");primul=null;c.hidden=false;
  s.append(el("h2",null,"Comparație"),tabelComparat(a,b,familie));
  const i=el("button",null,"Închide comparația");i.type="button";i.onclick=()=>c.hidden=true;s.append(i);
  c.replaceChildren(s);c.scrollIntoView({behavior:"smooth"});
}
function alegeAlDoilea(it){
  const c=$("comp"),s=el("section","card"),l=items.filter(x=>x!==it&&x.at!==it.at);c.hidden=false;
  s.append(el("h2",null,"Compar „"+it.nume+"” cu:"));
  const scan=el("button","primary","Fotografiază alt produs");scan.type="button";
  scan.onclick=()=>{primul=it;c.hidden=true;adauga=false;porneste_camera(1)};s.append(scan);
  if(l.length) s.append(el("p","mute","sau alege unul deja scanat:"));
  for(const x of l.slice(0,30)){const b=el("button",null,x.nume+(x.r.nota!=null?" · "+x.r.nota+"/100":""));b.type="button";b.onclick=()=>aratComparat(it,x);s.append(b)}
  const i=el("button",null,"Renunță");i.type="button";i.onclick=()=>c.hidden=true;s.append(i);
  c.replaceChildren(s);c.scrollIntoView({behavior:"smooth"});
}
function show(it){
  vizibil=it;
  const r=it.r,box=$("result");box.hidden=false;box.replaceChildren();
  const head=el("section","card verdict "+r.verdict);
  const tip=r.tip||"aliment";
  head.append(el("h2",null,it.nume),...(it.fel?[el("p",null,it.fel)]:[]),el("p","mute",{aliment:"Aliment",cosmetic:"Cosmetic",detergent:"Detergent"}[tip]),el("p","big",r.verdict==="sigur"&&tip!=="aliment"?"Sigur de folosit":LABEL[r.verdict]));
  if(it.ghicit&&poza&&it===curent) head.append(el("p","mute","Nu am găsit numele în poză. Fotografiază și fața ambalajului sau scrie numele mai jos și apasă Analizează."));
  if(r.nota!=null){const sc=el("p","scor");sc.append("Scor ",el("strong",null,String(r.nota))," din 100"+(r.orientativ?" (orientativ)":""));head.append(sc)}
  if(r.ns) head.append(cardNS(r.ns));
  if((tip==="aliment"||it.ghicit)&&(poza||it.cod)&&it===curent){
    const b=el("button",null,"📷 Mai fă o poză la același produs");b.type="button";b.onclick=altaPoza;
    if(r.necunoscute.length||!r.ing.length||(r.ns&&!r.ns.litera)) head.append(el("p","mute","La ambalaje rotunde sau cu tabelul pe altă față, mai fă o poză: le pun cap la cap."),b);
    else head.append(b);
  }
  head.append(el("p",null,r.explicatie||"Nu am recunoscut niciun ingredient. Verifică textul."));
  const p1=primul&&primul.at!==it.at?primul:null,cb=el("button",p1?"primary":null,p1?"⚖ Compară cu „"+p1.nume+"”":"⚖ Compară cu alt produs");cb.type="button";
  cb.onclick=()=>p1?aratComparat(p1,it):alegeAlDoilea(it);head.append(cb);box.append(head);
  if(tip==="detergent") box.append(el("p","card","La orice detergent: ține-l departe de copii, nu-l înghiți și nu amesteca produse între ele."));
  const note=(t,x,cls)=>{const s=el("section","card "+cls);s.append(el("h3",null,t),el("p",null,x));box.append(s)};
  const av=pentruFamilie(r,familie);
  if(av.length){const s=el("section","card verdict "+(av.some(x=>x.interzis)?"periculos":"atentie"));s.append(el("h3",null,familie.length>1?"Pentru familie":"Pentru tine"),...av.map(x=>el("p",null,x.text)));box.append(s)}
  const por=cardPortie(it);if(por){const s=el("section","card");s.append(el("h3",null,"Cât iei dintr-o porție"),por);box.append(s)}
  if(r.alergeni.length) note("Alergeni",r.alergeni.join(", "),"");
  if(r.urme.length) note("Poate conține urme de",r.urme.join(", "),"");
  if(r.tabel&&r.tabel.length) note("Valori nutriționale",r.tabel.map(x=>x.nume+": "+String(x.g).replace(".",",")+" g ("+["puțin","mediu","mult"][x.nivel]+")").join(" · "),"");
  box.append(el("h2",null,"Ingrediente recunoscute ("+r.ing.reduce((s,i)=>s+i.afisat.split(", ").length,0)+")"));
  for(const i of r.ing){
    const d=el("details","ing "+R[i.risc]),s=el("summary"),dl=el("dl");
    s.append(el("span",null,i.afisat),el("span","tag",TAG[R[i.risc]]));
    for(const [t,x] of [["Ce este",i.rol],["Efecte posibile",i.efecte],["Boli asociate",i.boli],["Dovezi",i.dovezi]]) if(x) dl.append(el("dt",null,t),el("dd",null,x));
    d.open=i.risc===2;d.append(s,dl);box.append(d);
  }
  if(r.necunoscute.length) note("Nerecunoscute",r.necunoscute.join(", "),"");
}
function drawHistory(){
  $("histnote").hidden=items.length>0;
  $("history").replaceChildren(...items.map(it=>{
    const row=el("div","hist"),open=el("button","open"),del=el("button",null,"Șterge"),name=el("span",null,it.nume);
    name.append(el("br"),el("small","mute",new Date(it.at).toLocaleDateString("ro-RO")));
    open.append(name,el("span","tag "+it.r.verdict,(it.r.ns&&it.r.ns.litera?it.r.ns.litera+" · ":"")+(it.r.nota!=null?it.r.nota+"/100 · ":"")+TAG[it.r.verdict]));
    open.onclick=()=>{show(it);$("result").scrollIntoView()};
    del.onclick=()=>{
      if(del.textContent==="Șterge"){del.textContent="Sigur?";setTimeout(()=>del.textContent="Șterge",3000);return}
      items=items.filter(x=>x!==it);store("istoric",items);drawHistory();
    };
    row.append(open,del);return row}));
}
$("go").onclick=()=>{
  const t=$("text").value.trim();if(!t){$("status").textContent="Fotografiază eticheta sau scrie ingredientele.";return}
  const it={at:Date.now(),r:analizeaza(t,profil,$("tip").value,iauValori()),v:iauValori(),cant};
  it.nume=$("nume").value.trim()||numeDinIngrediente(it.r,t)||(curent?curent.nume:({cosmetic:"Cosmetic ",detergent:"Detergent "}[it.r.tip]||"Produs ")+(items.length+1));
  it.ghicit=!$("nume").value.trim();
  // "Zahăr" de pe ambalaj, dar "Zahăr pudră" în listă: rămâne numele mai exact
  const din=numeDinIngrediente(it.r,t);
  if(din&&numeAuto&&it.nume===numeAuto&&norm(din).startsWith(norm(numeAuto)+" ")){puneNume(din,numeNota);it.nume=din}
  if(curent){if(curent.fel&&it.nume===curent.nume) it.fel=curent.fel;items=items.filter(x=>x!==curent)}
  curent=it;
  show(it);items=[it,...items].slice(0,100);store("istoric",items);drawHistory();$("status").textContent="";
  $("result").scrollIntoView({behavior:"smooth"});
};
drawHistory();

// modelele se încarcă din timp, ca prima poză să fie citită mai repede
setTimeout(()=>porneste().catch(()=>{}),300);

if("serviceWorker" in navigator){
  // când sosește o versiune nouă, se încarcă singură (dacă nu ai o poză deschisă)
  const avea=navigator.serviceWorker.controller;
  // și la prima instalare: abia după reîncărcare citirea poate folosi mai multe nuclee
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if((avea||!self.crossOriginIsolated)&&!poza&&!$("text").value)location.reload()});
  navigator.serviceWorker.register("sw.js").then(()=>navigator.serviceWorker.ready)
    .then(()=>$("net").textContent="Gata de folosit și fără internet.")
    .catch(()=>$("net").textContent="Nu am putut salva aplicația pentru folosire fără internet.");
}else $("net").textContent="Acest browser nu permite folosirea fără internet.";
