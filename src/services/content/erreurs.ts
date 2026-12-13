import { ApiError } from '@/services/api/client';

import { ContentKeyError } from './contentKey';
import { ManifesteInvalide } from './manifest';

/** Code traduisible (`messageErreur`) pour toute erreur de lecture / téléchargement. */
export function codeErreur(e: unknown): string {
  if (e instanceof ContentKeyError || e instanceof ApiError || e instanceof ManifesteInvalide) return e.code;
  return 'internal';
}

/** Octets → base64 (transport de la clé vers le module natif, en mémoire seulement). */
export function versBase64(octets: Uint8Array): string {
  let binaire = '';
  for (let i = 0; i < octets.length; i++) binaire += String.fromCharCode(octets[i]);
  return btoa(binaire);
}
