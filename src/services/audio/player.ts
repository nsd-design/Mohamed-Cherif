import McPlayer from '../../../modules/mc-player';
import type { EvenementEtat, EvenementProgression } from '../../../modules/mc-player';

import { fr } from '@/i18n';
import { envoyerProgression, detailPreche } from '@/services/catalog/catalogApi';
import { getStream, resolveContentKey } from '@/services/content/contentKey';
import { manifesteLocal } from '@/services/content/downloads';
import { codeErreur, versBase64 } from '@/services/content/erreurs';
import { KEY_URI_SCHEME } from '@/services/content/keyUri';
import { ETAT_INITIAL, indexDansFile, useLecteur, type VitesseLecture } from '@/stores/lecteur';
import type { Preche } from '@/types';

import { memoriserPosition, positionLocale } from './positions';

/**
 * Service audio UNIQUE (skill audio-player) au-dessus du module natif `mc-player`.
 *
 *  - Source : URL signée de `/stream` (redemandée à CHAQUE lecture, jamais mise en
 *    cache), ou manifeste local si le prêche est téléchargé.
 *  - Clé : `resolveContentKey` (revalidation en ligne ; cache chiffré hors ligne),
 *    transmise au natif EN MÉMOIRE. Refus serveur ⇒ lecture bloquée, statut `erreur`.
 *  - Aucun octet déchiffré n'est manipulé ni écrit ici.
 */

export type { VitesseLecture };
export const VITESSES: VitesseLecture[] = [1, 1.25, 1.5, 2];
export const SAUT_SEC = 15;
/** Au-delà, « précédent » revient au début du prêche courant plutôt qu'au prêche d'avant. */
export const SEUIL_REDEMARRAGE_SEC = 5;

const SYNCHRO_MS = 15_000;

let abonnements: { remove: () => void }[] = [];
let derniereSynchro = 0;
let ecouteNonSynchronisee = 0;
let dernierePosition = 0;
/** Une seule relance automatique quand une URL signée expire en cours de lecture. */
let relanceEffectuee = false;

function etat() {
  return useLecteur.getState();
}

function maj(partiel: Partial<ReturnType<typeof etat>>) {
  useLecteur.setState(partiel);
}

async function fournirCle(prayerId: string, keyId: string): Promise<void> {
  const octets = await resolveContentKey(`${KEY_URI_SCHEME}://${prayerId}/${keyId}`);
  try {
    McPlayer.fournirCle(prayerId, keyId, versBase64(octets));
  } finally {
    octets.fill(0);
  }
}

function synchroniser(force: boolean): void {
  const { preche, positionSec } = etat();
  if (!preche) return;
  memoriserPosition(preche.id, positionSec);
  const maintenant = Date.now();
  if (!force && maintenant - derniereSynchro < SYNCHRO_MS) return;
  derniereSynchro = maintenant;
  const ecoute = ecouteNonSynchronisee;
  ecouteNonSynchronisee = 0;
  envoyerProgression(preche.id, positionSec, ecoute).catch(() => {
    // Hors ligne : la position locale suffit, l'écoute est recomptée plus tard.
    ecouteNonSynchronisee += ecoute;
  });
}

function surEtat(e: EvenementEtat): void {
  if (e.statut === 'erreur') {
    const code = e.erreur ?? 'lecture';
    const { preche } = etat();
    // URL signée expirée (403) : redemander /stream une fois, à la position courante.
    if (code === 'forbidden' && preche && !relanceEffectuee) {
      relanceEffectuee = true;
      void jouer(preche, { positionSec: etat().positionSec, relance: true });
      return;
    }
    maj({ statut: 'erreur', erreur: code });
    synchroniser(true);
    return;
  }
  maj({ statut: e.statut, ...(e.statut === 'lecture' ? { erreur: null } : {}) });
  if (e.statut === 'pause' || e.statut === 'fin') synchroniser(true);
}

function surProgression(e: EvenementProgression): void {
  const { statut, vitesse } = etat();
  const delta = e.positionSec - dernierePosition;
  // N'accumule que l'écoute réelle (pas les sauts ni les recherches).
  if (statut === 'lecture' && delta > 0 && delta <= 2 * vitesse + 0.5) ecouteNonSynchronisee += delta;
  dernierePosition = e.positionSec;
  maj({ positionSec: e.positionSec, dureeSec: e.dureeSec > 0 ? e.dureeSec : etat().dureeSec });
  if (statut === 'lecture') synchroniser(false);
}

