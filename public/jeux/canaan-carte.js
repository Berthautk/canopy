// Le voyage vers Canaan : la carte du jeu, en sept étapes de dix niveaux. Textes : Bible Segond 1910.
{
const T = [
 [
  "Élim",
  "douze sources dans le désert",
  "Israël est sorti d’Égypte et a passé la mer Rouge. Au désert, la soif arrive vite.",
  [
   "Exode 15.22",
   "Moïse fit partir Israël de la mer Rouge. Ils prirent la direction du désert de Schur ; et, après trois journées de marche dans le désert, ils ne trouvèrent point d’eau."
  ],
  "La Bible parle de douze sources et de soixante-dix palmiers. Après la soif, le repos.",
  [
   "Exode 15.27",
   "Ils arrivèrent à Élim, où il y avait douze sources d’eau et soixante-dix palmiers. Ils campèrent là, près de l’eau."
  ],
  "Quand quelque chose te manque, parles-en à Dieu avant de te plaindre."
 ],
 [
  "Eschcol",
  "la grappe portée à deux",
  "Moïse envoie douze hommes voir le pays. Caleb et Josué sont parmi eux.",
  [
   "Nombres 13.20",
   "ce qu’est le terrain, s’il est gras ou maigre, s’il y a des arbres ou s’il n’y en a point. Ayez bon courage, et prenez des fruits du pays. C’était le temps des premiers raisins."
  ],
  "La grappe est si lourde que deux hommes la portent sur une perche. Le pays est bon, comme Dieu l’avait dit.",
  [
   "Nombres 13.23",
   "Ils arrivèrent jusqu’à la vallée d’Eschcol, où ils coupèrent une branche de vigne avec une grappe de raisin, qu’ils portèrent à deux au moyen d’une perche ; ils prirent aussi des grenades et des figues."
  ],
  "Raconte à quelqu’un une bonne chose que Dieu a faite pour toi."
 ],
 [
  "Les géants",
  "la peur ou la foi",
  "Dix des douze hommes ont peur et découragent tout le peuple.",
  [
   "Nombres 13.33",
   "et nous y avons vu les géants, enfants d’Anak, de la race des géants : nous étions à nos yeux et aux leurs comme des sauterelles."
  ],
  "Le peuple a écouté la peur, et il est resté quarante ans dans le désert. Caleb et Josué, eux, ont fait confiance à Dieu.",
  [
   "Nombres 14.9",
   "Seulement, ne soyez point rebelles contre l’Éternel, et ne craignez point les gens de ce pays, car ils nous serviront de pâture, ils n’ont plus d’ombrage pour les couvrir, l’Éternel est avec nous, ne les craignez point !"
  ],
  "Nomme ta plus grande peur devant Dieu, puis fais un pas quand même."
 ],
 [
  "Le Jourdain",
  "le passage à sec",
  "Quarante ans plus tard, Josué conduit le peuple. Le fleuve déborde, et il n’y a pas de pont.",
  [
   "Josué 3.14",
   "Le peuple sortit de ses tentes pour passer le Jourdain, et les sacrificateurs qui portaient l’arche de l’alliance marchèrent devant le peuple."
  ],
  "L’eau s’est arrêtée, et tout le peuple a passé à sec. Douze pierres ont été gardées en souvenir.",
  [
   "Josué 4.7",
   "vous leur direz : Les eaux du Jourdain ont été coupées devant l’arche de l’alliance de l’Éternel ; lorsqu’elle passa le Jourdain, les eaux du Jourdain ont été coupées, et ces pierres seront à jamais un souvenir pour les enfants d’Israël."
  ],
  "Écris une chose que Dieu a faite pour toi, pour ne pas l’oublier."
 ],
 [
  "Jéricho",
  "la muraille qui tombe",
  "La ville est fermée, et ses murs sont solides. Dieu donne à Josué un ordre étonnant.",
  [
   "Josué 6.3",
   "Faites le tour de la ville, vous tous les hommes de guerre, faites une fois le tour de la ville. Tu feras ainsi pendant six jours."
  ],
  "Le peuple a obéi sept jours, et la muraille est tombée. Rahab et sa famille ont eu la vie sauve.",
  [
   "Josué 6.20",
   "… Lorsque le peuple entendit le son de la trompette, il poussa de grands cris, et la muraille s’écroula"
  ],
  "Obéis à Dieu aujourd’hui, même si tu ne comprends pas encore tout."
 ],
 [
  "Les ronces",
  "le champ à nettoyer",
  "Avant l’entrée dans le pays, Dieu avait prévenu : ce qu’on laisse de mal finit par piquer.",
  [
   "Nombres 33.55",
   "Mais si vous ne chassez pas devant vous les habitants du pays, ceux d’entre eux que vous laisserez seront comme des épines dans vos yeux et des aiguillons dans vos côtés, ils seront vos ennemis dans le pays où vous allez vous établir."
  ],
  "Un champ plein de ronces ne donne pas de blé. Il faut d’abord les arracher.",
  [
   "Jérémie 4.3",
   "Car ainsi parle l’Éternel aux hommes de Juda et de Jérusalem : Défrichez-vous un champ nouveau, Et ne semez pas parmi les épines."
  ],
  "Arrache aujourd’hui une ronce de ton cœur : un mensonge, une colère, une mauvaise habitude."
 ],
 [
  "La montagne de Caleb",
  "l’héritage promis",
  "Caleb a quatre-vingt-cinq ans. Il demande à Josué la montagne que Dieu lui avait promise.",
  [
   "Josué 14.11",
   "Je suis encore vigoureux comme au jour où Moïse m’envoya ; j’ai autant de force que j’en avais alors, soit pour combattre, soit pour sortir et pour entrer."
  ],
  "Il avait attendu quarante-cinq ans. Dieu a tenu sa parole.",
  [
   "Josué 14.14",
   "C’est ainsi que Caleb, fils de Jephunné, le Kenizien, a eu jusqu’à ce jour Hébron pour héritage, parce qu’il avait pleinement suivi la voie de l’Éternel, le Dieu d’Israël."
  ],
  "Ne lâche pas ce que Dieu t’a promis dans sa Parole."
 ]
];
const FIN = ["Josué 21.45", "De toutes les bonnes paroles que l’Éternel avait dites à la maison d’Israël, aucune ne resta sans effet : toutes s’accomplirent."];
const { esc } = J, NC = T.length, PAR = 10, P7 = NC * PAR, al = (s) => { let a = s; return () => { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; };
const chap = (n) => Math.floor((n - 1) / PAR) % NC, voy = (n) => Math.floor((n - 1) / P7), pierres = (m) => Math.min(NC, Math.floor((m - 1) / PAR));
// ——— les dessins communs
const lg = (id, ...c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((k, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${k}"/>`).join('')}</linearGradient>`, rg = (id, ...c) => `<radialGradient id="${id}" cx=".38" cy=".3" r=".8">${c.map((k, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${k}"/>`).join('')}</radialGradient>`;
const palme = (a, l) => `<path d="M0 0Q${l * .5} ${-l * .42} ${l} ${l * .16}Q${l * .52} ${-l * .08} 0 0z" transform="rotate(${a})"/>`;
const SYM = {
  palmier: `<ellipse cx="42" cy="92" rx="26" ry="5" fill="#3a2414" opacity=".28"/><path d="M36 92Q42 60 38 34l6-1Q51 62 47 92z" fill="url(#c-tr)"/><path d="M38 82q5 2 9 0M39 72q5 2 9 0M40 62q5 2 9 0M40 52q4 2 8 0" stroke="#5b3a1d" stroke-width="1.300" fill="none"/><g transform="translate(41 34)"><g fill="#2f6b34">${[-200, -158, 18, -22].map((a) => palme(a, 36)).join('')}</g><g fill="url(#c-pa)">${[-178, -135, -100, -62, -2, 40].map((a) => palme(a, 33)).join('')}</g><g fill="#b5651d"><circle cx="-4" cy="4" r="3"/><circle cx="2" cy="6" r="3.200"/><circle cx="6" cy="2" r="2.800"/></g></g>`,
  olivier: `<ellipse cx="40" cy="90" rx="28" ry="5" fill="#2a2414" opacity=".28"/><path d="M34 90q4-16-4-30l6-2 5 14 6-16 6 3q-10 15-6 31z" fill="#6d4c2c"/><g fill="#4f7043"><circle cx="24" cy="48" r="17"/><circle cx="56" cy="48" r="18"/><circle cx="40" cy="34" r="21"/></g><g fill="#7d9c62"><circle cx="20" cy="43" r="10"/><circle cx="36" cy="27" r="13"/><circle cx="53" cy="42" r="11"/></g>`,
  vigne: `<ellipse cx="40" cy="80" rx="32" ry="5" fill="#1d2a14" opacity=".28"/><path d="M12 80V46M68 80V46M8 50h64" stroke="#7b5530" stroke-width="4" stroke-linecap="round"/><path d="M40 80q-6-16 2-30" stroke="#5e3f22" stroke-width="5" fill="none"/><g fill="#5c9440"><circle cx="17" cy="46" r="11"/><circle cx="34" cy="41" r="13"/><circle cx="51" cy="42" r="12"/><circle cx="65" cy="48" r="10"/></g><g fill="#86bb58"><circle cx="15" cy="42" r="6"/><circle cx="33" cy="35" r="7"/><circle cx="53" cy="37" r="6"/></g>${[[23, 60], [56, 59]].map(([x, y]) => [[-4, 0], [4, 0], [0, 1], [-2, 6], [3, 6], [0, 11]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="3.600" fill="url(#c-ra)"/>`).join('')).join('')}`,
  tente: `<ellipse cx="44" cy="76" rx="40" ry="6" fill="#3a2414" opacity=".28"/><path d="M6 76L36 30l14 2 30 44z" fill="url(#c-te)"/><path d="M36 30l14 2 30 44H52z" fill="#7a3d25"/><path d="M28 76l9-32 8 32z" fill="#2c160d"/><path d="M36 30l-3-9M50 32l4-8" stroke="#5b3a1d" stroke-width="3" stroke-linecap="round"/><path d="M14 65l16-24M22 72l11-29" stroke="#f0d49a" stroke-width="2" opacity=".7"/>`,
  roche: `<ellipse cx="40" cy="72" rx="34" ry="6" fill="#2b2018" opacity=".28"/><path d="M8 70l8-24 18-14 20 6 18 32z" fill="url(#c-ro)"/><path d="M34 32l20 6 18 32H46z" fill="#7d6750" opacity=".75"/><path d="M16 46l18-14 6 12-16 8z" fill="#efdcbc" opacity=".65"/>`,
  mont: `<path d="M0 100L34 34l12 10 16-34 14 26 10-8 34 72z" fill="url(#c-mo)"/><path d="M62 10l14 26 10-8 34 72H70z" fill="#4d4a5e" opacity=".55"/><path d="M62 10l-9 20 7 5 5-6 6 9 5-2z" fill="#fff1d0" opacity=".85"/><path d="M34 34l-9 18 8 3 6-10z" fill="#fff1d0" opacity=".55"/>`,
  fort: `<ellipse cx="60" cy="88" rx="56" ry="7" fill="#2b2018" opacity=".3"/><path d="M8 88V46h8v-6h8v6h8v-6h8v6h40v-6h8v6h8v-6h8v6h8v42z" fill="url(#c-mu)"/><path d="M42 88V24h6v-7h9v7h7v-7h9v7h6v64z" fill="#d9b27c"/><path d="M62 88V24h2v-7h9v7h6v64z" fill="#a97a48" opacity=".6"/><path d="M52 88V70q8-12 16 0v18z" fill="#3b2313"/><path d="M56 38h8v11h-8zM20 60h6v9h-6zM94 60h6v9h-6z" fill="#4a2c18"/>`,
  ble: `<ellipse cx="40" cy="78" rx="30" ry="4" fill="#3a2a0e" opacity=".22"/>${[10, 20, 30, 40, 50, 60, 70].map((x, i) => `<path d="M${x} 78q${i % 2 ? 4 : -4}-18 0-34" stroke="#b7862a" stroke-width="2.200" fill="none"/><path d="M${x} 28q7 9 0 22-7-13 0-22z" fill="${i % 2 ? '#f3c654' : '#dfa531'}"/>`).join('')}`,
  eau: `<ellipse cx="50" cy="30" rx="48" ry="26" fill="#c79d5c"/><ellipse cx="50" cy="29" rx="42" ry="21" fill="url(#c-ea)"/><path d="M24 22q8-4 16 0M52 34q9-4 18 0M38 42q6-3 12 0" stroke="#e8fbff" stroke-width="2.400" fill="none" stroke-linecap="round" opacity=".85"/>`,
  pierre: `<ellipse cx="30" cy="46" rx="26" ry="6" fill="#2b2018" opacity=".3"/><path d="M5 45l1-17 9-13 14-7 15 5 10 14 1 18z" fill="url(#c-pi)" stroke="#7a6240" stroke-width="1.500" stroke-linejoin="round"/><path d="M44 13l10 14 1 18H42l3-16z" fill="#6b5433" opacity=".35"/><path d="M22 34q7-7 14 0M29 24v14" stroke="#7a6240" stroke-width="2.200" fill="none" stroke-linecap="round" opacity=".7"/><path d="M12 27l7-9 10-5" stroke="#fff8e4" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>`,
};
const BOITE = { palmier: [84, 98], olivier: [80, 96], vigne: [80, 86], tente: [88, 84], roche: [80, 80], mont: [120, 100], fort: [120, 96], ble: [80, 84], eau: [100, 58], pierre: [60, 54] };
{ const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = `<svg width="0" height="0"><defs>${lg('c-tr', '#a9794a', '#6b4524')}${lg('c-pa', '#8dbb4f', '#3b7a38')}${rg('c-ra', '#b77bff', '#4f1f96')}${lg('c-te', '#c8794a', '#8c4629')}${rg('c-ro', '#dbc4a0', '#8a7156')}${lg('c-mo', '#a49bb0', '#6c6a78', '#5b6b52')}${lg('c-mu', '#e6c594', '#b98c57')}${lg('c-ea', '#8fd8ea', '#2f7fae')}${rg('c-pi', '#fbf0d8', '#c2a878', '#8d7450')}${lg('c-n1', '#1a2350', '#5a4684', '#f0a070')}${lg('c-n2', '#5fa9dc', '#cfe9ee', '#fbe7b5')}${lg('c-n3', '#2a2442', '#7a4560', '#e58a58')}${lg('c-n4', '#4b9ad6', '#a9dbee', '#f6efcf')}${lg('c-n5', '#5a86c8', '#f3c48c', '#ffe2a8')}${lg('c-n6', '#6fa7cf', '#d9e4d2', '#f7e3b0')}${lg('c-n7', '#2b4a86', '#e08a6a', '#ffd98c')}${lg('c-ho', '#d8efff', '#5fb3dc', '#1f6b9e')}${rg('c-or', '#fff6c8', '#f6c445', '#b9740f')}<radialGradient id="c-so"><stop offset="0" stop-color="#fffbe2"/><stop offset=".25" stop-color="#ffe9a0"/><stop offset="1" stop-color="#ffd070" stop-opacity="0"/></radialGradient></defs>${Object.entries(SYM).map(([k, v]) => `<symbol id="c-${k}" viewBox="0 0 ${BOITE[k].join(' ')}">${v}</symbol>`).join('')}</svg>`; document.body.append(d); }
// un dessin posé par son pied : x, y au sol, l sa largeur
const pose = (k, x, y, l, st = '') => { const [a, b] = BOITE[k], h = l * b / a; return `<use href="#c-${k}" x="${(x - l / 2).toFixed(1)}" y="${(y - h).toFixed(1)}" width="${l}" height="${h.toFixed(1)}"${st}/>`; };
// un personnage debout : robe r, voile v, grandeur t
const gens = (x, y, t, r, v, o = '') => `<g transform="translate(${x} ${y}) scale(${t})"><ellipse rx="13" ry="3" fill="#2b1a0e" opacity=".3"/><path d="M-4-2v-5M4-2v-5" stroke="#6b4226" stroke-width="4" stroke-linecap="round"/><path d="M-11-5q-1-26 5-33 6-4 12 0 6 7 5 33-11 4-22 0z" fill="${r}"/><path d="M1-39q8 4 6 35l4-1q1-26-5-33z" fill="#000" opacity=".16"/><path d="M-9-19q9 3 18 0v4q-9 3-18 0z" fill="#5b3a1d"/>${o}<circle cy="-46" r="7.500" fill="#7a4a2c"/><path d="M-9-44q-1-13 9-13t9 13l-3 1q-1-8-6-8t-6 8l1 9q-5-3-4-10z" fill="${v}"/></g>`;
const bras = (a, b, c = '#7a4a2c') => `<path d="M-7-33L${a}M7-33L${b}" stroke="${c}" stroke-width="4.500" stroke-linecap="round" fill="none"/>`;
const ciel = (g, sx, sy, r = 70) => `<rect width="390" height="300" fill="url(#c-n${g})"/><circle cx="${sx}" cy="${sy}" r="${r * 1.7}" fill="url(#c-so)" opacity=".8"/><circle cx="${sx}" cy="${sy}" r="${r * .27}" fill="#fff6d0"/>`;
const coll = (y, c, a = 14, f = 1, d = 0) => { let p = `M0 300V${y}`; for (let x = 0; x <= 390; x += 15) p += `L${x} ${(y - a * Math.sin(x / 390 * 6.3 * f + d) - a * .4 * Math.sin(x / 390 * 14 * f + d * 2)).toFixed(1)}`; return `<path d="${p}V300z" fill="${c}"/>`; };
// ——— les sept scènes : --p va de 0 (au départ) à 1 (étape accomplie)
const an = (t, h, o = '') => `<g class="an" style="transform:${t}${o ? ';opacity:' + o : ''}">${h}</g>`, gr = (x, y, a, b, h, r = 0) => an(`translate(${x}px,${y}px) scale(calc(${a} + ${(b - a).toFixed(2)}*clamp(0,(var(--p) - ${r})*${(1 / (1 - r)).toFixed(2)},1)))`, h);
const SC = [
  () => ciel(1, 292, 158, 80) + Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 151 + i * i * 7) % 390}" cy="${(i * 37 + i * i * 3) % 118 + 4}" r="${.7 + i % 3 * .4}" fill="#fff" opacity=".7"/>`).join('') + coll(178, '#b9744f', 12) + coll(204, '#d79a5e', 10, 1.3, 2) + coll(232, '#eebd78', 7, .8, 4)
    + [[62, 214, .55], [118, 206, .45], [330, 212, .5], [268, 204, .42], [28, 246, .8], [362, 252, .85], [96, 238, .7], [300, 238, .68]].map(([x, y, s], i) => gr(x, y, .12, s, pose('palmier', 0, 0, 100), i * .07)).join('')
    + [[195, 268, 1.5], [120, 262, .6], [274, 264, .65], [160, 238, .5], [232, 238, .5], [66, 282, .6], [328, 284, .6]].map(([x, y, s], i) => gr(x, y, .05, s, pose('eau', 0, 14, 100), i * .08)).join('') + gens(150, 282, .8, '#b8432f', '#f1e2bd') + gens(238, 284, .82, '#2f5f9a', '#e7d3a4') + gens(256, 288, .56, '#d9a441', '#f3e6c6'),
  () => ciel(2, 80, 62, 60) + coll(150, '#9dbb7c', 20, 1, 1) + coll(178, '#7fa95a', 14, 1.4, 3) + coll(208, '#6a9a48', 8, 1, 5) + [[40, 214], [104, 206], [170, 212], [238, 206], [304, 212], [362, 208]].map(([x, y]) => pose('vigne', x, y, 62)).join('') + coll(236, '#d8b170', 5, 1.2, 2) + pose('vigne', 24, 290, 88) + pose('vigne', 372, 292, 88)
    + an('translate(calc(-150px + 150px*var(--p)),0)', gens(120, 280, 1.35, '#a63a2a', '#f1e2bd', bras('-6-30', '8-42')) + `<path d="M108 224L284 220" stroke="#6b4524" stroke-width="7" stroke-linecap="round"/><path d="M108 222.500L284 218.500" stroke="#b98a55" stroke-width="2" stroke-linecap="round"/><path d="M196 222v10" stroke="#5e7d34" stroke-width="5"/><path d="M196 230q-26-16-36 2 18 12 36-2zM196 230q26-16 36 2-18 12-36-2z" fill="#6fa83f"/>` + [[-22, 0], [-8, -3], [8, -3], [22, 0], [-16, 11], [0, 9], [16, 11], [-10, 22], [6, 22], [-2, 33], [11, 30], [2, 43]].map(([x, y]) => `<circle cx="${196 + x}" cy="${240 + y}" r="8.600" fill="url(#c-ra)"/><circle cx="${193.500 + x}" cy="${237 + y}" r="2.300" fill="#fff" opacity=".6"/>`).join('') + gens(272, 280, 1.35, '#2f5f9a', '#e7d3a4', bras('-8-42', '6-30'))),
  () => ciel(3, 195, 172, 90) + coll(176, '#6b4256', 26, 1, 2) + pose('fort', 74, 190, 104) + pose('fort', 322, 192, 104)
    + [[195, 1.5, '#241a2e'], [112, 1.15, '#2e2138'], [280, 1.2, '#2e2138']].map(([x, s, c]) => an(`translate(${x}px,236px) scale(calc(${s} - ${(s - .34).toFixed(2)}*var(--p)))`, `<path d="M-34 0q-2-74 12-96l-4-14q26-14 52 0l-4 14q14 22 12 96z" fill="${c}"/><circle cy="-124" r="17" fill="${c}"/><path d="M-19-126q2-22 19-22t19 22l-6 1h-26z" fill="#4c3a55"/><path d="M42 6V-150" stroke="#4c3a55" stroke-width="5"/><path d="M42-172l9 24h-18z" fill="#6d5a76"/><path d="M-26-92q-20 12-22 48M26-92q14 8 16 26" stroke="${c}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M-7-126h4M4-126h4" stroke="#ffb86a" stroke-width="3" stroke-linecap="round"/>`)).join('') + coll(236, '#8d5a4c', 6, 1, 1) + coll(262, '#b97a54', 4, 1.4, 3)
    + an('translate(195px,285px) scale(calc(.55 + .6*var(--p)))', gens(-20, 0, 1, '#2f5f9a', '#f1e2bd', bras('-14-20', '15-52')) + gens(20, 0, 1, '#a63a2a', '#e7d3a4', bras('-14-48', '14-20'))),
  () => ciel(4, 300, 54, 60) + coll(112, '#b7a27a', 16, 1, 2) + coll(136, '#8fae68', 8, 1.3, 1) + '<path d="M0 142h390v158H0z" fill="#e2bd80"/><path d="M60 300L176 142h38L330 300z" fill="#efd3a0"/><path d="M96 262q8-3 14 1M262 250q9-3 15 1M176 196q8-3 13 0M222 180q6-2 11 0" stroke="#c79d5c" stroke-width="3" fill="none"/>'
    + [[166, 176, 26], [226, 172, 24], [138, 220, 34], [262, 216, 34], [110, 286, 46], [286, 288, 46]].map(([x, y, l]) => pose('pierre', x, y, l)).join('') + gens(180, 184, .42, '#d9a441', '#f3e6c6') + gens(208, 184, .42, '#7d4a92', '#f3e6c6') + gens(195, 192, .45, '#a63a2a', '#e7d3a4')
    + `<g>${gens(142, 256, .98, '#f7f1e2', '#fff', bras('-8-34', '9-30'))}${gens(248, 256, .98, '#f7f1e2', '#fff', bras('-9-30', '8-34'))}<path d="M134 224h122" stroke="#b9740f" stroke-width="5" stroke-linecap="round"/><path d="M168 204h54v28h-54z" fill="url(#c-or)" stroke="#8f5a0c" stroke-width="1.500"/><path d="M164 199h62v7h-62z" fill="#f6c445" stroke="#8f5a0c"/><path d="M174 199q0-17 18-13-5 5-5 13zM216 199q0-17-18-13 5 5 5 13z" fill="#ffe48a" stroke="#8f5a0c"/><path d="M176 212h38v13h-38z" fill="none" stroke="#8f5a0c" stroke-width="1.300"/></g>`
    + [-1, 1].map((s) => an(`translate(${s < 0 ? '' : '390px,0) scale(-1,1) translate('}calc(172px - 172px*var(--p)),0)`, `<path d="M-380 142H146Q132 176 96 214T30 300H-380z" fill="url(#c-ho)"/><path d="M146 142Q132 176 96 214T30 300" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" style="opacity:clamp(0,(var(--p) - .35)*4,.92)"/><path d="M-90 168h180M-90 196h150M-90 228h110M-90 262h80" stroke="#e9faff" stroke-width="3.500" stroke-linecap="round" stroke-dasharray="26 16" opacity=".6"/>`)).join(''),
  () => { const a = al(77); let m = ''; for (let l = 0; l < 6; l++) for (let c = -1; c < 11; c++) { const x = c * 38 + (l % 2) * 19, y = 212 - l * 22; if (x > 262 && x < 340) continue; const ch = a(), r = Math.round((a() - .5) * 110), dx = Math.round((a() - .5) * 60); m += an(`translate(calc(${x + 18}px + ${dx}px*var(--p)),calc(${y + 10}px + ${Math.round((l * 22 + 6 + ch * 14))}px*var(--p)*var(--p))) rotate(calc(${r}deg*var(--p)))`, `<rect x="-18" y="-10" width="36" height="20" rx="3" fill="${['#e2bd88', '#d3a870', '#c79a62', '#ddb67e'][Math.floor(ch * 4)]}" stroke="#8d6438" stroke-width="1.300"/><path d="M-15-7h28" stroke="#fff2d4" stroke-width="1.600" opacity=".55"/>`); }
    return ciel(5, 70, 72, 70) + coll(150, '#c79a78', 12, 1, 2) + [[36, 108], [96, 98], [154, 106], [214, 96]].map(([x, y], i) => `<path d="M${x - 24} 224V${y}h48v${224 - y}z" fill="${i % 2 ? '#d8ae7a' : '#c99b66'}"/><path d="M${x - 8} ${y + 12}h7v10h-7zM${x + 6} ${y + 12}h7v10h-7z" fill="#5b3a22"/>`).join('') + pose('palmier', 12, 176, 70) + pose('palmier', 184, 170, 60)
      + '<path d="M0 224h390v76H0z" fill="#e6bf83"/>' + m + '<path d="M262 232V84h12v-9h12v9h12v-9h12v9h12v-9h12v9h6v148z" fill="url(#c-mu)" stroke="#8d6438" stroke-width="1.500"/><path d="M288 112h24v28h-24z" fill="#3b2313"/><path d="M299 138q-5 28 1 60" stroke="#d4202c" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M262 168h78M262 200h78" stroke="#a97a48" stroke-width="1.500" opacity=".7"/>'
      + [[46, 288], [98, 292], [150, 288], [202, 292]].map(([x, y], i) => gens(x, y, 1, ['#f7f1e2', '#2f5f9a', '#f7f1e2', '#a63a2a'][i], i % 2 ? '#e7d3a4' : '#fff', i % 2 ? bras('-15-52', '15-52') : bras('-9-24', '14-42') + '<path d="M8-44q14 0 20-14l7 5Q26-34 8-39z" fill="#e8d3a0" stroke="#8d6438"/>')).join(''); },
  () => ciel(6, 318, 60, 60) + coll(148, '#a9b57e', 16, 1, 3) + pose('olivier', 40, 176, 60) + pose('olivier', 352, 172, 56) + coll(174, '#a8743f', 8, 1.2, 1) + [0, 1, 2, 3, 4].map((i) => `<path d="M-10 ${200 + i * 24}q100-12 200-2t210-4" stroke="#7d5128" stroke-width="5" fill="none" opacity=".55"/>`).join('')
    + [[36, 214, 58], [96, 210, 58], [294, 210, 58], [354, 216, 58], [60, 254, 74], [330, 254, 74], [24, 298, 86], [112, 298, 84], [278, 298, 84], [368, 298, 86]].map(([x, y, l], i) => gr(x, y, .1, 1, pose('ble', 0, 0, l), .25 + i * .04)).join('')
    + [[52, 216, .8], [120, 212, .75], [186, 208, .7], [252, 212, .75], [326, 218, .8], [30, 262, 1], [100, 268, 1.1], [292, 266, 1.1], [366, 262, 1]].map(([x, y, s], i) => `<g transform="translate(${x} ${y})">` + an(`translate(0,calc(var(--p)*-12px)) rotate(calc(${i % 2 ? 40 : -40}deg*var(--p))) scale(calc(${s} - ${s}*clamp(0,(var(--p) - ${(i * .06).toFixed(2)})*2,1)))`, '<foreignObject x="-42" y="-80" width="84" height="84"><b class="fr out" style="--x:71.43%"></b></foreignObject>') + '</g>').join('')
    + gens(195, 286, 1.35, '#2f5f9a', '#f1e2bd', bras('-16-20', '17-34') + '<path d="M17-34q14-10 18-26 8 18-14 30z" fill="#f0d27a" stroke="#8f5a0c"/>'),
  () => ciel(7, 262, 92, 95) + coll(196, '#6b7f86', 20, 1, 1) + '<path d="M-10 300L70 206l34 14 62-88 36-62 30 44 22-10 60 92 40 10 60 94z" fill="url(#c-mo)"/><path d="M202 70l30 44 22-10 60 92 40 10 60 94H236z" fill="#3e4a55" opacity=".45"/><path d="M202 70l-20 34 12 6 9-10 12 14 12-8z" fill="#ffe0a8" opacity=".4"/>' + coll(262, '#6f9350', 9, 1, 4)
    + '<path d="M96 286C150 274 226 264 222 240S150 216 160 190 232 168 224 142 202 110 203 78" stroke="#f4dba6" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="1 13"/>' + [[34, 288, 74], [330, 292, 82], [290, 262, 50], [372, 266, 56], [130, 246, 36]].map(([x, y, l]) => pose('olivier', x, y, l)).join('') + pose('vigne', 246, 294, 70)
    + an('scale(1)', gr(262, 188, .1, 1, pose('fort', 0, 0, 62), .5), 'clamp(0,(var(--p) - .4)*3,1)')
    + `<g class="an mch">${gens(0, 0, .95, '#2f5f9a', '#f1e2bd', bras('-12-18', '15-30') + '<path d="M16 2V-48" stroke="#6b4524" stroke-width="3.500" stroke-linecap="round"/>') + '<path d="M-5-42q5 13 10 0l-1 7q-4 6-8 0z" fill="#f4f1ea" transform="scale(.95)"/>'}</g>`,
];
const scene = (c, p = 1, cl = '', al = 'xMidYMid') => `<svg class="sc ${cl}" viewBox="0 0 390 300" preserveAspectRatio="${al} slice" style="--p:${p}" role="img" aria-label="${esc(T[c][0])}, ${esc(T[c][1])}">${SC[c]()}</svg>`;
// le cadrage qui garde les personnages visibles quand la place manque
const cad = (c, fait) => (c === 6 && fait ? 'xMidYMin' : 'xMidYMax');
const joue = (e, p) => e?.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
// ——— la carte : une bande de pays par étape, du désert (en bas) à la montagne de Caleb (en haut)
const HB = 700, SOL = [['#e8bd7c', '#f0cd92'], ['#8fb35f', '#a7c678'], ['#b98d62', '#cba377'], ['#a2b56c', '#b9c785'], ['#d9b078', '#e7c691'], ['#a98a55', '#bda06a'], ['#7f9f62', '#9ab77a']], DEC = [['palmier', 'palmier', 'tente', 'roche'], ['vigne', 'vigne', 'olivier', 'vigne'], ['fort', 'roche', 'mont', 'roche'], ['olivier', 'palmier', 'tente', 'roche'], ['palmier', 'roche', 'palmier', 'ble'], ['ronce', 'ronce', 'roche', 'ronce'], ['olivier', 'mont', 'vigne', 'olivier']], TA = { palmier: 62, olivier: 60, vigne: 58, tente: 58, roche: 44, mont: 104, fort: 84, ble: 52, ronce: 54 };
const noeud = (c, k) => [195 + (c % 2 ? -1 : 1) * 122 * Math.sin((k - .3) / 10 * 6.283), 478 - (k - 1) * 48.500];
const route = (c) => { const p = [[195, HB + 4], [195, 560], ...Array.from({ length: 10 }, (_, i) => noeud(c, i + 1)), [195, -4]]; let d = `M${p[0]}`; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], e = p[i + 1], f = p[i + 2] || e; d += `C${[b[0] + (e[0] - a[0]) / 6, b[1] + (e[1] - a[1]) / 6, e[0] - (f[0] - b[0]) / 6, e[1] - (f[1] - b[1]) / 6, ...e].map((v) => v.toFixed(1))}`; } return d; };
const bande = (c, fait, ici) => { const a = al(c * 131 + 17), N10 = Array.from({ length: 10 }, (_, i) => noeud(c, i + 1)), [s0, s1] = SOL[c], hy = c === 3 ? 262 : -99; let h = `<defs>${lg('s' + c, SOL[Math.min(NC - 1, c + 1)][0], s0, s0, s0)}</defs><rect width="390" height="${HB + 1}" fill="${c < NC - 1 ? `url(#s${c})` : s0}"/>`;
  for (let i = 0; i < 16; i++) h += `<ellipse cx="${(a() * 390).toFixed(0)}" cy="${(80 + a() * 560).toFixed(0)}" rx="${(40 + a() * 70).toFixed(0)}" ry="${(14 + a() * 22).toFixed(0)}" fill="${i % 3 ? s1 : '#5a3c1c'}" opacity="${i % 3 ? .55 : .07}"/>`;
  if (c === 3) h += `<path d="M-5 ${hy - 34}q100-26 200 0t200-6v66q-100 28-200 2t-200 8z" fill="#d9c48c"/><path d="M-5 ${hy - 26}q100-26 200 0t200-6v50q-100 28-200 2t-200 8z" fill="url(#c-ea)"/><path d="M20 ${hy - 14}q40-9 80 0M250 ${hy}q46-8 90-2M40 ${hy + 12}q30-6 60 0M290 ${hy - 18}q20-4 40 0" stroke="#e9fbff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`;
  const r = route(c); h += `<path d="${r}" stroke="#4a2f16" stroke-opacity=".25" stroke-width="30" fill="none"/>${c === 3 ? `<path d="${r}" stroke="#d9c48c" stroke-width="38" fill="none"/>` : ''}<path d="${r}" stroke="#f7e3b4" stroke-width="22" fill="none"/><path d="${r}" stroke="#c99a57" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round" fill="none"/>`;
  const L = []; for (let e = 0; e < 420 && L.length < 26; e++) { const k = DEC[c][Math.floor(a() * 4)], t = TA[k] * (.85 + a() * .3), x = 14 + a() * 362, y = 70 + a() * 470; if (c === 3 && Math.abs(y - hy) < 66) continue; if (N10.some(([X, Y]) => Math.abs(X - x) < t / 2 + 27 && y > Y - 24 && y - t < Y + 28) || (y > 500 && Math.abs(x - 195) < 30 + t / 2) || (y < 90 && Math.abs(x - 195) < 40 + t / 2)) continue; if (N10.some(([X, Y], i) => { const q = N10[i + 1]; return q && Math.abs((X + q[0]) / 2 - x) < t / 2 + 14 && Math.abs((Y + q[1]) / 2 - y + t * .3) < t * .5 + 8; })) continue; if (L.some((q) => Math.hypot(q.x - x, (q.y - y) * 1.3) < (q.t + t) * .47)) continue; L.push({ k, t, x, y }); }
  h += L.sort((p, q) => p.y - q.y).map(({ k, t, x, y }) => (k === 'ronce' ? (fait ? pose('ble', x, y, t) : `<ellipse cx="${x}" cy="${y - 3}" rx="${t * .4}" ry="5" fill="#2b1a0e" opacity=".3"/><foreignObject x="${x - t / 2}" y="${y - t}" width="${t}" height="${t}"><b class="fr out" style="--x:71.43%"></b></foreignObject>`) : pose(k, x, y, t))).join('');
  if (c === 0) h += pose('eau', 60, 330, 70) + pose('eau', 330, 190, 60);
  return `<svg viewBox="0 0 390 ${HB}" aria-hidden="true">${h}</svg>`; };
const st = document.createElement('style'); st.textContent = `.sc{display:block;width:100%;height:100%}.sc .an{transition:transform 1.500s cubic-bezier(.4,0,.2,1),opacity 1.200s}.sc .mch{offset-path:path('M96 288C150 274 226 264 222 240S150 216 160 190 232 168 224 142 202 110 203 74');offset-rotate:0deg;offset-distance:calc(var(--p)*100%);transition:offset-distance 1.800s ease-in-out}
.ca2{padding:0!important;gap:0!important;background:#7f9f62;display:block!important}
.ca2>*{max-width:none!important}.ca2 .ht{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:10px;width:100%;padding:max(10px,env(safe-area-inset-top)) 14px 10px;background:#0A2C86;color:#FFFFFF;box-shadow:0 3px 14px rgba(0,0,0,.4)}.ca2 .ht .r{flex:none}.ca2 .ht span{flex:1;font:700 20px/1.15 var(--t,Georgia)}.ca2 .ht small{display:block;font:600 13px/1.4 Poppins,sans-serif;color:#FFBE1A}
.pys{max-width:520px;margin:0 auto;position:relative}.by{position:relative;aspect-ratio:390/${HB}}.by>svg{position:absolute;inset:0;width:100%;height:100%;display:block}.by.loin>svg{filter:saturate(.62) brightness(.93)}
.no{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;padding:0;font:700 18px/1 Poppins,sans-serif;display:grid;place-items:center;background:radial-gradient(circle at 38% 28%,#fff3c4,#f3bd3f 55%,#c27d14);color:#4a2a08;box-shadow:0 0 0 3px #fff6dd,0 5px 0 2px #8a5a17,0 9px 12px rgba(0,0,0,.35);z-index:2}.no.pro{background:radial-gradient(circle at 38% 28%,#f4ead6,#cbb994 60%,#a08c66);color:#5c4a2c;box-shadow:0 0 0 3px #e9dcc0,0 5px 0 2px #7d6a48,0 8px 10px rgba(0,0,0,.3)}.no.ici{width:60px;height:60px;margin:-30px 0 0 -30px;font-size:22px;background:radial-gradient(circle at 38% 28%,#c9f3a4,#58a83f 58%,#2c6d26);color:#fff;text-shadow:0 1px 3px #16400f}.no.gde{width:62px;height:62px;margin:-31px 0 0 -31px;font-size:21px;border-radius:20px;transform:rotate(45deg) scale(.86)}.no.gde>*{transform:rotate(-45deg)}.no .ets{position:absolute;left:50%;top:100%;transform:translate(-50%,-4px);display:flex;gap:0;font-size:0}.no.gde .ets{transform:rotate(-45deg);left:78%;top:78%}.no .ets svg{width:17px;height:17px;filter:drop-shadow(0 1px 1px #3a2208)}
.pn2{position:absolute;left:50%;top:83.500%;transform:translate(-50%,-50%);width:86%;height:23.500%;border-radius:22px;overflow:hidden;padding:0;z-index:2;box-shadow:0 0 0 4px #FFC928,0 0 0 6px #8a5a17,0 10px 20px rgba(0,0,0,.4);background:#0A2C86;text-align:left}.pn2 .sc{position:absolute;inset:0}.pn2 span{position:absolute;left:0;right:0;top:0;padding:9px 66px 24px 14px;background:linear-gradient(rgba(10,44,134,.88) 45%,transparent);color:#fff6e2;font:700 21px/1.15 var(--t,Georgia)}.pn2 small{display:block;font:600 13px/1.4 Poppins,sans-serif;color:#ffd98c}.pn2 .ps2{position:absolute;right:10px;top:8px;width:46px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}
.cb2{position:absolute;width:62px;height:62px;margin:-92px 0 0 -31px;z-index:16;pointer-events:none;transition:left 1.600s ease-in-out,top 1.600s ease-in-out}.cb2>i{position:absolute;inset:0;border-radius:50% 50% 50% 8px;transform:rotate(-45deg);background:#fff6dd;box-shadow:0 0 0 3px #2c6d26,0 4px 8px rgba(0,0,0,.4)}.cb2 .fr{position:absolute;inset:5px;width:auto;height:auto;border-radius:50%;background-color:#bfe0ee}
.arr{height:150px;position:relative;background:linear-gradient(#ffd98c,#f3b77a 40%,#7f9f62);display:grid;place-items:center;text-align:center;color:#4a2a14;font:700 22px/1.25 var(--t,Georgia);padding:12px 20px}.arr small{display:block;font:600 14px/1.4 Poppins,sans-serif}.dep{background:#e8bd7c;text-align:center;color:#4a2a14;font:600 14px/1.4 Poppins,sans-serif;padding:14px 24px 104px}
.bs{position:fixed;left:0;right:0;bottom:0;z-index:20;padding:12px 18px max(16px,env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(10,44,134,.75) 45%);pointer-events:none}.bs .g{pointer-events:auto;max-width:480px;margin:0 auto;display:block;width:100%}
.dss.his{gap:11px;background:#0A2C86;padding-bottom:0}.dss.his>:last-child{margin-bottom:0}.his>.g{position:sticky;bottom:14px;flex:none;z-index:2;box-shadow:0 0 0 14px #0A2C86,0 -14px 16px 8px #0A2C86;margin-top:auto!important}.his .cs{width:min(100%,460px);flex:none;height:min(36dvh,300px);border-radius:22px;overflow:hidden;box-shadow:0 0 0 3px #FFC928,0 8px 22px rgba(0,0,0,.45);align-self:center}.his h2{margin:0}.his .lie{color:var(--o);font-weight:600;font-size:15px}.his .viv2{background:rgba(242,200,121,.95);color:#2f1e14;border-radius:18px;padding:9px 15px 11px;font-weight:600;font-size:15.500px;line-height:1.38}.his .viv2 small{display:block;font-size:13px;opacity:.85}.his blockquote{font-size:17px;line-height:1.45}.his .pg{display:flex;align-items:center;justify-content:center;gap:9px;font-weight:600;font-size:15px}.his .pg svg{width:42px;height:38px;flex:none}
.cal .cs2{position:absolute;inset:0!important;height:auto!important;left:0;right:0;bottom:0}
@media(max-height:700px){.his .cs{height:25dvh}.his{gap:8px}.his blockquote{font-size:15.500px}.his p{font-size:15px!important}}
@media(orientation:landscape) and (max-height:560px){.his .cs{height:120px;width:200px}}
@media(prefers-reduced-motion:no-preference){.cb2>span{position:absolute;inset:0;animation:cb2 1.300s ease-in-out infinite alternate}@keyframes cb2{to{transform:translateY(-7px)}}.no.ici:after{content:'';position:absolute;inset:-9px;border-radius:50%;border:3px solid #fff6dd;animation:no2 1.500s ease-out infinite}@keyframes no2{from{transform:scale(.85);opacity:.9}to{transform:scale(1.25);opacity:0}}}@media(prefers-reduced-motion:reduce){.sc .an,.sc .mch,.cb2{transition:none}}`; document.head.append(st);
const PI = '<svg class="ps2" viewBox="0 0 60 54" aria-hidden="true"><use href="#c-pierre"/></svg>';
// la page d'une étape : l'arrivée (avant) ou le souvenir (après)
const histoire = (c, apres) => { const [n, l, t0, v0, t1, v1, viv] = T[c], [r, t] = apres ? v1 : v0; return { h: `<div class="cs">${scene(c, 0, '', cad(c, apres))}</div><div><h2>${n}</h2><p class="lie">${apres ? 'Étape accomplie' : `Étape ${c + 1} sur ${NC}, ${l}`}</p></div><p style="font-size:16.500px;line-height:1.45">${apres ? t1 : t0}</p><blockquote>« ${esc(t)}${/[;,]$/.test(t) || apres && c === 4 ? ' …' : ''} »</blockquote><cite>${esc(r)}</cite>${apres ? `<div class="viv2"><small>À vivre aujourd'hui</small>${viv}</div>` : ''}`, dit: `${n}. ${apres ? t1 : t0} ${t} ${r}` }; };
// h.max : niveau à jouer ; h.et : étoiles ; h.vu : dernière place de Caleb sur la carte
const carte = (o) => { const n = o.max, V = o.v ?? voy(n), c0 = V === voy(n) ? chap(n) : NC - 1, base = V * P7, et = o.et || {}; const pos = (m) => { const c = chap(m), k = (m - 1) % PAR + 1, [x, y] = noeud(c, k); return { c, x: x / 3.9, y: y / HB * 100 }; };
  const by = Array.from({ length: NC }, (_, i) => NC - 1 - i).map((c) => { const fin = base + (c + 1) * PAR, fait = n > fin, loin = base + c * PAR >= n; return `<div class="by${loin ? ' loin' : ''}" data-c="${c}">${bande(c, fait, c === c0)}${Array.from({ length: PAR }, (_, i) => { const m = base + c * PAR + i + 1, [x, y] = noeud(c, i + 1), e = et[m] || 0, q = m === n ? 'ici' : m > n ? 'pro' : ''; return `<button class="no ${q}${i === 9 ? ' gde' : ''}" style="left:${x / 3.9}%;top:${y / HB * 100}%;z-index:${3 + i}" data-a="n" data-x="${m}" aria-label="Niveau ${m}${m > n ? ', pas encore ouvert' : m < n ? ', terminé' : ', à jouer'}${e ? `, ${e} étoile${e > 1 ? 's' : ''}` : ''}"><span>${m}</span>${e ? `<span class="ets">${[1, 2, 3].map((k) => J.etoile(k <= e)).join('')}</span>` : ''}</button>`; }).join('')}<button class="pn2" data-a="h" data-x="${c}" aria-label="${esc(T[c][0])}, lire l'histoire">${scene(c, fait ? 1 : c === c0 && !loin ? ((n - 1) % PAR) / PAR : 0, '', cad(c, fait))}<span><small>Étape ${c + 1}${fait ? ', accomplie' : loin ? ', pas encore atteinte' : ''}</small>${T[c][0]}</span>${fait ? PI : ''}</button></div>`; }).join('');
  const p = pierres(n), h = `<section class="v ca2"><div class="ht">${window.SEUL ? '' : J.ret('menu')}<span>Le voyage vers Canaan<small>${V ? `Voyage ${V + 1}, niveaux ${base + 1} à ${base + P7}` : p ? `${p} pierre${p > 1 ? 's' : ''} du souvenir sur ${NC}` : 'Sept étapes, du désert à la montagne'}</small></span></div><div class="pys"><button class="arr" style="width:100%;border-radius:0" data-a="f"><span>${n > base + P7 || V ? 'Le pays promis<small>Tu y es arrivé. Touche ici pour lire.</small>' : 'Le pays promis<small>Dieu tient ses promesses.</small>'}</span></button>${by}<div class="dep">Départ : la mer Rouge.<br>Cette carte raconte le voyage. Elle ne montre pas les vraies distances.${V ? `<br><button class="s" style="margin-top:10px;background:#0A2C86" data-a="v" data-x="${V - 1}">Revoir le voyage ${V}</button>` : ''}</div></div><div class="bs"><button class="g" data-a="j">Niveau ${n}<small>${T[chap(n)][0]}</small></button></div></section>`;
  return { h, apres: (racine) => { const v = racine.querySelector('.ca2'), but = pos(n), bys = (c) => v.querySelector(`[data-c="${c}"]`); if (V !== voy(n)) { v.scrollTop = v.scrollHeight; return; } const e = document.createElement('div'); e.className = 'cb2'; e.innerHTML = '<span><i></i><b class="fr out" style="--x:100%"></b></span>'; const dv = o.vu && o.vu < n && voy(o.vu) === V && chap(o.vu) === chap(n) ? pos(o.vu) : but; e.style.left = dv.x + '%'; e.style.top = dv.y + '%'; bys(but.c).append(e); const H = bys(but.c); v.scrollTop = H.offsetTop + H.offsetHeight * but.y / 100 + v.querySelector('.pys').offsetTop - v.clientHeight * .52; if (dv !== but) setTimeout(() => { e.style.left = but.x + '%'; e.style.top = but.y + '%'; }, 450); } }; };
window.MC = { pose, gens, bras, SOL, DEC, TA, al, cad, T, FIN, NC, PAR, P7, chap, voy, pierres, scene, joue, histoire, carte, PI };
}
