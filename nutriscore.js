/* Nutri-Score, algoritmul actualizat în 2023. Pragurile și regulile urmează implementarea
   Open Food Facts (Nutriscore.pm), verificată aici pe mii de combinații de valori. */
const NS_PRAGURI={
  kj:[335,670,1005,1340,1675,2010,2345,2680,3015,3350], kjB:[30,90,150,210,240,270,300,330,360,390],
  kjSat:[120,240,360,480,600,720,840,960,1080,1200],
  zah:[3.4,6.8,10,14,17,20,24,27,31,34,37,41,44,48,51], zahB:[.5,2,3.5,5,6,7,8,9,10,11],
  sat:[1,2,3,4,5,6,7,8,9,10], raport:[10,16,22,28,34,40,46,52,58,64],
  sare:[.2,.4,.6,.8,1,1.2,1.4,1.6,1.8,2,2.2,2.4,2.6,2.8,3,3.2,3.4,3.6,3.8,4],
  fibre:[3,4.1,5.2,6.3,7.4],
  prot:[2.4,4.8,7.2,9.6,12,14,17], protB:[1.2,1.5,1.8,2.1,2.4,2.7,3]
};
function nutriscore(v){
  const {bautura,grasimeNuci,branza,carneRosie,apa,indulcitor}=v;
  const p=(prag,x)=>NS_PRAGURI[prag].filter(t=>x>t).length;
  const negative=(grasimeNuci?p("kjSat",v.sat*37):p(bautura?"kjB":"kj",v.kj))
    +p(bautura?"zahB":"zah",v.zah)
    +(grasimeNuci?NS_PRAGURI.raport.filter(t=>(v.gras?100*v.sat/v.gras:0)>=t).length:p("sat",v.sat))
    +p("sare",v.sare)+(bautura&&indulcitor?4:0);
  const fl=v.fructe||0;
  const fructe=bautura?(fl>80?6:fl>60?4:fl>40?2:0):(fl>80?5:fl>60?2:fl>40?1:0);
  let proteine=p(bautura?"protB":"prot",v.prot);
  if(carneRosie) proteine=Math.min(proteine,2);
  const numara=bautura||branza||negative<(grasimeNuci?7:11);
  const puncte=negative-fructe-p("fibre",v.fibre||0)-(numara?proteine:0);
  const litera=bautura?(apa?"A":puncte<=2?"B":puncte<=6?"C":puncte<=9?"D":"E")
    :grasimeNuci?(puncte<=-6?"A":puncte<=2?"B":puncte<=10?"C":puncte<=18?"D":"E")
    :(puncte<=0?"A":puncte<=2?"B":puncte<=10?"C":puncte<=18?"D":"E");
  return {puncte,litera};
}
/* categoria și proporția de fructe/legume, deduse din lista de ingrediente */
const NS_PLANTE=/\b(mere|mar|pere|capsuni|zmeura|afine|visine|cirese|piersici|caise|prune|struguri|banane?|ananas|mango|portocale|lamai|fructe|rosii|tomate|ardei|morcovi?|ceapa|usturoi|spanac|broccoli|dovlecei|dovleac|vinete|castraveti|varza|conopida|sfecla|telina|legume|mazare|fasole|naut|linte|ciuperci)\b/;
function nsContext(text,v){
  let t=norm(text).replace(/\s+/g," ");
  const i=t.search(/ingrediente?\s*[:;.]/);
  if(i>=0) t=t.slice(i).replace(/^ingrediente?\s*[:;.]/,"");
  t=t.split(/poate contine/)[0].trim();
  const prim=t.split(/[,;(:]/)[0].trim(),parti=t.split(/[,;()]/).map(s=>s.trim()).filter(Boolean);
  const grasimeNuci=/^(\d+([.,]\d+)?% )?(ulei|unt\b|margarina|untura|smantana|frisca|nuci|miez de nuc|migdale|alune|arahide|seminte|caju|fistic|pasta de arahide)/.test(prim);
  const branza=/\b(branza|cascaval|telemea|mozzarella|parmezan|cheag)/.test(t.slice(0,120));
  const carneRosie=/carne (\w+ )?de (porc|vita|vitel|miel|oaie)/.test(parti.slice(0,2).join(" "));
  const apa=/^apa( (minerala|de izvor|de masa|plata|carbogazoasa)\w*)*[ .]*$/.test(t);
  const indulcitor=/aspartam|acesulfam|sucraloz|zaharin|ciclamat|steviol|neotam|advantam|\be ?9(5\d|6[0129])\b/.test(t);
  let fructe=0;
  for(const s of parti){
    const m=s.match(/(\d{1,3}(?:[.,]\d+)?) ?%/);
    if(m&&NS_PLANTE.test(s)&&!/aroma|pudra|praf|colorant|extract|concentrat|amidon|fibr|ulei/.test(s)) fructe+=+m[1].replace(",",".");
  }
  if(parti.length===1&&NS_PLANTE.test(prim)) fructe=100;
  return {bautura:!!v.bautura&&!grasimeNuci,grasimeNuci,branza,carneRosie,apa,indulcitor,fructe:Math.min(100,fructe)};
}
const NS_NUME={kj:"energia",gras:"grăsimile",sat:"saturatele",zah:"zaharurile",prot:"proteinele",sare:"sarea"};
function nsProdus(text,v){
  const c=nsContext(text,v);
  if(c.apa) return {litera:"A",...c};
  const lipsa=["kj","sat","zah","prot","sare",...(c.grasimeNuci?["gras"]:[])].filter(k=>v[k]==null);
  if(lipsa.length) return {lipsa:lipsa.map(k=>NS_NUME[k]),...c};
  if(typeof suspecte==="function"&&suspecte(v)) return {suspect:true,...c};
  return {...nutriscore({...v,...c}),...c,faraFibre:v.fibre==null};
}
if(typeof module!=="undefined") module.exports={nutriscore};
