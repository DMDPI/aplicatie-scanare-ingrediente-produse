#!/usr/bin/env python3
"""Face inci.js: glosarul oficial UE de ingrediente cosmetice + listele de interzise, restricționate, coloranți,
conservanți și filtre UV din Regulamentul (CE) 1223/2009.
Folosire: python3 unelte/inci.py AAAALLZZ [CELEX_GLOSAR]   (data variantei consolidate a regulamentului, de ex. 20260501)"""
import html,json,os,re,sys,unicodedata,urllib.request
D=os.path.dirname(os.path.abspath(__file__));data=sys.argv[1];GL=sys.argv[2] if len(sys.argv)>2 else '32025D1175'
class R(urllib.request.HTTPRedirectHandler):   # trimiterea finală vine pe http; o cerem pe https
    def redirect_request(s,q,f,c,m,h,u): return super().redirect_request(q,f,c,m,h,u.replace('http://','https://'))
def ia(celex):
    if os.environ.get('INCI_LOCAL'): return open(os.environ['INCI_LOCAL']+'/'+celex+'.html',encoding='utf8').read()
    q=urllib.request.Request('https://publications.europa.eu/resource/celex/'+celex,headers={'Accept':'application/xhtml+xml','Accept-Language':'eng'})
    return urllib.request.build_opener(R).open(q,timeout=110).read().decode('utf8')
