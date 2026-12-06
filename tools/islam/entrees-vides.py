#!/usr/bin/env python3
"""Crée une entrée vide dans content/islam/hadiths.json pour chaque hadith cité dans les leçons islam-az qui n'en a pas.
Les entrées vides s'affichent « sera ajouté prochainement » ; on les complète ensuite (texte, explication, authenticité)."""
import json, re, glob
F = 'content/islam/hadiths.json'
NOMS = {'bukhari': 'Sahih al-Bukhari', 'muslim': 'Sahih Muslim', 'tirmidhi': 'Jami at-Tirmidhi', 'abu dawud': 'Sunan Abu Dawud', 'nasaï': "Sunan an-Nasa'i", 'ibn majah': 'Sunan Ibn Majah'}
CLE = {'abu dawud': 'abudawud', 'nasaï': 'nasai', 'ibn majah': 'ibnmajah'}
h = json.load(open(F, encoding='utf-8')); ids = {x['id'] for x in h}; n = 0
for f in glob.glob('content/enseignements/islam-az/*.json'):
    t = open(f, encoding='utf-8').read()
    for m in re.finditer(r'(Bukhari|Muslim|Abu Dawud|Tirmidhi|Nasaï|Ibn Majah),?\s(?:numéro|n°)\s?(\d{1,5})', t, re.I):
        k = m.group(1).lower(); rec = CLE.get(k, k); id_ = f'{rec}-{m.group(2)}'
        if id_ in ids: continue
        ids.add(id_); n += 1
        h.append({'id': id_, 'recueil': rec, 'recueil_nom': NOMS[k], 'numero': int(m.group(2)), 'theme': 'À classer', 'texte': '', 'explication': [], 'authenticite': ''})
json.dump(h, open(F, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); open(F, 'a').write('\n'); print(n, 'entrées vides ajoutées')
