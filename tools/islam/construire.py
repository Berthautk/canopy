"""Construit un enseignement « L'islam de A à Z » (format Yeshaya).
Usage dans un script :
    import sys; sys.path.insert(0, 'tools/islam')
    from construire import sec, ecrire
    S = [sec(1, "Titre du point", ["Jean 3:16"], ["# Sous-titre", "Un paragraphe.", "@Jean 3:16", ...])]
    ecrire(id_='islam-5-7-aicha', titre=..., resume=..., base='Marc 10:14', image='/assets/...webp',
           objectifs=[...], intro="...", sections=S, sujets=[(titre, texte)], questions=[(q, [c1,c2,c3], idx, expl, section)],
           devoir=[...])
Dans les listes d'items : « # xxx » = sous-titre ; « @Livre 1:1 » = verset biblique (texte affiché par l'application) ; sinon paragraphe.
"""
import json, os, re
DOSSIER = 'content/enseignements/islam-az'
def sec(n, titre, refs, items):
    b = []
    for x in items:
        if x.startswith('# '): b.append({'sous_titre': x[2:].strip()})
        elif x.startswith('@'): b.append({'verset': x[1:].strip()})
        else: b.append({'texte': x.strip()})
    return {'numero': str(n), 'titre': titre, 'references': refs, 'blocs': b}
def mots(intro, sections):
    return len(' '.join([intro] + [b.get('texte') or b.get('sous_titre') or '' for s in sections for b in s['blocs']]).split())
def ecrire(id_, titre, resume, base, image, objectifs, intro, sections, sujets, questions, devoir, prieres=None):
    os.makedirs(DOSSIER, exist_ok=True)
    n = mots(intro, sections)
    d = {'id': id_, 'titre': titre, 'serie': "L'islam de A à Z", 'theme': 'Islam', 'auteur': 'Yeshaya',
         'resume': resume, 'image': image, 'verset_de_base': base, 'lecture_minutes': max(10, round(n / 130)),
         'objectifs': objectifs, 'introduction': intro, 'sections': sections,
         'sujets': [{'titre': a, 'texte': b} for a, b in sujets],
         'questions': [{'question': q, 'choix': c, 'reponse': r, 'explication': e, 'section': str(s)} for q, c, r, e, s in questions],
         'devoir': devoir, 'prieres_liees': prieres or [],
         'source': "Enseignement rédigé pour Yeshaya à partir des textes musulmans (Coran, hadiths, biographie de Mahomet), citations vérifiées, à relire par un pasteur.",
         'date_ajout': '2026-12-06', 'relu': False}
    with open(f'{DOSSIER}/{id_}.json', 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1); f.write('\n')
    print(id_, n, 'mots', d['lecture_minutes'], 'min')
