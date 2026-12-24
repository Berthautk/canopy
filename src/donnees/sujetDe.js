// Les titres sont imagés (« Le lingot sous la tente ») : le sujet de la leçon se lit dans son identifiant (« chretien-et-argent »).
export const sujetDe = (id) => id.replace(/^(enseignement|disciple|classique)-/, '').replace(/^v\d-/, '').replace(/[-\d]+/g, ' ').trim();
