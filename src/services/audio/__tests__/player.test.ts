import { appels, fetchMock, reponse } from '../../../../tests/helpers/http';
import { saveTokens } from '@/services/auth/session';
import { ETAT_INITIAL, useLecteur } from '@/stores/lecteur';
import type { Preche } from '@/types';

import McPlayerBrut from '../../../../modules/mc-player';
import { arreter, basculerLecture, initialiserLecteur, jouer, precedent, suivant, vitesseSuivante } from '../player';

type Mock = jest.Mock & ((...a: unknown[]) => unknown);
const McPlayer = McPlayerBrut as unknown as Record<string, Mock> & { __emettre: (n: string, e: unknown) => void };

const CLE_B64 = 'AAECAwQFBgcICQoLDA0ODw==';
const MANIFESTE = 'https://api.test.invalid/api/v1/prayers/p1/manifest.m3u8?exp=1&sig=s';
const PRECHE: Preche = {
  id: 'p1',
  titre: 'La patience',
  theme: null,
  date: null,
  dureeSec: 3600,
  acces: 'FREE',
  favori: false,
  autorise: true,
  couvertureUrl: null,
  positionSec: 0,
};

function routes(table: Record<string, () => Response>) {
  fetchMock().mockImplementation(async (url: string) => {
    const chemin = new URL(url).pathname;
    for (const [motif, rep] of Object.entries(table)) if (chemin.endsWith(motif)) return rep();
    throw new Error(`route non prévue : ${chemin}`);
  });
}

const DETAIL = { ...{ id: 'p1', title: 't', theme: null, recordedOn: null, durationSec: 3600, access: 'FREE', coverUrl: null, playCount: 0, favorite: false, entitled: true }, language: null, description: null, publishedAt: null, positionSec: 120 };

beforeAll(() => initialiserLecteur());

beforeEach(async () => {
  jest.clearAllMocks();
  useLecteur.setState({ ...ETAT_INITIAL });
  await saveTokens('acc', 'ref');
});

