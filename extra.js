/* Familia, cantitatea pe porție și compararea a două produse: comune celor două variante ale aplicației. */

/* ---------- familia ---------- */
/* [{n: nume, p: [alergii și boli]}]; primul om păstrează și vechea cheie "profil" */
function citesteFamilia(){
  const ia=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
  const f=ia("familie"),p=ia("profil");
  if(Array.isArray(f)&&f.length&&f.every(x=>x&&typeof x.n==="string"&&Array.isArray(x.p))) return f;
  return [{n:"Eu",p:Array.isArray(p)?p:[]}];
}
function salveazaFamilia(f){
  try{localStorage.setItem("familie",JSON.stringify(f));localStorage.setItem("profil",JSON.stringify(f[0].p))}catch(e){}
}
/* cu un singur om, scorul ține cont de alergiile lui; cu mai mulți, scorul e al produsului și avertizările sunt pe nume */
const profilScor=f=>f.length===1?f[0].p:[];
function pentruFamilie(r,f){
  const out=[];
  for(const x of f){
    const a=avertizari(r,x.p);
    for(const t of a.mesaje) out.push({nume:x.n,text:f.length>1?x.n+" – "+t:t,interzis:a.interzis});
  }
  return out;
}
const interzisLa=(r,f)=>f.filter(x=>avertizari(r,x.p).interzis).map(x=>x.n);

/* ---------- cantitatea din pachet și porția ---------- */
const NR="(\\d{1,4}(?:[.,]\\d{1,3})?)\\s*(kg|gr|g|ml|cl|dl|l)(?![a-z0-9])";
function cantitati(text){
  const t=norm(text||"").replace(/[^\S\n]+/g," "),masa=(n,u)=>{
    let x=parseFloat(n.replace(",","."));const ml=/l$/.test(u);
    x*={kg:1000,g:1,gr:1,ml:1,cl:10,dl:100,l:1000}[u];
    return x>=3&&x<=10000?{x:Math.round(x*10)/10,ml}:null};
  const cauta=l=>{for(const re of l) for(const m of t.matchAll(new RegExp(re,"g"))){
    if(/(per|la|pe|pentru) ?$/.test(t.slice(0,m.index+m[0].search(/\d/)))) continue;
    if(/^ ?\/|^ ?\d+[.,]?\d* ?(g|ml)\b/.test(t.slice(m.index+m[0].length))) continue;   // capul tabelului: "porție 100g 206g"
    const r=masa(m[1],m[2]);if(r) return r}
    return null};
  const tot=cauta(["(?:cantitate\\w*|masa|greutate\\w*|gramaj\\w*|volum\\w*|continut\\w* net\\w*|net\\w*|net (?:wt|weight))[^0-9]{0,22}"+NR,NR+" ?(?:e|℮) ?(?=[\\n.,;)]|$)"]),
    portie=cauta(["(?:o |1 )?porti[ae]\\w*[^0-9]{0,16}"+NR]);
  return tot||portie?{tot:tot&&tot.x,portie:portie&&portie.x,ml:(tot||portie).ml}:null;
}
/* consumul de referință al unui adult pe zi (Regulamentul UE 1169/2011, anexa XIII) */
const REFERINTA={kj:["Energie",8400],zah:["Zaharuri",90],gras:["Grăsimi",70],sat:["Grăsimi saturate",20],sare:["Sare",6],prot:["Proteine",50]};
const cifra=x=>String(x<10?Math.round(x*10)/10:Math.round(x)).replace(".",",");
/* ce înseamnă "g" grame (sau ml) din produs */
function pePortie(v,g){
  return Object.entries(REFERINTA).filter(([k])=>v&&v[k]!=null).map(([k,[nume,zi]])=>{
    const x=v[k]*g/100,lg=Math.round(x/4*2)/2;
    return {k,nume,text:k==="kj"?Math.round(x/4.184)+" kcal":(k==="sare"&&x<1?String(Math.round(x*100)/100).replace(".",","):cifra(x))+" g",
      plus:k==="zah"&&x>=1?"cam "+(lg<1?"jumătate de linguriță":cifra(lg)+(lg===1?" linguriță":" lingurițe")):"",procent:Math.round(x/zi*100)};
  });
}
function portiiPropuse(c,v){
  const u=c&&c.ml||!c&&v&&v.bautura?"ml":"g",l=[];
  const pune=(g,t)=>{if(g&&!l.some(x=>x.g===g)) l.push({g,t})};
  if(c&&c.portie) pune(c.portie,"o porție ("+cifra(c.portie)+" "+u+")");
  if(c&&c.tot) pune(c.tot,"tot ("+cifra(c.tot)+" "+u+")");
  for(const g of u==="ml"?[250,100]:[30,100]) pune(g,g+" "+u);
  return {u,l};
}

