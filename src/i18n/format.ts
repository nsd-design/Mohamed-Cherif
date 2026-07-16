/**
 * Formatage FR (DESIGN-SYSTEM.md §5) :
 *  - montants : « 2 500 FCFA » (espace insécable étroit comme séparateur de milliers)
 *  - dates    : « 12 juin 2026 »
 *  - durées   : « 58 min », « 1 h 12 »
 */

// Espace insécable étroit (U+202F) — jamais un espace ordinaire dans les montants.
const NNBSP = ' ';

export function formatFCFA(montant: number): string {
  const groupes = Math.round(montant)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, NNBSP);
  return `${groupes}${NNBSP}FCFA`;
}

const MOIS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

export function formatDate(date: Date): string {
  return `${date.getDate()} ${MOIS[date.getMonth()]} ${date.getFullYear()}`;
}

/** minutes → « 58 min » ou « 1 h 12 ». */
export function formatDuree(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m.toString().padStart(2, '0')}`;
}
