#!/usr/bin/env python3
"""Ajoute une entrée vide à content/islam/hadiths.json, à compléter à la main.
  ajouter-hadith.py <recueil> <numero> <theme>
  ex. : ajouter-hadith.py bukhari 5133 "Le mariage d'Aïcha"
Recueils : bukhari, muslim, tirmidhi, abudawud, nasai, ibnmajah.
Le texte, l'explication et l'authenticité restent vides : on les écrit après avoir lu le hadith avec
  python3 tools/islam/cherche.py h <recueil> <numero> [fr]
Une entrée au texte vide s'affiche dans l'application avec « Ce hadith sera ajouté prochainement »."""
import json, os, sys
NOMS = {'bukhari': 'Sahih al-Bukhari', 'muslim': 'Sahih Muslim', 'tirmidhi': 'Jami at-Tirmidhi',
        'abudawud': 'Sunan Abu Dawud', 'nasai': "Sunan an-Nasa'i", 'ibnmajah': 'Sunan Ibn Majah'}
FICHIER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'content', 'islam', 'hadiths.json')
def main(a):
    if len(a) < 3 or a[0] not in NOMS or not a[1].isdigit():
        sys.exit(__doc__)
    recueil, numero, theme = a[0], int(a[1]), ' '.join(a[2:])
    liste = json.load(open(FICHIER, encoding='utf-8')) if os.path.exists(FICHIER) else []
    id_ = f'{recueil}-{numero}'
    if any(h['id'] == id_ for h in liste):
        sys.exit(f'{id_} existe déjà.')
    liste.append({'id': id_, 'recueil': recueil, 'recueil_nom': NOMS[recueil], 'numero': numero, 'theme': theme,
                  'texte': '', 'explication': [], 'authenticite': ''})
    os.makedirs(os.path.dirname(FICHIER), exist_ok=True)
    json.dump(liste, open(FICHIER, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'Entrée vide ajoutée : {id_}. À compléter dans content/islam/hadiths.json.')
main(sys.argv[1:])
