/* Numele produsului, din textul de pe ambalaj: denumirea stă de obicei chiar înainte de "Ingrediente:". */
const FEL=/^(bautur|suc |nectar|apa (minerala|plata)|biscui|covrig|grisin|napolitan|ciocolat|figurin|cacao|pudra|cafea|ceai|infuzie|cereale|musli|granola|fulgi|faina|malai|gris|orez|paste|taitei|spaghet|paine|toast|cozonac|chec|prajitur|tort|croissant|briose|inghetat|iaurt|kefir|lapte|branz|cascaval|telemea|unt|smantana|frisca|ulei|margarin|maionez|mustar|ketchup|sos |supa|ciorba|bors|conserv|pate|salam|carnat|sunca|parizer|crenvurst|cremvurst|pastrama|carne|piept|file|peste|ton |sardin|macrou|gem|dulceat|miere|zahar|sare|otet|gelatin|praf |drojdie|budinc|desert|bomboane|jeleu|guma|dropsuri|chipsuri|snack|pufulet|sticksuri|nuci|migdale|caju|fistic( |$)|rondele|turte|rulad|batoane|expandate|alune|arahide|mix|amestec|seminte|fructe|legume|mazare|fasole|linte|naut|porumb|popcorn|rosii|bulion|pasta de|masline|murat|castravet|halva|rahat|baton|crema|glazura|sirop|ovaz|terci|inlocuitor|indulcitor|condiment|sampon|gel |sapun|lotiune|deodorant|antiperspirant|balsam|detergent|dezinfectant|solutie|inalbitor|spray|unguent|supliment|produs|preparat|keks|kakao|cake|biscotti|cookies|mjesavin|mesavin|caj )/;
const NUNUME=/\b(timp\w*|cuptor\w*|preparare\w*|ingredient\w*|sastojci|sestavine|contine|valoare|valori|declarat\w*|informat\w*|nutrition\w*|energ\w*|kcal|kj|proteine|glucide|grasimi|sare[: ]|se (toarna|adauga|amesteca|pastreaza|fierbe|lasa|pot|poate)|a se|inainte|dupa|trebuie|pentru a|pastra\w*|depozit\w*|fabrica\w*|produs (in|de|pentru|si)|produsul|producator|distribui\w*|importa\w*|consum\w*|expir\w*|lot|tel|srl|str|cod|www|peel|reseal|lift|flap|strip|recoman\w*|portii|portie|adult\w*|regulament\w*|pachet\w*|sfat\w*|sugesti\w*|ambalat\w*|prodotto|made|hranjive|hranilna|vrednost|kontroliran\w*|cuvati|atmosfer\w*)\b/;
const ANTET_RO=/[il1|]?ngredi?ente?\s*[:;.]/;
const PREFIX=/^\W?(?:\p{Lu}?(?:RO|HR|SI|SLO|SR|RS|HU|MD|EN|ENG|IT|BG))(?=\W|\p{Lu}\p{Ll}|\p{Lu}{4})[\s:)\]\-]*/u;
/* literele pe care cititorul le încurcă și cuvintele scrise fără diacritice */
function numeCurat(s){
  s=s.replace(/^[\s·•*\-–.,:;]+|[\s·•*\-–.,:;]+$/g,"").replace(/[äãáåà]/g,"ă").replace(/[ÄÃÁÅÀ]/g,"Ă").replace(/\s+/g," ").trim();
  if(s===s.toUpperCase()) s=s.toLowerCase();
  s=s.replace(/\p{L}+/gu,w=>{const d=DIA[norm(w)];return d?(w[0]===w[0].toUpperCase()?d[0].toUpperCase()+d.slice(1):d):w});
  return s.charAt(0).toUpperCase()+s.slice(1);
}
function notaNume(s){
  const n=norm(s).replace(/\s+/g," ").trim();
  if(n.length<4||n.length>95||/\d ?%/.test(n)||NUNUME.test(n)||(n.match(/[a-z]/g)||[]).length<n.replace(/ /g,"").length*.75) return 0;
  return /^supliment|^produs/.test(n)?2:FEL.test(n)?4:1;
}
/* {nume, nota} dintr-o poză; nota: 4+ sigur, 1 nesigur. */
function numeDinPoza(R){
  // "I" mare se citește des "l" ("laurt")
  R=R.map(r=>r.map(p=>({...p,text:p.text.replace(/\bl(?=aurt|nghețat|nghetat|nfuzi|ndulcitor|nstant)/g,"I")})));
  const P=R.flat().map(q=>({text:q.text,x:(q.x0+q.x1)/2,w:q.x1-q.x0,y:q.c,h:q.h/.6})),out=[],scurt=s=>s.split(/ \(| - |·/)[0],prop=s=>s.split(/[.!](?=\s|\p{Lu}|$)/u);
  const pune=(s,x,ro)=>{s=scurt(s.replace(PREFIX,""));if(!/^\s*[a-zăâîșț]/.test(s)) out.push([s,x,ro])};
  for(const p of P){
    // "RO Cacao cu conținut redus de grăsime (…": textul românesc începe cu denumirea
    if(/^\W?RO\W{0,2}\p{Lu}\p{L}/u.test(p.text)&&!/^\W?ROM/.test(p.text)) pune(prop(p.text)[0],4,true);
    const n=norm(p.text),ro=n.search(ANTET_RO),m=ro>=0?ro:n.search(ANTET);if(m<0) continue;
    // "… (RO) PRODUS „ADI” - CU ULEI DE PALMIER • Ingrediente:"
    const lim=ro>=0&&p.text.slice(0,m).match(/^.*[(\[]RO[)\]]\s*(.{4,80})$/);
    if(lim) out.push([lim[1].replace(/[·•"„“”]|\s[-–]\s/g," "),6,true]);
    const bonus=ro>=0?3:1,st=q=>q.x-q.w/2;
    if(m>3) for(const x of prop(p.text.slice(0,m))) pune(x,bonus+1,ro>=0);
    // rândurile lipite deasupra, pe aceeași coloană
    let jos=p,bloc=[];
    const rand=q=>P.filter(z=>z===q||(Math.abs(z.y-q.y)<q.h*.35&&Math.abs(z.h/q.h-1)<.3&&Math.abs(z.x-q.x)-(z.w+q.w)/2<q.h*.9)).sort((a,b)=>a.x-b.x).map(z=>z.text).join(" ");
    for(let i=0;i<3;i++){
      const sus=P.filter(q=>q!==p&&!bloc.includes(q)&&q.y<jos.y-jos.h*.4&&jos.y-q.y<Math.max(jos.h,q.h)*2&&st(q)<jos.x&&q.x+q.w/2>st(jos)&&Math.abs(st(q)-st(jos))<jos.h*8).sort((a,b)=>b.y-a.y)[0];
      if(!sus) break;
      bloc.unshift(sus);jos=sus;
    }
    bloc.forEach((q,i)=>{
      const sus=bloc[i+1];
      if(sus&&/(^| )(cu|de|din|și|si|sa|s)$|,$/i.test(q.text.trim())) pune(q.text+" "+sus.text,bonus+1,ro>=0);
      for(const x of prop(rand(q))) pune(x,bonus+(sus?0:.5),ro>=0);
    });
  }
  // un rând care începe cu felul produsului, oriunde în poză
  for(const p of P) if(FEL.test(norm(p.text))&&p.text.length<60&&!/[,:]/.test(p.text)&&!nutrient(p.text)) {
    const jos=P.find(q=>q!==p&&q.y>p.y+p.h*.4&&q.y-p.y<Math.max(p.h,q.h)*1.3&&Math.abs(q.h/p.h-1)<.35&&Math.abs(q.x-p.x)<p.h*3&&/^\p{L}[\p{L} ]{3,30}$/u.test(q.text));
    pune(p.text,0,true);
    // denumirea continuă pe rândurile următoare: "Rondele din orez / expandat cu glazură / cu aromă de…"
    let u=p,tot=p.text;
    for(let i=0;i<3&&p.text.length>9;i++){const q=P.find(q=>q!==u&&q.y>u.y+u.h*.4&&q.y-u.y<Math.max(u.h,q.h)*1.6&&Math.abs(q.x-u.x)<u.h*4&&/^[a-zăâîșț][^:\d]{3,40}$/.test(q.text));if(!q) break;tot+=" "+q.text;u=q}
    // "…și strat interior din / LAPTE (55%)": rândul se termină cu o prepoziție, deci denumirea continuă
    if(/ (cu|de|din|si|la)$/.test(norm(tot).trim())){const q=P.find(q=>q!==u&&q.y>u.y+u.h*.4&&q.y-u.y<Math.max(u.h,q.h)*1.6&&Math.abs(q.x-u.x)<Math.max(u.w,q.w)*.5);if(q) tot+=" "+prop(q.text)[0].split("(")[0].trim()}
    if(tot!==p.text) pune(tot,1,true);
    if(jos&&p.text.length<20) pune(p.text+" "+jos.text,.5,true);
  }
  let b=null;
  for(const [s,x,ro] of out){const c=numeCurat(s),k=notaNume(c);if(k&&(k>1||x)&&(!b||k+x>b.nota)) b={nume:c,nota:k+x,ro}}
  if(b&&!b.ro){ // denumire în altă limbă: punem și traducerea, dacă o știm
    const g=/orasast|jezgrast/.test(norm(b.nume))?[[1,"amestec de nuci"]]:dinDictionar(norm(b.nume)).filter(x=>x[0]);
    if(g.length) b.nume=frumos(g[0][1]).replace(/^./,x=>x.toUpperCase())+" ("+b.nume+")";
  }
  return b;
}
/* poza din față (fără listă și fără tabel): textul cel mai mare */
function numeDinFata(R){
  const P=R.flat().filter(p=>/\p{L}{3}/u.test(p.text)&&p.text.length<40&&!/\d{3}|[:\/]/.test(p.text)&&!NUNUME.test(norm(p.text)));if(!P.length) return null;
  const m=Math.max(...P.map(p=>p.h));
  const s=P.filter(p=>p.h>=m*.45||(p.h>=m*.2&&FEL.test(norm(p.text)))).sort((a,b)=>b.h-a.h).slice(0,3).sort((a,b)=>a.c-b.c).map(p=>numeCurat(p.text));
  return {nume:s.join(" ").slice(0,80),nota:9};
}
/* dacă pe ambalaj nu se vede numele: după ingredientul principal */
function numeDinIngrediente(r,text){
  const m=(text||"").match(/ingrediente\s*:\s*([^,(:]*?)\s*(?:min\.?\s*)?(\d+(?:[.,]\d+)?)\s*%/i);
  if(m&&parseFloat(m[2])>=90&&m[1].trim().length>3) return numeCurat(m[1].replace(/\s+/g," ").replace(/ min\.?$/,""));
  const g=[...r.ing].sort((a,b)=>a.pos-b.pos).filter(i=>!/^(ap[ăa]|aqua)$/i.test(i.afisat));
  if(!g.length||r.tip!=="aliment") return null;
  const n=g.map(i=>i.afisat.split(",")[0]);
  return n.length===1?n[0]:"Produs cu "+n.slice(0,2).join(" și ").toLowerCase();
}
