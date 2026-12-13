/**
 * Jetons expirés / révoqués (access 15 min, refresh 30 j en rotation).
 * Le 401 serveur fait foi : jamais l'horloge locale (CLAUDE.md §9).
 */
import { appels, enTetes, fetchMock, reponse, secureStore } from '../helpers/http';
import { ApiError, apiFetch } from '@/services/api/client';
import {
  getAccessToken,
  getRefreshToken,
  rafraichirSession,
  saveTokens,
  withSession,
} from '@/services/auth/session';
import { getCachedKey, putCachedKey } from '@/services/content/keyCache';

const EXPIRE = reponse(401, { status: 401, code: 'unauthorized', detail: 'JWT expired at 2026-12-13T10:00:00Z' });
const NOUVEAUX = reponse(200, { accessToken: 'acc2', refreshToken: 'ref2', tokenType: 'Bearer', expiresIn: 900 });

const appelMe = () => withSession((accessToken) => apiFetch<{ id: string }>('/me', { accessToken }));

describe('access token expiré', () => {
  it('rafraîchit, fait tourner les jetons et rejoue la requête une fois', async () => {
    await saveTokens('acc1', 'ref1');
    fetchMock()
      .mockResolvedValueOnce(EXPIRE)
      .mockResolvedValueOnce(NOUVEAUX)
      .mockResolvedValueOnce(reponse(200, { id: 'u1' }));

    await expect(appelMe()).resolves.toEqual({ id: 'u1' });

    const [premier, refresh, rejoue] = appels();
    expect(enTetes(premier.init).Authorization).toBe('Bearer acc1');
    expect(refresh.url).toMatch(/\/api\/v1\/auth\/refresh$/);
    expect(enTetes(refresh.init).Authorization).toBeUndefined();
    expect(JSON.parse(String(refresh.init.body))).toEqual({ refreshToken: 'ref1' });
    expect(enTetes(rejoue.init).Authorization).toBe('Bearer acc2');
    expect(await getAccessToken()).toBe('acc2');
    expect(await getRefreshToken()).toBe('ref2');
  });

  it('ne rejoue pas indéfiniment : un second 401 après refresh remonte', async () => {
    await saveTokens('acc1', 'ref1');
    fetchMock().mockResolvedValueOnce(EXPIRE).mockResolvedValueOnce(NOUVEAUX).mockResolvedValueOnce(EXPIRE);
    await expect(appelMe()).rejects.toMatchObject({ status: 401, code: 'unauthorized' });
    expect(fetchMock()).toHaveBeenCalledTimes(3);
  });

  it("un code OTP invalide (401 invalid-code) ne déclenche jamais de refresh", async () => {
    await saveTokens('acc1', 'ref1');
    fetchMock().mockResolvedValueOnce(reponse(401, { code: 'invalid-code' }));
    await expect(appelMe()).rejects.toMatchObject({ code: 'invalid-code' });
    expect(fetchMock()).toHaveBeenCalledTimes(1);
    expect(await getRefreshToken()).toBe('ref1');
  });

  it('401 simultanés : un seul refresh (rotation à usage unique)', async () => {
    await saveTokens('acc1', 'ref1');
    fetchMock().mockImplementation(async (url: string, init: RequestInit) => {
      if (url.endsWith('/auth/refresh')) return NOUVEAUX;
      return enTetes(init).Authorization === 'Bearer acc2' ? reponse(200, { id: 'u1' }) : EXPIRE;
    });
    await Promise.all([appelMe(), appelMe(), appelMe()]);
    expect(appels().filter((a) => a.url.endsWith('/auth/refresh'))).toHaveLength(1);
  });
});

describe('refresh expiré, révoqué ou compte bloqué', () => {
  it.each([
    ['unauthorized', 401],
    ['account-blocked', 403],
    ['device-revoked', 403],
  ])('%s : purge jetons et clés de contenu, puis remonte l’erreur', async (code, status) => {
    await saveTokens('acc1', 'ref1');
    await putCachedKey('p1', { keyId: 'k1', key: 'AAAAAAAAAAAAAAAAAAAAAA==', revalidateBy: null });
    fetchMock().mockResolvedValueOnce(EXPIRE).mockResolvedValueOnce(reponse(status, { code }));

    await expect(appelMe()).rejects.toMatchObject({ code });
    expect(await getAccessToken()).toBeNull();
    expect(await getRefreshToken()).toBeNull();
    expect(await getCachedKey('p1')).toBeNull();
  });

  it('sans refresh stocké : session expirée sans appel réseau', async () => {
    await expect(rafraichirSession()).rejects.toMatchObject({ status: 401, code: 'unauthorized' });
    expect(fetchMock()).not.toHaveBeenCalled();
  });

  it('hors ligne pendant le refresh : la session est conservée', async () => {
    await saveTokens('acc1', 'ref1');
    fetchMock().mockResolvedValueOnce(EXPIRE).mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(appelMe()).rejects.toMatchObject({ code: 'network' });
    expect(await getRefreshToken()).toBe('ref1');
  });

  it("n'utilise jamais l'horloge locale pour décider de l'expiration", async () => {
    await saveTokens('acc1', 'ref1');
    const maintenant = jest.spyOn(Date, 'now').mockReturnValue(Date.UTC(2099, 0, 1));
    fetchMock().mockResolvedValueOnce(reponse(200, { id: 'u1' }));
    await expect(appelMe()).resolves.toEqual({ id: 'u1' });
    expect(fetchMock()).toHaveBeenCalledTimes(1);
    maintenant.mockRestore();
  });
});

describe('stockage des jetons', () => {
  it('jetons stockés en keystore, accessibles uniquement sur cet appareil déverrouillé', async () => {
    await saveTokens('acc1', 'ref1');
    for (const cle of ['mc.access_token', 'mc.refresh_token']) {
      expect(secureStore().__options.get(cle)).toEqual({ keychainAccessible: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY' });
    }
  });

  it('ApiError ne transporte jamais le jeton', async () => {
    await saveTokens('acc-secret', 'ref-secret');
    fetchMock().mockResolvedValueOnce(EXPIRE).mockResolvedValueOnce(reponse(401, { code: 'unauthorized' }));
    const e = (await appelMe().catch((x: unknown) => x)) as ApiError;
    expect(`${e.message} ${JSON.stringify(e)} ${e.stack ?? ''}`).not.toMatch(/acc-secret|ref-secret/);
  });
});
