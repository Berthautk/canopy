# Audio dans Yeshaya

Depuis le 12 décembre 2026, Yeshaya **n'utilise plus de fichiers MP3** fabriqués à l'avance : ils étaient lourds et la lecture
n'était pas bonne. Tous les enseignements, prières et méditations sont lus par **la voix du téléphone** (synthèse vocale),
avec le bouton « Écouter ».

Si le téléphone n'a pas de voix française, la personne lit simplement le texte à l'écran : rien n'est bloqué.

Le code du lecteur MP3 (`src/audio/lecteur.js`) est encore là, sans aucune piste : on pourra s'en resservir un jour pour
de vrais enregistrements d'orateurs, avec leur accord écrit (champ `"audio"` d'un contenu, adresse complète du fichier).
