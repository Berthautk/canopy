# Brief : écrire une leçon de « L'islam de A à Z » (Maturité 5)

Tu écris UN enseignement pour l'application Yeshaya, à partir d'un squelette du document `design/documentation/Islam-Claude-AI-source.md` (lignes données dans ta mission). **Lis d'abord les deux leçons modèles validées par l'utilisateur** : `content/enseignements/islam-az/islam-0-introduction.json` et `islam-1-1-comment-islam-s-repandu.json`. Ton style doit être le même. Le script `/tmp/claude-0/s/*/scratchpad/propage.py` n'existe peut-être plus : utilise `tools/islam/construire.py` (`sec`, `ecrire`) comme les modèles.

## Le but
Faire connaître l'islam à partir de ses propres sources (Coran, hadiths, vie de Mahomet) pour que le chrétien perde sa peur, comprenne les musulmans, ait de la compassion, et sache faire connaître **Jésus** (on ne dit pas « faire connaître Dieu » : tout le monde pense déjà connaître Dieu ; on veut que les gens reçoivent Jésus dans leur vie). Avec douceur et respect, mais dans la vérité. Le livre s'adresse aux chrétiens, pas aux musulmans.

## Le style : un LIVRE qui raconte, comme un film
- L'auteur est neutre (« nous », « on »). Jamais de lieu précis de l'auteur. **Pas de Nord-Cameroun.** Pas d'explication de ta méthode (« voici comment je procède »).
- Tu racontes **dans l'ordre**. Chaque paragraphe fait avancer l'histoire avec UNE idée nouvelle.
- Les sous-titres (« # ... ») peuvent commencer par une question, puis tu y réponds. **Un sous-titre toutes les 100 à 200 mots.**
- Quand tu dis un fait, tu cites la source (verset, hadith, auteur ancien), tu dis **ce que cela veut dire** (« Autrement dit : ... ») et tu avances. Quand un fait vient d'un verset ou d'un hadith, **cite-le clairement**, sans peur : le lecteur doit voir d'où ça vient.
- **PAS le schéma en trois temps (source / ce que disent les musulmans / est-ce que ça tient) sur chaque fait.** C'est trop lourd. Le regard critique n'apparaît qu'aux endroits clés, en quelques phrases, dans le fil du récit (exemple : « nous » de majesté dans le Coran ; les premières guerres de Abu Bakr étaient contre des Arabes qui voulaient quitter l'islam ; le verset « pas de contrainte » et la loi de l'apostasie).
- Dis les choses nettement quand les sources sont nettes (ex. l'islam s'est d'abord répandu par l'épée, et le Coran le soutient : 9:5, 9:29, 8:39, 9:123). Ne nuance pas par peur.
- Les faits du terrain (mensonge permis dans certains cas, solidarité de clan, chrétiens traités en inférieurs, femmes et paradis, mariage d'enfant, gestes du quotidien, dangers du mariage mixte) sont traités comme **faits sourcés ou témoignages**, jamais comme règle pour tous. Les rumeurs non vérifiées sont dites comme rumeurs.
- Jamais « les musulmans sont/font ». Écris « le texte dit », « beaucoup de musulmans pensent », « certains ». Aucune moquerie.
- **N'invente rien.** Pas de citation, date, chiffre ou fait que tu n'as pas vérifié. Si tu doutes, tu écris « selon la tradition » ou tu retires.
- Dernière section : « Pour le chrétien. » (quoi faire, quoi dire, quoi ne pas faire, avec compassion pour la personne musulmane, et appel à faire connaître Jésus).

## Longueur
**2 500 à 3 500 mots** (19 à 26 minutes). 6 à 7 sections. Plus court que l'ancienne version : un seul fil, pas de répétition.

## Langue (obligatoire)
1. Français très simple, oral, pour des gens peu instruits. Phrases courtes (11 mots en moyenne, 25 max). Chaque phrase finit par un point, « ? » ou « ! ».
2. Mot arabe ou savant : expliqué tout de suite.
3. **Titres de sections et sous-titres finissent par un point** (ou « ? »). Les questions sont des phrases entières.
4. Chiffres en chiffres dans les références.
5. Lisibilité `node tools/lisibilite.mjs <id>` ≥ 75 (les modèles sont à 95+).

## Vérification (règle la plus importante)
Rien de mémoire pour les textes. Utilise `python3 tools/islam/cherche.py` :
- `h bukhari 5133 [fr]` ; `q 65 4` (Coran Hamidullah) ; `g bukhari "mots anglais"`.
Si le numéro du squelette ne correspond pas au texte, corrige ou retire. Dates et faits historiques : tu peux utiliser WebSearch/WebFetch ; sinon reste prudent.

## Format des références (liens bleus automatiques)
`Coran, sourate 65, verset 4` ; `Coran, sourate 4, versets 24 à 26` ; `Bukhari, numéro 5133` ; `Muslim, numéro 1422` ; `Abu Dawud, numéro 4932` ; `Tirmidhi, numéro N` ; `Nasaï, numéro N` ; `Ibn Majah, numéro N`. Toujours en chiffres, à chaque citation. Dans les listes, `@Jean 3:16` affiche un verset biblique.

## Autres règles
- Preuve de l'absence d'assurance du salut (Coran, sourate 19, versets 71 et 72 : tous passent par l'enfer, etc.) dès que le sujet s'y prête.
- Jamais d'image de Jésus. Image : fichier de `tools/islam/images.md` (indiqué dans la mission) ; `/assets/islam/a-venir.webp` à défaut. Images de Mahomet (visage flouté) acceptées dans la partie 3.
- Partie 9 : thèmes de dialogue dans un ordre qui progresse.
- Structure : `construire.py` ; id `islam-<partie>-<n°>-<mot-clé>` ; titre = titre exact de la table des matières ; `resume` (2 phrases) ; `base` ; `objectifs` (4) ; `intro` (150 à 250 mots, accroche) ; `sujets` de prière (3, « Prions afin que... ») ; `questions` 8 à 10, 3 choix, bonne réponse variée ; `devoir` 4.

## Contrôles avant de rendre
`python3 tools/islam/chiffres.py`, `python3 tools/islam/entrees-vides.py`, `node tools/verifier-contenu.mjs` (0 erreur), lisibilité ≥ 75. Ne touche ni `niveaux.json`, ni `plan.json`, ni git. Rends un message court : mots, note, citations corrigées/retirées, points à vérifier.
