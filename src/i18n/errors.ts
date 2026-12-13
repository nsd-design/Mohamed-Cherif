/**
 * Traduction des codes d'erreur API (RFC 7807, propriété `code`) en libellés FR.
 * Le back-end n'envoie aucun texte prêt à afficher : l'app possède tout le texte
 * (CLAUDE.md §8). Un code inconnu tombe sur un message générique, jamais sur le
 * code brut ni sur `detail`.
 */
export const erreursApi: Record<string, string> = {
  validation: 'Les informations saisies ne sont pas valides.',
  malformed: 'La requête n’a pas pu être traitée. Réessayez.',
  'invalid-code': 'Code incorrect ou expiré. Demandez un nouveau code.',
  unauthorized: 'Votre session a expiré. Reconnectez-vous.',
  forbidden: 'Accès non autorisé.',
  'subscription-required': 'Ce prêche nécessite un abonnement actif.',
  'account-blocked': 'Votre compte est suspendu. Contactez le support.',
  'device-revoked': 'Cet appareil a été déconnecté de votre compte.',
  'not-found': 'Contenu introuvable.',
  'device-limit-reached':
    'Nombre maximal d’appareils atteint. Déconnectez un autre appareil, puis réessayez.',
  conflict: 'L’opération n’a pas pu aboutir. Réessayez.',
  unprocessable: 'Ce contenu n’est pas encore disponible.',
  'rate-limited': 'Trop de demandes de code. Patientez quelques minutes avant de réessayer.',
  'external-dependency': 'Service momentanément indisponible, réessayez.',
  internal: 'Une erreur est survenue. Réessayez plus tard.',
  network: 'Connexion impossible. Vérifiez votre accès à internet et réessayez.',
  // Erreurs du lecteur natif (modules/mc-player)
  reseau: 'Connexion impossible. Vérifiez votre accès à internet et réessayez.',
  lecture: 'La lecture a échoué. Réessayez.',
  'cle-indisponible': 'Le prêche n’a pas pu être déverrouillé. Réessayez.',
};

export const erreurGenerique = 'Une erreur est survenue. Réessayez.';

export function messageErreur(code: string | null | undefined): string {
  // Propriété propre uniquement : un code comme `constructor` ou `__proto__` ne
  // doit jamais remonter une valeur héritée d'Object.prototype à la place d'un libellé.
  if (!code || !Object.prototype.hasOwnProperty.call(erreursApi, code)) return erreurGenerique;
  return erreursApi[code];
}
