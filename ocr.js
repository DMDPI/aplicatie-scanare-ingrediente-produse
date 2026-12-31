/* Citirea textului de pe poză cu PaddleOCR (PP-OCRv5), rulat pe telefon cu ONNX Runtime.
   1) un model găsește fiecare bucată de text, oricât de înclinată; 2) alt model o citește. */
let motor=null;
let incarcare=null;
function porneste(){return incarcare||(incarcare=pornesteMotor().catch(e=>{incarcare=null;throw e}))}
async function pornesteMotor(){
  if(motor) return motor;
  const baza=new URL("pp/",self.BAZA||location.href).href;
  ort.env.wasm.wasmPaths=baza;ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||1):1;
  const o={executionProviders:["wasm"]};
  const [det,rec,dict]=await Promise.all([
    ort.InferenceSession.create(baza+"det.onnx",o),ort.InferenceSession.create(baza+"rec.onnx",o),
    fetch(baza+"dict.txt").then(r=>r.text())]);
  const litere=dict.split("\n").map(s=>s.replace(/\r$/,"")); // prima linie ține locul "nimic"
  if(litere[litere.length-1]==="") litere.pop();
  litere.push(" ");
  return motor={det,rec,litere};
}
const panza=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c};
function tensor(c,medie,abatere){
  const {width:w,height:h}=c,d=c.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h).data,t=new Float32Array(3*w*h);
  for(let i=0;i<w*h;i++)for(let k=0;k<3;k++) t[k*w*h+i]=(d[4*i+2-k]/255-medie[k])/abatere[k]; // ordinea BGR
  return new ort.Tensor("float32",t,[1,3,h,w]);
}
/* dreptunghiurile (posibil rotite) în jurul fiecărei zone de text */
async function gaseste(m,img,latura){
  const k=Math.min(1,latura/Math.max(img.width,img.height));
  const W=Math.max(32,Math.round(img.width*k/32)*32),H=Math.max(32,Math.round(img.height*k/32)*32);
  const c=panza(W,H);c.getContext("2d").drawImage(img,0,0,W,H);
  const out=await m.det.run({[m.det.inputNames[0]]:tensor(c,[.5,.5,.5],[.5,.5,.5])});
  const p=out[m.det.outputNames[0]].data,vazut=new Uint8Array(W*H),stiva=new Int32Array(W*H),cutii=[];
  for(let s=0;s<W*H;s++){
    if(vazut[s]||p[s]<.3) continue;
    let n=0,cap=0;stiva[cap++]=s;vazut[s]=1;const pts=[];let suma=0,sx=0,sy=0,sxx=0,syy=0,sxy=0;
    while(cap){
      const i=stiva[--cap],x=i%W,y=(i/W)|0;pts.push(x,y);suma+=p[i];n++;sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;
      for(const j of [x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W]) if(j>=0&&j<W*H&&!vazut[j]&&p[j]>=.3){vazut[j]=1;stiva[cap++]=j}
    }
    if(n<12||suma/n<.55) continue;
    const mx=sx/n,my=sy/n;let a=.5*Math.atan2(2*(sxy/n-mx*my),(sxx/n-mx*mx)-(syy/n-my*my));
    const cs=Math.cos(a),sn=Math.sin(a);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
    for(let i=0;i<pts.length;i+=2){const dx=pts[i]-mx,dy=pts[i+1]-my,u=dx*cs+dy*sn,v=-dx*sn+dy*cs;if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v}
    const w=u1-u0+1;
    // linia de mijloc a rândului, pe porțiuni: ambalajele îndoite fac rândurile curbe
    const grosBrut=n/w,nb=Math.max(1,Math.min(24,Math.round(w/(grosBrut*4)))),sv=new Float64Array(nb),su=new Float64Array(nb),nn=new Float64Array(nb);
    for(let i=0;i<pts.length;i+=2){const dx=pts[i]-mx,dy=pts[i+1]-my,u=dx*cs+dy*sn,v=-dx*sn+dy*cs,k=Math.min(nb-1,(u-u0)/w*nb|0);su[k]+=u;sv[k]+=v;nn[k]++}
    const gros=[];for(let k=0;k<nb;k++) if(nn[k]) gros.push(nn[k]/(w/nb));
    gros.sort((a,b)=>a-b);
    const g=nb>1?gros[gros.length>>1]:v1-v0+1;
    if(Math.min(w,g)<4) continue;
    const d=w*g*1.6/(2*(w+g)); // modelul întoarce un contur micșorat; îl mărim la loc
    const cu=(u0+u1)/2,cv=(v0+v1)/2,kx=img.width/W,ky=img.height/H;
    const P=(u,v)=>[(mx+u*cs-v*sn)*kx,(my+u*sn+v*cs)*ky];
    let linie=null;
    if(nb>2){
      const c=[];for(let k=0;k<nb;k++) if(nn[k]) c.push([su[k]/nn[k],sv[k]/nn[k]]);
      // prelungim linia până la capete, plus marginea
      const cap=(p,q,u)=>[u,p[1]+(q[1]-p[1])*(u-p[0])/((q[0]-p[0])||1)];
      if(c.length>2){c.unshift(cap(c[0],c[1],u0-d));c.push(cap(c[c.length-2],c[c.length-1],u1+d));linie=c.map(([u,v])=>P(u,v))}
    }
    const [x,y]=P(cu,cv);
    cutii.push({x,y,w:(w+2*d)*kx,h:(g+2*d)*ky,a,linie});
  }
  return cutii;
}
function taie(img,b){
  const H=48,linie=b.linie||[[-1,0],[1,0]].map(([s])=>[b.x+s*Math.cos(b.a)*b.w/2,b.y+s*Math.sin(b.a)*b.w/2]);
  const seg=linie.slice(1).map((q,i)=>{const p=linie[i];return {p,l:Math.hypot(q[0]-p[0],q[1]-p[1]),a:Math.atan2(q[1]-p[1],q[0]-p[0])}});
  const k=H/b.h,L=seg.reduce((s,x)=>s+x.l,0),W=Math.max(16,Math.min(4800,Math.round(L*k))),c=panza(W,H),g=c.getContext("2d",{willReadFrequently:true});
  g.imageSmoothingQuality="high";
  let x=0;
  for(const s of seg){
    g.save();g.beginPath();g.rect(x*W/L,0,s.l*W/L+1,H);g.clip();
    g.translate(x*W/L,H/2);g.scale(W/L,k);g.rotate(-s.a);g.drawImage(img,-s.p[0],-s.p[1]);g.restore();
    x+=s.l;
  }
  return c;
}
/* rândurile lungi se citesc în bucăți, tăiate în golurile dintre cuvinte */
function bucatele(c){
  const {width:W,height:H}=c,MAX=640;
  if(W<=MAX){c.de=0;return [c]}
  const d=c.getContext("2d",{willReadFrequently:true}).getImageData(0,0,W,H).data,gol=new Float32Array(W);
  for(let x=0;x<W;x++){let s=0,q=0;for(let y=8;y<H-8;y++){const i=4*(y*W+x),g=d[i]*.3+d[i+1]*.6+d[i+2]*.1;s+=g;q+=g*g}const n=H-16;gol[x]=q/n-(s/n)**2}
  const piese=[];let de=0;
  while(W-de>MAX){
    let taie=de+MAX,min=1e18;
    for(let x=de+MAX*.6|0;x<de+MAX;x++){let v=0;for(let k=-4;k<=4;k++) v+=gol[x+k]||0;if(v<min){min=v;taie=x}}
    piese.push([de,taie]);de=taie;
  }
  piese.push([de,W]);
  return piese.map(([x0,x1])=>{const p=panza(Math.max(16,x1-x0),H);p.getContext("2d",{willReadFrequently:true}).drawImage(c,x0,0,x1-x0,H,0,0,x1-x0,H);p.de=x0;return p});
}
async function citestePanza(m,c){
  const out=await m.rec.run({[m.rec.inputNames[0]]:tensor(c,[.5,.5,.5],[.5,.5,.5])});
  const t=out[m.rec.outputNames[0]],[,pasi,n]=t.dims,d=t.data;
  let text="",ult=0,suma=0,nr=0;const poz=[]; // unde e fiecare literă, în puncte
  for(let i=0;i<pasi;i++){
    let best=0,v=d[i*n];for(let j=1;j<n;j++){const x=d[i*n+j];if(x>v){v=x;best=j}}
    if(best&&best!==ult){const l=m.litere[best]||"";text+=l;for(let k=0;k<l.length;k++) poz.push((i+.5)/pasi*c.width);suma+=v;nr++}
    ult=best;
  }
  const de=text.length-text.trimStart().length;text=text.trim();
  return {text,poz:poz.slice(de,de+text.length),suma,nr};
}
/* literele foarte înguste se lipesc între ele la citire: rândul nesigur se mai citește o dată, lățit, și rămâne varianta mai sigură */
async function citesteCutie(m,img,b){
  const tot=taie(img,b),r=await citesteRand(m,tot);
  if(r.text.length<4||r.conf>.96||tot.width/r.text.length>17||tot.width>3400) return r;
  const lat=panza(Math.round(tot.width*1.4),tot.height),g=lat.getContext("2d",{willReadFrequently:true});
  g.imageSmoothingQuality="high";g.drawImage(tot,0,0,lat.width,lat.height);
  const l=await citesteRand(m,lat);
  // o cifră pierdută ("5g" citit "Sg") strică tabelul, deci atunci rămâne prima citire
  const cifre=s=>s.replace(/\D/g,"").length;
  return l.conf>r.conf&&l.text.length>=r.text.length*.8&&cifre(l.text)>=cifre(r.text)?l:r;
}
async function citesteRand(m,tot){
  let text="",poz=[],suma=0,nr=0;
  for(const c of bucatele(tot)){
    const r=await citestePanza(m,c);suma+=r.suma;nr+=r.nr;if(!r.text) continue;
    const p=r.poz.map(x=>(x+c.de)/tot.width);
    if(text){text+=" ";poz.push((poz[poz.length-1]+p[0])/2)}
    text+=r.text;poz=poz.concat(p);
  }
  return {text,poz,conf:nr?suma/nr:0};
}
function rotit(sursa,sferturi){
  const c=panza(sferturi%2?sursa.height:sursa.width,sferturi%2?sursa.width:sursa.height),g=c.getContext("2d");
  g.translate(c.width/2,c.height/2);g.rotate(sferturi*Math.PI/2);g.drawImage(sursa,-sursa.width/2,-sursa.height/2);return c;
}
/* Citește toată poza. Întoarce textele cu poziția lor, după ce poza a fost îndreptată. */
async function citestePoza(poza,progres){
  const m=await porneste();
  progres("Caut textul");
  let img=poza,cutii=await gaseste(m,img,1920),intoarsa=0;
  const lungi=()=>cutii.filter(b=>b.w>b.h*2);
  const culcate=()=>lungi().filter(b=>Math.abs(Math.sin(b.a))>.7).length>lungi().length/2;
  const intoarce=async s=>{img=rotit(img,s);intoarsa=(intoarsa+s)%4;cutii=await gaseste(m,img,1920)};
  if(cutii.length&&culcate()) await intoarce(1);
  // cu susul în jos? se compară cât de sigur citește câteva rânduri în ambele sensuri
  const proba=lungi().sort((a,b)=>b.w-a.w).slice(0,4);
  let drept=0,invers=0;
  for(const b of proba){drept+=(await citesteCutie(m,img,b)).conf;invers+=(await citesteCutie(m,img,{...b,a:b.a+Math.PI,linie:b.linie&&[...b.linie].reverse()})).conf}
  if(invers>drept*1.05) await intoarce(2);
  const texte=[];
  for(let i=0;i<cutii.length;i++){
    if(i%8===0){progres("Citesc "+i+" din "+cutii.length);await new Promise(r=>setTimeout(r))}
    const b=cutii[i],r=await citesteCutie(m,img,b);
    if(r.text&&r.conf>.5) texte.push({...b,...r});
  }
  texte.forEach(t=>t.text=t.text.replace(/[åã]/g,"ă").replace(/[ÅÃ]/g,"Ă").replace(/(^|[\s,:(])S ?g(?=[\s;,.)]|$)/g,(m,a)=>a+"5g"));
  return {img,intoarsa,texte:desparteColoane(texte)};
}
/* Pe borcane, lista și tabelul stau lipite una de alta și se citesc ca un singur rând. Când "Valori nutriționale"
   începe la mijlocul unui rând, acolo începe o coloană nouă: tăiem și rândurile de sub el, în spațiul cel mai apropiat. */
