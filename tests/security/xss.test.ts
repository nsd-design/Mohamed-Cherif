/**
 * XSS / contenu non fiable affiché.
 * React Native n'interprète pas de HTML ; les vecteurs restants sont l'affichage
 * d'un texte serveur non maîtrisé (`detail`) et les WebView / innerHTML, interdits
 * par ESLint (no-restricted-syntax). Ces tests verrouillent le contrat §8.
 */
import * as fs from 'fs';
import * as path from 'path';

import { fetchMock, reponse } from '../helpers/http';
import { erreurGenerique, messageErreur } from '@/i18n/errors';
import { ApiError, apiFetch } from '@/services/api/client';

const CHARGES_XSS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  // eslint-disable-next-line no-script-url -- charge utile de test, jamais exécutée
  'javascript:alert(1)',
  '"><svg onload=alert(1)>',
];

describe('erreurs API : jamais de `detail` brut', () => {
  it.each(CHARGES_XSS)('un detail hostile %p ne remonte ni dans le message ni dans le code', async (charge) => {
    fetchMock().mockResolvedValueOnce(
      reponse(403, { status: 403, code: 'forbidden', title: charge, detail: charge }),
    );
    const erreur = await apiFetch('/me').catch((e: unknown) => e);
    expect(erreur).toBeInstanceOf(ApiError);
    const api = erreur as ApiError;
    expect(api.code).toBe('forbidden');
    expect(api.message).not.toContain(charge);
    expect(JSON.stringify(api)).not.toContain(charge);
    expect(messageErreur(api.code)).toBe('Accès non autorisé.');
  });

  it.each(CHARGES_XSS)('un code hostile %p est traduit en message générique', (charge) => {
    expect(messageErreur(charge)).toBe(erreurGenerique);
  });

  it.each(['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf'])(
    "le code %p ne remonte pas une propriété d'Object.prototype",
    (code) => {
      expect(messageErreur(code)).toBe(erreurGenerique);
    },
  );
});

describe('analyse statique du code applicatif', () => {
  const racine = path.resolve(__dirname, '../../src');
  const fichiers: string[] = [];
  const parcourir = (dossier: string) => {
    for (const entree of fs.readdirSync(dossier, { withFileTypes: true })) {
      const complet = path.join(dossier, entree.name);
      if (entree.isDirectory()) {
        if (entree.name !== '__tests__') parcourir(complet);
      } else if (/\.(ts|tsx)$/.test(entree.name)) {
        fichiers.push(complet);
      }
    }
  };
  parcourir(racine);

  it.each([
    ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
    ['eval()', /\beval\s*\(/],
    ['new Function()', /new\s+Function\s*\(/],
    ['WebView', /from\s+['"]react-native-webview['"]/],
    ['affichage de `detail`', /\.detail\b/],
  ])('aucune occurrence de %s dans src/', (_nom, motif) => {
    const fautifs = fichiers.filter((f) => motif.test(fs.readFileSync(f, 'utf8')));
    expect(fautifs).toEqual([]);
  });
});
