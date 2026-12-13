import { appels, reponse, fetchMock, secureStore } from '../../../../tests/helpers/http';
import {
  clearTokens,
  getAccessToken,
  getDeviceId,
  getRefreshToken,
  logout,
  normaliserTelephone,
  saveTokens,
} from '@/services/auth/session';
import { putCachedKey } from '@/services/content/keyCache';

describe('normaliserTelephone', () => {
  it('produit le format international attendu par le serveur', () => {
    expect(normaliserTelephone('+224 620 12 34 56')).toBe('+224620123456');
    expect(normaliserTelephone(' +224-620.12.34.56 ')).toBe('+224620123456');
  });
});

describe('jetons', () => {
  it('stocke, relit et purge les jetons dans le stockage sécurisé', async () => {
    await saveTokens('acc', 'ref');
    expect(await getAccessToken()).toBe('acc');
    expect(await getRefreshToken()).toBe('ref');
    await clearTokens();
    expect(await getAccessToken()).toBeNull();
    expect(await getRefreshToken()).toBeNull();
  });
});

describe('getDeviceId', () => {
  it('génère un UUID v4 une seule fois par installation', async () => {
    const premier = await getDeviceId();
    expect(premier).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(await getDeviceId()).toBe(premier);
  });
});

describe('logout', () => {
  it('révoque côté serveur puis purge jetons et clés de contenu, deviceId conservé', async () => {
    const deviceId = await getDeviceId();
    await saveTokens('acc', 'ref');
    await putCachedKey('p1', { keyId: 'k1', key: 'AAAAAAAAAAAAAAAAAAAAAA==', revalidateBy: null });
    fetchMock().mockResolvedValueOnce(reponse(200, { message: 'ok' }));

    await logout();

    expect(appels()[0].url).toBe('https://api.test.invalid/api/v1/auth/logout');
    expect(JSON.parse(String(appels()[0].init.body))).toEqual({ refreshToken: 'ref' });
    expect(await getAccessToken()).toBeNull();
    expect([...secureStore().__store.keys()].filter((k) => k.startsWith('mc.ck'))).toEqual([]);
    expect(await getDeviceId()).toBe(deviceId);
  });

  it('purge localement même hors ligne', async () => {
    await saveTokens('acc', 'ref');
    fetchMock().mockRejectedValueOnce(new TypeError('Network request failed'));
    await logout();
    expect(await getAccessToken()).toBeNull();
    expect(await getRefreshToken()).toBeNull();
  });
});
