import { File, Paths } from 'expo-file-system';

/**
 * Dernière position d'écoute par prêche, persistée localement pour la reprise
 * hors ligne (donnée non sensible). Le serveur (`positionSec`) reste prioritaire
 * quand il est joignable.
 */
type Positions = Record<string, number>;

let cache: Positions | null = null;

function fichier(): File {
  return new File(Paths.document, 'positions.json');
}

function charger(): Positions {
  if (cache) return cache;
  try {
    const f = fichier();
    const brut: unknown = f.exists ? JSON.parse(f.textSync()) : {};
    cache = {};
    if (brut && typeof brut === 'object') {
      for (const [id, v] of Object.entries(brut as Record<string, unknown>)) {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0) cache[id] = v;
      }
    }
  } catch {
    cache = {};
  }
  return cache;
}

export function positionLocale(precheId: string): number {
  return charger()[precheId] ?? 0;
}

export function memoriserPosition(precheId: string, positionSec: number): void {
  const positions = charger();
  positions[precheId] = Math.max(0, Math.round(positionSec));
  try {
    fichier().write(JSON.stringify(positions));
  } catch {
    // Persistance au mieux : la position serveur prend le relais.
  }
}

export function oublierPositions(): void {
  cache = {};
  try {
    const f = fichier();
    if (f.exists) f.delete();
  } catch {
    // ignoré
  }
}
