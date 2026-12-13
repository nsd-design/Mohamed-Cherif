import { create } from 'zustand';

import {
  listerTelechargements,
  supprimerTelechargement,
  supprimerTousTelechargements,
  telecharger,
  versPrecheLocal,
} from '@/services/content/downloads';
import { codeErreur } from '@/services/content/erreurs';
import type { Preche } from '@/types';

export type EtatTelechargement =
  | { statut: 'en-cours'; progression: number }
  | { statut: 'termine'; preche: Preche }
  | { statut: 'erreur'; code: string };

type Store = {
  parId: Record<string, EtatTelechargement>;
  initialise: boolean;
  initialiser: () => void;
  lancer: (preche: Preche) => Promise<void>;
  annuler: (precheId: string) => void;
  supprimer: (precheId: string) => Promise<void>;
  toutSupprimer: () => Promise<void>;
};

const annulations = new Set<string>();

export const useTelechargements = create<Store>((set, get) => ({
  parId: {},
  initialise: false,

  initialiser: () => {
    if (get().initialise) return;
    const parId: Record<string, EtatTelechargement> = {};
    try {
      for (const meta of listerTelechargements()) {
        parId[meta.preche.id] = { statut: 'termine', preche: versPrecheLocal(meta) };
      }
    } catch {
      // Stockage illisible : on repart d'une liste vide.
    }
    set({ parId, initialise: true });
  },

  lancer: async (preche) => {
    if (get().parId[preche.id]?.statut === 'en-cours') return;
    annulations.delete(preche.id);
    const maj = (etat: EtatTelechargement | null) =>
      set((s) => {
        const parId = { ...s.parId };
        if (etat) parId[preche.id] = etat;
        else delete parId[preche.id];
        return { parId };
      });
    maj({ statut: 'en-cours', progression: 0 });
    try {
      const meta = await telecharger(
        preche,
        (progression) => maj({ statut: 'en-cours', progression }),
        () => annulations.has(preche.id),
      );
      maj({ statut: 'termine', preche: versPrecheLocal(meta) });
    } catch (e) {
      const code = codeErreur(e);
      maj(code === 'annule' ? null : { statut: 'erreur', code });
    } finally {
      annulations.delete(preche.id);
    }
  },

  annuler: (precheId) => {
    annulations.add(precheId);
  },

  supprimer: async (precheId) => {
    await supprimerTelechargement(precheId);
    set((s) => {
      const parId = { ...s.parId };
      delete parId[precheId];
      return { parId };
    });
  },

  toutSupprimer: async () => {
    await supprimerTousTelechargements();
    set({ parId: {} });
  },
}));

/** Prêches téléchargés (pour le filtre « Téléchargés » et le Profil). */
export function prechesTelecharges(parId: Record<string, EtatTelechargement>): Preche[] {
  return Object.values(parId)
    .filter((e): e is Extract<EtatTelechargement, { statut: 'termine' }> => e.statut === 'termine')
    .map((e) => e.preche)
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
}