function desparteColoane(texte){
  const lung=texte.filter(t=>t.w>t.h*3).map(t=>t.a).sort((a,b)=>a-b),a=lung[lung.length>>1]||0,cs=Math.cos(a),sn=Math.sin(a);
  const u=t=>t.x*cs+t.y*sn,v=t=>-t.x*sn+t.y*cs,st=t=>u(t)-t.w/2;
  const cap=texte.map(t=>[t,t.poz?t.text.search(/\S\s+(valori|informa.ii|declara.ie)\s+nutri/i):-1]).find(([,i])=>i>1);
  if(!cap) return texte;
  const taie=(t,i)=>{ // i = locul spațiului
    const f=(t.poz[i-1]+t.poz[i+1])/2,parte=(text,poz,f0,f1)=>{const m=(f0+f1)/2-.5;
      return {...t,text,poz:poz.map(x=>(x-f0)/(f1-f0)),w:t.w*(f1-f0),x:t.x+Math.cos(t.a)*t.w*m,y:t.y+Math.sin(t.a)*t.w*m,linie:null}};
    return [parte(t.text.slice(0,i),t.poz.slice(0,i),0,f),parte(t.text.slice(i+1),t.poz.slice(i+1),f,1)];
  };
  const out=new Set(texte),pune=(t,i)=>{const [s,d]=taie(t,i);d.col=true;out.delete(t);out.add(s);out.add(d);return d};
  let d=pune(cap[0],cap[0].text.indexOf(" ",cap[1])),x=st(d),y=v(d);
  const h=cap[0].h;let rele=0;
  for(const t of texte.filter(t=>t!==cap[0]&&v(t)>y+h*.3).sort((p,q)=>v(p)-v(q))){
    if(v(t)-y>h*2.5||rele>1) break;
    if(Math.abs(st(t)-x)<h){x=st(t);y=v(t);continue}
    if(!t.poz||st(t)>x-h||st(t)+t.w<x+h) continue;
    let cel=-1,min=h*1.3;
    for(let i=1;i<t.text.length-1;i++) if(t.text[i]===" "){const e=Math.abs(st(t)+t.poz[i+1]*t.w-x);if(e<min){min=e;cel=i}}
    if(cel<0){rele++;continue}
    x=st(t)+t.poz[cel+1]*t.w;y=v(t);pune(t,cel);
  }
  return [...out];
}
/* așază bucățile în ordinea de citire; înclinarea generală a pozei este scoasă din calcul */
function randuri(texte){
  const ung=texte.filter(t=>t.w>t.h*3).map(t=>t.a).sort((a,b)=>a-b),a=ung[ung.length>>1]||0,cs=Math.cos(a),sn=Math.sin(a);
  const piese=texte.map(t=>{const u=t.x*cs+t.y*sn,v=-t.x*sn+t.y*cs;return {text:t.text,x0:u-t.w/2,x1:u+t.w/2,y0:v-t.h*.3,y1:v+t.h*.3,c:v,h:t.h*.6,col:t.col}})
    .sort((p,q)=>p.c-q.c);
  const R=[];
  for(const p of piese){
    const r=R.find(r=>Math.abs(r[r.length-1].c-p.c)<Math.min(p.h,r[r.length-1].h)*.6);
    r?r.push(p):R.push([p]);
  }
  R.forEach(r=>r.sort((p,q)=>p.x0-q.x0));
  return R;
}
/* tabelul: fiecare cifră se leagă de eticheta din stânga, aflată pe aceeași linie (cu tot cu înclinare) */
function tabelar(texte){
  const cifra=t=>/^\s*[<>]?\s*\d/.test(t.text),etichete=texte.filter(t=>!cifra(t)&&/\p{L}{3}/u.test(t.text)),cifre=texte.filter(cifra),linii=new Map();
  const abatereY=(l,v,p)=>Math.abs(v.y-l.y-p*(v.x-l.x))/(Math.min(l.h,v.h)*.6);
  // înclinarea tabelului: cea la care cele mai multe cifre cad în dreptul unei etichete
  // (cuvintele scurte au unghi nesigur, iar pe sticle rândurile se curbează)
  // pe un tabel lat, o înclinare greșită mută cifrele exact cu un rând; rândurile lungi arată înclinarea reală
  const lungi=texte.filter(t=>t.w>t.h*5&&Math.abs(t.a)<.35).sort((a,b)=>a.a-b.a);
  let jum=lungi.reduce((s,t)=>s+t.w,0)/2,reper=0;
  for(const t of lungi){jum-=t.w;if(jum<=0){reper=Math.tan(t.a);break}}
  let panta=reper,maxim=-1e9;
  for(let p=reper-.1;p<=reper+.1001;p+=.005){
    let s=0;
    for(const v of cifre){let m=0;for(const l of etichete){const dx=v.x-l.x;if(dx>0&&dx<v.h*20) m=Math.max(m,Math.exp(-((abatereY(l,v,p)*2.5)**2)))}s+=m}
    s-=cifre.length*8*Math.abs(p-reper);
    if(s>maxim){maxim=s;panta=p}
  }
  for(const v of cifre){
    let cea=null,scor=1e9;
    for(const l of etichete){
      if(v.x<=l.x) continue;
      const dy=abatereY(l,v,panta),gol=Math.max(0,v.x-v.w/2-(l.x+l.w/2))/(Math.min(l.h,v.h)*.6),s=dy+gol/60;
      if(dy<1&&s<scor){scor=s;cea=l}
    }
    if(cea) (linii.get(cea)||linii.set(cea,[]).get(cea)).push(v);
  }
  return etichete.sort((a,b)=>a.y-b.y).filter(l=>linii.has(l)).map(l=>l.text+" "+linii.get(l).sort((a,b)=>a.x-b.x).map(v=>v.text).join(" ")).join("\n");
}
const SFARSIT=/gmbh|made\s+in\b|\bambalat\s+[îi]n|[țt]ara\s+de\s+origine|fabricat\s+(de|[îi]n)|art\.\s*nr|www\.|certif\w*c|pentru\s+detalii|se\s+(con[s5]um|p[ăaâ]str)|valori\s+nutri|declara[țt]ie|nr\.?\s*lot|produs\s+(de|pentru)\b|distribu|importator/i;
function bucatiDin(R){
  const bucati=[];
  for(const r of R){let cur=null;
    for(const p of r){
      if(cur&&!p.col&&p.x0-cur.x1<=1.6*Math.min(p.h,cur.h)){cur.text+=" "+p.text;cur.x1=p.x1;cur.piese.push(p)}
      else bucati.push(cur={...p,piese:[p]});
    }
  }
  return bucati.sort((a,b)=>a.c-b.c);
}
/* Lista de ingrediente e un paragraf într-o coloană: o urmărim de la "Ingrediente" în jos și
   lăsăm afară ce e în lateral (tabel nutrițional) sau mai jos, după un spațiu mare. */
