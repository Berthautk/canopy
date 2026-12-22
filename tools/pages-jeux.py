# Fabrique les pages des jeux (public/jeux/*.html). À relancer seulement si on ajoute un jeu.
import os
D = os.path.join(os.path.dirname(__file__), '..', 'public', 'jeux')
R = ['reserve.js', 'infini.js']  # versets et questions sans fin
for f, t, extra in (('montee', 'La Montée', ['three.min.js', *R]), ('duel', 'Face-à-face', R), ('voyages', 'Les voyages de Paul', ['carte.js', *R]), ('mystere', 'Le témoin mystère', R), ('fil', "Le fil de l'histoire", R), ('lanternes', 'Les lanternes', R), ('grave', 'Gravé dans mon cœur', R), ('tribunal', 'Le Tribunal de la Parole', []), ('arche', "L'arche de Noé", []), ('moisson', 'La terre promise', R), ('muraille', 'La muraille', ['three.min.js', 'gens.js', 'decor.js', *R]), ('berger', 'Le bon berger', ['three.min.js', 'gens.js', 'decor.js', *R])):
    s = ''.join(f'<script src="{x}"></script>\n' for x in ['donnees.js', 'socle.js', *extra, f + '.js', 'yeux.js'])
    open(os.path.join(D, f + '.html'), 'w').write(f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{t} · Yeshaya</title>
<meta name="theme-color" content="#141c33">
<link rel="icon" href="/favicon.ico">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="stylesheet" href="socle.css">
</head>
<body>
{s}</body>
</html>
''')
