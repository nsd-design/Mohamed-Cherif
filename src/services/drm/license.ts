import type { Licence } from '@/types';

/**
 * Service DRM hors-ligne — STUB. Intégration réelle : skill `drm-offline`
 * (SDK DoveRunner / PallyCon — Widevine + FairPlay).
 *
 * Sécurité (CLAUDE.md §2, §8) :
 *  - Protection = DRM matériel, jamais un chiffrement AES « maison ».
 *  - Expiration = licence hors-ligne à durée limitée (1 an) : à l'échéance, le
 *    CDM bloque la lecture de lui-même.
 *  - Ne jamais faire confiance à l'horloge locale : gérer l'événement
 *    `detectedDeviceTimeModifiedError` du SDK. La validité est vérifiée côté serveur.
 */

export interface DrmService {
  /** Télécharge le contenu chiffré (premium). Aucune version en clair sur disque. */
  telechargerChiffre(precheId: string): Promise<void>;
  /** Acquiert / renouvelle la licence hors-ligne (1 an) après confirmation serveur. */
  acquerirLicence(precheId: string): Promise<Licence>;
  /** Statut local de la licence (indicatif ; la vérité reste serveur/CDM). */
  statutLicence(precheId: string): Promise<Licence | null>;
}

// STUB — remplacé par le wrapper DoveRunner / PallyCon.
export const drm: DrmService = {
  async telechargerChiffre() {},
  async acquerirLicence(precheId: string) {
    const now = new Date();
    return {
      precheId,
      emiseLe: now,
      expireLe: new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()),
      active: true,
    };
  },
  async statutLicence() {
    return null;
  },
};
