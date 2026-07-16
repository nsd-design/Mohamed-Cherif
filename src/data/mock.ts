/**
 * Données simulées pour l'implémentation de l'UI (reprises du prototype
 * « Mohamed Chérif App.dc.html »). À remplacer par les données serveur (React Query).
 */
import type { Preche } from '@/types';

/** Photo unique du Cheick : pochette, vignettes, avatar de marque (DESIGN-SYSTEM.md §5). */
export const cheickPhoto = require('@/assets/images/mohamed-cherif.jpg');

export const prechesMock: Preche[] = [
  { id: '1', titre: 'La patience et la foi', date: new Date(2026, 5, 12), dureeMinutes: 58, telecharge: true, favori: true },
  { id: '2', titre: 'Les bienfaits du Ramadan', date: new Date(2026, 4, 28), dureeMinutes: 72, telecharge: false, favori: false },
  { id: '3', titre: 'Le respect des parents', date: new Date(2026, 4, 15), dureeMinutes: 47, telecharge: true, favori: true },
  { id: '4', titre: 'La zakat et le partage', date: new Date(2026, 3, 30), dureeMinutes: 52, telecharge: false, favori: false },
  { id: '5', titre: "L'éducation des enfants", date: new Date(2026, 3, 17), dureeMinutes: 65, telecharge: false, favori: false },
  { id: '6', titre: "Prêche de l'Aïd el-Fitr", date: new Date(2026, 3, 2), dureeMinutes: 38, telecharge: true, favori: false },
  { id: '7', titre: "La sincérité dans l'adoration", date: new Date(2026, 2, 20), dureeMinutes: 55, telecharge: false, favori: true },
];

/** Total affiché sur l'accueil (> 100 séances). */
export const totalPreches = 128;

/** Prêche en cours de lecture (mini-lecteur + écran Lecture). */
export const precheEnCours = prechesMock[0];
