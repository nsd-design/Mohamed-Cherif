import type { MoyenPaiement, PlanType } from '@/types';

/**
 * Paiement CinetPay — STUB. Intégration réelle : skill `payment-mobile-money`
 * (Orange Money, MTN Mobile Money, carte bancaire).
 *
 * Sécurité (CLAUDE.md §2, §8) :
 *  - L'app initie le paiement ; l'activation des droits (et l'émission de la
 *    licence DRM) se fait UNIQUEMENT après confirmation serveur via webhook
 *    CinetPay vérifié — jamais sur un simple retour applicatif.
 */

export type InitPaiement = {
  plan: PlanType;
  moyen: MoyenPaiement;
  montant: number;
};

export type ResultatPaiement = {
  transactionId: string;
  /** Statut résolu côté serveur après webhook — informatif pour l'UI. */
  statut: 'en_attente' | 'confirme' | 'echec';
};

export interface PaymentService {
  initier(params: InitPaiement): Promise<ResultatPaiement>;
}

// STUB — remplacé par l'intégration CinetPay + confirmation webhook serveur.
export const payment: PaymentService = {
  async initier() {
    return { transactionId: '', statut: 'en_attente' };
  },
};