/* ---------- compararea ---------- */
/* x = {nume, r, v}; la produsele vechi din istoric valorile vin din rezumatul păstrat */
function valoriDin(x){
  if(x.v&&Object.keys(REFERINTA).some(k=>x.v[k]!=null)) return x.v;
  const v={},N={"Grăsimi":"gras","Grăsimi saturate":"sat","Zaharuri":"zah","Sare":"sare"};
  for(const t of x.r.tabel||[]) if(N[t.nume]) v[N[t.nume]]=t.g;
  return v;
}
/* rânduri {nume, a, b, bun}: bun = "a", "b" sau "" când sunt la fel ori nu se poate spune */
function compara(a,b,familie){
  const R=[],lit=r=>r.ns&&r.ns.litera||null,aliment=a.r.tip==="aliment"&&b.r.tip==="aliment";
  const pune=(nume,x,y,scrie,maiMare)=>{
    if(x==null&&y==null) return;
    R.push({nume,a:x==null?"?":scrie(x),b:y==null?"?":scrie(y),bun:x==null||y==null||x===y?"":(x>y)===!!maiMare?"a":"b"});
  };
  pune("Scor",a.r.nota,b.r.nota,x=>x+"/100",true);
  if(aliment){
    pune("Nutri-Score",lit(a.r),lit(b.r),x=>x);
    const v=valoriDin(a),w=valoriDin(b);
    for(const k of ["zah","gras","sat","sare"]) pune(REFERINTA[k][0]+" la 100\u00a0g",v[k],w[k],x=>String(x).replace(".",",")+" g");
    pune("Calorii la 100\u00a0g",v.kj,w.kj,x=>Math.round(x/4.184)+" kcal");
    pune("Proteine la 100\u00a0g",v.prot,w.prot,x=>String(x).replace(".",",")+" g",true);
    // și aditivii scriși pe nume, nu doar cei cu cod
    const nrE=r=>r.ing.length?r.ing.filter(i=>/E\d/.test(i.cod||"")).reduce((s,i)=>s+i.afisat.split(", ").length,0):null;
    pune("Aditivi",nrE(a.r),nrE(b.r),String);
  }
  const nr=(r,n)=>r.ing.length?r.ing.filter(i=>i.risc===n).length:null;
  pune("De evitat",nr(a.r,2),nr(b.r,2),String);pune("Cu moderație",nr(a.r,1),nr(b.r,1),String);
  const text=(nume,f)=>{const x=f(a.r),y=f(b.r);if(x||y) R.push({nume,a:x||"–",b:y||"–",bun:""})};
  text("Alergeni",r=>r.alergeni.join(", "));
  if(familie.length>1||familie[0].p.length) text("Nu e pentru",r=>interzisLa(r,familie).join(", "));
  // concluzia
  let sfat,ales="";const na=a.r.nota,nb=b.r.nota,ia=interzisLa(a.r,familie).length,ib=interzisLa(b.r,familie).length;
  if(a.r.tip!==b.r.tip) sfat="Sunt produse de feluri diferite, deci scorurile nu se compară direct.";
  else if(na==null||nb==null) sfat="La unul dintre produse nu am putut calcula scorul. Scanează-i din nou eticheta.";
  else if(Math.abs(na-nb)<5) sfat="Au scoruri apropiate. Uită-te la rândurile care contează pentru tine.";
  else{
    ales=na>nb?"a":"b";
    const c=R.filter(x=>x.bun===ales&&/la 100.g|De evitat|Aditivi/.test(x.nume)&&!/Proteine|Calorii/.test(x.nume)).map(x=>({"De evitat":"mai puține ingrediente de evitat","Aditivi":"mai puțini aditivi"})[x.nume]||(/^Gr/.test(x.nume)||/^Zah/.test(x.nume)?"mai puține ":"mai puțină ")+x.nume.replace(/ la 100.g/,"").toLowerCase()).slice(0,3);
    sfat="Mai bun: "+(ales==="a"?a:b).nume+(c.length?", cu "+c.join(", "):"")+".";
  }
  const lipsa=aliment&&(!lit(a.r)||!lit(b.r));
  if(ia||ib) sfat+=" Atenție la avertizările pentru familie.";
  if(lipsa) sfat+=" Comparația e mai sigură dacă la ambele fotografiezi și tabelul nutrițional.";
  return {R,sfat,ales};
}

