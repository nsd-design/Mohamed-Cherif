/**
 * Formatage FR (DESIGN-SYSTEM.md §5) :
 *  - montants : « 10 000 GNF » (espace insécable étroit comme séparateur de milliers)
 *  - dates    : « 12 juin 2026 »
 *  - durées   : « 58 min », « 1 h 12 »
 */

// Espace insécable étroit (U+202F) — jamais un espace ordinaire dans les montants.
const NNBSP = ' ';

export function formatGNF(montant: number): string {
  const arrondi = Math.round(montant);
  const chiffres = Math.abs(arrondi).toString();
  // Groupement par 3 depuis la droite, sans regex à retour arrière (ReDoS).
  const groupes: string[] = [];
  for (let fin = chiffres.length; fin > 0; fin -= 3) {
    groupes.unshift(chiffres.slice(Math.max(0, fin - 3), fin));
  }
  const signe = arrondi < 0 ? '-' : '';
  return `${signe}${groupes.join(NNBSP)}${NNBSP}GNF`;
}

const MOIS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

export function formatDate(date: Date): string {
  return `${date.getDate()} ${MOIS[date.getMonth()]} ${date.getFullYear()}`;
}

/** Nombre de chiffres d'un numéro guinéen national (sans l'indicatif +224). */
export const TELEPHONE_GN_CHIFFRES = 9;

/** Ne garde que les chiffres du numéro national (indicatif 224 retiré s'il a été collé). */
export function chiffresTelephoneGN(saisie: string): string {
  let chiffres = saisie.replace(/\D/g, '');
  if (chiffres.length > TELEPHONE_GN_CHIFFRES && chiffres.startsWith('224')) {
    chiffres = chiffres.slice(3);
  }
  return chiffres.slice(0, TELEPHONE_GN_CHIFFRES);
}

/** Saisie → « 623 00 01 02 » (groupes 3-2-2-2), au fil de la frappe. */
export function formatTelephoneGN(saisie: string): string {
  const c = chiffresTelephoneGN(saisie);
  return [c.slice(0, 3), c.slice(3, 5), c.slice(5, 7), c.slice(7, 9)].filter(Boolean).join(' ');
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

/** secondes → « 12:34 » ou « 1:02:05 » (temps écoulé / restant du lecteur). */
export function formatChrono(secondes: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(secondes) ? secondes : 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = (total % 60).toString().padStart(2, '0');
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}:${s}` : `${m}:${s}`;
}
