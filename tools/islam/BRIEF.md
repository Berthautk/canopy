# Brief : écrire une leçon de « L'islam de A à Z » (Maturité 5)

Tu écris UN enseignement complet pour l'application Yeshaya, à partir d'une leçon-squelette du document `/tmp/claude-0/src-islam/doc-claudeai.md` (ligne de départ donnée dans ta mission). Le squelette fait 600 à 1500 mots. **Tu ne retires rien. Tu étoffes**, jusqu'à **3500 à 5000 mots** (lecture 25 à 35 minutes).

## Le but de la série
Faire connaître l'islam à partir de ses propres sources (Coran, hadiths, biographie de Mahomet) pour que le chrétien perde sa peur, comprenne les musulmans, ait de la compassion et sache présenter l'Évangile. Douceur et respect, mais dans la vérité. Le lecteur est un frère ou une sœur du Nord-Cameroun, sur un téléphone, qui écoute souvent le texte à voix haute.

## Ce qu'on attend (le niveau)
Le chrétien qui écoute doit se dire : « Je ne savais pas ça. » Donc :
- Sur le thème, tu dis **tout ce qu'un chrétien devrait savoir** : le contexte, l'histoire, les textes exacts, les débats entre musulmans, les objections, ce que les musulmans en vivent.
- Tu creuses ce qui n'est pas creusé d'habitude. Tu ne répètes pas ce que tout chrétien sait déjà (« les musulmans prient cinq fois par jour »).
- Tu restes vrai et précis. Aucune généralité vague.

## Le modèle d'écriture : UB David (ubdavid.org)
- **L'introduction commence par une accroche** : une scène de la vie d'ici (le taxi, le marché, la classe, le quartier, une conversation avec un voisin musulman), ou une question qui touche, ou un fait étonnant. Jamais par une définition.
- Ensuite, un enseignement **par points** (5 à 7 sections). Chaque section a un titre court, puis des **sous-titres** (« # ... ») qui découpent la section en petites étapes. Un sous-titre toutes les 120 à 250 mots.
- On avance **verset par verset, texte par texte** : on lit le texte, on l'explique phrase par phrase, on le redit autrement (sans écrire « en d'autres termes »), on donne un exemple d'ici, puis on applique.
- Les sous-titres sont des phrases ou des mots complets, sans abréviation.
- On revient sur l'idée principale à la fin de chaque section, en une ou deux phrases.
- La dernière section s'appelle « Pour le chrétien » : quoi faire, quoi dire, quoi ne pas faire. Elle termine par un appel clair et doux.
- Il y a toujours un moment de compassion : ce que ressent la personne musulmane concernée.

## Règles de langue (obligatoires, voir design/documentation/Style-Yeshaya.md)
1. Phrases courtes, quinze mots en moyenne, vingt-cinq au maximum. **Chaque phrase finit par un point** (ou « ? » ou « ! »). Le téléphone fait une pause à chaque point.
2. Mots simples, comme à un ami. Tout mot arabe ou savant est expliqué tout de suite.
3. On dit puis on redit autrement.
4. Exemples de la vie d'ici, jamais d'ailleurs.
5. **Les questions sont des phrases entières**, qui finissent par « ? », car le téléphone les lit.
6. Pas de phrase à tiroirs, pas d'incises empilées.
7. Écris les chiffres et les noms de façon lisible à l'oreille : « neuf ans », « Sourate 65, verset 4 », « le recueil de Bukhari, numéro 5133 ». Pas de symboles (ni emoji, ni flèche, ni « → »).
8. Le niveau de lisibilité mesuré par `node tools/lisibilite.mjs <id>` doit être **75 ou plus**. Corrige les phrases signalées.

## Les trois sortes d'informations (toujours séparées, dites avec des mots)
- **Ce que disent les sources.** Tu écris par exemple : « Voici ce que dit le recueil de Bukhari. » ou « Voici ce que dit le Coran. » avec la référence.
- **Un témoignage.** « Voici ce que raconte une personne. » Ce n'est jamais une règle pour tous.
- **À vérifier.** Ce qui circule sans preuve. Tu le dis, et tu ne le présentes jamais comme un fait.
Ne jamais écrire « les musulmans sont… » ou « les musulmans font… ». Écrire : « le texte dit… », « certains musulmans… », « beaucoup de musulmans pensent… ». Aucune moquerie, aucune insulte, jamais. Mahomet est nommé « Mahomet » ou « le Prophète des musulmans ».