/* ---------- ecranele comune ---------- */
const nod=(tag,cls,...copii)=>{const e=document.createElement(tag);if(cls) e.className=cls;e.append(...copii.filter(x=>x!=null));return e};
const apasa=(cls,text,f)=>{const b=nod("button",cls,text);b.type="button";b.onclick=f;return b};
/* cât iei dintr-o porție; null dacă nu sunt valori nutriționale de încredere */
function cardPortie(x){
  const v=valoriDin(x);
  if(x.r.tip!=="aliment"||x.r.ns&&x.r.ns.suspect||!["zah","gras","sat","sare","kj"].some(k=>v[k]!=null)) return null;
  const {u,l}=portiiPropuse(x.cant,v),c=x.cant,box=nod("div","x-portie"),lista=nod("div"),aleg=nod("div","x-aleg");
  let g=c&&c.portie||(c&&c.tot&&c.tot<=150?c.tot:l[l.length-2].g);
  const camp=nod("input");camp.inputMode="decimal";camp.autocomplete="off";camp.setAttribute("aria-label","Altă cantitate, în "+u);
  const umple=()=>{
    for(const b of aleg.querySelectorAll("button")) b.setAttribute("aria-pressed",+b.dataset.g===g);
    lista.replaceChildren(...pePortie(v,g).map(r=>nod("p","x-val"+(r.procent>=40&&/^(zah|sat|sare|gras)$/.test(r.k)?" mult":""),nod("span","",r.nume),nod("b","",r.text),nod("small","",r.plus),nod("small","",r.procent+(/^(zah|sat|sare|gras)$/.test(r.k)?"% din maximul pe zi":"% din necesarul pe zi")))));
  };
  for(const p of l){const b=apasa("",p.t,()=>{g=p.g;camp.value="";umple()});b.dataset.g=p.g;aleg.append(b)}
  camp.oninput=()=>{const n=parseFloat(camp.value.replace(",","."));if(n>0&&n<=5000){g=n;umple()}};
  aleg.append(nod("label","","alt:",camp,u));
  box.append(aleg,lista,nod("small","x-nota","Procentele sunt pentru un adult (8400 kJ, adică 2000 kcal pe zi). La copii contează mai mult."));umple();
  return box;
}
function tabelComparat(a,b,familie){
  const {R,sfat}=compara(a,b,familie),t=nod("table","x-comp"),c=nod("tbody");
  t.append(nod("thead","",nod("tr","",nod("th",""),...[a,b].map(x=>{const h=nod("th","",x.nume);h.scope="col";return h}))),c);
  for(const r of R){const h=nod("th","",r.nume);h.scope="row";c.append(nod("tr","",h,...["a","b"].map(k=>nod("td",r.bun===k?"bun":"",(r.bun===k?"✓ ":"")+r[k]))))}
  return nod("div","",nod("p","x-sfat",sfat),t);
}
/* lista familiei; schimbat() se cheamă după fiecare modificare */
function editorFamilie(schimbat){
  const box=nod("div","x-familie");let f=citesteFamilia();
  const salveaza=()=>{salveazaFamilia(f);schimbat(f)};
  const deseneaza=deschis=>{
    box.replaceChildren(...f.map(om=>{
      const d=nod("details","x-om"),n=nod("span","",om.n),cate=nod("small"),camp=nod("input"),bife=nod("div","x-bife");
      const scrie=()=>{cate.textContent=om.p.length?" · "+om.p.length+(om.p.length===1?" avertizare":" avertizări"):" · nimic bifat"};
      camp.value=om.n;camp.maxLength=24;camp.autocomplete="off";
      camp.onchange=()=>{om.n=camp.value.trim().slice(0,24)||om.n;camp.value=n.textContent=om.n;salveaza()};
      for(const [k,v] of [...Object.entries(CONDITII).map(([k,v])=>[k,v[0]]),...Object.entries(ALERGENI).map(([k,v])=>[k,"Alergie: "+v])]){
        const c=nod("input");c.type="checkbox";c.checked=om.p.includes(k);
        c.onchange=()=>{om.p=c.checked?[...om.p,k]:om.p.filter(x=>x!==k);scrie();salveaza()};
        bife.append(nod("label","",c,v));
      }
      scrie();d.open=om===deschis;d.append(nod("summary","",n,cate),nod("label","x-nume","Numele",camp),bife);
      if(f.length>1){
        const s=apasa("x-but","Șterge persoana",()=>{
          if(s.textContent==="Șterge persoana"){s.textContent="Sigur ștergi?";setTimeout(()=>s.textContent="Șterge persoana",3000);return}
          f=f.filter(x=>x!==om);salveaza();deseneaza();
        });d.append(s);
      }
      return d}),
    apasa("x-but","+ Adaugă o persoană",()=>{
      const om={n:"Persoana "+(f.length+1),p:[]};f=[...f,om];salveaza();deseneaza(om);
      const c=box.children[f.length-1].querySelector("input");c.focus();c.select();
    }));
  };
  deseneaza();return box;
}
