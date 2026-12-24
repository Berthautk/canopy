// Page du lien partagé : la vidéo démarre sans le son (les téléphones l'exigent), un toucher met le son.
(function () {
  function demarrer(racine) {
    var v = racine.querySelector('.dc-video'), lire = racine.querySelector('.dc-lire'), son = racine.querySelector('.dc-son');
    var charge = null, c = navigator.connection;
    // Chargée en entier : l'hébergement ne l'envoie pas par morceaux, et l'iPhone ne sait alors pas la lire directement.
    function charger() {
      return charge || (charge = fetch(v.getAttribute('data-src')).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
        .then(function (b) { v.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); }));
    }
    function boutonSon() { son.textContent = v.muted ? '🔊 Mettre le son' : '🔇 Couper le son'; son.hidden = false; }
    function jouer(avecSon) {
      lire.disabled = true; if (avecSon) lire.textContent = 'La vidéo arrive…';
      return charger().then(function () { v.muted = !avecSon; return v.play(); })
        .catch(function (e) { if (!avecSon || !v.src) throw e; v.muted = true; return v.play(); })
        .then(function () { lire.hidden = true; boutonSon(); })
        .catch(function () { if (!v.src) charge = null; lire.hidden = false; lire.textContent = '▶ Voir la vidéo'; })
        .then(function () { lire.disabled = false; });
    }
    son.onclick = function () { v.muted = !v.muted; if (!v.muted) v.currentTime = 0; v.play(); boutonSon(); };
    lire.onclick = function () { if (v.src) v.currentTime = 0; jouer(true); };
    v.onended = function () { son.hidden = true; lire.textContent = '↻ Revoir la vidéo'; lire.hidden = false; };
    // Connexion lente ou économie de données : on attend que la personne le demande.
    if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) lire.hidden = false; else jouer(false);
  }
  window.__decouvrir = demarrer;
  if (document.body.firstElementChild && document.body.firstElementChild.className === 'dc') demarrer(document);
})();
