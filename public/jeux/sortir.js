// Chargé avant le jeu : le bouton Quitter répond tout de suite, même si le jeu n'a pas fini de charger (connexion lente).
document.getElementById('sortir').addEventListener('click', () => location.replace('/#/jouer'));
