import { appels, enTetes, fetchMock, reponse } from '../../../../tests/helpers/http';
import { saveTokens } from '@/services/auth/session';
import type { CatalogItem } from '@/types/api';

import { basculerFavori, detailPreche, envoyerProgression, listerPreches } from '../catalogApi';
import { dateDuJour, versPreche } from '../mappers';

const ITEM: CatalogItem = {
  id: 'p1',
  title: 'La patience',
  theme: 'Foi',
  recordedOn: '2026-07-18',
  durationSec: 3480.4,
  access: 'PREMIUM',
  coverUrl: 'https://cdn.test.invalid/p1.jpg',
  playCount: 3,
  favorite: true,
  entitled: false,
};

beforeEach(async () => {
  await saveTokens('acc', 'ref');
});

describe('mappers', () => {
  it('convertit un CatalogItem en Preche', () => {
    expect(versPreche(ITEM)).toEqual({
      id: 'p1',
      titre: 'La patience',
      theme: 'Foi',
      date: new Date(2026, 6, 18),
      dureeSec: 3480,
      acces: 'PREMIUM',
      favori: true,
      autorise: false,
      couvertureUrl: 'https://cdn.test.invalid/p1.jpg',
      positionSec: 0,
    });
  });

  it('écarte une pochette non http(s)', () => {
    expect(versPreche({ ...ITEM, coverUrl: ['javascript', 'alert(1)'].join(':') }).couvertureUrl).toBeNull();
    expect(versPreche({ ...ITEM, coverUrl: 'file:///etc/passwd' }).couvertureUrl).toBeNull();
  });

  it('dateDuJour ignore le fuseau et les valeurs invalides', () => {
    expect(dateDuJour('2026-01-01')?.getDate()).toBe(1);
    expect(dateDuJour('n/a')).toBeNull();
    expect(dateDuJour(null)).toBeNull();
  });
});

describe('catalogApi', () => {
  it('liste paginée, triée par date décroissante, avec recherche', async () => {
    fetchMock().mockResolvedValueOnce(reponse(200, { content: [ITEM], page: 1, size: 20, totalElements: 21, totalPages: 2 }));
    const r = await listerPreches({ q: '  patience ', filtre: 'favorites', page: 1 });
    const { url, init } = appels()[0];
    const u = new URL(url);
    expect(u.pathname).toBe('/api/v1/prayers');
    expect(Object.fromEntries(u.searchParams)).toEqual({
      filter: 'favorites',
      page: '1',
      size: '20',
      sort: 'recordedOn,desc',
      q: 'patience',
    });
    expect(enTetes(init).Authorization).toBe('Bearer acc');
    expect(r).toMatchObject({ page: 1, totalPages: 2, total: 21 });
    expect(r.preches[0].titre).toBe('La patience');
  });

  it('détail : position serveur reprise', async () => {
    fetchMock().mockResolvedValueOnce(reponse(200, { ...ITEM, language: 'fr', description: 'd', publishedAt: null, positionSec: 125.6 }));
    const d = await detailPreche('p1');
    expect(d.positionSec).toBe(126);
    expect(d.description).toBe('d');
  });

  it('favori : PUT pour ajouter, DELETE pour retirer, identifiant encodé', async () => {
    fetchMock().mockResolvedValue(reponse(204));
    await basculerFavori("a'b", true);
    await basculerFavori('p1', false);
    expect(appels().map((a) => [a.init.method, new URL(a.url).pathname])).toEqual([
      ['PUT', '/api/v1/prayers/a%27b/favorite'],
      ['DELETE', '/api/v1/prayers/p1/favorite'],
    ]);
  });

  it('progression : valeurs entières et positives', async () => {
    fetchMock().mockResolvedValueOnce(reponse(204));
    await envoyerProgression('p1', 61.7, -3);
    expect(JSON.parse(String(appels()[0].init.body))).toEqual({ positionSec: 62, listenedSec: 0 });
  });
});
