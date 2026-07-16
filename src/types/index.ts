/** Types partagés du domaine métier (FR) et technique (EN). */

export type Preche = {
  id: string;
  titre: string;
  /** Date d'enregistrement (tri chronologique décroissant). */
  date: Date;
  /** Durée en minutes. */
  dureeMinutes: number;
  telecharge: boolean;
  favori: boolean;
};

export type PlanType = 'mensuel' | 'annuel';

export type MoyenPaiement = 'orange_money' | 'mtn_momo' | 'carte';

export type Abonnement = {
  actif: boolean;
  plan: PlanType;
  /** Date de renouvellement (source de vérité : serveur). */
  renouvellement: Date;
};

/**
 * Licence DRM hors-ligne à durée limitée (1 an). La validité réelle est
 * vérifiée côté serveur / par le CDM — jamais via l'horloge locale (CLAUDE.md §8).
 */
export type Licence = {
  precheId: string;
  emiseLe: Date;
  expireLe: Date;
  active: boolean;
};

export type Session = {
  telephone: string;
  /** Droits résolus côté serveur ; jamais un déblocage décidé côté app. */
  abonnement: Abonnement | null;
};

/** Ligne de la liste groupée du profil. */
export type LigneProfil = {
  id: string;
  titre: string;
  valeur?: string;
};
