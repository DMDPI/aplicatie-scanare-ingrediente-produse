#!/usr/bin/env python3
"""Face euri.js: lista oficială UE a aditivilor + codurile E din euri_in_plus.txt.
Folosire: python3 unelte/euri.py AAAALLZZ   (data variantei consolidate a Regulamentului 1333/2008, de ex. 20260818)
Textul se ia de la Oficiul pentru Publicații al UE, în română."""
import html,json,os,re,sys,urllib.request
D=os.path.dirname(os.path.abspath(__file__));data=sys.argv[1]
class R(urllib.request.HTTPRedirectHandler):   # trimiterea finală vine pe http; o cerem pe https
    def redirect_request(s,q,f,c,m,h,u): return super().redirect_request(q,f,c,m,h,u.replace('http://','https://'))
q=urllib.request.Request('https://publications.europa.eu/resource/celex/02008R1333-'+data,headers={'Accept':'application/xhtml+xml','Accept-Language':'ron'})
t=urllib.request.build_opener(R).open(q,timeout=100).read().decode('utf8')
r=[]
for tr in re.findall(r'<tr\b.*?</tr>',t,re.S):
    c=[re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',x))).strip() for x in re.findall(r'<td\b.*?</td>',tr,re.S)]
    if len(c)==2 and re.match(r'E ?\d{3,4}',c[0]): r.append(c)
# partea B: de la al doilea "E 100" (primul e într-un tabel mai scurt) până la E 1521
i=[k for k,c in enumerate(r) if c[0]=='E 100'][1];j=[k for k,c in enumerate(r) if c[0]=='E 1521'][0]
ue={}
for cod,n in r[i:j+1]:
    m=re.match(r'E ?(\d+[a-z]?)',cod);ue.setdefault('E'+m[1],re.sub(r'\s*\(\s*\*?\d+\s*\)','',n).strip().replace('′',"'").replace('aciziir','acizii'))
assert 300<len(ue)<420,len(ue)
S={'ue':'Aditiv autorizat în UE în limite stabilite.','n':'Nu este autorizat ca aditiv alimentar în UE.','i':'Nu este pe lista de aditivi a UE; se poate folosi ca ingredient sau în alt scop.','e':'În UE enzimele au reguli separate și nu sunt pe lista de aditivi.'}
rows=[]
for l in open(D+'/euri_in_plus.txt',encoding='utf8'):
    if not l.strip() or l[0]=='#': continue
    p=[x.strip() for x in re.split(r' ;(?= |$)',l.rstrip('\n'))];p+=['']*(8-len(p))
    cod,n,risc,rol,ef,bo,st,tg=p
    assert (cod in ue)==(st=='ue') or (cod in ue and st not in S),(cod,st)
    assert rol and risc in '012' and st,l
    rows.append([cod,n,int(risc),rol,ef,bo,S.get(st,st),tg])
z=data[6:]+'.'+data[4:6]+'.'+data[:4]
with open(D+'/../euri.js','w',encoding='utf8') as f:
    f.write('/* făcut de unelte/euri.py. Lista UE: Regulamentul (CE) nr. 1333/2008, anexa II partea B, varianta consolidată din '+z+' */\n')
    f.write('const UE_DATA='+json.dumps(z)+';\nconst UE='+json.dumps(ue,ensure_ascii=False).replace('", "','",\n"')+';\nDB.push(\n'+',\n'.join(json.dumps(x,ensure_ascii=False) for x in rows)+');\n'+open(D+'/euri_final.js',encoding='utf8').read())
print(len(ue),'autorizate;',len(rows),'coduri adăugate')
