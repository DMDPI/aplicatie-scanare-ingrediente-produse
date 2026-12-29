"""Face db3.js (din ingrediente.txt) și dictionar.js (din taxonomiile Open Food Facts, licență ODbL).
Folosire: python3 genereaza.py FOLDER_CU_TAXONOMII
Fișierele ingredients.txt, additives.txt, vitamins.txt, minerals.txt sunt la
https://github.com/openfoodfacts/openfoodfacts-server/tree/main/taxonomies"""
import re,sys,json,subprocess,unicodedata,os
AICI=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(AICI)+'/';OFF=sys.argv[1]+'/'
LIMBI="en hr bs sr sl hu tr it de fr es pt nl pl cs sk sq la xx".split()
MAPA=str.maketrans({'ı':'i','đ':'d','ł':'l','ß':'ss','ø':'o','æ':'ae','œ':'oe','ţ':'ț','ş':'ș'})
def norm(s):
    s=unicodedata.normalize('NFD',s.lower().translate(MAPA)); return ''.join(c for c in s if not 0x300<=ord(c)<=0x36f)
def canon(s):
    s=re.sub(r"[^a-z0-9.]+"," ",norm(s)); return re.sub(r"\s+"," ",re.sub(r"\b(de|din|cu)\b"," ",s)).strip()
def citeste(f):
    E={}
    def gata(bl):
        par=[];nume={};idn=None;prop={}
        for l in bl:
            if l[0]=='<':
                m=re.match(r'<\s*([a-z]{2}):\s*(.+)',l)
                if m: par.append((m[1],canon(m[2])))
                continue
            m=re.match(r'([a-z]{2}):\s*(.*)$',l)
            if m:
                v=[x.strip() for x in re.split(r'(?<!\\),',m[2]) if x.strip()]
                if v:
                    idn=idn or (m[1],v[0]); nume.setdefault(m[1],[]).extend(v)
                continue
            m=re.match(r'(\w+):en:\s*(.*)$',l)
            if m: prop[m[1]]=m[2]
        if idn: E[idn]=(par,nume,prop)
    bl=[]
    for l in open(OFF+f,encoding='utf8'):
        l=l.rstrip('\n')
        if l.startswith('#') or re.match(r'(stopwords|synonyms):',l): continue
        if l.strip(): bl.append(l)
        elif bl: gata(bl);bl=[]
    if bl: gata(bl)
    return E

# 1. ingredientele noi, în română
randuri=[];legaturi={}
for l in open(AICI+'/ingrediente.txt',encoding='utf8'):
    if l[0]=='#' or not l.strip(): continue
    c=[x.strip() for x in re.split(r'\s;(?=\s|$)',l.rstrip('\n'))]
    assert 6<=len(c)<=8,(len(c),l[:60]); c+=['']*(7-len(c))
    ro=[]
    for n in c[0].split('|'):
        a,_,b=n.partition('=');a=a.strip();ro.append(a)
        for e in filter(None,b.split(',')): legaturi[canon(e)]=a
    randuri.append(["","|".join(ro),int(c[1])]+c[2:7])
open(R+'db3.js','w',encoding='utf8').write("/* făcut de unelte/genereaza.py din unelte/ingrediente.txt */\nDB.push(\n"+",\n".join(json.dumps(r,ensure_ascii=False) for r in randuri)+");\n")
for l in open(AICI+'/legaturi.txt',encoding='utf8'):
    if '=' in l and l[0]!='#':
        a,b=l.strip().split('=')
        for e in b.split(','): legaturi[canon(e)]=a

# 2. dicționarul: nume străine → numele românesc din baza de date
js='const fs=require("fs"),vm=require("vm"),c={};vm.createContext(c);vm.runInContext(["db.js","db3.js"].map(f=>fs.readFileSync("%s"+f,"utf8")).join("\\n")+";this.D=DB",c);console.log(JSON.stringify(c.D.map(r=>[r[0],r[1]])))'%R
own={};cod={}
for c,n in json.loads(subprocess.check_output(['node','-e',js])):
    for x in n.split('|'): own.setdefault(canon(x),x)
    for x in c.split(): cod[x.lower()]=n.split('|')[0]
D={}  # nume canonic → (cheie, etichetă)
def pune(n,cheie,et,prio):
    k=canon(n)
    if len(k)<2 or len(k)>60 or re.search(r'\d ?%',n) or (not re.search('[a-z]',k)): return
    if re.search(r'[^\x00-\u024f\u1e00-\u1eff\u2010-\u201f]',n): return
    if k not in D or prio<D[k][2]: D[k]=(cheie,et,prio)
for e,a in legaturi.items():
    assert canon(a) in own,a
    pune(e,own[canon(a)],'',0)
