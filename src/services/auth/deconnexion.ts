import { arreter } from '@/services/audio/player';
import { oublierPositions } from '@/services/audio/positions';
import { queryClient } from '@/services/queryClient';
import { useTelechargements } from '@/stores/telechargements';

import { logout } from './session';

/**
 * Déconnexion complète : arrêt du lecteur, révocation serveur du refresh, purge
 * des jetons, des clés de contenu (via `logout`), des téléchargements, des
 * positions locales et du cache de données. Rien du compte précédent ne subsiste.
 */
export async function deconnecter(): Promise<void> {
  await arreter().catch(() => {});
  await logout();
  await useTelechargements.getState().toutSupprimer().catch(() => {});
  oublierPositions();
  queryClient.clear();
}
