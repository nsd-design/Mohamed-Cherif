/**
 * Téléchargement hors ligne (Voie B) : seuls des segments CHIFFRÉS sont écrits,
 * jamais la clé ; l'URL signée n'emporte pas le jeton ; le serveur décide des droits.
 */
import { appels, enTetes, fetchMock, reponse, secureStore } from '../helpers/http';
import { saveTokens } from '@/services/auth/session';
import { getCachedKey } from '@/services/content/keyCache';
import {
  listerTelechargements,
  manifesteLocal,
  supprimerTelechargement,
  telecharger,
} from '@/services/content/downloads';
import { deconnecter } from '@/services/auth/deconnexion';
import type { Preche } from '@/types';

type Fs = { __fichiers: Map<string, string>; __dossiers: Set<string>; __telechargements: { url: string; options?: { headers?: Record<string, string> } }[] };
const fs = (): Fs => jest.requireMock('expo-file-system');

const CLE_B64 = 'AAECAwQFBgcICQoLDA0ODw==';
const URL_M = 'https://api.test.invalid/api/v1/prayers/p1/manifest.m3u8?exp=1&sig=s';
const PRECHE: Preche = {
  id: 'p1',
  titre: 'La patience',
  theme: null,
  date: new Date(2026, 6, 18),
  dureeSec: 3600,
  acces: 'PREMIUM',
  favori: false,
  autorise: true,
  couvertureUrl: null,
  positionSec: 0,
};

function manifeste(...segments: string[]): string {
  return ['#EXTM3U', '#EXT-X-TARGETDURATION:10', '#EXT-X-KEY:METHOD=AES-128,URI="mckey://p1/k1"', ...segments.flatMap((s) => ['#EXTINF:10,', s]), '#EXT-X-ENDLIST'].join('\n');
}

function serveur(texteManifeste: string, cle = () => reponse(200, { keyId: 'k1', key: CLE_B64, revalidateBy: null })) {
  fetchMock().mockImplementation(async (url: string) => {
    if (url.startsWith(URL_M)) return reponse(200, undefined) && ({ ok: true, status: 200, text: async () => texteManifeste } as Response);
    const chemin = new URL(url).pathname;
    if (chemin.endsWith('/stream')) return reponse(200, { manifestUrl: URL_M, keyId: 'k1', encrypted: true });
    if (chemin.endsWith('/key')) return cle();
    if (chemin.endsWith('/logout')) return reponse(204);
    throw new Error(`route non prévue : ${chemin}`);
  });
}

beforeEach(async () => {
  await saveTokens('JETON-ACCES-SECRET', 'JETON-REFRESH-SECRET');
  (jest.requireMock('expo-file-system') as { __contenuDistant: (u: string) => string }).__contenuDistant = () => '\u0000OCTETS-CHIFFRES';
});

describe('téléchargement', () => {
  it('écrit uniquement les segments chiffrés et un manifeste local, jamais la clé', async () => {
    serveur(manifeste('/api/v1/media/files/a.ts?exp=1&sig=x', 'https://s3.test.invalid/b.ts?X-Amz-Signature=y'));
    await telecharger(PRECHE);

    const contenus = [...fs().__fichiers.values()].join('\n');
    expect(contenus).not.toContain(CLE_B64);
    expect(contenus).not.toContain('JETON-');
    expect(contenus).not.toContain('sig=');
    const local = manifesteLocal('p1');
    expect(local?.keyId).toBe('k1');
    expect(fs().__fichiers.get(local!.uri)).toContain('segment_0001.ts');
    // Clé mise en cache dans le keystore (THIS_DEVICE_ONLY), pas sur disque.
    expect(await getCachedKey('p1')).toMatchObject({ keyId: 'k1' });
    expect([...secureStore().__options.values()]).toContainEqual(
      expect.objectContaining({ keychainAccessible: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY' }),
    );
  });

  it("n'envoie jamais le jeton Bearer aux URL signées (manifeste et segments)", async () => {
    serveur(manifeste('a.ts'));
    await telecharger(PRECHE);
    const manif = appels().find((a) => a.url.startsWith(URL_M))!;
    expect(enTetes(manif.init).Authorization).toBeUndefined();
    expect(manif.init.credentials).toBe('omit');
    for (const t of fs().__telechargements) expect(t.options?.headers?.Authorization).toBeUndefined();
  });

  it('refusé côté app si le serveur ne déclare pas le droit (entitled=false)', async () => {
    await expect(telecharger({ ...PRECHE, autorise: false })).rejects.toMatchObject({ code: 'subscription-required' });
    expect(fetchMock()).not.toHaveBeenCalled();
  });

  it('refus de clé par le serveur : rien ne reste sur le disque', async () => {
    serveur(manifeste('a.ts'), () => reponse(403, { code: 'subscription-required' }));
    await expect(telecharger(PRECHE)).rejects.toMatchObject({ code: 'subscription-required' });
    expect(fs().__fichiers.size).toBe(0);
    expect(listerTelechargements()).toEqual([]);
  });

  it.each([
    ['traversée vers un fichier local', 'file:///data/user/0/autre.app/secret'],
    ['schéma data:', 'data:application/octet-stream;base64,AAAA'],
  ])('manifeste hostile (%s) refusé sans rien télécharger', async (_n, segment) => {
    serveur(manifeste(segment));
    await expect(telecharger(PRECHE)).rejects.toMatchObject({ code: 'unprocessable' });
    expect(fs().__telechargements).toHaveLength(0);
    expect(fs().__fichiers.size).toBe(0);
  });

  it('identifiant de prêche hostile refusé (pas de chemin hors du dossier hls/)', async () => {
    await expect(telecharger({ ...PRECHE, id: '..' })).rejects.toMatchObject({ code: 'malformed' });
    await expect(telecharger({ ...PRECHE, id: '../../x' })).rejects.toMatchObject({ code: 'malformed' });
  });

  it('suppression : dossier et clé en cache effacés', async () => {
    serveur(manifeste('a.ts'));
    await telecharger(PRECHE);
    await supprimerTelechargement('p1');
    expect(manifesteLocal('p1')).toBeNull();
    expect(await getCachedKey('p1')).toBeNull();
  });

  it('déconnexion : téléchargements, clés et jetons purgés', async () => {
    serveur(manifeste('a.ts'));
    await telecharger(PRECHE);
    await deconnecter();
    expect([...fs().__fichiers.keys()].filter((f) => f.includes('/hls/'))).toEqual([]);
    expect(await getCachedKey('p1')).toBeNull();
    // Seul l'identifiant d'appareil (liaison serveur) survit à la déconnexion.
    expect([...secureStore().__store.keys()]).toEqual(['mc.device_id']);
  });
});