## Vérification des citations (règle la plus importante)
**Tu ne cites rien de mémoire.** Chaque hadith et chaque verset du Coran est lu dans les sources locales avec l'outil `tools/islam/cherche.py` (lis son en-tête) :
- `python3 tools/islam/cherche.py h bukhari 5133` (anglais) ou `... h bukhari 5133 fr` (français). Livres : bukhari, muslim, tirmidhi, abudawud, nasai, ibnmajah. Le numéro est le numéro standard utilisé par les musulmans (sunnah.com). Pour Muslim, c'est le numéro du type « 1422 ». L'outil montre aussi les degrés d'authenticité quand ils existent (surtout Abu Dawud, Tirmidhi).
- `python3 tools/islam/cherche.py q 65 4` : le Coran en français (traduction Hamidullah).
- `python3 tools/islam/cherche.py g bukhari "mots anglais"` : retrouver un hadith par des mots.
Si le squelette donne un numéro qui ne correspond pas au texte, **tu corriges le numéro** (ou tu retires la citation). Si tu ne peux pas vérifier, tu écris « selon la tradition » sans numéro, ou tu retires. **Tu n'inventes jamais une citation, un numéro, un chiffre, un nom de savant ou une date.** Les faits d'histoire, tu ne les donnes que si tu en es sûr. Dans le doute : « les historiens ne sont pas d'accord » ou tu retires.
Citation : tu donnes le texte simplifié en français oral, fidèle au sens, entre guillemets, suivi de la référence dite à voix haute : « (Coran, sourate 4, verset 24) » ou « (Bukhari, numéro 5133) ». Tu précises le degré d'authenticité quand il est connu et utile.
Quand les savants musulmans lisent un texte autrement que toi, tu le dis.

