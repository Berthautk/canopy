// « Prier pour… » : chaque programme a sa propre ouverture. Une fiche de malade ne pose pas les questions d'un examen, et un couple qui prie ensemble n'a pas à dire pour qui il prie.
//  image, titre, phrase : le haut de l'écran.   promesse : ce que la personne va faire, en trois lignes.
//  alerte : ce qu'il faut savoir avant de commencer.   deroule : comment la prière du jour s'ouvre.   gestes : un acte concret, qui change chaque jour.
export const OUVERTURES = {
  'couple-31': { nom: 'Prier en couple', image: 'famille-quotidien/couple-en-priere', titre: 'Prier en couple.', phrase: 'Un jour, une prière, à deux.',
    promesse: ['Un texte, une question pour vous parler, puis la prière.', 'Pour votre couple, vos enfants et vos deux familles.', 'Une prière nouvelle chaque jour, toute l\'année.'] },
  'jeune-21': { nom: 'Un malade', image: 'priere/priere-pour-un-malade', titre: 'Prier pour un malade.', phrase: 'Vingt et un jours à son chevet, de près ou de loin.',
    promesse: ['Le matin : un texte et sept proclamations.', 'Dans la journée : un cri vers Dieu, avec ou sans jeûne.', 'Le soir : sept proclamations, puis la prière.'],
    alerte: 'La prière accompagne les soins, elle ne les remplace pas : que le malade garde son médecin et ses traitements. Un malade ne jeûne pas de nourriture sans l\'avis de son médecin.' },
  'epreuve-21': { nom: 'Une épreuve', image: 'photos/fardeau-homme-route', titre: 'Prier dans l\'épreuve.', phrase: 'Quand tout pèse et que rien ne bouge.',
    promesse: ['Le matin : un texte et sept proclamations.', 'Dans la journée : un cri vers Dieu, avec ou sans jeûne.', 'Le soir : sept proclamations, puis la prière.'],
    alerte: 'Si une vie est en danger, prie et demande aussi de l\'aide tout de suite : la famille, un médecin, un pasteur ou les autorités.' },
  'foyer-14': { nom: 'Un foyer en crise', image: 'photos/fardeau-factures', titre: 'Prier pour un foyer en crise.', phrase: 'Ce que Dieu a joint, il peut le relever.',
    promesse: ['Un texte et un court partage chaque jour.', 'Des prières qui nomment le mari et l\'épouse.', 'Un geste de paix à poser dans la journée.'],
    alerte: 'S\'il y a des coups ou des menaces, prier ne veut pas dire rester en danger. Il faut d\'abord se mettre à l\'abri, avec les enfants, et chercher de l\'aide.',
    deroule: ['Avant de prier pour l\'autre, demande à Dieu : « Qu\'est-ce que je dois changer, moi ? »', 'Remercie Dieu pour une bonne chose qui reste dans ce foyer.', 'Lis le texte du jour à voix haute.'],
    gestes: ['Ne parle à personne de cette dispute aujourd\'hui, sauf à Dieu et à une personne qui peut aider.', 'Dis ou envoie une parole de paix, sans reproche.', 'Rends un service simple, sans attendre de merci.', 'Écoute jusqu\'au bout, sans couper la parole.', 'Demande pardon pour une chose précise, si tu fais partie de ce foyer.', 'Propose de rencontrer un pasteur ou un couple mûr dans la foi.', 'Relis un bon souvenir de ce foyer, et remercie Dieu.'] },
  'prodigue-21': { nom: 'Un enfant éloigné', image: 'photos/fardeau-message-telephone', titre: 'Prier pour un enfant éloigné.', phrase: 'Le père l\'a vu alors qu\'il était encore loin.',
    promesse: ['Un texte et un court partage chaque jour.', 'Des prières pour son cœur, ses amis et son retour.', 'Un geste pour garder la porte ouverte.'],
    alerte: 'En cas de drogue, de violence ou d\'idées de suicide, la prière ne suffit pas : cherche aussi une aide médicale ou sociale, sans attendre.',
    deroule: ['Dis son prénom devant Dieu, et dis-lui ce que tu ressens : la peine, la colère, la peur.', 'Remercie Dieu : il sait où se trouve ton enfant ou ton proche en ce moment.', 'Lis le texte du jour à voix haute.'],
    gestes: ['Envoie un message court : « Je pense à toi. » Rien de plus.', 'Ne fais aucun reproche aujourd\'hui, même en pensée.', 'Garde sa place : sa chaise, sa chambre, une photo.', 'Demande des nouvelles à quelqu\'un qui le voit, sans l\'espionner.', 'Pardonne-lui devant Dieu une chose précise.', 'Demande pardon à Dieu pour ta propre part, si tu en as une.', 'Prie pour un de ses amis, par son prénom.'] },
  'salut-21': { nom: 'Le salut d\'un proche', image: 'photos/prier-pour-un-ami', titre: 'Prier pour son salut.', phrase: 'Jésus cherche ce qui est perdu.',
    promesse: ['Un texte et un court partage chaque jour.', 'Des prières pour que ses yeux s\'ouvrent.', 'Un geste pour l\'approcher de Jésus.'],
    deroule: ['Rappelle-toi le jour où Dieu t\'a trouvé, et remercie-le.', 'Présente cette personne à Dieu par son prénom.', 'Lis le texte du jour à voix haute.'],
    gestes: ['Prends de ses nouvelles, sans parler de religion.', 'Rends-lui un service.', 'Demande-lui : « Y a-t-il un sujet pour lequel je peux prier pour toi ? »', 'Raconte en deux minutes ce que Jésus a changé dans ta vie, si l\'occasion se présente.', 'Partage un verset qui t\'a fait du bien.', 'Écoute ses questions sans vouloir gagner la discussion.', 'Invite cette personne à un culte ou à lire un Évangile avec toi.'] },
  'emploi-14': { nom: 'Un emploi', image: 'famille-quotidien/travail-ordinateur', titre: 'Prier pour un emploi.', phrase: 'Dieu ouvre des portes. Il faut aussi frapper.',
    promesse: ['Un texte et un court partage chaque matin.', 'Des prières pour les portes, la faveur et la provision.', 'Une démarche à faire dans la journée.'],
    alerte: 'Refusez toute offre qui demande de payer pour être embauché, de mentir, ou d\'accepter une faveur sexuelle. Ce n\'est pas la porte de Dieu.',
    deroule: ['Priez le matin, avant les démarches.', 'Remerciez Dieu pour le pain d\'aujourd\'hui.', 'Lisez le texte du jour à voix haute.'],
    gestes: ['Mettre le CV à jour, ou demander à quelqu\'un de le relire.', 'Écrire la liste de dix personnes à qui parler de cette recherche.', 'Déposer ou envoyer une demande aujourd\'hui.', 'Aller voir une personne qui travaille dans ce domaine.', 'Apprendre une chose utile pour ce métier.', 'Rappeler une demande restée sans réponse.', 'Rendre un service avec ce que l\'on sait déjà faire.'] },
  'examens-7': { nom: 'Un examen', image: 'photos/grandir-etude-bureau', titre: 'Prier avant un examen.', phrase: 'Sept jours pour étudier en paix.',
    promesse: ['Une prière courte, avant d\'ouvrir le cahier.', 'La sagesse, la mémoire, l\'honnêteté et la paix.', 'Un conseil pratique pour la journée.'],
    deroule: ['Priez avant de réviser, pas à la place de réviser.', 'Pose le cahier fermé devant toi, et respire calmement.', 'Lis le texte du jour à voix haute.'],
    gestes: ['Fais la liste de ce qui reste à revoir, et commence par le plus difficile.', 'Révise par temps de 45 minutes, avec une pause de 10 minutes.', 'Explique une leçon à quelqu\'un, sans regarder le cahier.', 'Refais un ancien sujet, en respectant le temps.', 'Couche-toi tôt : la mémoire travaille pendant le sommeil.', 'Prépare tes papiers, tes stylos et le trajet.', 'Le jour venu, lis tout le sujet avant de répondre.'] },
  veille: { nom: 'Veiller pour une personne', image: 'photos/prier-colline-soleil', titre: 'Veiller pour une personne.', phrase: 'Un jour, une prière, mois après mois.',
    promesse: ['Un texte, un partage et des sujets de prière.', 'Un axe chaque jour pour la gloire de Dieu.', 'Après 31 jours, on recommence.'],
    deroule: ['Invoque la présence et la conduite du Saint-Esprit.', 'Raconte ce que Dieu a fait depuis hier.', 'Loue Dieu par un chant avant de demander.'] },
  'vie-nouvelle': { nom: 'Après la guérison', image: 'photos/fardeau-paix-retrouvee', titre: 'Dieu a répondu.', phrase: 'Trente et un jours pour marcher avec lui, à deux.',
    promesse: ['Cinq jours de prière chaque semaine.', 'Une nuit de prière en couple.', 'Une soirée de louange.'],
    alerte: 'Même quand tout va mieux, gardez le suivi du médecin et les traitements prescrits.' },
};
// L'ordre des fiches sur l'écran « Prier pour un proche ».
export const SITUATIONS = ['jeune-21', 'epreuve-21', 'foyer-14', 'prodigue-21', 'salut-21', 'emploi-14', 'examens-7'];
export const lienPQ = (id, n) => (id === 'couple-31' ? '#/priere/couple' : '#/priere/pour-quelqu-un/' + id) + (n ? '/' + n : '');

