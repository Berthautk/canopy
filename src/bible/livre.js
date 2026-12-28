// La Bible à feuilleter : découpe d'un chapitre en pages entières et pages qui tournent sous le doigt.
// Tout se passe en dehors de Preact : pendant le geste, seuls « transform » et « opacity » changent, et il n'y a jamais plus de trois pages dessinées
// (celle du dessous, le recto et le verso de la feuille qui tourne).
import { chargerChapitre, chargerLivre } from './bible.js';
import { LIVRES, PAR_CODE, cleVerset } from './references.js';

export const TAILLES_LIVRE = { petit: [15.5, 24], moyen: [17.5, 27], grand: [21, 33] };   // [lettres, interligne] en pixels entiers : les lignes tombent toujours juste
// La police du livre doit être là avant de découper : sinon les lignes n'auraient pas la bonne longueur. (3 s au plus, puis on redécoupe à son arrivée.)
const policePrete = () => Promise.race([Promise.all(['460 17px Literata', '700 17px Literata', '800 11px Figtree'].map((f) => document.fonts.load(f, 'Aéœ’1'))).catch(() => {}), new Promise((ok) => setTimeout(ok, 3000))]);
const TETE = 38;            // hauteur du titre courant (« JEAN 3 ») en haut de la page
const MARGE_BORD = 18;      // bord de l'écran : le geste « retour » du téléphone, pas une page à tourner
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const echapper = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const souder = (m) => (/[-–—/]/.test(m) ? m.replace(/([-–—/])(?=.)/g, '$1\u2060').replace(/(.)(?=—)/g, '$1\u2060') : m);   // « Jésus-Christ » ne se coupe pas en fin de ligne
export const nomCourant = (code, c) => (code === 'PSA' ? (c ? 'Psaume' : 'Psaumes') : PAR_CODE[code].nom) + (c ? ' ' + c : '');

export class Livre {
  // surPage(page, raison) ; surToucher(numéro de verset ou null) ; surBord(sens, manque, raison) : début ou fin de la Bible, ou chapitre pas encore arrivé sur le téléphone
  constructor(racine, { surPage, surToucher, surBord, surGeste }) {
    Object.assign(this, { racine, surPage, surToucher, surBord, surGeste });
    racine.innerHTML = '<div class="lb-couv"></div><div class="lb-ruban"></div><div class="lb-tranche"></div><div class="lb-bas"></div><div class="lb-gauche"></div>'
      + '<div class="lb-pap" data-p="sous"><div class="lb-tx"></div><div class="lb-omb lb-omb--sous"></div></div>'
      + '<div class="lb-feuille" aria-hidden="true"><div class="lb-pap" data-p="recto"><div class="lb-tx"></div><div class="lb-omb lb-omb--recto"></div></div><div class="lb-pap lb-pap--verso"></div></div>';
    const q = (s) => racine.querySelector(s);
    this.sous = q('[data-p="sous"]'); this.recto = q('[data-p="recto"]'); this.feuille = q('.lb-feuille');
    this.ombreSous = q('.lb-omb--sous'); this.ombreRecto = q('.lb-omb--recto');
    this.mesure = document.createElement('div'); this.mesure.className = 'lb-mesure'; this.mesure.setAttribute('aria-hidden', 'true'); document.body.append(this.mesure);
    this.version = 'LSG'; this.taille = 'moyen'; this.textes = new Map(); this.entiers = new Set(); this.coupes = new Map();
    this.pos = null; this.choisis = new Set(); this.notes = {}; this.jour = null; this.voix = null; this.anim = null; this.geste = null;
    this.policeArrivee = (e) => { if (e.fontfaces?.some((f) => /Literata/.test(f.family))) this.recouper(true); };
    document.fonts.addEventListener?.('loadingdone', this.policeArrivee);
    this.ecouter();
  }
  detruire() { this.fini = true; document.fonts.removeEventListener?.('loadingdone', this.policeArrivee); this.anim?.arreter(); this.mesure.remove(); this.racine.innerHTML = ''; this.debrancher(); }

  /* ---------- le texte ---------- */
  cleTexte(code) { return this.version + '/' + code; }
  texte(code) { return this.textes.get(this.cleTexte(code)); }
  a(code, c) { return !!this.texte(code)?.[c - 1]; }
  // Le chapitre demandé d'abord (sur un réseau lent il arrive bien avant le livre), puis tout le livre pendant la lecture.
  async charger(code, c) {
    if (this.a(code, c)) return;
    const k = this.cleTexte(code), versets = await chargerChapitre(code, c, this.version);
    if (!this.textes.get(k)?.[c - 1]) { const l = [...(this.textes.get(k) || [])]; l[c - 1] = versets; this.textes.set(k, l); }
  }
  async completer(code) {
    const k = this.cleTexte(code); if (this.entiers.has(k)) return;
    const l = await chargerLivre(code, this.version); this.textes.set(k, l.chapitres); this.entiers.add(k);
  }

