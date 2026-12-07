#!/usr/bin/env python3
"""Met une image de public/assets/islam/ dans chaque section des leçons islam-az (sans répéter dans une leçon, ni la couverture)."""
import json, glob, re
A='/assets/islam/'
R=[(r'idole|avant l.islam|païen|polyth',['idoles-marche','idoles-priere']),
(r'ablution|pur|impur|toilette',['ablutions']),
(r'ramadan|jeûn',['ramadan-famille','croissant-mosquee']),
(r'tabaski|mouton|sacrifice',['mouton-tabaski']),
(r'pèlerin|hajj|kaaba|mecque',['hajj-kaaba','kaaba-foule']),
(r'prière|prier|salat',['priere-rangs','hommes-priere-afrique']),
(r'coran|sourate|récit|réciter',['coran-pupitre','coran-lanterne','enfant-coran']),
(r'hadith|savant|recueil|livre|écol',['livres-lanterne','coran-pupitre']),
(r'aïcha|enfant|poupée|petite',['enfant-poupee','filles-lisent','fille-reve']),
(r'femme|mariage|épous|voile',['femme-voilee','trois-femmes','mere-fille-livre','quatre-filles']),
(r'marabout|amulette|confrérie|soufi|chapelet|saint',['lanterne-chapelet','hommes-priere-afrique']),
(r'mosquée|médine|calife|chiite|sunnite',['mosquee-medine','mosquee-blanche']),
(r'fête|croissant|lune|calendrier',['croissant-mosquee']),
(r'caravane|conquête|marchand|empire|désert|arabie',['caravane-desert']),
(r'pour le chrétien|parler|conversation|dialogue|voisin|famille|père',['homme-fille','pere-fille','homme-soleil']),
]
MAH=[(r'ange|gabriel|révélation|hira|grotte|iqra|lis|vision|rouleau|livre',['mahomet-ange-grotte','mahomet-ange-livre','mahomet-ange-parle','mahomet-ange-rouleau','mahomet-ange-etreinte','mahomet-grotte-nuit','mahomet-priere-grotte']),
(r'peur|trembl|fuite|doute|fuir',['mahomet-fuite-grotte','mahomet-grotte-prosterne']),
(r'khadija|mariage de|épous|consol|veuve',['mahomet-khadija-console','mahomet-khadija-parle','mahomet-mariage-khadija']),
(r'caravane|jeunesse|marchand|voyage|chameau|bahira|moine|oncle',['mahomet-caravane','mahomet-chameaux-couple']),
(r'bataille|guerre|expédition|combat|badr|uhud|armée|raid',['mahomet-bataille','mahomet-discours-foule']),
(r'conquête|idoles|kaaba|retour à la mecque',['mahomet-kaaba-idoles-brisees','mahomet-kaaba-foule']),
(r'prêch|persécut|mecque|foule|discours|adieu|pèlerinage|appel|clan',['mahomet-predication-foule','mahomet-predication-ville','mahomet-predication-montagne','mahomet-discours-foule']),
(r'mort|dernier|maladie|fin',['mahomet-regard-soleil','mahomet-discours-foule']),
(r'médine|chef|pouvoir|communauté|lois',['mahomet-predication-montagne','mahomet-predication-ville','mahomet-discours-foule'])]
G=['homme-soleil','mosquee-blanche','croissant-mosquee','livres-lanterne','coran-lanterne','mosquee-medine','hommes-priere-afrique','caravane-desert']
for f in sorted(glob.glob('content/enseignements/islam-az/*.json')):
    d=json.load(open(f)); pris={d['image']}; ch=False
    if any(s.get('image_fixe') for s in d['sections']): continue
    for i,s in enumerate(d['sections']):
        if s.get('image','').startswith(A) and s['image'] not in pris and s.get('image_manuelle'): pris.add(s['image']); continue
        t=(s['titre']+' '+' '.join(b.get('sous_titre') or b.get('texte','') for b in s['blocs'])[:500]).lower()
        c=None
        for re_,l in (MAH+R if d['id'].startswith('islam-3-') else R):
            if re.search(re_,s['titre'].lower()) or (re.search(re_,t) and i>0):
                c=next((A+x+'.webp' for x in l if A+x+'.webp' not in pris),None)
                if c: break
        if not c: c=next((A+x+'.webp' for x in G if A+x+'.webp' not in pris),A+'a-venir.webp')
        pris.add(c)
        if s.get('image')!=c: s['image']=c; ch=True
    if ch:
        json.dump(d,open(f,'w',encoding='utf-8'),ensure_ascii=False,indent=1); open(f,'a').write('\n'); print('images',f.split('/')[-1])
