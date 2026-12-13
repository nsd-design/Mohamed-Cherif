import { apiFetch } from '@/services/api/client';
import { withSession } from '@/services/auth/session';
import type { MeResponse } from '@/types/api';

/** Profil courant ; l'abonnement qu'il porte est la source de vérité serveur. */
export async function chargerMoi(): Promise<MeResponse> {
  return withSession((accessToken) => apiFetch<MeResponse>('/me', { accessToken }));
}
