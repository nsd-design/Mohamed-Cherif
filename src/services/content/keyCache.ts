import * as SecureStore from 'expo-secure-store';

/**
 * Cache hors-ligne des clés de contenu.
 *
 * expo-secure-store chiffre chaque valeur avec une clé liée à l'appareil
 * (Keystore Android / Keychain iOS, `THIS_DEVICE_ONLY`) : la clé AES n'est
 * jamais écrite en clair (CLAUDE.md §9). Rien ici n'est journalisé.
 */

export type CachedKey = {
  keyId: string;
  /** Clé AES-128 en base64, telle que délivrée par `/prayers/{id}/key`. */
  key: string;
  revalidateBy: string | null;
};

const PREFIX = 'mc.ck.';
const INDEX_KEY = 'mc.ck_index';
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

async function readIndex(): Promise<string[]> {
  const raw = await SecureStore.getItemAsync(INDEX_KEY, OPTIONS);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

async function writeIndex(ids: string[]): Promise<void> {
  await SecureStore.setItemAsync(INDEX_KEY, JSON.stringify(ids), OPTIONS);
}

export async function getCachedKey(prayerId: string): Promise<CachedKey | null> {
  const raw = await SecureStore.getItemAsync(PREFIX + prayerId, OPTIONS);
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<CachedKey>;
    if (typeof v.keyId !== 'string' || typeof v.key !== 'string') return null;
    return { keyId: v.keyId, key: v.key, revalidateBy: v.revalidateBy ?? null };
  } catch {
    return null;
  }
}

export async function putCachedKey(prayerId: string, value: CachedKey): Promise<void> {
  await SecureStore.setItemAsync(PREFIX + prayerId, JSON.stringify(value), OPTIONS);
  const ids = await readIndex();
  if (!ids.includes(prayerId)) await writeIndex([...ids, prayerId]);
}

export async function deleteCachedKey(prayerId: string): Promise<void> {
  await SecureStore.deleteItemAsync(PREFIX + prayerId, OPTIONS);
  const ids = await readIndex();
  if (ids.includes(prayerId)) await writeIndex(ids.filter((id) => id !== prayerId));
}

/** Purge toutes les clés en cache (déconnexion, changement de compte). */
export async function clearKeyCache(): Promise<void> {
  const ids = await readIndex();
  await Promise.all(ids.map((id) => SecureStore.deleteItemAsync(PREFIX + id, OPTIONS)));
  await SecureStore.deleteItemAsync(INDEX_KEY, OPTIONS);
}
