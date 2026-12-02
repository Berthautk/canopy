# Ajouter une version de la Bible

Les versions de la lecture (menu « LSG ▾ ») sont dans `public/bible/<ID>/` (la Louis Segond est à la racine de `public/bible/`).

1. Choisir un texte **du domaine public** (jamais une version moderne protégée : Semeur, BFC, Jérusalem, NEG, S21…).
2. Télécharger son fichier JSON depuis https://github.com/scrollmapper/bible_databases (dossier `formats/json/`).
3. `node tools/bible/ajouter-version.mjs <fichier.json> <ID>` crée les 66 fichiers.
4. Ajouter la version dans `src/bible/versions.js` (id, nom, année, langue, dossier `<ID>/`).
5. `npx vite build`, puis ouvrir la lecture et choisir la version pour vérifier.

Versions déjà ajoutées : DBY (Darby), MAR (David Martin 1744), PGR (Perret-Gentil et Rilliet 1872), KJV (King James).
Disponibles aussi dans la source (à ajouter après vérification des droits) : Crampon 1923, Bovet-Bonnet 1900.
