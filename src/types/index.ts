/** Types partagés du domaine métier (FR) et technique (EN). */

/** Accès d'un prêche (enum serveur `PrayerAccess`). */
export type AccesPreche = 'FREE' | 'PREMIUM';

export type Preche = {
  id: string;
  titre: string;
  theme: string | null;
  /** Date d'enregistrement (tri chronologique décroissant) ; null si inconnue. */
  date: Date | null;
  /** Durée en secondes. */
  dureeSec: number;
  acces: AccesPreche;
  favori: boolean;
  /** Droit de lecture calculé par le serveur (`entitled`) — jamais décidé côté app. */
  autorise: boolean;
  couvertureUrl: string | null;
  /** Dernière position d'écoute connue du serveur (détail uniquement). */
  positionSec: number;
};

/** Détail d'un prêche (texte libre affiché tel quel). */
export type PrecheDetail = Preche & {
  description: string | null;
  langue: string | null;
};

export type PlanType = 'mensuel' | 'annuel';

export type MoyenPaiement = 'orange_money' | 'mtn_momo' | 'carte';

export type Abonnement = {
  actif: boolean;
  plan: PlanType;
  /** Date de renouvellement (source de vérité : serveur). */
  renouvellement: Date;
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
