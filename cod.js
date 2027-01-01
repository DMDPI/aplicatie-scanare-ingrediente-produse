/* Codul de bare: se citește pe telefon, apoi numărul (doar el) se caută în Open Food Facts (alimente)
   și, dacă nu e acolo, în Open Beauty Facts (cosmetice). */
const BAZE=[["aliment","https://world.openfoodfacts.org/api/v2/product/"],["cosmetic","https://world.openbeautyfacts.org/api/v2/product/"]];
const OFF_CAMPURI="product_name,product_name_ro,brands,ingredients_text_ro,ingredients_text,lang,nutriments,nutriscore_grade,categories_tags,allergens_tags,traces_tags,quantity,serving_size";
/* cifra de control EAN/UPC: o citire greșită a camerei nu trece de ea */
function codValid(c){
  if(!/^(\d{8}|\d{12}|\d{13})$/.test(c)) return false;
  const n=[...c].map(Number).reverse();
  return (n.reduce((s,x,i)=>s+x*(i%2?3:1),0))%10===0;
}
let cititorCod=null;
async function pregatesteCititor(){
  if(cititorCod) return cititorCod;
  const tipuri=["ean_13","ean_8","upc_a","upc_e"];
  if("BarcodeDetector" in self){
    try{
      if((await BarcodeDetector.getSupportedFormats()).includes("ean_13")){
        const d=new BarcodeDetector({formats:tipuri});
        return cititorCod=async c=>(await d.detect(c)).map(x=>x.rawValue);
      }
    }catch(e){}
  }
  await new Promise((ok,nu)=>{const s=document.createElement("script");s.src=new URL("cod/zxing.js",self.BAZA||location.href).href;s.onload=ok;s.onerror=nu;document.head.append(s)});
  await ZXingWASM.prepareZXingModule({overrides:{locateFile:(f,p)=>f.endsWith(".wasm")?new URL("cod/"+f,self.BAZA||location.href).href:p+f},fireImmediately:true});
  return cititorCod=async c=>{
    const d=c.getContext("2d",{willReadFrequently:true}).getImageData(0,0,c.width,c.height);
    return (await ZXingWASM.readBarcodes(d,{formats:["EAN13","EAN8","UPCA","UPCE"],tryHarder:true,maxNumberOfSymbols:4})).map(x=>x.text);
  };
}
async function codDinPanza(c){
  const citeste=await pregatesteCititor();
  return (await citeste(c)).find(codValid)||null;
}
const catreNumar=x=>x===""||x==null||isNaN(x)?undefined:Math.round(+x*100)/100;
/* răspunsul Open Food Facts, în forma folosită de aplicație */
function dinOFF(p,tip="aliment"){
  const n=p.nutriments||{},v={};
  for(const [k,c] of [["kj","energy-kj_100g"],["gras","fat_100g"],["sat","saturated-fat_100g"],["gluc","carbohydrates_100g"],["zah","sugars_100g"],["fibre","fiber_100g"],["prot","proteins_100g"],["sare","salt_100g"]]){
    const x=catreNumar(n[c]);if(x!==undefined) v[k]=x;
  }
  if(v.kj===undefined){const x=catreNumar(n["energy_100g"]);if(x!==undefined) v.kj=x} // energy_100g e în kJ
  const cat=p.categories_tags||[];
  v.bautura=cat.includes("en:beverages")&&!cat.some(c=>/en:(milks|dairy-drinks|plant-based-milk)/.test(c));
  // la cosmetice lista e în nomenclatura INCI, aceeași în orice țară
  const ro=(p.ingredients_text_ro||(tip==="cosmetic"||p.lang==="ro"?p.ingredients_text:"")||"").replace(/_/g,"").trim();
  const marca=(p.brands||"").split(",")[0].trim(),den=(p.product_name_ro||p.product_name||"").trim();
  // "artesana" + "Artesana Iaurt de vacă": marca nu se scrie de două ori
  const nume=(den.toLowerCase().includes(marca.toLowerCase())?den||marca:marca+" "+den).trim().replace(/^\p{Ll}/u,l=>l.toUpperCase());
  const litera=/^[a-e]$/.test(p.nutriscore_grade||"")?p.nutriscore_grade.toUpperCase():null;
  const eticheta={gluten:"gluten",milk:"lapte",eggs:"ou",soybeans:"soia",peanuts:"arahide",nuts:"fructe cu coaja",fish:"peste",crustaceans:"crustacee",molluscs:"moluste","sesame-seeds":"susan",mustard:"mustar",celery:"telina","sulphur-dioxide-and-sulphites":"sulfiti",lupin:"lupin"};
  const lista=t=>(t||[]).map(x=>eticheta[x.replace(/^en:/,"")]).filter(Boolean);
  return {tip,nume,text:ro||(p.ingredients_text?"Ingredients: "+p.ingredients_text.replace(/_/g,"").replace(/^\s*\p{L}+\s*:\s*/u,"").trim():""),altaLimba:!ro&&!!p.ingredients_text,valori:v,litera,alergeni:lista(p.allergens_tags),urme:lista(p.traces_tags),cant:cantitati("cantitate neta "+(p.quantity||"")+" ; portie "+(p.serving_size||""))};
}
/* produsele găsite rămân pe telefon, ca să meargă și fără internet */
async function cautaProdus(cod){
  const memorie=load("coduri",{});
  if(memorie[cod]) return memorie[cod];
  let p=null;
  for(const [tip,adresa] of BAZE){
    const r=await fetch(adresa+cod+".json?fields="+OFF_CAMPURI,{signal:AbortSignal.timeout(15000)});
    if(r.status===404) continue;
    if(!r.ok) throw new Error("server "+r.status);
    const j=await r.json();
    if(j.product){p=dinOFF(j.product,tip);break}
  }
  if(!p) return null;
  memorie[cod]=p;
  const chei=Object.keys(memorie);if(chei.length>200) delete memorie[chei[0]];
  store("coduri",memorie);
  return p;
}
if(typeof module!=="undefined") module.exports={codValid,dinOFF};