## Les versets de la Bible
Dans les listes d'items du constructeur, une ligne `@Jean 3:16` affiche le verset (Segond) dans l'application. Utilise des noms de livres complets (« Jean », « 1 Corinthiens », « Éphésiens »). Mets aussi les références de la section dans la liste `refs` de `sec()`. Les paroles de la Bible citées dans un paragraphe doivent être exactes (vérifie avec l'outil Bible du projet si besoin, sinon cite seulement par référence avec `@`).

## Structure du fichier
Utilise `tools/islam/construire.py` (lis son en-tête). Le fichier est écrit dans `content/enseignements/islam-az/<id>.json`.
- `id` : `islam-<partie>-<numéro>-<mot-clé>`, par exemple `islam-5-7-aicha`.
- `resume` : 2 phrases qui donnent envie.
- `base` : un verset biblique.
- `image` : choisis dans `public/assets/` un fichier .webp qui existe (ls pour vérifier), en commençant par `/assets/`.
- `objectifs` : 4 phrases qui commencent par un verbe (« Comprendre… »).
- `intro` : accroche + annonce du plan, 150 à 250 mots.
- `sections` : 5 à 7, comme dit plus haut.
- `sujets` : 3 à 5 sujets de prière du style « Prions afin que… », avec référence biblique entre parenthèses.
- `questions` : 8 à 10, trois choix, une seule bonne réponse, `reponse` = index (0, 1 ou 2) **en variant la place de la bonne réponse**, explication courte, `section` = numéro de la section.
- `devoir` : 4 à 5 tâches pratiques.

## Contrôles avant de rendre
1. `node tools/verifier-contenu.mjs` : 0 erreur.
2. `node tools/lisibilite.mjs <id>` : 75 ou plus.
3. Compte de mots : 3500 à 5000.
4. Chaque citation du Coran et des hadiths a été lue avec `cherche.py`.
5. Aucune phrase sans point final. Aucune question qui ne soit une phrase entière.

## Ce que tu rends
Un message court : le nombre de mots, la note de lisibilité, la liste des citations que tu as **corrigées ou retirées** par rapport au squelette (avec la raison), et les points que tu as laissés à vérifier. Ne fais aucun commit : je m'en charge.

## Format obligatoire des références (elles deviennent des liens bleus cliquables)
L'application transforme automatiquement ces formes en liens vers le Coran et les hadiths de la rubrique Islam. Écris-les **exactement** ainsi, dans le texte des paragraphes :
- Coran : `Coran, sourate 65, verset 4` ou, pour plusieurs versets, `Coran, sourate 4, versets 24 à 26`. (Forme courte acceptée : `Coran 65:4`.)
- Hadiths : `Bukhari, numéro 5133`, `Muslim, numéro 1422`, `Abu Dawud, numéro 4932`, `Tirmidhi, numéro 1162`, `Nasaï, numéro 3000`, `Ibn Majah, numéro 1850`.
Écris la référence **à chaque citation**, toujours sous cette forme, jamais « le numéro 3894 » tout seul. Ne cite que des hadiths lus avec `cherche.py` : chaque référence deviendra une page de la rubrique Islam.
**Les numéros de sourate, de verset et de hadith s'écrivent TOUJOURS en chiffres** dans les références : `Bukhari, numéro 3`, `Coran, sourate 108, verset 1`. Jamais en lettres (« numéro trois », « sourate cent huit »), sinon le lien bleu ne se fait pas. Le téléphone lit bien les chiffres.

## MISE À JOUR IMPORTANTE (consignes de l'utilisateur, à respecter avant tout le reste)
1. **Longueur.** Les leçons peuvent faire 3 500 à 6 500 mots (30 à 50 minutes). On ne réduit RIEN du squelette : on ajoute des points, des preuves, des cas. Mieux vaut une leçon plus longue et complète.
2. **Examen critique obligatoire.** Pour chaque affirmation importante, tu fais trois temps, dans cet ordre, avec des sous-titres clairs :
   a) *Ce que dit la source* (texte exact, référence).
   b) *Ce que les musulmans en disent* (l'explication qu'ils donnent : savants, imams, usage courant).
   c) *Est-ce que cela tient ?* Tu interroges l'explication avec des faits vérifiables : le texte lui-même (le contexte du verset, ce qui précède et suit, les autres endroits où le même mot ou la même tournure apparaît, ce qui se contredit à l'intérieur du livre), l'histoire (comment on parlait et on faisait à l'époque), la comparaison avec la Bible, la logique. Tu dis honnêtement quand un point est solide et quand il reste discuté entre savants. Tu ne prends pas la position des musulmans par défaut, et tu n'inventes jamais un fait pour contredire. Ce qui est ton raisonnement est dit comme raisonnement (« Voici la question qu'on peut poser : ... »), ce qui est fait vérifiable est dit comme fait avec sa source. Tu peux utiliser WebSearch/WebFetch pour vérifier un fait historique ou linguistique ; sans source solide, tu l'écris « discuté » ou tu le retires.
   Exemple de question à examiner : Allah parle de lui-même tantôt à la première personne du singulier (« Moi, Je suis Allah », Coran, sourate 20, verset 14), tantôt à la première du pluriel (« Nous avons fait descendre le rappel », Coran, sourate 15, verset 9), tantôt à la troisième (« Il »). Les musulmans parlent d'un « nous de majesté ». Est-ce que cela tient ? Que dit la langue de l'époque, que fait la Bible (Genèse 1:26), pourquoi le passage de « Je » à « Nous » dans une même phrase, et que penser d'un pluriel dans un livre qui insiste sur l'unicité ? Tu poses les faits, les explications, puis la question avec honnêteté.
3. **Preuve de l'absence d'assurance du salut.** Dès que le sujet s'y prête (paradis et enfer, destin, jugement, salut, Mahomet), cite et explique ce que le Coran dit : tous passent par l'enfer (Coran, sourate 19, versets 71 et 72 : « il n'y a personne parmi vous qui n'y passera pas… puis Nous délivrerons ceux qui étaient pieux »), l'incertitude de Mahomet lui-même (sourate 46, verset 9 ; Bukhari 3929 et autres, à vérifier), la balance (sourate 7, versets 8 et 9 ; sourate 101), et les hadiths. Montre au chrétien comment utiliser ces textes avec douceur.
4. **Aucune image de Jésus ou de visage de Jésus** dans cette série. N'utilise pas `/assets/jesus/`. Pour `image` : mets `"/assets/islam/a-venir.webp"` tel quel (l'utilisateur fournira les images ; je les remplacerai). 
5. **Ne dis pas « nous de majesté » ou toute autre explication musulmane comme si c'était la vérité.** Applique l'examen critique (2).
6. **Le titre du fichier = le titre exact de la table des matières** (donné dans ta mission). Le `resume` donne envie de lire. L'`id` suit `islam-<partie>-<numéro>-<mot-clé>`.
7. **Pas d'assurance du salut chez les musulmans = thème de dialogue.** Dans les leçons de la partie 9 (parler à un musulman), propose des thèmes de conversation dans un ordre qui progresse (voir ta mission).
8. **Images** : mets `/assets/islam/a-venir.webp` ; je remplace par la bonne image à la fin (voir tools/islam/images.md, l'image de chaque leçon est déjà choisie).
