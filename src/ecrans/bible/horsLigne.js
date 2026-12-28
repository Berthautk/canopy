import { etatsVersions, telechargerVersion } from '../../bible/bible.js';
import { notifier } from '../../composants/Notification.jsx';

// Télécharge la Bible entière (la version choisie) pour la lire sans réseau. La lecture peut continuer pendant ce temps.
export async function telechargerIci(version, premier) {
  await telechargerVersion(version, premier);
  notifier(etatsVersions.valeur[version]?.statut === 'complet' ? 'La Bible est maintenant sur ton téléphone.' : 'Connexion interrompue. Le téléchargement reprendra tout seul quand le réseau reviendra.');
}
