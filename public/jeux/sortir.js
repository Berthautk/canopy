// « Quitter » est un vrai lien : il marche même si aucun script n'est encore chargé.
// Une fois chargé, on remplace l'adresse, pour que la touche Retour ne rouvre pas le jeu.
document.getElementById('sortir').addEventListener('click', (e) => { e.preventDefault(); location.replace('/#/jouer'); });