// Les questions de l'ouverture : seulement celles qui servent aux textes de ce programme.
//  choix : des réponses à toucher [texte, 'h' ou 'f' si la réponse suffit à accorder les textes].   nom, conjoint : le titre du champ.   sexe : les deux réponses possibles.
//  causes : des mots à toucher (facultatif).   libre : quelques mots à soi (facultatif).   sur : la phrase affichée sous le prénom.
export const QUESTIONS = {
  'couple-31': { nom: 'Prénom du mari', conjoint: 'Prénom de l\'épouse', enfants: true, bouton: () => 'Commencer à prier à deux' },
  'jeune-21': { nom: 'Comment s\'appelle le malade ?', ex: 'Ex. : Paul, maman Esther…', sexe: ['Il est malade', 'Elle est malade'], libre: ['De quoi souffre cette personne ? (facultatif)', 'Ex. : un cancer, une opération…'], situation: 'maladie' },
  'epreuve-21': { causes: ['Que se passe-t-il ?', ['Un procès', 'Une dette', 'Un deuil', 'Un conflit', 'Un danger', 'Une porte fermée']], nom: 'Qui traverse cette épreuve ?', ex: 'Ex. : Paul, ou ton propre prénom', sexe: ['Un homme', 'Une femme'], libre: ['En quelques mots (facultatif)', 'Ex. : le jugement du 12 mars…'] },
  'foyer-14': { choix: ['Quel foyer portes-tu ?', [['Le mien'], ['Celui d\'un proche']]], nom: 'Prénom du mari', conjoint: 'Prénom de l\'épouse', causes: ['Qu\'est-ce qui fait souffrir ce foyer ? (facultatif)', ['Les disputes', 'Le silence', 'Une infidélité', 'La séparation', 'L\'argent', 'La belle-famille']] },
  'prodigue-21': { choix: ['Qui s\'est éloigné ?', [['Mon fils', 'h'], ['Ma fille', 'f'], ['Mon frère', 'h'], ['Ma sœur', 'f'], ['Un autre proche']]], nom: 'Son prénom', ex: 'Ex. : David', causes: ['Qu\'est-ce qui l\'a éloigné ? (facultatif)', ['Les amis', 'L\'alcool ou la drogue', 'Une blessure', 'L\'argent', 'Une relation', 'Je ne sais pas']] },
  'salut-21': { choix: ['Qui est cette personne pour toi ?', [['Mon père', 'h'], ['Ma mère', 'f'], ['Mon mari', 'h'], ['Ma femme', 'f'], ['Mon fils', 'h'], ['Ma fille', 'f'], ['Un ami', 'h'], ['Une amie', 'f'], ['Une autre personne']]], nom: 'Son prénom', ex: 'Ex. : Samuel' },
  'emploi-14': { causes: ['Quelle est la situation ?', ['Un premier emploi', 'Un emploi perdu', 'Un emploi menacé', 'Un commerce à lancer']], nom: 'Qui cherche ?', ex: 'Ex. : Paul, ou ton propre prénom', sexe: ['Il cherche', 'Elle cherche'], libre: ['Dans quel métier ? (facultatif)', 'Ex. : la couture, la santé…'] },
  'examens-7': { libre: ['Quel examen ou quel concours ?', 'Ex. : le bac, le permis…'], date: 'Quel est le premier jour ? (facultatif)', nom: 'Qui le passe ?', ex: 'Ex. : Esther, ou ton propre prénom', sexe: ['Il le passe', 'Elle le passe'] },
  veille: { nom: 'Pour qui veux-tu veiller ?', ex: 'Ex. : Paul', sexe: ['Un homme', 'Une femme'], libre: ['Pour quoi pries-tu ? (facultatif)', 'Ex. : sa santé, sa foi…'], causes: ['Cette personne est-elle malade ?', ['Oui, une maladie', 'Non']] },
  'vie-nouvelle': { nom: 'Prénom de la personne que Dieu a relevée', ex: 'Ex. : Paul', sexe: ['Un homme', 'Une femme'], conjoint: 'Prénom de son époux ou de son épouse', situation: 'maladie' },
};
