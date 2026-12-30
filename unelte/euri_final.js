/* numele oficiale se recunosc și ele pe etichetă, dacă nu le aveam deja */
{
  const curat=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""),are=new Set(DB.flatMap(r=>r[1].split("|").map(curat))),rand={};
  for(const r of DB) for(const c of r[0].split(" ")) rand[c]??=r;
  const mai_multe=new Set("E110 E120 E122 E124 E132 E140 E160c E162 E466 E468 E469".split(" "));
  for(const [c,n] of Object.entries(UE)) for(let x of mai_multe.has(c)?n.split(/, |\//):[n]){
    x=x.replace(/\s*\([^)]*\)/g,"").trim().toLowerCase();
    if(rand[c]&&!x.includes(",")&&!are.has(curat(x))){are.add(curat(x));rand[c][1]+="|"+x}
  }
}
