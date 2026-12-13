import { Directory, File, Paths } from 'expo-file-system';

import type { Preche } from '@/types';

import { ContentKeyError, getStream, resolveContentKey } from './contentKey';
import { deleteCachedKey } from './keyCache';
import { KEY_URI_SCHEME } from './keyUri';
import { preparerManifesteLocal } from './manifest';

/**
 * Téléchargement hors ligne (Voie B).
 *
 *  - Les segments sont stockés TELS QUE SERVIS, donc chiffrés AES-128 ; rien
 *    n'est jamais déchiffré sur disque (CLAUDE.md §2, §9).
 *  - La clé est mise en cache par `resolveContentKey` dans le keystore de
 *    l'appareil (expo-secure-store), jamais dans ces fichiers.
 *  - Le droit vient du serveur : `autorise` (entitled) pour lancer, puis `/key`
 *    à chaque lecture en ligne (revalidation ; abonnement expiré ⇒ clé effacée).
 *  - Stockage privé de l'app (documentDirectory), exclu des sauvegardes iOS par
 *    le système pour les fichiers d'application ; le contenu reste chiffré.
 */

const RACINE = 'hls';
const MANIFESTE = 'master.m3u8';
const META = 'meta.json';

export type MetaTelechargement = {
  keyId: string;
  segments: number;
  termineLe: string;
  /** Instantané pour l'affichage hors ligne (texte libre, affiché tel quel). */
  preche: Omit<Preche, 'date'> & { date: string | null };
};

export type ProgressionTelechargement = (fraction: number) => void;

function dossier(precheId: string): Directory {
  if (!/^[A-Za-z0-9._-]+$/.test(precheId) || precheId === '.' || precheId === '..') {
    throw new ContentKeyError('malformed');
  }
  return new Directory(Paths.document, RACINE, precheId);
}

function racine(): Directory {
  return new Directory(Paths.document, RACINE);
}

/** URI `file://` du manifeste local si le prêche est complètement téléchargé. */
export function manifesteLocal(precheId: string): { uri: string; keyId: string } | null {
  const meta = lireMeta(precheId);
  if (!meta) return null;
  const f = new File(dossier(precheId), MANIFESTE);
  return f.exists ? { uri: f.uri, keyId: meta.keyId } : null;
}

export function lireMeta(precheId: string): MetaTelechargement | null {
  try {
    const f = new File(dossier(precheId), META);
    if (!f.exists) return null;
    const meta = JSON.parse(f.textSync()) as MetaTelechargement;
    return typeof meta?.keyId === 'string' && meta.preche?.id === precheId ? meta : null;
  } catch {
    return null;
  }
}

/** Prêches téléchargés présents sur l'appareil. */
export function listerTelechargements(): MetaTelechargement[] {
  const r = racine();
  if (!r.exists) return [];
  return r
    .list()
    .filter((e): e is Directory => e instanceof Directory)
    .map((d) => lireMeta(d.name))
    .filter((m): m is MetaTelechargement => m !== null);
}

export function versPrecheLocal(meta: MetaTelechargement): Preche {
  return { ...meta.preche, date: meta.preche.date ? new Date(meta.preche.date) : null };
}

export async function telecharger(
  preche: Preche,
  surProgression: ProgressionTelechargement = () => {},
  estAnnule: () => boolean = () => false,
): Promise<MetaTelechargement> {
  // Le serveur décide ; l'app n'offre le téléchargement qu'aux prêches autorisés.
  if (!preche.autorise) throw new ContentKeyError('subscription-required');

  const cible = dossier(preche.id);
  try {
    const flux = await getStream(preche.id);
    // URL signée : jamais d'en-tête Authorization (la signature porte le droit).
    let reponse: Response;
    try {
      reponse = await fetch(flux.manifestUrl, { credentials: 'omit' });
    } catch {
      throw new ContentKeyError('network');
    }
    if (!reponse.ok) throw new ContentKeyError(reponse.status === 403 ? 'forbidden' : 'unprocessable');
    const manifeste = preparerManifesteLocal(await reponse.text(), flux.manifestUrl, preche.id, flux.keyId);

    if (cible.exists) cible.delete();
    cible.create({ intermediates: true });

    for (let i = 0; i < manifeste.segments.length; i++) {
      if (estAnnule()) throw new ContentKeyError('annule');
      const { url, nom } = manifeste.segments[i];
      try {
        await File.downloadFileAsync(url, new File(cible, nom), { idempotent: true });
      } catch {
        throw new ContentKeyError('network');
      }
      surProgression((i + 1) / (manifeste.segments.length + 1));
    }

    // Met la clé en cache dans le keystore (chiffrée par la clé d'appareil).
    await resolveContentKey(`${KEY_URI_SCHEME}://${preche.id}/${flux.keyId}`);

    new File(cible, MANIFESTE).write(manifeste.texte);
    const meta: MetaTelechargement = {
      keyId: flux.keyId,
      segments: manifeste.segments.length,
      termineLe: new Date().toISOString(),
      preche: { ...preche, date: preche.date ? preche.date.toISOString() : null },
    };
    // Écrit en dernier : sa présence signifie « téléchargement complet ».
    new File(cible, META).write(JSON.stringify(meta));
    surProgression(1);
    return meta;
  } catch (e) {
    try {
      if (cible.exists) cible.delete();
    } catch {
      // ignoré
    }
    throw e;
  }
}

export async function supprimerTelechargement(precheId: string): Promise<void> {
  const d = dossier(precheId);
  if (d.exists) d.delete();
  await deleteCachedKey(precheId);
}

/** Purge complète (déconnexion, changement de compte). */
export async function supprimerTousTelechargements(): Promise<void> {
  const r = racine();
  if (r.exists) r.delete();
}
