# Fabrique les pages des jeux (public/jeux/*.html). À relancer seulement si on ajoute un jeu.
import os
D = os.path.join(os.path.dirname(__file__), '..', 'public', 'jeux')
for f, t, extra in (('montee', 'La Montée', ['three.min.js']), ('duel', 'Face-à-face', []), ('voyages', 'Les voyages de Paul', ['carte.js']), ('mystere', 'Le témoin mystère', []), ('fil', "Le fil de l'histoire", []), ('lanternes', 'Les lanternes', []), ('grave', 'Gravé dans mon cœur', []), ('tribunal', 'Le Tribunal de la Parole', []), ('arche', "L'arche de Noé", [])):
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
