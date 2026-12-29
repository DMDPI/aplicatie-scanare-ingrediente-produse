"""Verifică: orice nume din lista de alergeni Open Food Facts aflat în dicționar duce la un rând cu acel alergen."""
import sys,re,json,subprocess
sys.argv=[sys.argv[0],sys.argv[1]]
src=open(__file__.replace('verifica_alergeni','genereaza'),encoding='utf8').read().split('# 1. ingredientele')[0]
exec(src)
js='const fs=require("fs"),vm=require("vm"),c={};vm.createContext(c);vm.runInContext(["db.js","db3.js","dictionar.js"].map(f=>fs.readFileSync("%s"+f,"utf8")).join("\\n")+";this.D=DB;this.T=DICT",c);console.log(JSON.stringify([c.D,c.T]))'%R
DB,T=json.loads(subprocess.check_output(['node','-e',js]))
tag={}
for r in DB:
    for n in r[1].split('|'): tag.setdefault(canon(n),set((r[7] if len(r)>7 else '').split()))
D={}
for l in T.split('\n'):
    a,b=l.split('\t')
    for n in b.split('|'): D[n]=a.split('>')[0]
CH={'gluten':'gluten','crustaceans':'crustacee','eggs':'ou','fish':'peste','peanuts':'arahide','soybeans':'soia','milk':'lapte','nuts':'nuci','celery':'telina','mustard':'mustar','sesame seeds':'susan','sulphur dioxide and sulphites':'sulfiti','lupin':'lupin','molluscs':'moluste'}
rau=0;bun=0
for k,(p,nume,_) in citeste('allergens.txt').items():
    c=CH.get(k[1].lower())
    if not c: continue
    for l,ns in nume.items():
        for n in ns:
            x=canon(n)
            if x in D and D[x]!="!":
                if c in tag[canon(D[x])]: bun+=1
                else: rau+=1;print(c,':',l,n,'→',D[x])
print('corecte',bun,'greșite',rau)
