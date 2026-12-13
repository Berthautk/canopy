// BRANCHE D'ESSAI SEULEMENT (essai-publications) : imite le serveur pour voir les écrans sans base de données.
try { if (!sessionStorage.getItem('yeshaya:admin')) sessionStorage.setItem('yeshaya:admin', 'essai'); } catch {}
const M = (window.__essaiMedia = window.__essaiMedia || {});
const CLE = 'essai:pubs';
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } };
let pubs = lire() || [
  { id: 1, genre: 'annonce', titre: 'Nuit de prière vendredi', sous_titre: 'Vendredi 19 décembre, de 21 h à 5 h', texte: 'Venez nombreux.\n\nNous prierons pour les **familles** et pour les malades.', video: '', audio: '', images: [], lien: 'https://wa.me/message/MLZROIFZLESLK1', lien_texte: 'Nous écrire sur WhatsApp', fin: '', statut: 'publie', epingle: true, date: '2026-12-13T09:00:00Z' },
  { id: 2, genre: 'temoignage', titre: 'Délivrée de la peur', sous_titre: 'Ruth, 34 ans', texte: 'J\'avais peur la nuit depuis des années. Un soir, une sœur a prié avec moi.\n\nDepuis, je dors en paix. Jésus m\'a libérée.', video: 'jNQXAC9IVRw', audio: '', images: [], lien: '', lien_texte: '', fin: '', statut: 'publie', epingle: false, date: '2026-12-12T18:00:00Z' },
  { id: 3, genre: 'temoignage', titre: 'Il a retrouvé un travail', sous_titre: 'Paul, Douala', texte: 'Un an sans travail. Nous avons prié chaque matin pendant 21 jours.', video: '', audio: '', images: ['essaiphoto0000000001', 'essaiphoto0000000002'], lien: '', lien_texte: '', fin: '', statut: 'brouillon', epingle: false, date: '2026-12-11T18:00:00Z' },
];
M.essaiphoto0000000001 = '/assets/photos/grandir-accompagnement.webp';
M.essaiphoto0000000002 = '/assets/evangelisation/joie-de-la-conversion.webp';
const garder = () => localStorage.setItem(CLE, JSON.stringify(pubs));
const rep = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
const morceaux = {};
const vraiFetch = window.fetch.bind(window);
window.fetch = async (url, o = {}) => {
  const u = new URL(typeof url === 'string' ? url : url.url, location.href);
  if (!u.pathname.startsWith('/api/')) return vraiFetch(url, o);
  const m = (o.method || 'GET').toUpperCase(), q = u.searchParams;
  await new Promise((r) => setTimeout(r, 250));
  if (u.pathname === '/api/stats') return rep({ ok: true, lignes: [{ jour: new Date().toISOString().slice(0, 10), cle: 'appareil-actif', n: 42 }, { jour: new Date().toISOString().slice(0, 10), cle: 'ouverture:priere', n: 30 }], depuis: '2026-11-13', presence: { enLigne: 3, pointeAujourdhui: 9, minutesAujourdhui: 120, parHeure: [{ h: '08', pointe: 4 }, { h: '09', pointe: 9 }] } });
  if (u.pathname === '/api/priere') return rep({ ok: true, requetes: [{ id: 1, recu: '2026-12-13T08:00:00Z', texte: 'Priez pour ma mère malade.', prenom: 'Awa', lu: 0, repondre: 0 }] });
  if (u.pathname === '/api/publications') {
    if (m === 'GET') return rep(q.get('tout') ? { ok: true, publications: pubs, place: { octets: 3.2 * 1048576, medias: 4, budget: 350 * 1048576 } } : { ok: true, publications: pubs.filter((p) => p.statut === 'publie') });
    if (m === 'POST') { const c = JSON.parse(o.body); if (!c.titre) return rep({ ok: false, erreur: 'Le titre est obligatoire.' }, 400);
      if (c.id) pubs = pubs.map((p) => (p.id === c.id ? { ...p, ...c } : p)); else pubs.unshift({ ...c, id: Date.now(), date: new Date().toISOString(), epingle: false }); garder(); return rep({ ok: true }); }
    const id = +q.get('id');
    if (m === 'PATCH') { pubs = pubs.map((p) => (p.id === id ? { ...p, ...(q.get('statut') ? { statut: q.get('statut') } : {}), ...(q.get('epingle') ? { epingle: q.get('epingle') === '1' } : {}) } : p)); garder(); return rep({ ok: true }); }
    if (m === 'DELETE') { pubs = pubs.filter((p) => p.id !== id); garder(); return rep({ ok: true }); }
  }
  if (u.pathname === '/api/media') {
    if (m === 'POST') { const id = Math.random().toString(36).slice(2).padEnd(20, 'x').slice(0, 20); morceaux[id] = { type: q.get('type'), taille: +q.get('taille'), parts: [] }; return rep({ ok: true, id, morceau: 512 * 1024 }); }
    if (m === 'PUT') { const x = morceaux[q.get('id')]; x.parts[+q.get('n')] = o.body; const recu = x.parts.reduce((s, b) => s + (b?.size || 0), 0);
      if (recu === x.taille) M[q.get('id')] = URL.createObjectURL(new Blob(x.parts, { type: x.type })); return rep({ ok: true, complet: recu === x.taille }); }
  }
  return rep({ ok: true });
};