function lista(R){
  const bucati=bucatiDin(R);
  // antetul listei are două puncte; "Ingrediente precum vitamina E…" dintr-o reclamă nu e antet
  const cauta=re=>bucati.find(c=>re.test(c.text));
  // pe ambalajele cu mai multe limbi, lista în română are prioritate
  const start=cauta(/ngrediente\s*[:;]/i)||cauta(/(ngredient\p{L}*|\binci\b|compozi[țt]ie)\s*[:;]/iu)
    ||cauta(/^\W*\p{L}{0,8}ente\s*:/iu)           // pe ambalajele rotunde începutul poate fi ascuns ("…ente:")
    ||bucati.find(c=>/^\W*[il1]ngredient/i.test(c.text)&&!/precum|cum ar fi|naturale|active/i.test(c.text));
  return start?paragraf(bucati,start):null;
}
function paragraf(bucati,start){
  const h=start.h,alese=[start];let ult=start;
  for(const c of bucati){
    if(c===start||c.c<=ult.c+h*.4) continue;
    if(c.c-ult.c>h*2.8) break;            // paragraful s-a terminat
    if(Math.abs(c.x0-ult.x0)>h*5) continue; // altă coloană
    alese.push(c);ult=c;
    if(SFARSIT.test(c.text)) break;
  }
  // marginea din dreapta a paragrafului: ce începe după ea e tabelul de alături
  const late=alese.map(c=>c.piese.reduce((a,b)=>b.x1-b.x0>a.x1-a.x0?b:a)).filter(p=>p.x1-p.x0>p.h*15).map(p=>p.x1).sort((a,b)=>a-b),
    margine=late.length>1?late[late.length>>1]-h*.5:Infinity;
  return alese.map(c=>c.piese.filter(p=>p.x0<margine).map(p=>p.text).join(" ")).join("\n");
}
/* produs dintr-un singur ingredient ("Migdale. Poate conține urme de…"): lista lipsește, ingredientul e chiar numele */
function unic(R){
  const bucati=bucatiDin(R);
  for(const start of bucati){
    if(!/poate\s+con[țt]ine/i.test(start.text)&&!/^\W*RO\b/.test(start.text)) continue;
    // numele poate fi pe rândul de deasupra
    for(const s of [start,bucati.filter(c=>c.c<start.c&&start.c-c.c<start.h*3&&Math.abs(c.x0-start.x0)<start.h*5).pop()]){
      if(!s) continue;
      const t=paragraf(bucati,s).replace(/\s+/g," ").replace(/^\W*RO\b\W*/,"").replace(/ambalat[^.]*\./i,""),
        nume=t.split(/[.:]|poate con/i)[0].trim();
      if(nume.length<3||nume.length>60) continue;
      const r=analizeaza("Ingrediente: "+nume,[],"aliment");
      if(r.ing.length&&!r.necunoscute.length) return "Ingrediente: "+t;
    }
  }
  return null;
}
/* fără listă în română: dintre listele în alte limbi o luăm pe cea în care recunoaștem cel mai mult */
function straina(R){
  const bucati=bucatiDin(R);let cea=null,max=0;
  for(const s of bucati){
    const m=norm(s.text).match(ANTET);if(!m) continue;
    let t=paragraf(bucati,s).replace(/-\n/g,"-");
    const i=norm(t).match(ANTET).index;
    // norm păstrează lungimea doar aproximativ, deci tăiem la începutul cuvântului
    t=t.slice(Math.max(0,t.lastIndexOf(" ",i+2)+1));
    const g=norm(t).slice(12).search(GATA);if(g>=0) t=t.slice(0,g+12).trim();
    const r=analizeaza(t,[],"aliment"),n=r.ing.length*2-r.necunoscute.length;
    if(r.ing.length&&n>max){max=n;cea=t}
  }
  return cea;
}
/* detergenții și dezinfectanții nu scriu "Ingrediente", ci "Substanța activă", "Componență", "Compoziție" */
function compozitie(tot){
  const t=tot.replace(/\s+/g," "),i=t.search(/substan[țt]\p{L}*\s+activ|compone?n[țt]\p{L}*\s*:|compozi[țt]ie\s*:|con[țt]ine\s*:\s*(?=[<>≥]?\s*\d|agen)/iu);
  if(i<0) return null;
  let s=t.slice(i);
  const sf=s.slice(20).search(/www\.|avizul|data\s+expir|furnizor|distribuit|produc[ăa]tor|mod\s+de|instruc|precau[țt]|\bP\d{3}\b|fabricat|lot\b/i);
  if(sf>=0) s=s.slice(0,sf+20);
  s=s.replace(/\(\s*CAS[^)]*\)/gi,"")
    .replace(/substan[țt]\p{L}*\s+activ\p{L}*(\s+biocid\p{L}*)?(\s*\([^)]*\))?\s*:?/giu,"")
    .replace(/(compone?n[țt]\p{L}*|compozi[țt]ie|con[țt]ine)\s*:/giu,"")
    .replace(/\.\s+(?=\S)/g,", ").replace(/\s+,/g,",").replace(/[\s.,;]+$/,"");
  return "Ingrediente: "+s.trim();
}
/* păstrează doar lista: de la "Ingrediente" până la instrucțiunile de păstrare */
function curata(text){
  text=text.replace(/(^|\n)\W*\p{L}{0,8}ente\s*:/u,"$1Ingrediente:"); // început ascuns după curbură
  let a=text.search(/[il1]ngrediente\s*[:;]/i);
  if(a<0) a=text.search(/([il1]ngredient\w*|\binci\b)\s*[:;]/i);
  if(a<0) a=text.search(/[il1]ngrediente?\w*\s*\./i);
  let t=a>=0?text.slice(a):text;
  const b=t.search(SFARSIT);
  if(b>20) t=t.slice(0,b).replace(/\s*\bA\s*$/i,"");
  return t.trim();
}