  /* ---------- la découpe en pages ---------- */
  // Le chapitre est posé une seule fois, d'un trait, dans une colonne invisible de la bonne largeur. On regarde à quelle ligne tombe chaque mot,
  // et chaque page prend un nombre entier de lignes : aucun mot perdu, aucune ligne coupée.
  mots(code, c) {
    const l = [];
    let vers = false;
    (this.texte(code)?.[c - 1] || []).forEach((t, i) => {
      if (!t) return;
      const lignes = t.split('\n');
      lignes.forEach((ligne, j) => ligne.split(' ').filter(Boolean).forEach((m, k) => l.push({ v: i + 1, m: echapper(souder(m)), debut: !j && !k, ligne: !k && (j > 0 || (l.length > 0 && (vers || lignes.length > 1))) })));
      vers = lignes.length > 1;
    });
    return l;
  }
  html(ch, a, b) {
    let h = `<div class="lb-hd">${nomCourant(ch.code, a ? ch.c : 0)}</div>` + (a ? '' : `<span class="lb-nb">${ch.c}</span>`), v = 0;
    for (let k = a; k < b; k++) {
      const x = ch.mots[k], br = x.ligne && k > a ? '<br>' : '';
      if (x.v !== v) {
        if (v) h += '</span>' + (br || ' ');
        v = x.v; h += `<span class="v" data-v="${v}" data-mots-avant="${k - ch.debut[v]}" data-mots-total="${ch.nb[v]}">${x.debut && (v > 1 || a) ? `<sup>${v}</sup>` : ''}${x.m}`;
      } else h += (br || ' ') + x.m;
    }
    return h + (v ? '</span>' : '');
  }
  pages(code, c) {
    const cle = this.cleTexte(code) + '.' + c;
    let ch = this.coupes.get(cle); if (ch) { this.coupes.delete(cle); this.coupes.set(cle, ch); return ch; }
    const zone = this.sous.firstChild, H = zone.clientHeight, [, IL] = TAILLES_LIVRE[this.taille];
    ch = { code, c, mots: this.mots(code, c), debut: {}, nb: {}, pages: [] };
    ch.mots.forEach((x, k) => { ch.debut[x.v] ??= k; ch.nb[x.v] = (ch.nb[x.v] || 0) + 1; });
    const n = ch.mots.length, parPage = Math.max(3, Math.floor((H - TETE) / IL));
    this.mesure.innerHTML = `<div class="lb-tx" lang="${this.langue || 'fr'}">${this.html(ch, 0, n)}</div>`;
    const tx = this.mesure.firstChild; tx.style.width = getComputedStyle(zone).width;   // la largeur exacte (324,73 px…) : arrondie, une ligne se coupe autrement et la dernière sort de la page
    this.poserTaille(tx);
    // Chaque mot retrouve sa place dans le texte posé.
    const noeuds = [], places = [];
    tx.querySelectorAll('.v').forEach((el) => el.childNodes.forEach((nd) => { if (nd.nodeType !== 3) return; let o = 0; nd.data.split(' ').forEach((m) => { if (m) { noeuds.push(nd); places.push([o, o + m.length]); } o += m.length + 1; }); }));
    const r = document.createRange(), haut = tx.getBoundingClientRect().top + TETE;
    const ligne = (k) => { r.setStart(noeuds[k], places[k][0]); r.setEnd(noeuds[k], places[k][1]); const b = r.getBoundingClientRect(); return Math.floor(((b.top + b.bottom) / 2 - haut) / IL); };
    let a = 0;
    while (a < n) {
      const l0 = a ? ligne(a) : 0; let bas = a + 1, sup = n;      // premier mot qui tombe après la dernière ligne de la page
      while (bas < sup) { const m = (bas + sup) >> 1; ligne(m) >= l0 + parPage ? sup = m : bas = m + 1; }
      ch.pages.push({ a, b: bas, de: ch.mots[a].v, fin: ch.mots[bas - 1].v }); a = bas;
    }
    if (!n) ch.pages.push({ a: 0, b: 0, de: 1, fin: 1 });
    this.mesure.innerHTML = '';
    if (this.coupes.size >= 12) this.coupes.delete(this.coupes.keys().next().value);
    this.coupes.set(cle, ch); return ch;
  }
  pageDuMot(ch, k) { return Math.max(0, ch.pages.findIndex((x) => k >= x.a && k < x.b)); }
  pageDuVerset(ch, v) { let k = ch.debut[v]; if (k === undefined) { const plus = Object.keys(ch.debut).map(Number).filter((x) => x >= v)[0]; k = plus ? ch.debut[plus] : ch.mots.length - 1; } return this.pageDuMot(ch, k); }

