import { create } from 'zustand';

import type { Preche } from '@/types';

export type StatutLecteur = 'inactif' | 'chargement' | 'lecture' | 'pause' | 'fin' | 'erreur';
export type VitesseLecture = 1 | 1.25 | 1.5 | 2;

/** État de lecture : source unique pour le mini-lecteur et l'écran Lecture. */
export type EtatLecteur = {
  preche: Preche | null;
  statut: StatutLecteur;
  positionSec: number;
  dureeSec: number;
  vitesse: VitesseLecture;
  /** Code d'erreur traduisible via `messageErreur()` (jamais un texte serveur). */
  erreur: string | null;
};

export const ETAT_INITIAL: EtatLecteur = {
  preche: null,
  statut: 'inactif',
  positionSec: 0,
  dureeSec: 0,
  vitesse: 1,
  erreur: null,
};

export const useLecteur = create<EtatLecteur>(() => ({ ...ETAT_INITIAL }));
