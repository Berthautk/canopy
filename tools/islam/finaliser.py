#!/usr/bin/env python3
"""Met plan.json et niveaux.json (maturite-5) en phase avec les leçons présentes dans content/enseignements/islam-az."""
import json,glob,os
ids={os.path.basename(f)[:-5] for f in glob.glob('content/enseignements/islam-az/*.json')}
p=json.load(open('tools/islam/plan.json')); par={l['titre']:l['id'] for pa in p for l in pa['lecons']}
for pa in p:
    for l in pa['lecons']: l['ecrite']=l['id'] in ids
json.dump(p,open('tools/islam/plan.json','w'),ensure_ascii=False,indent=1)
n=json.load(open('content/series/niveaux.json'))
for niv in n['niveaux']:
    if niv.get('id')=='maturite-5':
        for g in niv['groupes']:
            for e in g['plan']:
                i=e.get('id') or par.get(e['titre']); e['id']=i if i in ids else None
            g['enseignements']=[e['id'] for e in g['plan'] if e['id']]
json.dump(n,open('content/series/niveaux.json','w'),ensure_ascii=False,indent=2)
print(len(ids),'leçons')
