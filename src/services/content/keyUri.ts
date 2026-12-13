/**
 * URI de clé HLS AES-128 du manifeste :
 *   #EXT-X-KEY:METHOD=AES-128,URI="mckey://{prayerId}/{keyId}"
 *
 * Le schéma `mckey://` n'est PAS téléchargeable : le lecteur doit l'intercepter
 * (chargeur de clé natif) et fournir les 16 octets obtenus via `resolveContentKey`.
 * Pas d'attribut IV : l'IV est le numéro de séquence du segment (règle HLS par
 * défaut), géré par le lecteur lui-même.
 */
export const KEY_URI_SCHEME = 'mckey';

export type KeyUri = { prayerId: string; keyId: string };

const SEGMENT = /^[A-Za-z0-9._-]+$/;

/** `.` et `..` sont refusés : un prayerId `..` produirait `/prayers/../key` (traversée de chemin). */
function segmentValide(segment: string): boolean {
  return SEGMENT.test(segment) && segment !== '.' && segment !== '..';
}

export function parseKeyUri(uri: string): KeyUri | null {
  const prefix = `${KEY_URI_SCHEME}://`;
  if (!uri.startsWith(prefix)) return null;
  const parts = uri.slice(prefix.length).split('/');
  if (parts.length !== 2) return null;
  const [prayerId, keyId] = parts;
  if (!segmentValide(prayerId) || !segmentValide(keyId)) return null;
  return { prayerId, keyId };
}
