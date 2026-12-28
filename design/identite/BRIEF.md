# Yeshaya : application du nouveau design

Ce dossier remplace toutes les palettes, tous les logos, tous les écrans d'ouverture et toutes les maquettes donnés avant (bleu, beige, bleu royal). Il concerne seulement Yeshaya. Ne touche à aucun fichier de Vainqueur.

## Contenu du dossier
- `maquettes/` : les écrans attendus, jour et nuit (360 x 780, en triple définition).
- `code_maquettes/` : le HTML et le CSS de ces écrans. Reprends les tailles, espacements et icônes. Les positions absolues servent seulement à la capture : dans l'application, utilise une mise en page souple qui défile.
- `images/` : photos. `logo/` : logo et icônes. `ouverture/` : écran d'ouverture.
- `COULEURS.md` : tous les codes.

## 1. Base commune
- Toutes les couleurs dans un seul fichier de variables, thème jour et nuit automatique comme aujourd'hui.
- Interface en Figtree, versets et textes de prière en Literata. Polices servies par l'application, disponibles hors connexion.
- Boutons d'au moins 48 px de haut. Texte courant d'au moins 15 px, texte de lecture d'au moins 18 px.
- Applique ce style à TOUS les écrans, y compris ceux qui n'ont pas de maquette : Leçons, Plus, Accompagner, Évangéliser, Nuit de prière, réglages, À propos, fenêtres et messages.

## 2. Accueil
- Photo en haut, logo et nom posés sur le ciel, date, « Bonjour ! », puis la grande carte « Ma journée avec Dieu ».
- La carte montre le verset du jour, les trois étapes Lire, Méditer, Prier, et UN bouton qui annonce la prochaine action : « Commencer : lire », « Continuer : méditer », « Continuer : prier », puis « Journée terminée ».
- La flamme se remplit selon les étapes faites : 0, un tiers, deux tiers, pleine. À la fin, elle bouge une seconde.
- Si le verset est long, la carte grandit. Le texte ne touche jamais la flamme et n'est jamais coupé.
- Les étapes, le verset, la méditation et la prière viennent du même passage du jour, comme aujourd'hui.
- La nuit, le haut de l'écran garde la photo claire.

## 3. Prière
- Sept jours autour d'aujourd'hui. Jour prié : une flamme. Jour manqué : un rond neutre, sans rouge ni reproche, et aucun compteur de série perdue.
- Prière du jour, choix du temps, « Prier maintenant », puis « Choisis une prière ».
- « Lire d'abord la méditation du jour » reste disponible en petit lien sous le bouton.

## 4. Sujet de prière
- Plein écran prune, sans barre du bas. Une ligne de progression, le texte complet du sujet, le verset, le temps autour de la flamme, Écouter et Suivant.
- Garde les textes complets de l'application. Celui de la maquette est raccourci pour l'exemple. Si le texte est long, il défile et les boutons restent visibles.
- Un appui sur la flamme met le temps en pause. « Notes et liste des sujets » et « Partager » vont dans un menu en haut à droite, à côté de la croix.

## 5. Bible
- Lecture en Literata, taille réglable avec Aa. Verset du jour surligné. Bouton d'écoute fixé en bas.

## 6. Icônes
- Icônes fines Lucide, déjà dans le code des maquettes. « Méditer » est une Bible avec un cœur. Aucune posture de yoga dans l'application.
- L'onglet « Enseignements » s'appelle « Leçons ».

## 7. Ouverture
- Intègre `ouverture/Yeshaya_ouverture.html` tel quel dans index.html, avec style, SVG et script en ligne. La vidéo montre le résultat. Ne redessine rien.
- Une seule fois au lancement, même hors connexion. À l'endroit marqué `/*FIN*/`, attends que l'accueil soit prêt, 4 secondes au maximum. L'écran se ferme toujours, même en cas d'erreur.

## 8. Logo et icône du téléphone
- Utilise seulement `logo/`. Les fichiers « sur_bleu » et « logo_bleu » sont ceux à poser sur le prune ; « sur_clair » et « logo_clair » vont sur fond clair.
- Retire partout l'ancien logo rond et le « Y » doré, et supprime leurs fichiers.
- Donne de nouveaux noms aux icônes dans le manifeste (exemple : yeshaya-prune-192.png). Ne change ni le nom, ni l'adresse, ni l'« id » du manifeste.
- Déclare les tailles 192 et 512, l'icône maskable et l'icône iPhone 180. background_color et theme_color : #6D12D1.
- Manifeste et service worker : Cache-Control: no-cache.

## 9. Au toucher
- Boutons et cartes : échelle 0,97 et onde claire, 150 ms. Changement d'écran : fondu de 200 ms. Pendant la prière et la lecture, aucune animation qui distrait, sauf le temps autour de la flamme.
- Respecte le réglage « moins d'animations » du téléphone.

## 10. Ne pas toucher
- Les enseignements, les prières, les versets, et les données des utilisateurs : progression, suivi Accompagner, bilan de vie.
- L'ordre des rubriques et les parcours. Leur simplification viendra dans une seconde étape.

## 11. Vérification
- Change la version du cache et efface seulement les anciens fichiers en cache, jamais les données.
- Cherche dans le code les anciennes couleurs et les anciens logos restants, et corrige-les.
- Teste avec des données existantes : un bilan de vie déjà rempli doit rester intact.
- Compare tes captures aux maquettes, en 360 px, jour et nuit. Teste aussi hors connexion et avec un grand texte.
- Publie sur l'aperçu seulement et donne le lien. Demande « oui ou non ? » avant la mise en ligne. Le contenu des veilles reste hors ligne tant qu'il n'est pas validé.
