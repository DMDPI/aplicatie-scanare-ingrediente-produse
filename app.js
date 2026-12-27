const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const LABEL={sigur:"Sigur de consumat",atentie:"Cu moderație",periculos:"Mai bine evită",nestiut:"Nu pot decide"};
const TAG={sigur:"Sigur",atentie:"Atenție",periculos:"Risc",nestiut:"?"};
const R=["sigur","atentie","periculos"];
let items=load("istoric",[]),profil=load("profil",[]),worker=null;

for(const [k,v] of [...Object.entries(CONDITII).map(([k,v])=>[k,v[0]]),...Object.entries(ALERGENI).map(([k,v])=>[k,"Alergie: "+v])]){
  const l=el("label"),c=el("input");c.type="checkbox";c.checked=profil.includes(k);
  c.onchange=()=>{profil=c.checked?[...profil,k]:profil.filter(x=>x!==k);store("profil",profil)};
  l.append(c,el("span",null,v));$("checks").append(l);
}

/* poza mărită/micșorată la o lățime bună pentru citire, în tonuri de gri */
async function pregateste(file){
  const bmp=await createImageBitmap(file,{imageOrientation:"from-image"});
  const k=Math.min(2200/Math.max(bmp.width,bmp.height),2);
  const c=document.createElement("canvas");c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
  const g=c.getContext("2d");g.filter="grayscale(1) contrast(1.3)";g.drawImage(bmp,0,0,c.width,c.height);return c;
}
async function citeste(input){
  const file=input.files[0];input.value="";if(!file)return;
  $("cam").disabled=$("gal").disabled=$("go").disabled=true;
  $("status").textContent="Pregătesc citirea…";
  try{
    if(!worker){
      const base=new URL("lib/",location.href).href;
      worker=await Tesseract.createWorker(["ron","eng"],1,{workerPath:base+"worker.min.js",corePath:base.slice(0,-1),langPath:base.slice(0,-1),
        logger:m=>{if(m.status==="recognizing text")$("status").textContent="Citesc eticheta… "+Math.round(m.progress*100)+"%"}});
    }
    const {data}=await worker.recognize(await pregateste(file));
    $("text").value=data.text.trim();$("result").hidden=true;
    $("status").textContent=data.text.trim()?(data.confidence<65?"Poza s-a citit greu. Verifică bine textul sau fă alta mai de aproape.":"Verifică textul, apoi apasă Analizează."):"N-am găsit text. Fă o poză mai de aproape.";
  }catch(e){worker=null;$("status").textContent="Nu am putut citi poza. Încearcă din nou."}
  $("cam").disabled=$("gal").disabled=$("go").disabled=false;
}
$("cam").onchange=e=>citeste(e.target);
$("gal").onchange=e=>citeste(e.target);
$("clear").onclick=()=>{$("text").value=$("nume").value=$("status").textContent="";$("tip").value="";$("result").hidden=true};

function show(it){
  const r=it.r,box=$("result");box.hidden=false;box.replaceChildren();
  const head=el("section","card verdict "+r.verdict);
  const tip=r.tip||"aliment";
  head.append(el("h2",null,it.nume),el("p","mute",{aliment:"Aliment",cosmetic:"Cosmetic",detergent:"Detergent"}[tip]),el("p","big",r.verdict==="sigur"&&tip!=="aliment"?"Sigur de folosit":LABEL[r.verdict]));
  if(r.nota!=null) head.append(el("p",null,"Nota: "+r.nota+" din 100"));
  head.append(el("p",null,r.explicatie||"Nu am recunoscut niciun ingredient. Verifică textul."));box.append(head);
  if(tip==="detergent") box.append(el("p","card","La orice detergent: ține-l departe de copii, nu-l înghiți și nu amesteca produse între ele."));
  const note=(t,x,cls)=>{const s=el("section","card "+cls);s.append(el("h3",null,t),el("p",null,x));box.append(s)};
  if(r.pentruTine.length) note("Pentru tine",r.pentruTine.join(" "),"verdict periculos");
  if(r.alergeni.length) note("Alergeni",r.alergeni.join(", "),"");
  if(r.urme.length) note("Poate conține urme de",r.urme.join(", "),"");
  box.append(el("h2",null,"Ingrediente recunoscute ("+r.ing.length+")"));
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
    open.append(name,el("span","tag "+it.r.verdict,TAG[it.r.verdict]));
    open.onclick=()=>{show(it);$("result").scrollIntoView()};
    del.onclick=()=>{
      if(del.textContent==="Șterge"){del.textContent="Sigur?";setTimeout(()=>del.textContent="Șterge",3000);return}
      items=items.filter(x=>x!==it);store("istoric",items);drawHistory();
    };
    row.append(open,del);return row}));
}
$("go").onclick=()=>{
  const t=$("text").value.trim();if(!t){$("status").textContent="Fotografiază eticheta sau scrie ingredientele.";return}
  const it={at:Date.now(),nume:$("nume").value.trim()||"Produs "+(items.length+1),r:analizeaza(t,profil,$("tip").value)};
  show(it);items=[it,...items].slice(0,100);store("istoric",items);drawHistory();$("status").textContent="";
  $("result").scrollIntoView({behavior:"smooth"});
};
drawHistory();

if("serviceWorker" in navigator){
  navigator.serviceWorker.register("sw.js").then(()=>navigator.serviceWorker.ready)
    .then(()=>$("net").textContent="Gata de folosit și fără internet.")
    .catch(()=>$("net").textContent="Nu am putut salva aplicația pentru folosire fără internet.");
}else $("net").textContent="Acest browser nu permite folosirea fără internet.";
