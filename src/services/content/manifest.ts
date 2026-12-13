import { KEY_URI_SCHEME } from './keyUri';

/**
 * Préparation d'un manifeste HLS pour le hors-ligne.
 *
 * Le manifeste servi par le back-end référence des segments par URL SIGNÉE
 * (relative à l'hôte du manifeste en dev, S3 pré-signée en prod) et une clé
 * `mckey://{prayerId}/{keyId}`. Pour le hors-ligne, chaque segment est renommé
 * `segment_NNNN.ts` (chemin relatif, à côté du manifeste local) ; la ligne de
 * clé est conservée telle quelle (aucune clé n'est jamais écrite dans le fichier).
 *
 * Tout ce qui sortirait de ce cadre est refusé : autre schéma que http(s), clé
 * non `mckey://` ou d'un autre prêche, playlist maîtresse, ressources annexes.
 */
export class ManifesteInvalide extends Error {
  readonly code = 'unprocessable';
  constructor(raison: string) {
    super(`manifeste ${raison}`);
    this.name = 'ManifesteInvalide';
  }
}

export type SegmentADistance = { url: string; nom: string };
export type ManifesteLocal = { texte: string; segments: SegmentADistance[] };

const MAX_SEGMENTS = 5000;

function urlHttp(brute: string, base: string): string {
  let url: URL;
  try {
    url = new URL(brute, base);
  } catch {
    throw new ManifesteInvalide('url');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new ManifesteInvalide('schema');
  return url.toString();
}

export function preparerManifesteLocal(
  texte: string,
  manifestUrl: string,
  prayerId: string,
  keyId: string,
): ManifesteLocal {
  urlHttp(manifestUrl, manifestUrl);
  const lignes = texte.replace(/\r\n?/g, '\n').split('\n');
  if (lignes[0]?.trim() !== '#EXTM3U') throw new ManifesteInvalide('entete');

  const sortie: string[] = [];
  const segments: SegmentADistance[] = [];
  let cleVue = false;

  for (const brute of lignes) {
    const ligne = brute.trim();
    if (ligne === '') continue;
    if (ligne.startsWith('#')) {
      if (ligne.startsWith('#EXT-X-STREAM-INF') || ligne.startsWith('#EXT-X-MEDIA') || ligne.startsWith('#EXT-X-MAP')) {
        throw new ManifesteInvalide('ressource-annexe');
      }
      if (ligne.startsWith('#EXT-X-KEY')) {
        const methode = /METHOD=([A-Z0-9-]+)/.exec(ligne)?.[1];
        if (methode === 'NONE') {
          sortie.push(ligne);
          continue;
        }
        const uri = /URI="([^"]*)"/.exec(ligne)?.[1];
        if (methode !== 'AES-128' || uri !== `${KEY_URI_SCHEME}://${prayerId}/${keyId}`) {
          throw new ManifesteInvalide('cle');
        }
        cleVue = true;
      }
      sortie.push(ligne);
      continue;
    }
    if (segments.length >= MAX_SEGMENTS) throw new ManifesteInvalide('taille');
    const nom = `segment_${segments.length.toString().padStart(4, '0')}.ts`;
    segments.push({ url: urlHttp(ligne, manifestUrl), nom });
    sortie.push(nom);
  }

  if (segments.length === 0) throw new ManifesteInvalide('vide');
  if (!cleVue) throw new ManifesteInvalide('non-chiffre');
  return { texte: `${sortie.join('\n')}\n`, segments };
}