describe('service audio', () => {
  it('flux signé → clé → module natif, URL passée telle quelle et reprise à la position serveur', async () => {
    routes({
      '/stream': () => reponse(200, { manifestUrl: MANIFESTE, keyId: 'k1', encrypted: true }),
      '/key': () => reponse(200, { keyId: 'k1', key: CLE_B64, revalidateBy: null }),
      '/prayers/p1': () => reponse(200, DETAIL),
    });
    await jouer(PRECHE);

    expect(McPlayer.fournirCle).toHaveBeenCalledWith('p1', 'k1', CLE_B64);
    expect(McPlayer.charger).toHaveBeenCalledWith(
      expect.objectContaining({ prayerId: 'p1', manifestUri: MANIFESTE, positionSec: 120, vitesse: 1 }),
    );
    // La clé est fournie AVANT le chargement.
    expect(McPlayer.fournirCle.mock.invocationCallOrder[0]).toBeLessThan(McPlayer.charger.mock.invocationCallOrder[0]);
    expect(useLecteur.getState()).toMatchObject({ preche: PRECHE, statut: 'chargement', erreur: null });
  });

  it('abonnement requis : rien n\'est chargé, statut erreur traduisible', async () => {
    routes({
      '/stream': () => reponse(200, { manifestUrl: MANIFESTE, keyId: 'k1', encrypted: true }),
      '/key': () => reponse(403, { code: 'subscription-required' }),
    });
    await jouer({ ...PRECHE, autorise: false });
    expect(McPlayer.charger).not.toHaveBeenCalled();
    expect(McPlayer.effacerCles).toHaveBeenCalled();
    expect(useLecteur.getState()).toMatchObject({ statut: 'erreur', erreur: 'subscription-required' });
  });

  it('URL signée expirée en cours de lecture : /stream redemandé une fois à la position courante', async () => {
    routes({
      '/stream': () => reponse(200, { manifestUrl: MANIFESTE, keyId: 'k1', encrypted: true }),
      '/key': () => reponse(200, { keyId: 'k1', key: CLE_B64, revalidateBy: null }),
      '/prayers/p1': () => reponse(200, DETAIL),
    });
    await jouer(PRECHE);
    useLecteur.setState({ positionSec: 900 });
    McPlayer.__emettre('onEtat', { statut: 'erreur', erreur: 'forbidden' });
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
    expect(appels().filter((a) => a.url.includes('/stream'))).toHaveLength(2);
    expect(McPlayer.charger).toHaveBeenLastCalledWith(expect.objectContaining({ positionSec: 900 }));

    // Deuxième échec : plus de relance, erreur affichée.
    McPlayer.__emettre('onEtat', { statut: 'erreur', erreur: 'forbidden' });
    expect(useLecteur.getState()).toMatchObject({ statut: 'erreur', erreur: 'forbidden' });
  });

  it('progression : l\'écoute réelle est envoyée à la pause', async () => {
    routes({
      '/stream': () => reponse(200, { manifestUrl: MANIFESTE, keyId: 'k1', encrypted: true }),
      '/key': () => reponse(200, { keyId: 'k1', key: CLE_B64, revalidateBy: null }),
      '/prayers/p1': () => reponse(200, DETAIL),
      '/progress': () => reponse(204),
    });
    await jouer(PRECHE);
    McPlayer.__emettre('onEtat', { statut: 'lecture' });
    for (let s = 121; s <= 130; s++) McPlayer.__emettre('onProgression', { positionSec: s, dureeSec: 3600 });
    McPlayer.__emettre('onEtat', { statut: 'pause' });
    for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
    const progres = appels().filter((a) => a.url.endsWith('/progress'));
    const dernier = JSON.parse(String(progres[progres.length - 1].init.body));
    expect(dernier.positionSec).toBe(130);
    const total = progres.reduce((n, a) => n + JSON.parse(String(a.init.body)).listenedSec, 0);
    expect(total).toBe(10);
  });

  it('play/pause pilote le module natif', async () => {
    useLecteur.setState({ preche: PRECHE, statut: 'lecture' });
    await basculerLecture();
    expect(McPlayer.pause).toHaveBeenCalled();
    useLecteur.setState({ statut: 'pause' });
    await basculerLecture();
    expect(McPlayer.lire).toHaveBeenCalled();
  });

  it('vitesses : 1 → 1.25 → 1.5 → 2 → 1', () => {
    expect([1, 1.25, 1.5, 2].map((v) => vitesseSuivante(v as 1))).toEqual([1.25, 1.5, 2, 1]);
  });

  it('arrêt : clés natives effacées, état remis à zéro', async () => {
    fetchMock().mockResolvedValue(reponse(204));
    useLecteur.setState({ preche: PRECHE, statut: 'lecture', positionSec: 10 });
    await arreter();
    expect(McPlayer.effacerCles).toHaveBeenCalled();
    expect(useLecteur.getState().preche).toBeNull();
  });
});

describe('file de lecture : précédent / suivant', () => {
  const P2: Preche = { ...PRECHE, id: 'p2', titre: 'La gratitude' };
  const P3: Preche = { ...PRECHE, id: 'p3', titre: 'Le pardon' };
  const FILE = [PRECHE, P2, P3];

  beforeEach(() => {
    routes({
      '/stream': () => reponse(200, { manifestUrl: MANIFESTE, keyId: 'k1', encrypted: true }),
      '/key': () => reponse(200, { keyId: 'k1', key: CLE_B64, revalidateBy: null }),
    });
  });

  const charge = () => McPlayer.charger.mock.calls.map(([o]) => (o as { prayerId: string }).prayerId);

  it('suivant joue le prêche suivant de la liste d’origine', async () => {
    await jouer(P2, { file: FILE });
    await suivant();
    expect(charge()).toEqual(['p2', 'p3']);
    expect(useLecteur.getState().preche?.id).toBe('p3');
  });

  it('suivant est sans effet en fin de file', async () => {
    await jouer(P3, { file: FILE });
    await suivant();
    expect(charge()).toEqual(['p3']);
  });

  it('précédent en début de prêche joue le prêche précédent', async () => {
    await jouer(P2, { file: FILE, positionSec: 0 });
    await precedent();
    expect(charge()).toEqual(['p2', 'p1']);
  });

  it('précédent après quelques secondes revient au début du prêche courant', async () => {
    await jouer(P2, { file: FILE, positionSec: 0 });
    useLecteur.setState({ positionSec: 42, statut: 'lecture' });
    await precedent();
    expect(McPlayer.allerA).toHaveBeenCalledWith(0);
    expect(charge()).toEqual(['p2']);
  });

  it('arrêter vide la file', async () => {
    await jouer(P2, { file: FILE });
    await arreter();
    expect(useLecteur.getState().file).toEqual([]);
  });
});