  // La page d'à côté, d'un chapitre et d'un livre à l'autre, de Genèse 1 à Apocalypse 22.
  voisin(q, s) {
    let { code, c, p } = q; p += s;
    const ch = this.pages(code, c); if (p >= 0 && p < ch.pages.length) return { code, c, p };
    c += s;
    if (c < 1 || c > PAR_CODE[code].chapitres.length) {
      const l = LIVRES[LIVRES.indexOf(PAR_CODE[code]) + s]; if (!l) return null;
      code = l.code; c = s > 0 ? 1 : l.chapitres.length;
    }
    if (!this.a(code, c)) return { manque: { code, c } };
    return { code, c, p: s > 0 ? 0 : this.pages(code, c).pages.length - 1 };
  }

  /* ---------- le dessin ---------- */
  poserTaille(el) { const [t, il] = TAILLES_LIVRE[this.taille]; el.style.setProperty('--lb-t', t + 'px'); el.style.setProperty('--lb-il', il + 'px'); }
  mettre(papier, q) {
    const tx = papier.firstChild, ch = this.pages(q.code, q.c), x = ch.pages[q.p];
    tx.lang = this.langue || 'fr'; tx.innerHTML = this.html(ch, x.a, x.b); this.decorer(papier, q);
  }
  // Surlignages, favoris, notes, versets choisis, verset du jour, verset lu par la voix : posés sur le texte, sans jamais déplacer une ligne.
  decorer(papier, q) {
    for (const el of papier.querySelectorAll('.v')) {
      const v = +el.dataset.v, an = this.notes[cleVerset(q.code, q.c, v)] || {}, j = this.jour;
      const ici = q.code === this.pos?.code && q.c === this.pos?.c;
      const duJour = j && j.code === q.code && j.c === q.c && v >= j.v && v <= (j.fin || j.v);
      el.className = 'v' + (an.couleur ? ' v--c v--' + an.couleur : duJour ? ' v--jour' : '') + (ici && this.choisis.has(v) ? ' v--on' : '') + (el.classList.contains('v--eclat') ? ' v--eclat' : '');
      if (this.voix && this.voix.code === q.code && this.voix.c === q.c && this.voix.v === v && papier === this.sous) el.dataset.voixActif = 'oui'; else delete el.dataset.voixActif;
      el.querySelector('.v__marques')?.remove();
      if ((an.favori || an.note) && +el.dataset.motsAvant === 0) {
        const m = document.createElement('i'); m.className = 'v__marques' + (an.favori ? ' v__marques--f' : '') + (an.note ? ' v__marques--n' : '');
        m.setAttribute('role', 'img'); m.setAttribute('aria-label', [an.favori && 'favori', an.note && 'note'].filter(Boolean).join(', ')); el.prepend(m);
      }
    }
  }
  redecorer() { if (this.pos) this.decorer(this.sous, this.pos); if (this.anim || this.geste?.s) this.decorer(this.recto, this.rectoPos); }
  info() {
    const { code, c, p } = this.pos, ch = this.pages(code, c), x = ch.pages[p];
    return { code, c, p, de: x.de, fin: x.fin, np: ch.pages.length, derniere: p === ch.pages.length - 1, versets: (this.texte(code)?.[c - 1] || []).length };
  }
  repos(raison) {
    this.mettre(this.sous, this.pos); this.feuille.style.display = 'none'; this.ombreSous.style.opacity = 0;
    if (raison !== 'recouper' && this.repere === undefined) this.mot = this.pages(this.pos.code, this.pos.c).pages[this.pos.p].a;   // l'endroit à garder si la taille ou la hauteur change
    this.surPage?.(this.info(), raison);
    this.preparerSuite();
  }
  // Pendant que la personne lit : le livre d'à côté est chargé si on en approche, et les pages voisines sont déjà découpées.
  preparerSuite() {
    clearTimeout(this.minuteur);
    this.minuteur = setTimeout(async () => {
      if (this.fini || !this.pos) return;
      const { code, c } = this.pos, i = LIVRES.indexOf(PAR_CODE[code]);
      try {
        await this.completer(code);
        for (const [l, pres] of [[LIVRES[i + 1], c >= PAR_CODE[code].chapitres.length - 1], [LIVRES[i - 1], c <= 2]]) if (l && pres) await this.completer(l.code);
      } catch { /* pas de réseau : on réessaiera à la page suivante */ }
      const pause = () => new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 600 }) : setTimeout(ok, 60)));
      for (const s of [1, -1]) { await pause(); if (this.fini || this.anim || this.geste) return; this.voisin(this.pos, s); }
    }, 120);
  }

  async aller(code, c, v = 1, { eclat = false, raison = 'aller' } = {}) {
    const n = (this.appel = (this.appel || 0) + 1);
    try { await Promise.all([this.charger(code, c), policePrete()]); } catch (e) { if (this.fini || n !== this.appel) return false; throw e; }   // la personne a choisi un autre passage entre-temps : cet échec ne la regarde plus
    if (this.fini || n !== this.appel) return false;
    this.finir(); const change = !this.pos || this.pos.code !== code || this.pos.c !== c; if (change) this.choisis.clear();
    const ch = this.pages(code, c); this.pos = { code, c, p: this.pageDuVerset(ch, v || 1) };
    this.repere = v > 1 ? ch.debut[v] : undefined; this.repos(raison); if (this.repere !== undefined) this.mot = this.repere; this.repere = undefined;
    if (eclat) this.eclairer(v);
    return true;
  }
  eclairer(v) { this.sous.querySelectorAll(`.v[data-v="${v}"]`).forEach((x) => { x.classList.add('v--eclat'); setTimeout(() => x.classList.remove('v--eclat'), 1900); }); }
  // Taille du texte, version ou hauteur changée : on redécoupe et on reste au même endroit.
  async regler({ version = this.version, langue = this.langue, taille = this.taille } = {}) {
    if (version !== this.version || langue !== this.langue) {
      const v = this.pos ? this.versetIci : 1;
      this.version = version; this.langue = langue; this.coupes.clear();
      if (this.pos) { const { code, c } = this.pos; await this.charger(code, c); this.pos = null; await this.aller(code, c, v, { raison: 'regler' }); }
      return;
    }
    if (taille !== this.taille) { this.taille = taille; this.poserTaille(this.racine); this.recouper(true); }
  }
  recouper(force) {
    const z = this.sous.firstChild, g = getComputedStyle(z).width + 'x' + z.clientHeight; if (!z.clientHeight || (!force && g === this.geometrie)) return;
    this.geometrie = g; this.coupes.clear(); if (!this.pos || !this.a(this.pos.code, this.pos.c)) return;
    this.finir(); const ch = this.pages(this.pos.code, this.pos.c); this.pos.p = this.pageDuMot(ch, this.mot || 0); this.repos('recouper');
  }
  get versetIci() { const ch = this.coupes.get(this.cleTexte(this.pos.code) + '.' + this.pos.c); return ch ? ch.pages[this.pos.p].de : 1; }

  /* ---------- tourner la page ---------- */
  preparer(s, raison) {
    const but = this.voisin(this.pos, s);
    if (!but || but.manque) { this.surBord?.(s, but?.manque, raison); return false; }
    this.but = but; this.rectoPos = s > 0 ? this.pos : but;
    this.mettre(this.recto, this.rectoPos); this.mettre(this.sous, s > 0 ? but : this.pos);
    this.feuille.style.display = 'block'; return true;
  }
  poser(s, p) {
    const a = s > 0 ? p : 1 - p, o = Math.sin(a * Math.PI);
    this.feuille.style.transform = `rotateY(${-178 * a}deg) skewY(${-1.8 * o}deg)`; this.ombreSous.style.opacity = (1 - a) * 0.9; this.ombreRecto.style.opacity = o * 0.9;
  }
  glisser(s, de, a, fin) {
    const t0 = performance.now(), T = calme() ? 1 : 130 + 330 * Math.abs(a - de); let id = 0;
    const conclure = () => { cancelAnimationFrame(id); this.anim = null; fin(); };
    const f = (n) => { const x = Math.min(1, Math.max(0, n - t0) / T); this.poser(s, de + (a - de) * (1 - Math.pow(1 - x, 3))); if (x < 1) id = requestAnimationFrame(f); else conclure(); };
    this.anim = { conclure, arreter: () => cancelAnimationFrame(id) }; id = requestAnimationFrame(f);
  }
  finir() { this.anim?.conclure(); if (this.geste?.s) { this.geste = null; this.mettre(this.sous, this.pos); this.feuille.style.display = 'none'; } }
  arrive(raison) { if (this.but.c !== this.pos.c || this.but.code !== this.pos.code) this.choisis.clear(); this.pos = this.but; this.repos(raison); }
  tourner(s, raison = 'tourner') {
    this.finir(); if (!this.pos || !this.preparer(s, raison)) return false;
    if (calme()) { this.arrive(raison); return true; }
    this.glisser(s, 0, 1, () => this.arrive(raison)); return true;
  }

  /* ---------- le doigt ---------- */
  ecouter() {
    const r = this.racine, bas = (e) => {
      if (!e.isPrimary || !this.pos || (e.pointerType === 'mouse' && e.button)) return;
      this.finir(); const b = r.getBoundingClientRect(), x = e.clientX;
      this.geste = { x, y: e.clientY, t: e.timeStamp, s: 0, p: 0, l: b.width * 0.75, bord: x < MARGE_BORD || x > innerWidth - MARGE_BORD };
      try { r.setPointerCapture(e.pointerId); } catch { /* sans importance */ }
    };
    const bouge = (e) => {
      const g = this.geste; if (!g || g.bord || !e.isPrimary) return; const d = e.clientX - g.x;
      if (!g.s) {
        if (Math.abs(d) < 9 || Math.abs(d) < Math.abs(e.clientY - g.y) * 0.7) return;
        g.s = d < 0 ? 1 : -1; this.surGeste?.();
        if (calme()) return;
        if (!this.preparer(g.s)) { this.geste = null; return; }
      }
      g.p = Math.min(1, Math.max(0, (-d * g.s) / g.l));
      if (!calme() && !g.image) g.image = requestAnimationFrame(() => { g.image = 0; if (this.geste === g) this.poser(g.s, g.p); });
    };
    const leve = (e) => {
      const g = this.geste; this.geste = null; if (!g || !e.isPrimary) return; if (g.image) cancelAnimationFrame(g.image);
      if (!g.s) { if (e.type === 'pointerup' && Math.abs(e.clientY - g.y) < 12 && Math.abs(e.clientX - g.x) < 12) { this.dernierToucher = Date.now(); this.toucher(document.elementFromPoint(e.clientX, e.clientY)); } return; }
      if (calme()) { if (g.p > 0.12) this.tourner(g.s); return; }
      const v = (g.p / Math.max(1, e.timeStamp - g.t)) * 1000, ok = e.type === 'pointerup' && (g.p > 0.3 || (v > 0.9 && g.p > 0.05));
      this.glisser(g.s, g.p, ok ? 1 : 0, () => (ok ? this.arrive('tourner') : (this.mettre(this.sous, this.pos), this.feuille.style.display = 'none', this.ombreSous.style.opacity = 0)));
    };
    const clic = (e) => { if (Date.now() - (this.dernierToucher || 0) > 500 && !e.pointerType) this.toucher(e.target); };   // lecteur d'écran : « activer » sans doigt
    r.addEventListener('pointerdown', bas); r.addEventListener('pointermove', bouge); r.addEventListener('pointerup', leve); r.addEventListener('pointercancel', leve); r.addEventListener('click', clic);
    this.debrancher = () => { r.removeEventListener('pointerdown', bas); r.removeEventListener('pointermove', bouge); r.removeEventListener('pointerup', leve); r.removeEventListener('pointercancel', leve); r.removeEventListener('click', clic); };
  }
  toucher(el) { const v = el?.closest?.('.v'); this.surToucher?.(v && this.racine.contains(v) ? +v.dataset.v : null); }

  /* ---------- la voix ---------- */
  // Ce que la voix lit : seulement la page ouverte. Un verset coupé en deux est lu jusqu'au dernier mot de la page.
  pageLue() {
    if (!this.pos || !this.a(this.pos.code, this.pos.c)) return null;
    const { code, c, p } = this.pos, x = this.pages(code, c).pages[p], versets = [];
    for (const { v, m } of this.pages(code, c).mots.slice(x.a, x.b)) {
      const mot = m.replace(/\u2060/g, '').replace(/&lt;/g, '<').replace(/&amp;/g, '&'), d = versets[versets.length - 1];
      if (d?.v === v) d.texte += ' ' + mot; else versets.push({ v, texte: mot });
    }
    return { code, c, p, a: x.a, b: x.b, versets };
  }
}
