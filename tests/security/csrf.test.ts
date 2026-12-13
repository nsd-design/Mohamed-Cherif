/**
 * CSRF.
 * L'app s'authentifie UNIQUEMENT par en-tête `Authorization: Bearer` explicite,
 * jamais par cookie : une requête forgée par un tiers ne peut pas porter le
 * jeton. Le back-end (repo séparé) désactive CSRF sur /api/v1 pour cette raison ;
 * ces tests garantissent que l'app ne réintroduit jamais d'auth ambiante.
 */
import { appels, enTetes, fetchMock, reponse } from '../helpers/http';
import { apiFetch } from '@/services/api/client';
import { logout, saveTokens } from '@/services/auth/session';

describe('aucune authentification ambiante', () => {
  it.each(['GET', 'POST', 'PUT', 'DELETE'] as const)('%s : credentials omis, pas de cookie', async (method) => {
    fetchMock().mockResolvedValueOnce(reponse(200, {}));
    await apiFetch('/me', { method, accessToken: 'acc', body: method === 'GET' ? undefined : { a: 1 } });
    const { init } = appels()[0];
    expect(init.credentials).toBe('omit');
    const h = Object.keys(enTetes(init)).map((k) => k.toLowerCase());
    expect(h).not.toContain('cookie');
    expect(enTetes(init).Authorization).toBe('Bearer acc');
  });

  it('les requêtes modifiantes envoient un corps JSON (préflight CORS obligatoire côté navigateur)', async () => {
    fetchMock().mockResolvedValueOnce(reponse(200, {}));
    await apiFetch('/me/devices', { method: 'POST', body: { a: 1 } });
    expect(enTetes(appels()[0].init)['Content-Type']).toBe('application/json');
  });

  it('sans jeton, aucune en-tête Authorization', async () => {
    fetchMock().mockResolvedValueOnce(reponse(200, {}));
    await apiFetch('/auth/otp/request', { method: 'POST', body: { phone: '+224620000001' } });
    expect(enTetes(appels()[0].init).Authorization).toBeUndefined();
  });

  it('la déconnexion exige le Bearer du compte courant', async () => {
    await saveTokens('acc', 'ref');
    fetchMock().mockResolvedValueOnce(reponse(200, { message: 'ok' }));
    await logout();
    expect(enTetes(appels()[0].init).Authorization).toBe('Bearer acc');
  });
});

describe('transport', () => {
  const devInitial = (global as { __DEV__?: boolean }).__DEV__;
  afterEach(() => {
    (global as { __DEV__?: boolean }).__DEV__ = devInitial;
    jest.resetModules();
  });

  it('refuse une API en HTTP clair hors développement', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://api.clair.invalid';
    (global as { __DEV__?: boolean }).__DEV__ = false;
    jest.resetModules();
    let fetchIsole: typeof apiFetch = apiFetch;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- rechargement du module avec un autre environnement
      fetchIsole = require('@/services/api/client').apiFetch;
    });
    await expect(fetchIsole('/me', { accessToken: 'acc' })).rejects.toMatchObject({ code: 'network' });
    expect(fetchMock()).not.toHaveBeenCalled();
    process.env.EXPO_PUBLIC_API_URL = 'https://api.test.invalid';
  });
});
