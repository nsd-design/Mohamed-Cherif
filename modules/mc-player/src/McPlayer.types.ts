/** Statut de lecture émis par le module natif. */
export type StatutNatif = 'inactif' | 'chargement' | 'lecture' | 'pause' | 'fin' | 'erreur';

/**
 * Codes d'erreur natifs :
 *  - `forbidden`        : URL signée du manifeste/segment expirée (403) → redemander /stream ;
 *  - `cle-indisponible` : la clé n'a pas été fournie à temps ;
 *  - `reseau`           : média injoignable ;
 *  - `lecture`          : autre échec du lecteur.
 */
export type CodeErreurNatif = 'forbidden' | 'cle-indisponible' | 'reseau' | 'lecture';

export type EvenementEtat = { statut: StatutNatif; erreur?: CodeErreurNatif };
export type EvenementProgression = { positionSec: number; dureeSec: number };
export type EvenementCleRequise = { prayerId: string; keyId: string };

export type OptionsChargement = {
  prayerId: string;
  /** URL signée du manifeste (en ligne) ou `file://…/master.m3u8` (hors ligne). */
  manifestUri: string;
  titre: string;
  artiste: string;
  artworkUri?: string | null;
  positionSec: number;
  vitesse: number;
};

export type McPlayerEvents = {
  onEtat: (e: EvenementEtat) => void;
  onProgression: (e: EvenementProgression) => void;
  onCleRequise: (e: EvenementCleRequise) => void;
};
