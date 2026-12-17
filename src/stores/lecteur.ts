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
  /** File de lecture : la liste d'où le prêche a été lancé (précédent / suivant). */
  file: Preche[];
};

export const ETAT_INITIAL: EtatLecteur = {
  preche: null,
  statut: 'inactif',
  positionSec: 0,
  dureeSec: 0,
  vitesse: 1,
  erreur: null,
  file: [],
};

export const useLecteur = create<EtatLecteur>(() => ({ ...ETAT_INITIAL }));

/** Position du prêche courant dans la file (-1 s'il n'y figure pas). */
export function indexDansFile(e: Pick<EtatLecteur, 'preche' | 'file'>): number {
  return e.preche ? e.file.findIndex((p) => p.id === e.preche?.id) : -1;
}

/** Vrai s'il existe un prêche après le courant dans la file. */
export function aSuivant(e: Pick<EtatLecteur, 'preche' | 'file'>): boolean {
  const i = indexDansFile(e);
  return i >= 0 && i < e.file.length - 1;
}