tot={}
for f in ['ingredients.txt','additives.txt','vitamins.txt','minerals.txt']: tot[f]=citeste(f)
E={};ix={}
for f,x in tot.items():
    for k,v in x.items():
        k2=(f,)+k;E[k2]=v
        for l,ns in v[1].items():
            for n in ns: ix.setdefault((l,canon(n)),k2)
def tinta(k,ad=0,sp=()):
    if k in sp or ad>7: return None
    par,nume,_=E[k]
    for n in nume.get('en',[])[:3]:
        if canon(n) in legaturi: return (ad,own[canon(legaturi[canon(n)])])
    for n in nume.get('ro',[]):
        if canon(n) in own: return (ad,own[canon(n)])
    for l in ('en','xx'):
        for n in nume.get(l,[]):
            m=re.fullmatch(r'[eE]\s?(\d{3,4}[a-f]?)\s?i*',n)
            if m:
                c='e'+m[1].lower()
                if c in cod: return (ad,cod[c])
                if c[:-1] in cod and c[-1].isalpha(): return (ad,cod[c[:-1]])
    for n in nume.get('ro',[]):
        if canon(n) in own: return (ad,own[canon(n)])
    b=None
    for p in par:
        q=ix.get(p)
        if q:
            t=tinta(q,ad+1,sp+(k,))
            if t and (b is None or t[0]<b[0]): b=t
    return b
fara=[]
for k,(par,nume,_) in E.items():
    if re.search(r'\borganic\b|\bfrom\b.*farm',nume.get('en',[''])[0]): continue
    t=tinta(k)
    if not t: fara.append((len(nume),k[2]));continue
    ro=nume.get('ro',[''])[0].translate(MAPA) if t[0] else ''
    if re.match(r'[eE]\s?\d',ro): ro=''
    for n in nume.get('ro',[]): 
        if canon(n) not in own: pune(n,t[1],ro or n.translate(MAPA).lower(),1)
    for l in LIMBI:
        for n in nume.get(l,[]): pune(n,t[1],ro.lower(),2+t[0])
# categorii ("emulgator", "sredstvo za dizanje tijesta"): nu sunt ingrediente, le sărim
for k,(par,nume,_) in citeste('additives_classes.txt').items():
    for l in LIMBI:
        for n in nume.get(l,[]):
            if canon(n) not in D or D[canon(n)][2]>2: D[canon(n)]=('!','',0)
for n in "sredstva za dizanje tijesta,sredstva za dizanje testa,tvari za rahljenje,sredstva za rahljenje,sredstvi za vzhajanje,sredstvo za vzhajanje,sredstvo za tretiranje brasna,sredstvo za obradu brasna,sredstvo za obdelavo moke,antioksidans,antioksidant,vitamini,vitamin,vitamins,vitaminok,vitaminler,mineral,minerali,minerals,mineral elementarno,biljna,u prahu,v prahu".split(','): D[canon(n)]=('!','',0)
# alergenii, în toate limbile
CH={'gluten':'gluten','crustaceans':'crustacee','eggs':'ou','fish':'peste','peanuts':'arahide','soybeans':'soia','milk':'lapte','nuts':'nuci','celery':'telina','mustard':'mustar','sesame seeds':'susan','sulphur dioxide and sulphites':'sulfiti','lupin':'lupin','molluscs':'moluste'}
SARI={'sole','sol','so','cirok','cereales','cereale','brassica','ovos','erdnussol','fruits secs','autres fruits secs','ferments lactiques','fermentos lacteos','fermentos lacticos'}
AL={}
for k,(par,nume,_) in citeste('allergens.txt').items():
    c=CH.get(k[1].lower())
    if c:
        for l in LIMBI:
            for n in nume.get(l,[]):
                x=canon(n)
                if x and x not in SARI and re.search('[a-z]{2}',x) and not re.search(r'[^\x00-\u024f\u1e00-\u1eff]',n): AL.setdefault(c,set()).add(x)
grup={}
for k,(c,et,_) in D.items():
    grup.setdefault(c+(">"+et if et and canon(et)!=canon(c) else ""),[]).append(k)
txt="\n".join(c+"\t"+"|".join(sorted(v)) for c,v in sorted(grup.items()))
txt=txt.replace('`','').replace('\\','')
assert '${' not in txt
open(R+'dictionar.js','w',encoding='utf8').write("/* Nume de ingrediente în alte limbi → numele din baza de date. Făcut de unelte/genereaza.py din taxonomiile\n   Open Food Facts (https://world.openfoodfacts.org), sub licența Open Database License (ODbL) 1.0. */\nconst DICT=`"+txt+"`;\nconst DICT_ALERGENI="+json.dumps({k:"|".join(sorted(v)) for k,v in AL.items()},ensure_ascii=False)+";\n")
fara.sort(reverse=True)
print(len(randuri),'rânduri noi,',len(own),'nume românești,',len(D),'nume în dicționar,',len(txt.encode())//1024,'KB; nelegate',len(fara))
if '-v' in sys.argv: print('; '.join(n for _,n in fara[:400]))
