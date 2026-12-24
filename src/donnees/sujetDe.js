// Les titres sont imagés (« Le lingot sous la tente ») : le sujet de la leçon se lit dans son identifiant (« chretien-et-argent »).
// Quand l'identifiant ne contient pas le mot que les gens écrivent, on l'ajoute ici. Ces mots ne s'affichent jamais.
const MOTS = {
  'enseignement-foyer-selon-le-coeur-de-dieu': 'mariage couple mari femme époux famille dot divorce',
  'enseignement-chretien-et-copinage': 'fiançailles petit ami petite amie amoureux',
  'enseignement-chretien-et-polygamie': 'mariage deuxième femme',
  'mensonges-06-j-ai-peur': 'angoisse inquiétude',
  'mensonges-03-je-suis-seul': 'solitude abandonné',
  'mensonges-08-pas-de-justice': 'injustice vengeance viol victime plainte',
  'mensonges-09-dieu-ne-pardonnera-pas': 'pardon culpabilité honte',
  'mensonges-10-je-ne-peux-pas-supporter': 'souffrance deuil épreuve suicide',
  'mensonges-11-si-seulement-plus-d-argent': 'dettes budget pauvreté',
  'mensonges-12-toutes-les-religions': 'autres religions musulman seul chemin',
  'mensonges-13-ne-juge-pas-sois-tolerant': 'juger jugement critique tolérance',
  'mensonges-14-je-ne-me-sens-pas-nouvelle-creature': 'nouvelle créature identité baptême tentation',
  'mensonges-15-hypocrisie-dans-l-eglise': 'hypocrite faux pasteur',
  'mensonges-16-le-machisme': 'homme père violence conjugale frapper',
  'mensonges-17-hommes-de-verite': 'mariage couple mari infidélité adultère',
  'mensonges-18-la-femme-moderne': 'femme soumission célibataire veuve héritage',
  'mensonges-19-l-evangile-et-la-prosperite': 'richesse argent dîme offrande pauvre',
  'mensonges-20-la-prosperite-2': 'foi guérison maladie malade prière non exaucée',
  'mensonges-21-suis-je-encore-sauve': 'salut assurance du salut perdre',
  'mensonges-22-questions-avant-de-recevoir-christ': 'conversion se convertir salut hésiter pas prêt',
  'mensonges-23-la-verite-ou-le-mensonge': 'mentir menteur fausses nouvelles',
};
export const sujetDe = (id) => id.replace(/^(enseignement|disciple|classique)-/, '').replace(/^v\d-/, '').replace(/[-\d]+/g, ' ').trim() + (MOTS[id] ? ' ' + MOTS[id] : '');
