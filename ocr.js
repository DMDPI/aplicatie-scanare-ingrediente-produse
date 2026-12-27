/* Pregătirea pozei pentru citire: decupare, rotire, contrast local, text deschis pe fond închis. */
function gri(sursa,zona){
  const sw=Math.max(8,Math.round(sursa.width*zona.w)),sh=Math.max(8,Math.round(sursa.height*zona.h));
  const k=Math.min(2200/Math.max(sw,sh),4);
  const c=document.createElement("canvas"),m=30; // margine, ajută citirea
  c.width=Math.round(sw*k)+2*m;c.height=Math.round(sh*k)+2*m;
  const g=c.getContext("2d");g.imageSmoothingQuality="high";
  g.drawImage(sursa,Math.round(sursa.width*zona.x),Math.round(sursa.height*zona.y),sw,sh,m,m,c.width-2*m,c.height-2*m);
  const W=c.width-2*m,H=c.height-2*m,d=g.getImageData(m,m,W,H).data,v=new Uint8ClampedArray(W*H);
  // pe fond colorat (roșu Coca-Cola) canalul verde sau albastru desparte mai bine albul de fond
  const s=[0,0,0],q=[0,0,0];
  for(let i=0;i<d.length;i+=4)for(let j=0;j<3;j++){s[j]+=d[i+j];q[j]+=d[i+j]*d[i+j]}
  const vari=s.map((x,j)=>q[j]/(W*H)-(x/(W*H))**2),canal=vari.indexOf(Math.max(...vari));
  for(let i=0;i<v.length;i++)v[i]=d[i*4+canal];
  return {v,W,H,m};
}
function panza({v,W,H,m},fn){
  const c=document.createElement("canvas");c.width=W+2*m;c.height=H+2*m;
  const g=c.getContext("2d"),img=g.createImageData(W,H);
  for(let i=0;i<v.length;i++){const x=fn(i);img.data[4*i]=img.data[4*i+1]=img.data[4*i+2]=x;img.data[4*i+3]=255}
  g.fillStyle=fn(0)>127?"#fff":"#000";g.fillRect(0,0,c.width,c.height);g.putImageData(img,m,m);return c;
}
/* alb-negru cu prag local: rezistă la umbre și reflexii */
function local({v,W,H},invers){
  const S=new Float64Array((W+1)*(H+1)),r=18,out=new Uint8ClampedArray(W*H);
  for(let y=0;y<H;y++){let rand=0;for(let x=0;x<W;x++){rand+=v[y*W+x];S[(y+1)*(W+1)+x+1]=S[y*(W+1)+x+1]+rand}}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const a=Math.max(0,x-r),b=Math.min(W,x+r+1),c=Math.max(0,y-r),e=Math.min(H,y+r+1);
    const med=(S[e*(W+1)+b]-S[c*(W+1)+b]-S[e*(W+1)+a]+S[c*(W+1)+a])/((b-a)*(e-c));
    const p=v[y*W+x];
    out[y*W+x]=(invers?p>med+14:p<med-14)?0:255;
  }
  return out;
}
/* mai multe variante ale aceleiași zone; se păstrează cea citită cel mai bine */
function variante(sursa,zona){
  const g=gri(sursa,zona);
  let s=0;for(const x of g.v)s+=x;
  const inchis=s/g.v.length<128;
  const a=local(g,inchis),b=local(g,!inchis);
  return [()=>panza(g,i=>inchis?255-g.v[i]:g.v[i]),()=>panza(g,i=>a[i]),()=>panza(g,i=>b[i]),()=>panza(g,i=>inchis?g.v[i]:255-g.v[i])];
}
/* cât de credibil e un text: ingrediente cunoscute contează mult mai mult decât siguranța motorului */
function scor(text,confidence){
  const r=analizeaza(text,[]);
  return r.ing.length*40+confidence+(/ingredient/i.test(text)?60:0)-r.necunoscute.length*3;
}
