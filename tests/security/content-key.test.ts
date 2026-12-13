/**
 * Clé de contenu HLS AES-128 : délivrance gated, revalidation en ligne,
 * expiration d'abonnement (CLAUDE.md §2).
 */
import { fetchMock, reponse, secureStore } from '../helpers/http';
import { saveTokens } from '@/services/auth/session';
import { resolveContentKey } from '@/services/content/contentKey';
import { getCachedKey, putCachedKey } from '@/services/content/keyCache';

const CLE_B64 = 'AAECAwQFBgcICQoLDA0ODw=='; // 16 octets
const URI = 'mckey://p1/k1';

beforeEach(async () => {
  await saveTokens('acc', 'ref');
});

describe('abonnement expiré', () => {
  it('403 subscription-required : la clé en cache est effacée et la lecture bloquée', async () => {
    await putCachedKey('p1', { keyId: 'k1', key: CLE_B64, revalidateBy: '2026-01-01T00:00:00Z' });
    fetchMock().mockResolvedValueOnce(reponse(403, { code: 'subscription-required' }));
    await expect(resolveContentKey(URI)).rejects.toMatchObject({ code: 'subscription-required' });
    expect(await getCachedKey('p1')).toBeNull();
  });

  it('en ligne, la clé est toujours redemandée au serveur (pas de cache prioritaire)', async () => {
    await putCachedKey('p1', { keyId: 'k1', key: CLE_B64, revalidateBy: null });
    fetchMock().mockResolvedValueOnce(reponse(200, { keyId: 'k1', key: CLE_B64, revalidateBy: null }));
    await resolveContentKey(URI);
    expect(fetchMock()).toHaveBeenCalledTimes(1);
  });

  it('access expiré pendant la demande de clé : refresh puis clé délivrée', async () => {
    fetchMock()
      .mockResolvedValueOnce(reponse(401, { code: 'unauthorized' }))
      .mockResolvedValueOnce(reponse(200, { accessToken: 'acc2', refreshToken: 'ref2', tokenType: 'Bearer', expiresIn: 900 }))
      .mockResolvedValueOnce(reponse(200, { keyId: 'k1', key: CLE_B64, revalidateBy: null }));
    await expect(resolveContentKey(URI)).resolves.toHaveLength(16);
  });
});

describe('hors ligne', () => {
  it('utilise la clé en cache seulement si le keyId correspond', async () => {
    await putCachedKey('p1', { keyId: 'k0', key: CLE_B64, revalidateBy: null });
    fetchMock().mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(resolveContentKey(URI)).rejects.toMatchObject({ code: 'network' });
  });

  it('clé en cache correspondante : lecture hors ligne possible', async () => {
    await putCachedKey('p1', { keyId: 'k1', key: CLE_B64, revalidateBy: null });
    fetchMock().mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(resolveContentKey(URI)).resolves.toHaveLength(16);
  });
});

describe('intégrité de la clé', () => {
  it.each([
    ['keyId différent du manifeste', { keyId: 'autre', key: CLE_B64 }],
    ['clé de mauvaise taille', { keyId: 'k1', key: 'AAAA' }],
  ])('%s : refusée', async (_cas, corps) => {
    fetchMock().mockResolvedValueOnce(reponse(200, corps));
    await expect(resolveContentKey(URI)).rejects.toMatchObject({ code: 'unprocessable' });
  });

  it('la clé est mise en cache uniquement via le keystore lié à l’appareil', async () => {
    fetchMock().mockResolvedValueOnce(reponse(200, { keyId: 'k1', key: CLE_B64, revalidateBy: null }));
    await resolveContentKey(URI);
    expect(secureStore().__options.get('mc.ck.p1')).toEqual({ keychainAccessible: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY' });
  });
});
