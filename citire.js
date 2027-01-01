/* Citirea unui produs din poze, comună celor două variante ale aplicației. */
async function incarca(file){
  const bmp=await createImageBitmap(file,{imageOrientation:"from-image"});
  const k=Math.min(1,2600/Math.max(bmp.width,bmp.height)),c=document.createElement("canvas");
  c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
  c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);bmp.close();
  return c;
}
/* fotografia întreagă a senzorului e mai clară decât un cadru video; dacă telefonul nu o dă, luăm cadrul */
async function fotografie(flux,v){
  try{
    const foto=new ImageCapture(flux.getVideoTracks()[0]).takePhoto();
    const c=await incarca(await Promise.race([foto,new Promise((_,x)=>setTimeout(x,3000))]));
    if(Math.max(c.width,c.height)>=Math.max(v.videoWidth,v.videoHeight)) return c;
  }catch(e){}
  const c=document.createElement("canvas");c.width=v.videoWidth;c.height=v.videoHeight;c.getContext("2d").drawImage(v,0,0);
  return c;
}
/* a doua poză a aceluiași produs: se păstrează lista mai completă și se adună cifrele din tabel */
function imbina(vechi,nou,tip){
  const scor=t=>{if(!t)return -1e9;const r=analizeaza(t,[],tip);return r.ing.length*2-r.necunoscute.length};
  return scor(nou)>scor(vechi)?nou:vechi;
}
/* stare: ce se știe deja despre produs, când se adaugă o poză; etapa(text) anunță progresul; intoarce(n) spune că prima poză era rotită */
async function citesteProdus(poze,stare,etapa,intoarce){
  let cant=stare.cant||null;
  let text=stare.adauga?stare.text:"",v=stare.adauga?stare.v:{},col=false,den=stare.adauga?stare.den:null;
  for(let i=0;i<poze.length;i++){
    const rez=await citestePoza(poze[i],e=>etapa((poze.length>1?"Poza "+(i+1)+" din "+poze.length+": ":"")+e));
    if(rez.intoarsa&&!i) intoarce(rez.intoarsa);
    const R=randuri(rez.texte),tot=R.map(r=>r.map(p=>p.text).join(" ")).join("\n");
    const g=cantitati(tot);if(g) cant={tot:cant&&cant.tot||g.tot,portie:cant&&cant.portie||g.portie,ml:cant?cant.ml:g.ml};
    let l=lista(R);
    if(!l) l=compozitie(tot)||unic(R)||straina(R);
    const nou=valoriPoza(rez.texte,tot),cifre=["kj","gras","sat","gluc","zah","prot","sare"].filter(k=>nou[k]!=null).length;
    const d=(!l&&cifre<3&&(poze.length>1||stare.adauga)?numeDinFata(R):null)||numeDinPoza(R);
    if(d&&(!den||d.nota>den.nota)) den=d;
    // între două poze, contează întâi cea în care tabelul se vede mai bine
    const cate=o=>["kj","gras","sat","gluc","zah","prot","sare"].filter(k=>o[k]!=null).length-(suspecte(o)?4:0);
    v={...(cate(nou)>cate(v)?{...v,...nou}:{...nou,...v}),bautura:!!(v.bautura||nou.bautura)};
    // fără cuvântul "Ingrediente", o poză nu are voie să strice lista găsită în alta
    if(l){text=col?imbina(text,curata(l),stare.tip):stare.adauga?imbina(text,curata(l),stare.tip):curata(l);col=true}
    // poza doar cu tabelul: restul textului nu sunt ingrediente
    else if(!text&&i===poze.length-1&&["kj","gras","sat","gluc","zah","prot","sare"].filter(k=>v[k]!=null).length<4) text=curata(tot);
  }
  return {text,v,den,col,cant};
}
/* rezultatul pentru un produs găsit după codul de bare */
function rezultatCod(p,profil,tip,valori){
  const r=analizeaza(p.text||"-",profil,tip,valori);
  if(!p.text){r.ing=[];r.necunoscute=[];r.nota=null;r.verdict="nestiut";r.explicatie=(p.altaLimba?"În baza de date ingredientele nu sunt în română.":"Baza de date nu are lista de ingrediente.")+" Fotografiază lista de pe ambalaj și o adaug la acest produs."}
  if(p.litera){r.ns={litera:p.litera,off:true};r.nota=plafonat(r.nota,r.ns);if(r.nota<80&&r.verdict==="sigur") r.verdict="atentie"}
  // alergenii declarați în baza de date se adună cu cei din listă
  for(const [chei,unde] of [[p.alergeni,"alergeni"],[p.urme,"urme"]]) for(const a of chei){
    const n=ALERGENI[a];if(n&&!r.alergeni.includes(n)&&!r[unde].includes(n)) r[unde].push(n);
    if(unde==="alergeni"&&profil.includes(a)&&r.verdict!=="periculos"){r.verdict="periculos";r.pentruTine.push("NU consuma: conține "+ALERGENI[a].toLowerCase()+".");if(r.nota!=null) r.nota=0}
  }
  return r;
}
