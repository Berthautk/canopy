"""Construit un enseignement « Qui est Jésus-Christ ? » (même format que tools/islam/construire.py).
    import sys; sys.path.insert(0,'tools/titres'); from bati import sec, ecrire
Items : « # xxx » = sous-titre ; « @Livre 1:1 » = verset ; sinon paragraphe."""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'islam'))
from construire import sec, mots  # tools/islam
def ecrire(id_, titre, resume, base, image, objectifs, intro, sections, sujets, questions, devoir, dossier='content/enseignements/affermissement',
           serie='Qui est Jésus-Christ ?', theme='Découvrir Jésus', source="Enseignement rédigé pour Yeshaya, à relire par un pasteur.", prieres=None):
    os.makedirs(dossier, exist_ok=True); n = mots(intro, sections)
    d = {'id': id_, 'titre': titre, 'serie': serie, 'theme': theme, 'auteur': 'Yeshaya', 'resume': resume, 'image': image,
         'verset_de_base': base, 'lecture_minutes': max(10, round(n / 130)), 'objectifs': objectifs, 'introduction': intro, 'sections': sections,
         'sujets': [{'titre': a, 'texte': b} for a, b in sujets],
         'questions': [{'question': q, 'choix': c, 'reponse': r, 'explication': e, 'section': str(s)} for q, c, r, e, s in questions],
         'devoir': devoir, 'prieres_liees': prieres or [], 'source': source, 'date_ajout': '2026-12-07', 'relu': False}
    with open(f'{dossier}/{id_}.json', 'w', encoding='utf-8') as f: json.dump(d, f, ensure_ascii=False, indent=1); f.write('\n')
    print(id_, n, 'mots', d['lecture_minutes'], 'min')
