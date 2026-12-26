// Les prières regroupées par besoin concret. On ne réécrit rien : chaque besoin rassemble des prières qui existent déjà
// (thèmes de prière et fiches de combat spirituel), avec les versets du sujet qui va avec.
import { PRIERES, COMBAT } from './contenu.js';

export const BESOINS = [
  { id: 'sante', titre: 'Santé et maladie', desc: 'Pour moi ou un proche malade, les maladies qui reviennent.', image: '/assets/priere/priere-pour-un-malade.webp', sujet: 'maladie',
    prieres: ['priere-malades'], combat: ['combat-blessures1', 'combat-blessures2'], liens: [['#/priere/pour-quelqu-un/jeune-21', 'Prier pour un malade']] },
  { id: 'foyer', titre: 'Mon foyer et ma famille', desc: 'Mon couple, mes enfants, mes parents, la paix à la maison.', image: '/assets/priere/priere-en-famille.webp', sujet: 'famille',
    prieres: ['priere-ma-famille', 'priere-mariage-en-crise', 'priere-maris', 'priere-femmes', 'priere-avecenfants', 'priere-sansenfants', 'priere-parents', 'priere-enfants', 'priere-enfant-prodigue', 'priere-veuves-orphelins'],
    combat: ['combat-foyer', 'combat-famille', 'combat-maison'] },
  { id: 'mariage', titre: 'Célibat, fiançailles et mariage', desc: 'Le choix du conjoint, les fiançailles, se préparer au mariage.', image: '/assets/famille-quotidien/couple-en-priere.webp', sujet: 'mariage',
    prieres: ['priere-celibataires', 'priere-fiances'], combat: [] },
  { id: 'travail', titre: 'Travail, argent et études', desc: 'Trouver un emploi, réussir ses examens, les finances.', image: '/assets/photos/fardeau-factures.webp', sujet: 'finances',
    prieres: ['priere-chomeurs', 'priere-professionnels', 'priere-etudiants', 'priere-eleves', 'priere-examens'], combat: [] },
  { id: 'delivrance', titre: 'Délivrance et combat spirituel', desc: 'Dépendances, occultisme, attaques, captivités.', image: '/assets/priere/combat-spirituel.webp', sujet: 'tentation',
    prieres: ['priere-dependances', 'priere-occultisme'],
    combat: ['combat-brisement', 'combat-restauration', 'combat-cieux1', 'combat-cieux2', 'combat-elie', 'combat-poussiere', 'combat-tombes', 'combat-territoire'] },
  { id: 'paix', titre: 'Paix, foi et vie avec Dieu', desc: 'Peur et soucis, deuil, pardon, sainteté, être rempli de l\'Esprit.', image: '/assets/priere/femme-en-priere.webp', sujet: 'paix',
    prieres: ['priere-angoisse', 'priere-deuil', 'priere-injustice', 'priere-foi-et-confiance', 'priere-connaitre-jesus', 'priere-moment-de-repentance', 'priere-repentance', 'priere-aimer-et-pardonner', 'priere-garder-son-coeur', 'priere-saintete', 'priere-humilite', 'priere-caractere-de-christ', 'priere-rempli-du-saint-esprit', 'priere-sang-de-jesus', 'priere-prier-sans-cesse', 'priere-aimer-la-parole', 'priere-bapteme-et-cene'],
    combat: ['combat-consecration', 'combat-cimes'] },
  { id: 'eglise', titre: 'Église, pays et âmes perdues', desc: 'Mon église, les serviteurs de Dieu, mon pays, le salut des perdus.', image: '/assets/priere/priere-pour-la-nation.webp', sujet: 'salut',
    prieres: ['priere-mon-eglise', 'priere-serviteurs', 'priere-nation', 'priere-autorites', 'priere-persecutes', 'priere-ames', 'priere-salut', 'priere-musulmans', 'priere-campagne-evangelisation', 'priere-temoigner'],
    combat: ['combat-mission'] },
];

// Un besoin mis en avant chaque semaine (il change le lundi).
export function besoinDeLaSemaine(d = new Date()) {
  const lundi = new Date(d); lundi.setHours(0, 0, 0, 0); lundi.setDate(lundi.getDate() - ((lundi.getDay() + 6) % 7));
  return BESOINS[Math.floor(lundi.getTime() / (7 * 864e5)) % BESOINS.length];
}

export const prieresDu = (b) => b.prieres.map((id) => PRIERES.find((p) => p.id === id)).filter(Boolean);
export const combatsDu = (b) => b.combat.map((id) => COMBAT.find((c) => c.id === id)).filter(Boolean);

// Le besoin auquel appartient un sujet de prière (pour le « sujet suivant »).
export const besoinDe = (id) => BESOINS.find((b) => b.prieres.includes(id)) || null;
