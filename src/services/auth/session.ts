import * as SecureStore from 'expo-secure-store';

import type { Session } from '@/types';

/**
 * Service de session — STUB. Intégration réelle : skill `auth-otp`.
 *
 * Sécurité (CLAUDE.md §8) :
 *  - Les jetons vivent dans le keystore sécurisé (expo-secure-store =
 *    Keychain iOS / Keystore Android), jamais dans AsyncStorage en clair.
 *  - Ne jamais logger de jeton, de code OTP ni d'URL signée.
 *  - Les droits (abonnement) sont résolus côté serveur ; jamais un déblocage
 *    décidé côté app.
 */

const ACCESS_TOKEN_KEY = 'mc.access_token';
const REFRESH_TOKEN_KEY = 'mc.refresh_token';

export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
}

/**
 * Demande d'un code OTP par SMS. STUB : à câbler sur l'API Spring Boot.
 * Le numéro complet est transmis au serveur ; jamais journalisé côté client.
 */
export async function requestOtp(_telephoneComplet: string): Promise<void> {
  // STUB — POST /auth/otp/request (skill auth-otp)
}

/**
 * Vérifie le code OTP. Le compte est créé automatiquement au premier code
 * validé. STUB : renvoie une session factice sans jeton réel.
 */
export async function verifyOtp(_telephoneComplet: string, _code: string): Promise<Session> {
  // STUB — POST /auth/otp/verify → { accessToken, refreshToken, abonnement }
  return { telephone: _telephoneComplet, abonnement: null };
}
