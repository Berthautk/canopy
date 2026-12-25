// Vrai quand Yeshaya est ouverte depuis l'application du Play Store (l'adresse de départ y porte « ?source=play »).
// Cela cache seulement deux choses qui ne servent pas au public : le lien de l'espace des responsables et la calculatrice.
const CLE = 'yeshaya:play';
export const VERSION_PLAY = (() => {
  try {
    if (new URLSearchParams(location.search).get('source') === 'play' || /^android-app:/.test(document.referrer)) sessionStorage.setItem(CLE, '1');
    return sessionStorage.getItem(CLE) === '1';
  } catch { return false; }
})();
