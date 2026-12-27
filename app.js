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

let poza=null,zona={x:0,y:0,w:1,h:1};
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
  const file=input.files[0];input.value="";if(!file)return;
  try{
    const bmp=await createImageBitmap(file,{imageOrientation:"from-image"});
    const k=Math.min(1,3000/Math.max(bmp.width,bmp.height));
    poza=document.createElement("canvas");poza.width=Math.round(bmp.width*k);poza.height=Math.round(bmp.height*k);
    poza.getContext("2d").drawImage(bmp,0,0,poza.width,poza.height);
  }catch(e){$("status").textContent="Nu pot deschide poza. Alege alta.";return}
  pregatit();
}
function pregatit(){
  zona={x:0,y:0,w:1,h:1};deseneaza();$("crop").hidden=false;$("text").value="";$("result").hidden=true;
  $("status").textContent="Apasă Citește. Dacă nu găsește lista, trage cu degetul un dreptunghi peste ea.";
  $("crop").scrollIntoView({behavior:"smooth"});
}
$("cam").onchange=e=>alege(e.target);

/* camera în aplicație: nu deschide altă aplicație, deci telefonul nu rămâne fără memorie */
let flux=null;
function inchideCamera(){if(flux)flux.getTracks().forEach(t=>t.stop());flux=null;$("video").srcObject=null;$("camera").hidden=true}
$("open").onclick=async()=>{
  if(worker){worker.terminate();worker=null} // eliberează memoria
  try{
    flux=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:2560},height:{ideal:1440}}});
    $("video").srcObject=flux;$("camera").hidden=false;await $("video").play();
  }catch(e){inchideCamera();$("status").textContent="Nu am acces la cameră. Permite accesul sau alege o poză din galerie.";$("native").hidden=false}
};
$("close").onclick=inchideCamera;
$("shot").onclick=()=>{
  const v=$("video");if(!v.videoWidth)return;
  poza=document.createElement("canvas");poza.width=v.videoWidth;poza.height=v.videoHeight;
  poza.getContext("2d").drawImage(v,0,0);inchideCamera();pregatit();
};
document.addEventListener("visibilitychange",()=>{if(document.hidden)inchideCamera()});
$("gal").onchange=e=>alege(e.target);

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
function rotit(sursa,sferturi){
  const c=document.createElement("canvas"),lat=sferturi%2;
  c.width=lat?sursa.height:sursa.width;c.height=lat?sursa.width:sursa.height;
  const g=c.getContext("2d");g.translate(c.width/2,c.height/2);g.rotate(sferturi*Math.PI/2);g.drawImage(sursa,-sursa.width/2,-sursa.height/2);return c;
}
function zonaRotita(z,sferturi){for(let i=0;i<sferturi;i++)z={x:1-z.y-z.h,y:z.x,w:z.h,h:z.w};return z}
$("rotate").onclick=()=>{poza=rotit(poza,1);zona={x:0,y:0,w:1,h:1};deseneaza()};
/* întoarce singur poza: încearcă pozițiile până găsește text care se leagă */
async function orienteaza(pe){
  let best=null;
  for(const [n,sferturi] of [0,3,1,2].entries()){
    const img=rotit(poza,sferturi),z=zonaRotita(zona,sferturi);
    pe(n+1);
    const c=variante(img,z)[0](),{data}=await worker.recognize(c);
    const cuvinte=data.words.filter(w=>w.confidence>70&&/^\p{L}{4,}/u.test(w.text)).length;
    const gasit=/ngredient/i.test(data.text);
    const punctaj=cuvinte+(gasit?1000:0);
    if(!best||punctaj>best.punctaj) best={img,z,c,data,punctaj,sferturi};
    if(gasit||cuvinte>=12) break;
  }
  return best;
}
$("read").onclick=async()=>{
  const lock=v=>["open","cam","gal","go","read","rotate"].forEach(i=>$(i).disabled=v);
  lock(true);$("status").textContent="Pregătesc citirea…";
  let pas=1;
  try{
    if(!worker){
      const base=new URL("lib/",location.href).href;
      worker=await Tesseract.createWorker(["ron","eng"],1,{workerPath:base+"worker.min.js",corePath:base.slice(0,-1),langPath:base.slice(0,-1),
        logger:m=>{if(m.status==="recognizing text")$("status").textContent="Citesc… încercarea "+pas+", "+Math.round(m.progress*100)+"%"}});
    }
    const o=await orienteaza(n=>{pas=n});
    const alesDeTine=zona.w<1||zona.h<1;
    poza=o.img;zona=o.z;
    let best=null,z=zona;
    const lista=gasesteLista(o.data.lines,o.c.width,o.c.height);
    if(!alesDeTine&&lista){z=zona=lista} // lista găsită automat
    else{const t=curata(o.data.text);best={t,p:scor(t,o.data.confidence),c:o.data.confidence}}
    deseneaza();pas++;
    for(const fa of variante(poza,z)){
      const {data}=await worker.recognize(fa());
      const t=curata(data.text),p=scor(t,data.confidence);
      if(!best||p>best.p) best={t,p,c:data.confidence};
      const a=analizeaza(t,[]);if(data.confidence>75&&a.ing.length>=6&&a.necunoscute.length<=2) break; // destul de bine, nu mai pierdem timp
      pas++;
    }
    const slab=best.c<60&&analizeaza(best.t,[]).ing.length<2;
    $("text").value=slab?"":best.t;
    $("status").textContent=slab?"N-am putut citi. Apropie telefonul până lista umple ecranul, alege doar zona ei și rotește poza dacă textul e culcat.":"Verifică textul, apoi apasă Analizează.";
    if(!slab)$("text").scrollIntoView({behavior:"smooth",block:"center"});
  }catch(e){worker=null;$("status").textContent="Nu am putut citi poza. Încearcă din nou."}
  lock(false);
};
$("clear").onclick=()=>{$("text").value=$("nume").value=$("status").textContent="";$("tip").value="";$("result").hidden=$("crop").hidden=true;poza=null};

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