cl=lambda c:re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>',' ',c))).strip()
rows=lambda s:[[cl(c) for c in re.findall(r'<t[dh]\b.*?</t[dh]>',r,re.S)] for r in re.findall(r'<tr\b.*?</tr>',s,re.S)]
k=lambda s:re.sub('[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()))
G=list(dict.fromkeys(r[1].lower() for r in rows(ia(GL)) if len(r)==2 and r[0].isdigit() and 'TEST2' not in r[1]))
assert len(G)>30000,len(G)
GK={};[GK.setdefault(k(x),x) for x in G]
t=ia('02009R1223-'+data);p={m[1]:m.start() for m in re.finditer(r'ANNEX ([IVX]+)</p>',t)}
A={a:rows(t[p[a]:p[b]]) for a,b in [('II','III'),('III','IV'),('IV','V'),('V','VI'),('VI','VII')]}
def numele(c):
    """toate numele din glosar aflate într-o celulă, cele mai lungi întâi"""
    c=re.sub(r'\( ?\d+ ?\)|\(nano\)',' ',c);w=re.split(r'[\s;]+',c.strip());g=[];i=0
    while i<len(w):
        for j in range(min(len(w),i+9),i,-1):
            x=k(''.join(w[i:j]))
            if len(x)>3 and x in GK and x not in ('hydrogen','glycine','silver'): g.append(GK[x]);i=j;break
        else: i+=1
    return g
L={}   # nume → rând
def pune(n,*r):
    if n not in L: L[n]=list(r)
def doza(s):
    m=re.fullmatch(r'(\d+(?:,\d+)?) ?%(?: ?\(.*\))?',s.strip());return m and m[1]
def principale(a,n):
    R=[]
    for r in A[a]:
        if len(r)>=n and re.match(r'\d+[a-z]*$',r[0]): R.append(r+['']*(10-len(r)))
        elif R and len(r)<n: R[-1][-1]+=' '+' '.join(r)
    return R
CUL={'Red':'roșu','Yellow':'galben','Orange':'portocaliu','Blue':'albastru','Green':'verde','White':'alb','Violet':'violet','Black':'negru','Brown':'maro'}
for r in principale('IV',9):
    c=r[2]
    n=['ci '+x for x in re.findall(r'\b\d{5}\b',c)]+numele(re.sub(r'\b\d{5}(?::\d)?\b',' ',c))
    lim={'Rinse-off':'Permis doar în produse care se clătesc.','Not to be used in products applied on mucous':'Nu e permis pe buze sau mucoase.','Not to be used in eye':'Nu e permis în produsele pentru ochi.'}
    z=next((v for x,v in lim.items() if r[6].startswith(x)),'')
    for x in n: pune(x,0,'Colorant '+CUL.get(r[5],''),'','','Colorant autorizat în cosmetice în UE. '+z,'')
for r in principale('VI',8):
    for x in numele(r[2]): pune(x,0,'Filtru UV','Rar, alergii.','','Filtru autorizat în UE'+(', cel mult '+doza(r[6])+' %' if doza(r[6]) else ', în limite stabilite')+'.','')
for r in principale('V',8):
    for x in numele(re.sub(',',' ; ',r[2]) if r[2].count(',')>1 else r[2]):
        alg=re.search('isothiazol|hydantoin|urea|bronidox|nitro|glutaral|methenamine|hemiformal|iodopropynyl|thimerosal|mercuric|hydroxymethylgly|biguanide|chloroacet',x)
        pune(x,1 if alg else 0,'Conservant','Poate provoca alergie de contact.' if alg else '','Dermatită de contact' if alg else '','Conservant autorizat în UE'+(', cel mult '+doza(r[6])+' %' if doza(r[6]) else ', în limite stabilite')+'.','i' if alg else '')
for r in principale('III',8):
    tot=' '.join(r[5:]);n=numele(r[2] or r[1])
    lim=', cel mult '+doza(r[6])+' %' if doza(r[6]) else ', în condiții stabilite'
    if re.search('hair colou?rants can cause severe|Hair dye substance',tot,re.I): v=[1,'Substanță din vopseaua de păr','Poate provoca alergii puternice. Fă test pe piele înainte.','Alergie de contact','Restricționată în UE'+(', cel mult '+doza(r[6])+' %' if doza(r[6]) else '')+'. Nu e pentru sub 16 ani.','i c']
    elif re.search(r'presence of the substances? ?(or substances)? ?(shall|must) be indicated',tot): v=[1,'Substanță parfumantă alergenă','Poate provoca alergie de contact.','Dermatită de contact','UE obligă declararea ei pe etichetă.','parfum']
    elif re.search(r'Peroxide value|allyl alcohol',tot) or re.search('fragrance',tot): v=[0,'Substanță sau ulei parfumant','Rar, alergii.','','Permis în UE'+lim+'.','']
    elif 'calculated as F' in tot: v=[0,'Fluor anticarie','Nu înghiți pasta.','Fluoroză dacă e înghițit des de copii','Permis în UE în pasta de dinți, cel mult 0,15 % fluor.','']
    else:
        ef=[y for x,y in [('blind','Poate orbi dacă ajunge în ochi.'),('irritat|contact with eyes','Poate irita; evită ochii.'),('allerg|sensiti[sz]','Poate provoca alergii.'),('sunburn|sunlight|UV','Poate sensibiliza la soare.'),('children under|years of age|for children','Nu e pentru copii mici.')] if re.search(x,tot,re.I)]
        v=[1 if ef else 0,'',' '.join(ef[:3]),'','Permis în UE'+lim+' (anexa III).',('i ' if ef else '')+('c' if 'children' in tot else '')]
    for x in n: pune(x,*v)
# interzise: doar potrivirile sigure cu un nume din glosar
NU={'74','216','464','728','904','1128','1146','1205','1383','1515','1720','97'}
for r in A['II']:
    if len(r)<2 or not re.match(r'\d+[a-z]*$',r[0]) or r[0] in NU or 'fragrance' in r[1]: continue
    n=r[1];fp=re.sub(r'\s*\([^()]*\)','',n)
    c=set([n,fp]+re.split(';',fp)+re.findall(r'\(([^()]+)\)',n)+re.findall(r'INCI: ([^\]]+)',n)+[re.sub(r'( and its| and their| and) (salts|esters|derivatives).*','',fp),re.split(r',? when used|, with the exc|, except',fp)[0]]+[x for x in re.split(r', | and ',n) if len(x)>8]+[re.sub(r' and its salts.*','',fp)])
    par='hair dye' in n
    for x in sorted({GK[k(x)] for x in c if k(x) in GK}):
        if par: pune(x,1,'Substanță pentru colorare','','','Interzisă în vopselele de păr în UE.','')
        else: pune(x,2,'Substanță interzisă în cosmetice în UE','Interzisă din motive de siguranță.','','Anexa II a Regulamentului UE 1223/2009.','')
# scrise în anexă doar cu numele chimic
for x in ['retinoic acid','minoxidil','sodium isobutylparaben']:
    L[x]=[2,'Substanță interzisă în cosmetice în UE','Interzisă din motive de siguranță.','','Anexa II a Regulamentului UE 1223/2009.','']
# speciile cu nume românesc
PL={}
for l in open(D+'/plante_ro.txt',encoding='utf8'):
    if l[0]!='#' and '=' in l: a,b=l.strip().split('=');PL[a]=b
spec={' '.join(x.split()[:2]) for x in G}
for l in open(D+'/ingrediente.txt',encoding='utf8'):
    if l[0]=='#': continue
    for x in l.split(' ; ')[0].split('|'):
        a,_,b=x.partition('=')
        for y in b.split(','):
            if len(y.split())==2 and y.strip() in spec: PL.setdefault(y.strip(),a.strip())
PL={a:b for a,b in PL.items() if a in spec}
grup={}
for n,v in L.items(): grup.setdefault(json.dumps(v,ensure_ascii=False),[]).append(n)
z=data[6:]+'.'+data[4:6]+'.'+data[:4]
with open(D+'/../inci.js','w',encoding='utf8') as f:
    f.write('/* făcut de unelte/inci.py. Glosarul UE de ingrediente cosmetice (Decizia 2025/1175) și anexele II-VI ale Regulamentului (CE) nr. 1223/2009, varianta din '+z+' */\n')
    f.write('const COS_DATA='+json.dumps(z)+';\nconst PLANTE='+json.dumps(PL,ensure_ascii=False)+';\n')
    f.write('const INCI='+json.dumps('|'.join(G),ensure_ascii=False)+';\n'+open(D+'/inci_final.js',encoding='utf8').read())
    f.write('/* rânduri noi: numele explicate deja de mână în db2.js rămân cum sunt */\n{const are=new Set(DB_COS.flatMap(r=>r[1].split("|")).map(x=>x.toLowerCase().replace(/[^a-z0-9]/g,"")));\nfor(const [n,...r] of [\n'+',\n'.join(json.dumps(['|'.join(n)]+json.loads(v),ensure_ascii=False) for v,n in grup.items())+']){const l=n.split("|").filter(x=>!are.has(x.replace(/[^a-z0-9]/g,"")));if(!l.length) continue;\n  // la cele restricționate se spune și ce sunt, după felul numelui\n  if(r[1]==="") for(const x of l) DB_COS.push(["",x,r[0],(CLASE_INCI.find(([re])=>re.test(x))||[0,"Ingredient cosmetic"])[1],...r.slice(2)]);\n  else DB_COS.push(["",l.join("|"),...r]);\n}}\n')
print(len(G),'nume;',len(L),'cu reguli UE în',len(grup),'rânduri;',len(PL),'specii')
