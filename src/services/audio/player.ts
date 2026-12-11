import type { Preche } from '@/types';

/**
 * Service audio unique — STUB. Intégration réelle : skill `audio-player`
 * (react-native-track-player) couplée à la lecture HLS AES-128 (skill
 * `drm-offline`, `services/content/`).
 *
 * Sécurité (CLAUDE.md §8) :
 *  - AUCUN fichier audio déchiffré n'est écrit sur le disque : les segments
 *    HLS restent chiffrés et sont déchiffrés à la volée par le lecteur, avec la
 *    clé fournie par le chargeur `mckey://` (`resolveContentKey`).
 *  - Toute l'audio passe par CE service unique (arrière-plan, écran verrouillé,
 *    reprise de position par prêche, ±15 s, vitesse).
 */

export type VitesseLecture = 1 | 1.25 | 1.5 | 2;

export interface AudioPlayerService {
  charger(preche: Preche): Promise<void>;
  lire(): Promise<void>;
  pause(): Promise<void>;
  reculer15(): Promise<void>;
  avancer15(): Promise<void>;
  definirVitesse(vitesse: VitesseLecture): Promise<void>;
  /** Position reprise/persistée par prêche (secondes). */
  reprendrePosition(precheId: string): Promise<number>;
}

// STUB — remplacé par l'implémentation react-native-track-player.
export const audioPlayer: AudioPlayerService = {
  async charger() {},
  async lire() {},
  async pause() {},
  async reculer15() {},
  async avancer15() {},
  async definirVitesse() {},
  async reprendrePosition() {
    return 0;
  },
};
