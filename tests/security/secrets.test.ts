/**
 * Fuite de secrets : aucun jeton, clé de contenu ni code OTP dans les journaux,
 * aucun secret en dur dans le code.
 */
import * as fs from 'fs';
import * as path from 'path';

import { fetchMock, reponse } from '../helpers/http';
import { apiFetch } from '@/services/api/client';
import { logout, saveTokens, withSession } from '@/services/auth/session';
import { resolveContentKey } from '@/services/content/contentKey';

const SECRETS = ['acc-SECRET', 'ref-SECRET', 'AAECAwQFBgcICQoLDA0ODw==', '4821'];

describe('aucun secret dans la console', () => {
  it('parcours connexion → clé → session expirée → déconnexion sans log', async () => {
    const espions = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
      jest.spyOn(console, m).mockImplementation(() => {}),
    );
    await saveTokens('acc-SECRET', 'ref-SECRET');
    fetchMock()
      .mockResolvedValueOnce(reponse(200, { keyId: 'k1', key: SECRETS[2], revalidateBy: null }))
      .mockResolvedValueOnce(reponse(401, { code: 'unauthorized' }))
      .mockResolvedValueOnce(reponse(401, { code: 'unauthorized' }))
      .mockResolvedValueOnce(reponse(200, { message: 'ok' }));

    await resolveContentKey('mckey://p1/k1');
    await withSession((t) => apiFetch('/me', { accessToken: t })).catch(() => {});
    await logout();

    const journal = espions.flatMap((s) => s.mock.calls.flat().map(String)).join('\n');
    for (const secret of SECRETS) expect(journal).not.toContain(secret);
    espions.forEach((s) => s.mockRestore());
  });
});

describe('aucun secret en dur dans src/', () => {
  const MOTIFS: [string, RegExp][] = [
    ['JWT', /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./],
    ['clé privée', /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/],
    ['clé AWS', /AKIA[0-9A-Z]{16}/],
    ['clé Google', /AIza[0-9A-Za-z_-]{35}/],
    ['Bearer littéral', /Bearer\s+[A-Za-z0-9._-]{20,}/],
    ['secret nommé', /(?:api[_-]?key|secret|password|private[_-]?key)\s*[:=]\s*['"][^'"]{8,}['"]/i],
  ];
  const fichiers: string[] = [];
  const parcourir = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) parcourir(p);
      else if (/\.(ts|tsx|js|json)$/.test(e.name)) fichiers.push(p);
    }
  };
  parcourir(path.resolve(__dirname, '../../src'));

  it.each(MOTIFS)('aucun motif %s', (_nom, motif) => {
    expect(fichiers.filter((f) => motif.test(fs.readFileSync(f, 'utf8')))).toEqual([]);
  });
});
