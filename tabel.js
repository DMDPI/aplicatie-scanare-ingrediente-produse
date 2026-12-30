/* Tabelul nutrițional citit pe coloane.
   Etichetele pot avea mai multe rânduri (3-4 limbi), iar cifra stă lângă unul singur. De aceea urmărim
   coloana "la 100 g" de la energie în jos și o potrivim, în ordine, cu blocurile de etichete. */
const NUTRIENTI=[
  ["sat","saturati saturate saturated zasicene nasicene nasycene nasytene gesattigte saturi satures saturados doymus telitett nasycone"],
  ["zah","zaharuri seceri sladkorji cukry sugars zuccheri zucker sucres cukrok azucares seker sekerler cukor cukry"],
  ["gras","grasimi masti mascobe tuky grassi fats lipide lipides grasas yag zsir tluszcz yndyrna"],
  ["gluc","glucide ugljikohidrati ugljeni ogljikovi sacharidy carbohydrate carbohydrates carboidrati kohlenhydrate glucides szenhidrat karbonhidrat karbohidrate weglowodany"],
  ["fibre","fibre vlakna vlaknina vlaknine fibra ballaststoffe lif rost blonnik"],
  ["prot","proteine protein proteini proteins bjelancevine beljakovine bilkoviny bielkoviny belancevine eiweiss feherje bialko proteina"],
  ["sare","sare salt sale salz sol sul so tuz kripe"]
].map(([k,l])=>[k,l.split(" ")]);
function nutrient(text){
  if(/\btrans\b/i.test(text)) return null;
  const w=norm(text).split(/[^a-z]+/).filter(Boolean);
  for(const [k,l] of NUTRIENTI)
    if(w.some(x=>l.some(n=>x===n||(n.length>=6&&Math.abs(x.length-n.length)<2&&x[1]&&distanta(x,n)<=(n.length>=9?2:1))))) return k;
  return null;
}
/* ce poate însemna o cifră citită: "g" iese des ca 9, iar virgula se pierde ("4,3 g" → "439") */
let douaZecimale=false; // tabelul scrie toate cifrele cu două zecimale și fără "g": 15,79 e chiar 15,79
function variante(s,zecimale){
  const m=norm(s).replace(/^[^\d]*/,"").match(/^(\d{1,4})(?:\s*[.,]\s*(\d{1,3}))?\s*(g|q)?/);
  if(!m) return [];
  const o=new Map(),pune=(x,c)=>{if(x<=100&&!(o.get(x)<=c)) o.set(x,c)};
  const [,a,b,g]=m;
  if(b!=null){
    if(!g&&b.length>1&&/[98]$/.test(b)&&!douaZecimale){pune(+(a+"."+b.slice(0,-1)),0);pune(+(a+"."+b),.3)}
    else pune(+(a+"."+b),0);
  }else{
    const intreg=(x,c)=>{pune(+x,c+(zecimale?.5:0));if(x.length>1) pune(+x/10,c+(zecimale?.2:.6))};
    if(!g&&a.length>1&&/[98]$/.test(a)){intreg(a.slice(0,-1),0);intreg(a,.3)} else intreg(a,0);
  }
  return [...o];
}
function coloana(texte){
  // îndreptăm poza după rândurile lungi
  const ung=texte.filter(t=>t.w>t.h*4&&Math.abs(t.a)<.35).map(t=>t.a).sort((a,b)=>a-b),a=ung[ung.length>>1]||0,cs=Math.cos(a),sn=Math.sin(a);
  const P=[];
  for(const t of texte){
    const x=t.x*cs+t.y*sn,y=-t.x*sn+t.y*cs,h=t.h,x0=x-t.w/2,x1=x+t.w/2;
    // etichetă și cifră citite împreună: "din care acizi grași saturați 1,9 g"
    const m=t.text.match(/^(.*\p{L}{3}[^\d]*?)\s+([<>]?\s*\d{1,3}(?:[.,]\d{1,3})?\s*[g9q]?)$/u);
    if(m&&nutrient(m[1])){const r=x0+(x1-x0)*m[1].length/t.text.length;P.push({text:m[1],x0,x1:r,y,h},{text:m[2],x0:r,x1,y,h})}
    else P.push({text:t.text,x0,x1,y,h});
  }
  const energie=s=>{const m=norm(s).match(/^\W*(\d{2,4})\s*k\s?[j3]/);return m&&+m[1]!==8400&&+m[1]<=3900?+m[1]:null},
    kcal=s=>{const m=norm(s).match(/^\W*(\d{1,3})\s*k\s?cal/);return m&&+m[1]<=900?+m[1]:null};
  const en=P.filter(p=>energie(p.text)!=null||kcal(p.text)!=null).sort((p,q)=>p.y-q.y);
  if(!en.length) return null;
  const sus=en.filter(p=>p.y-en[0].y<p.h*1.2).sort((p,q)=>p.x0-q.x0),start=sus[0];
  let kj=energie(start.text),ult=start;
  const vals=[],aliniat=(p,q)=>Math.min(Math.abs(p.x0-q.x0),Math.abs(p.x1-q.x1),Math.abs(p.x0+p.x1-q.x0-q.x1)/2)<q.h*.75;
  // kJ și kcal pot fi pe rânduri diferite sau alăturate; le luăm din aceeași coloană
  if(kj==null){const q=en.find(q=>energie(q.text)!=null&&Math.abs(q.y-start.y)<start.h*2.5&&aliniat(q,start));if(q) kj=energie(q.text)}
  let kc=kcal(start.text);
  for(const p of P.filter(p=>p.y>start.y+start.h*.3).sort((p,q)=>p.y-q.y)){
    if(!aliniat(p,ult)) continue;
    if(p.y-ult.y>p.h*6) break;
    if(energie(p.text)!=null&&kj==null){kj=energie(p.text);ult=p;continue}
    if(kcal(p.text)!=null){kc=kc??kcal(p.text);ult=p;continue}
    if(/[mµμu]g|%|kcal|kj/i.test(p.text)||!/^\W*\d/.test(p.text)){if(/^\W*\d/.test(p.text)) break;continue}
    vals.push(p);ult=p;
    if(vals.length>12) break;
  }
  if(kj==null&&kc!=null) kj=Math.round(kc*4.184);
  if(kj==null||vals.length<3) return null;
  // blocurile de etichete din stânga coloanei; un text aflat după altă etichetă e din coloana vecină
  const jos=vals[vals.length-1].y+vals[0].h*1.5,stanga=Math.min(start.x0,...vals.map(v=>v.x0));
  const et=P.filter(p=>p.x0<stanga&&p.y>start.y-p.h&&p.y<jos&&/\p{L}{2}/u.test(p.text)),blocuri=[];
  for(const p of et.sort((p,q)=>p.y-q.y)){
    const k=nutrient(p.text);if(!k) continue;
    if(et.some(q=>q!==p&&q.x0>=p.x1-p.h*.5&&Math.abs(q.y-p.y)<p.h*.5)) continue;
    const b=blocuri[blocuri.length-1];
    if(b&&b.k===k) b.y1=p.y; else if(!blocuri.some(b=>b.k===k)) blocuri.push({k,y0:p.y,y1:p.y});
  }
  // potrivire în ordine, cu voie de a sări o etichetă sau o cifră
  const n=blocuri.length,m=vals.length,H=vals[0].h,D=Array.from({length:n+1},()=>Array(m+1).fill(null));
  D[0][0]={c:0,l:[]};
  const pune=(i,j,c,l)=>{if(!D[i][j]||c<D[i][j].c) D[i][j]={c,l}};
  for(let i=0;i<=n;i++) for(let j=0;j<=m;j++){
    const d=D[i][j];if(!d) continue;
    if(i<n) pune(i+1,j,d.c+2,d.l);
    if(j<m) pune(i,j+1,d.c+2,d.l);
    if(i<n&&j<m){const b=blocuri[i],y=vals[j].y;pune(i+1,j+1,d.c+Math.max(0,b.y0-y,y-b.y1)/H,[...d.l,[b.k,vals[j]]])}
  }
  const per=D[n][m].l;if(per.length<3) return null;
  // alegem împreună variantele care se potrivesc cu energia și între ele
  const zec=per.filter(([,p])=>/\d\s*[.,]\s*\d/.test(p.text)).length>=per.length/2;
  let cea=null;
  const alege=(i,v,c)=>{
    if(cea&&c>=cea.c) return;
    if(i<per.length){for(const [x,k] of variante(per[i][1].text,zec)) alege(i+1,{...v,[per[i][0]]:x},c+k);return}
    if(v.sat>v.gras||v.zah>v.gluc) c+=5;
    if(suma({...v,fibre:0})>101) c+=5;
    const e=abatere(v);if(e!=null) c+=Math.max(0,e-.03)*10;
    if(!cea||c<cea.c) cea={v,c};
  };
  alege(0,{kj},0);
  return cea&&cea.v;
}
/* perechi etichetă + cifră pe același rând, în orice limbă; energia și ca "572/2393" (kcal/kJ) */
function peRanduri(texte,tot){
  const v={},P=[];
  for(const l of [...randuri(texte).map(r=>r.map(x=>x.text).join(" ")),...tabelar(texte).split("\n")]){
    const m=l.match(/^(.*\p{L}.*?)\s([:<>]?\s*\d[^\p{L}]*.*)$/u);if(!m) continue;
    const k=nutrient(m[1]);if(k&&!P.some(p=>p[0]===k)) P.push([k,m[2].trim(),/\(g\)/i.test(m[1])]);
  }
  const doua=P.filter(p=>p[1][0]===":").length>=3,zec=P.filter(p=>/\d[.,]\d/.test(p[1])).length>=P.length*.7;
  for(let [k,s,unitate] of P){
    if(doua&&/^1\d/.test(s)) s=s.slice(1); // ":8" citit "18"
    // unitatea e deja în etichetă ("Proteine (g)"): ultima cifră nu poate fi un "g" citit greșit
    if(unitate){const x=s.match(/\d+(?:[.,]\d+)?/);v[k]=+x[0].replace(",",".");continue}
    const a=variante(s,zec).sort((a,b)=>a[1]-b[1])[0];if(a) v[k]=a[0];
  }
  const e=[...norm(tot).matchAll(/(\d{2,4}(?:[.,]\d)?)\s*(?:k\s?cal|k\s?j)?\s*[\/ ]\s*(\d{2,4}(?:[.,]\d)?)/g)].map(m=>[+m[1].replace(",","."),+m[2].replace(",",".")])
    .map(([a,b])=>[Math.min(a,b),Math.max(a,b)]).find(([a,b])=>a>=10&&b/a>4.05&&b/a<4.32&&b!==8400);
  if(e) v.kj=Math.round(e[1]);
  return v;
}
/* tabel scris ca text: "Grăsimi: 3,7g, din care 2,2g acizi grași saturați; Glucide: 5g, din care zaharuri 5g" */
function proza(texte){
  // doar coloana de sub titlu, fără ce e scris alături
  const P=randuri(texte).flat().sort((p,q)=>p.c-q.c),cap=P.find(p=>/(valori|informatii|declaratie) nutri/.test(norm(p.text)));
  if(!cap) return {};
  const col=[cap];
  for(const p of P){const u=col[col.length-1];if(p.c>u.c+u.h*.4&&p.c-u.c<u.h*5&&Math.abs(p.x0-u.x0)<cap.h*2.5) col.push(p)}
  const t=norm(col.map(p=>p.text).join(" ")).replace(/(\d)\s*,\s*(\d)/g,"$1.$2").replace(/\s+/g," ");
  const i=t.search(/(valori|informatii|declaratie) nutri/),s=i>=0?t.slice(i,i+700):"",v={};
  if(!/100 ?(g|ml)/.test(s.slice(0,80))) return v;
  const N="(\\d{1,3}(?:\\.\\d{1,3})?) ?g\\b",ia=(k,...re)=>{for(const r of re){const m=s.match(new RegExp(r));if(m&&+m[1]<=100){v[k]=+m[1];return}}};
  ia("gras","grasimi[ :]*"+N,"lipide[ :]*"+N);
  ia("sat","satura\\w+[ :]*"+N,N+" (?:de )?(?:acizi )?(?:grasi )?satura");
  ia("gluc","glucide[ :]*"+N,"carbohidrati[ :]*"+N);
  ia("zah","zaharuri[ :]*"+N,N+" (?:de )?zaharuri");
  ia("fibre","fibre(?: alimentare)?[ :]*"+N);
  ia("prot","proteine[ :]*"+N);
  ia("sare","\\bsare\\b[^0-9;]{0,45}?"+N);
  const e=s.match(/(\d{2,4}(?:\.\d)?) ?kj/),c=s.match(/(\d{1,3}(?:\.\d)?) ?kcal/);
  if(e&&+e[1]<=3900) v.kj=+e[1];else if(c) v.kj=Math.round(+c[1]*4.184);
  return v;
}
/* tot ce se poate scoate din poză: citirea pe coloane sau, dacă iese mai puțin, cea pe rânduri */
function valoriPoza(texte,tot){
  const cu2=texte.filter(t=>/^\W?\d{1,3}[.,]\d{2}$/.test(t.text.trim())&&!/[98]$/.test(t.text.trim())).length;
  douaZecimale=cu2>=2&&!texte.some(t=>/\d\s?g\b/.test(t.text)&&/[.,]/.test(t.text));
  let r=valori(tot,tabelar(texte));const c=coloana(texte);
  if(!/100|(pentru|per|la)\s*10\b/i.test(tot)) return r;
  const scor=v=>["kj","gras","sat","gluc","zah","fibre","prot","sare"].filter(k=>v[k]!=null).length-(suspecte(v)?4:0)-(abatere(v)??.1)*5;
  const q=peRanduri(texte,tot);
  if(scor(q)>scor(r)) r=r.bautura?{...q,bautura:true}:q;
  const z=proza(texte);if(scor(z)>scor(r)) r=r.bautura?{...z,bautura:true}:z;
  if(!c||scor(c)<=scor(r)) return r;
  return r.bautura?{...c,bautura:true}:c;
}
