/**
 * Injection (SQL, traversée de chemin, injection d'en-tête, exfiltration de jeton).
 * L'app ne construit aucune requête SQL : la défense SQL réelle (requêtes
 * paramétrées JPA) vit dans le back-end. Côté app, on garantit qu'une saisie
 * hostile arrive au serveur ENCODÉE, jamais interprétée comme chemin, hôte ou
 * en-tête, et que le Bearer ne part jamais vers un autre hôte.
 */
import { appels, fetchMock, reponse } from '../helpers/http';
import { ApiError, apiFetch, assertCheminSur, encoderSegment } from '@/services/api/client';
import { normaliserTelephone, saveTokens } from '@/services/auth/session';
import { getStream } from '@/services/content/contentKey';
import { parseKeyUri } from '@/services/content/keyUri';

const CHARGES_SQL = [
  "' OR '1'='1",
  "1; DROP TABLE prayers;--",
  "1' UNION SELECT password FROM users--",
  '" OR ""="',
  "admin'--",
];

describe('injection SQL : les saisies arrivent encodées', () => {
  it.each(CHARGES_SQL)('identifiant de prêche %p encodé dans le chemin', async (charge) => {
    await saveTokens('acc', 'ref');
    fetchMock().mockResolvedValueOnce(reponse(200, { manifestUrl: 'x', keyId: 'k', encrypted: true }));
    await getStream(charge);
    const url = appels()[0].url;
    expect(url).toBe(`https://api.test.invalid/api/v1/prayers/${encoderSegment(charge)}/stream`);
    expect(url).not.toMatch(/['" ;]/);
  });

  it.each(CHARGES_SQL)('paramètre de requête %p encodé', async (charge) => {
    fetchMock().mockResolvedValueOnce(reponse(200, []));
    await apiFetch('/prayers', { query: { q: charge } });
    const url = new URL(appels()[0].url);
    expect(url.searchParams.get('q')).toBe(charge);
    expect(url.search).not.toMatch(/['" ;]/);
  });

  it.each(CHARGES_SQL)('numéro de téléphone %p réduit à chiffres et +', (charge) => {
    expect(normaliserTelephone(charge)).toMatch(/^[+\d]*$/);
  });

  it('le corps JSON est sérialisé, jamais concaténé', async () => {
    fetchMock().mockResolvedValueOnce(reponse(200, { message: 'ok' }));
    const phone = "+224620000001', role='ADMIN";
    await apiFetch('/auth/otp/request', { method: 'POST', body: { phone } });
    expect(JSON.parse(String(appels()[0].init.body))).toEqual({ phone });
  });
});

describe('traversée de chemin et exfiltration du jeton', () => {
  it.each([
    'https://evil.example/steal',
    '//evil.example/steal',
    '/\\evil.example',
    '/prayers/../admin/users',
    '/prayers/./x',
    'prayers',
    '/prayers?x=1',
    '/prayers#frag',
    '/prayers\r\nX-Injected: 1',
    '/prayers\u0000',
    '/prayers@evil.example',
  ])('refuse le chemin %p avant tout appel réseau', async (chemin) => {
    expect(() => assertCheminSur(chemin)).toThrow(ApiError);
    await expect(apiFetch(chemin, { accessToken: 'secret' })).rejects.toMatchObject({ code: 'malformed' });
    expect(fetchMock()).not.toHaveBeenCalled();
  });

  it("n'envoie le Bearer qu'à l'hôte de l'API configurée", async () => {
    fetchMock().mockResolvedValueOnce(reponse(200, {}));
    await apiFetch('/me', { accessToken: 'secret' });
    expect(new URL(appels()[0].url).host).toBe('api.test.invalid');
  });

  it.each(['mckey://../k', 'mckey://p/..%2f', "mckey://p';DROP/k", 'mckey://p/k?x=1', 'mckey://./k', 'mckey://p/..', 'mckey://p%2F..%2F/k'])(
    'URI de clé hostile %p rejetée',
    (uri) => {
      expect(parseKeyUri(uri)).toBeNull();
    },
  );
});

describe("injection d'en-tête via la réponse serveur", () => {
  it.each(['unauthorized\r\nSet-Cookie: x', '<script>', 'a'.repeat(65), 'UNAUTHORIZED', '../../etc'])(
    'code d’erreur non conforme %p ramené à `internal`',
    async (code) => {
      fetchMock().mockResolvedValueOnce(reponse(400, { code, detail: 'boom' }));
      await expect(apiFetch('/me')).rejects.toMatchObject({ status: 400, code: 'internal' });
    },
  );
});
