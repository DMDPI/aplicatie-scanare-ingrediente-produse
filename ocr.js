/* Pregătirea pozei pentru citire: decupare, rotire, contrast local, text deschis pe fond închis. */
function gri(sursa,zona,max){
  const sw=Math.max(8,Math.round(sursa.width*zona.w)),sh=Math.max(8,Math.round(sursa.height*zona.h));
  const k=Math.min(max/Math.max(sw,sh),3);
  const c=document.createElement("canvas"),m=30; // margine, ajută citirea
  c.width=Math.round(sw*k)+2*m;c.height=Math.round(sh*k)+2*m;
  const g=c.getContext("2d");g.imageSmoothingQuality="high";
  g.drawImage(sursa,Math.round(sursa.width*zona.x),Math.round(sursa.height*zona.y),sw,sh,m,m,c.width-2*m,c.height-2*m);
  const W=c.width-2*m,H=c.height-2*m,d=g.getImageData(m,m,W,H).data,v=new Uint8ClampedArray(W*H);
  // luminozitatea percepută: galbenul rămâne deschis, roșul și albastrul închise
  for(let i=0;i<v.length;i++)v[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];
  return {v,W,H,m};
}
function panza({v,W,H,m},fn){
  const c=document.createElement("canvas");c.width=W+2*m;c.height=H+2*m;
  const g=c.getContext("2d"),img=g.createImageData(W,H);
  for(let i=0;i<v.length;i++){const x=fn(i);img.data[4*i]=img.data[4*i+1]=img.data[4*i+2]=x;img.data[4*i+3]=255}
  let med=0,n=0;for(let i=0;i<v.length;i+=997){med+=fn(i);n++}
  g.fillStyle="rgb("+[0,0,0].map(()=>Math.round(med/n))+")"; // margine cam cât fondul
  g.fillRect(0,0,c.width,c.height);g.putImageData(img,m,m);return c;
}
/* media din jurul fiecărui punct: fondul local, indiferent de gradient, umbre sau reflexii */
function fond({v,W,H},r){
  const S=new Float64Array((W+1)*(H+1)),out=new Float32Array(W*H);
  for(let y=0;y<H;y++){let rand=0;for(let x=0;x<W;x++){rand+=v[y*W+x];S[(y+1)*(W+1)+x+1]=S[y*(W+1)+x+1]+rand}}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const a=Math.max(0,x-r),b=Math.min(W,x+r+1),c=Math.max(0,y-r),e=Math.min(H,y+r+1);
    out[y*W+x]=(S[e*(W+1)+b]-S[c*(W+1)+b]-S[e*(W+1)+a]+S[c*(W+1)+a])/((b-a)*(e-c));
  }
  return out;
}
/* mai multe variante ale aceleiași zone; se păstrează cea citită cel mai bine */
function variante(sursa,zona,max=2200){
  const g=gri(sursa,zona,max),f=fond(g,18),n=g.v.length;
  // literele sunt puține și contrastante: dacă abaterile mari sunt în sus, textul e deschis la culoare
  let asim=0,s2=0;for(let i=0;i<n;i++){const d=g.v[i]-f[i];asim+=d*d*d;s2+=d*d}
  const deschis=asim>0,sigma=Math.sqrt(s2/n)||1,k=255/Math.max(30,2.2*sigma);
  const neted=sens=>i=>Math.max(0,Math.min(255,255-Math.max(0,sens*(g.v[i]-f[i])-4)*k)); // fond alb, litere negre
  const prag=sens=>i=>sens*(g.v[i]-f[i])>14?0:255;
  const s=deschis?1:-1;
  return [()=>panza(g,neted(s)),()=>panza(g,prag(s)),()=>panza(g,i=>deschis?255-g.v[i]:g.v[i]),()=>panza(g,neted(-s))];
}
/* cât de credibil e un text: ingrediente cunoscute contează mult mai mult decât siguranța motorului */
function scor(text,confidence){
  const r=analizeaza(text,[]);
  return r.ing.length*40+confidence+(/ingredient/i.test(text)?60:0)-r.necunoscute.length*3;
}

const SFARSIT=/certificat|pentru\s+detalii|consum\w*\s+de\s+pref|se\s+(con[s5]um|p[ăaâ]str|[ăaâ]stra)|valori\s+nutri|declara[țt]ie|nr\.?\s*lot|produs\s+(de|pentru)|distribu|importator/i;
/* caută în prima citire rândul cu "Ingrediente" și întoarce zona listei, ca fracțiuni din poză */
function gasesteLista(lines,panzaL,panzaH){
  const m=30,i=lines.findIndex(l=>/[il1]ngredient|ngrediente/i.test(l.text));
  if(i<0) return null;
  const alese=[lines[i]];
  for(const l of lines.slice(i+1,i+14)){alese.push(l);if(SFARSIT.test(l.text))break}
  const h=lines[i].bbox.y1-lines[i].bbox.y0;
  const x0=Math.min(...alese.map(l=>l.bbox.x0))-h,x1=Math.max(...alese.map(l=>l.bbox.x1))+h;
  const y0=lines[i].bbox.y0-h*.8,y1=Math.max(...alese.map(l=>l.bbox.y1))+h*.5;
  const fx=v=>Math.max(0,Math.min(1,(v-m)/(panzaL-2*m))),fy=v=>Math.max(0,Math.min(1,(v-m)/(panzaH-2*m)));
  return {x:fx(x0),y:fy(y0),w:fx(x1)-fx(x0),h:fy(y1)-fy(y0)};
}
/* păstrează doar lista: de la "Ingrediente" până la instrucțiunile de păstrare */
function curata(text){
  const a=text.search(/[il1]ngrediente?\w*\s*[:;.]/i);
  let t=(a>=0?text.slice(a):text).replace(/\s*\|[^\n]*/g,""); // după "|" e altă coloană de pe ambalaj
  const b=t.search(SFARSIT);
  if(b>20) t=t.slice(0,b).replace(/\s*\bA\s*$/i,"");
  return t.trim();
}