/** À appeler une fois au démarrage de l'app (racine). */
export function initialiserLecteur(): void {
  if (abonnements.length) return;
  abonnements = [
    McPlayer.addListener('onEtat', surEtat),
    McPlayer.addListener('onProgression', surProgression),
    // Rotation de clé en cours de lecture : le natif réclame la nouvelle clé.
    McPlayer.addListener('onCleRequise', ({ prayerId, keyId }) => {
      fournirCle(prayerId, keyId).catch((err: unknown) => maj({ statut: 'erreur', erreur: codeErreur(err) }));
    }),
  ];
}

/** Position de reprise : serveur si joignable, sinon dernière position locale. */
async function positionDeReprise(preche: Preche): Promise<number> {
  try {
    const detail = await detailPreche(preche.id);
    return Math.max(detail.positionSec, 0) || positionLocale(preche.id);
  } catch {
    return positionLocale(preche.id);
  }
}

export async function jouer(
  preche: Preche,
  options: { positionSec?: number; relance?: boolean; file?: Preche[] } = {},
): Promise<void> {
  if (!options.relance) relanceEffectuee = false;
  if (options.file) maj({ file: options.file });
  const precedent = etat().preche;
  if (precedent && precedent.id !== preche.id) synchroniser(true);

  maj({ preche, statut: 'chargement', erreur: null, ...(precedent?.id !== preche.id ? { positionSec: 0, dureeSec: preche.dureeSec } : {}) });
  try {
    const local = manifesteLocal(preche.id);
    const source = local
      ? { manifestUri: local.uri, keyId: local.keyId }
      : await getStream(preche.id).then((s) => ({ manifestUri: s.manifestUrl, keyId: s.keyId }));

    // Clé délivrée (ou refusée) par le serveur AVANT de lancer quoi que ce soit.
    await fournirCle(preche.id, source.keyId);

    const positionSec = options.positionSec ?? (await positionDeReprise(preche));
    dernierePosition = positionSec;
    maj({ positionSec });
    await McPlayer.charger({
      prayerId: preche.id,
      manifestUri: source.manifestUri,
      titre: preche.titre,
      artiste: fr.player.artist,
      artworkUri: preche.couvertureUrl,
      positionSec,
      vitesse: etat().vitesse,
    });
  } catch (e) {
    McPlayer.effacerCles();
    maj({ statut: 'erreur', erreur: codeErreur(e) });
  }
}

export async function basculerLecture(): Promise<void> {
  const { statut, preche, positionSec } = etat();
  if (statut === 'lecture' || statut === 'chargement') {
    await McPlayer.pause();
  } else if (statut === 'erreur' || statut === 'fin' || statut === 'inactif') {
    if (preche) await jouer(preche, statut === 'fin' ? { positionSec: 0 } : { positionSec });
  } else {
    await McPlayer.lire();
  }
}

export async function sauter(deltaSec: number): Promise<void> {
  await McPlayer.sauter(deltaSec);
}

/**
 * Prêche précédent de la file ; si la lecture a dépassé quelques secondes (ou
 * s'il n'y a pas de précédent), revient au début du prêche courant.
 */
export async function precedent(): Promise<void> {
  const e = etat();
  if (!e.preche) return;
  const i = indexDansFile(e);
  if (e.positionSec > SEUIL_REDEMARRAGE_SEC || i <= 0) {
    if (e.statut === 'erreur' || e.statut === 'fin') await jouer(e.preche, { positionSec: 0 });
    else await McPlayer.allerA(0);
    return;
  }
  await jouer(e.file[i - 1]);
}

/** Prêche suivant de la file (sans effet en fin de file). */
export async function suivant(): Promise<void> {
  const e = etat();
  const i = indexDansFile(e);
  if (i < 0 || i >= e.file.length - 1) return;
  await jouer(e.file[i + 1]);
}

export async function allerA(positionSec: number): Promise<void> {
  await McPlayer.allerA(positionSec);
}

export async function definirVitesse(vitesse: VitesseLecture): Promise<void> {
  maj({ vitesse });
  await McPlayer.definirVitesse(vitesse);
}

export function vitesseSuivante(vitesse: VitesseLecture): VitesseLecture {
  return VITESSES[(VITESSES.indexOf(vitesse) + 1) % VITESSES.length];
}

/** Arrêt complet (déconnexion, fermeture) : position synchronisée, clés effacées. */
export async function arreter(): Promise<void> {
  synchroniser(true);
  await McPlayer.arreter();
  McPlayer.effacerCles();
  useLecteur.setState({ ...ETAT_INITIAL, vitesse: etat().vitesse, file: [] });
}
