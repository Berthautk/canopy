#!/usr/bin/env python3
"""Cherche un hadith ou un verset dans les sources locales.
  cherche.py h bukhari 5133 [fr]   -> hadith par numéro (numérotation standard sunnah.com), anglais ou français
  cherche.py q 65 4                -> verset du Coran (français, Hamidullah)
  cherche.py g bukhari "mot mot"   -> recherche de mots (anglais)
Livres : bukhari, muslim, tirmidhi, abudawud, nasai, ibnmajah.
Sources (à télécharger dans SRC_ISLAM, défaut /tmp/claude-0/src-islam) :
  https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/{eng,fra}-{livre}.json
  https://raw.githubusercontent.com/fawazahmed0/quran-api/1/editions/fra-muhammadhameedu.json"""
import json, sys, os
D = os.environ.get('SRC_ISLAM', '/tmp/claude-0/src-islam')
def charge(livre, langue='eng'):
    return json.load(open(f'{D}/{langue}-{livre}.json'))['hadiths']
def main(a):
    if a[0] == 'h':
        langue = 'fra' if len(a) > 3 and a[3] == 'fr' else 'eng'
        n = 0
        for h in charge(a[1], langue):
            # Muslim : la numérotation standard (1422a, 1422b…) est dans arabicnumber (1422.01…)
            ok = int(float(h.get('arabicnumber') or 0)) == int(a[2]) if a[1] == 'muslim' else h['hadithnumber'] == int(a[2])
            if ok:
                n += 1; g = '; '.join(f"{x['name']}: {x['grade']}" for x in h.get('grades', []))
                print(a[1], h.get('arabicnumber'), h.get('reference', ''), g, '\n', h['text'])
        if not n: print('introuvable')
    elif a[0] == 'q':
        for v in json.load(open(f'{D}/coran-fr.json'))['quran']:
            if v['chapter'] == int(a[1]) and (len(a) < 3 or v['verse'] == int(a[2])):
                print(f"{v['chapter']}:{v['verse']}", v['text'])
    elif a[0] == 'g':
        n = 0
        for h in charge(a[1]):
            if all(w.lower() in h['text'].lower() for w in a[2].split()):
                print(h.get('arabicnumber'), '|', h['text'][:260]); n += 1
                if n >= 15: break
main(sys.argv[1:])
