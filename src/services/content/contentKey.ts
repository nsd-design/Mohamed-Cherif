import { ApiError, apiFetch, NETWORK_ERROR_CODE } from '@/services/api/client';
import { getAccessToken, getDeviceId } from '@/services/auth/session';
import type { ContentKeyResponse, StreamResponse } from '@/types/api';

import { deleteCachedKey, getCachedKey, putCachedKey } from './keyCache';
import { parseKeyUri } from './keyUri';

/**
 * Délivrance gated de la clé AES-128 (Voie B — HLS AES-128).
 *
 * Point d'entrée du chargeur de clé natif : quand le lecteur rencontre
 * `URI="mckey://{prayerId}/{keyId}"`, il appelle `resolveContentKey(uri)` et
 * reçoit les 16 octets de la clé. Le schéma `mckey://` n'est jamais téléchargé.
 *
 * Règles (CLAUDE.md §2, §9) :
 *  - Le serveur décide : en ligne, la clé est toujours redemandée (revalidation).
 *    `subscription-required` / `device-revoked` ⇒ la clé en cache est effacée
 *    et la lecture est bloquée.
 *  - Hors ligne seulement (aucune réponse du serveur), la clé en cache est
 *    utilisée si son `keyId` correspond à celui du manifeste.
 *  - `keyId` du manifeste ≠ `keyId` en cache ⇒ clé renouvelée par ré-encodage :
 *    l'ancienne clé est inutilisable, il faut redemander `/key`.
 *  - Jamais de log de la clé ; cache chiffré par une clé liée à l'appareil.
 */

const AES_128_KEY_BYTES = 16;

export class ContentKeyError extends Error {
  /** Code API traduisible via `messageErreur()`. */
  readonly code: string;
  constructor(code: string) {
    super(`content-key ${code}`);
    this.name = 'ContentKeyError';
    this.code = code;
  }
}

function decodeKey(base64: string): Uint8Array {
  const binaire = atob(base64);
  if (binaire.length !== AES_128_KEY_BYTES) throw new ContentKeyError('unprocessable');
  const octets = new Uint8Array(AES_128_KEY_BYTES);
  for (let i = 0; i < AES_128_KEY_BYTES; i++) octets[i] = binaire.charCodeAt(i);
  return octets;
}

async function fetchKey(prayerId: string): Promise<ContentKeyResponse> {
  const [accessToken, deviceId] = await Promise.all([getAccessToken(), getDeviceId()]);
  return apiFetch<ContentKeyResponse>(`/prayers/${encodeURIComponent(prayerId)}/key`, {
    accessToken,
    query: { deviceId },
  });
}

/** Résout l'URI `mckey://` du manifeste en 16 octets de clé AES-128. */
export async function resolveContentKey(uri: string): Promise<Uint8Array> {
  const ref = parseKeyUri(uri);
  if (!ref) throw new ContentKeyError('malformed');

  try {
    const res = await fetchKey(ref.prayerId);
    // Le serveur doit délivrer la clé que le manifeste attend.
    if (res.keyId !== ref.keyId) throw new ContentKeyError('unprocessable');
    const octets = decodeKey(res.key);
    await putCachedKey(ref.prayerId, {
      keyId: res.keyId,
      key: res.key,
      revalidateBy: res.revalidateBy ?? null,
    });
    return octets;
  } catch (e) {
    if (e instanceof ApiError && e.code === NETWORK_ERROR_CODE) {
      // Hors ligne : clé en cache, seulement si c'est la bonne version.
      const cached = await getCachedKey(ref.prayerId);
      if (cached && cached.keyId === ref.keyId) return decodeKey(cached.key);
      throw new ContentKeyError(NETWORK_ERROR_CODE);
    }
    if (e instanceof ApiError) {
      if (e.status === 403 || e.status === 404) await deleteCachedKey(ref.prayerId);
      throw new ContentKeyError(e.code);
    }
    throw e;
  }
}

/** Référence du manifeste HLS (`manifestUrl`) et `keyId` attendu. */
export async function getStream(prayerId: string): Promise<StreamResponse> {
  const accessToken = await getAccessToken();
  return apiFetch<StreamResponse>(`/prayers/${encodeURIComponent(prayerId)}/stream`, { accessToken });
}
