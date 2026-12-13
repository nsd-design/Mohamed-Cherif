import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { ApiError, apiFetch, estSessionExpiree, isApiConfigured } from '@/services/api/client';
import { clearKeyCache } from '@/services/content/keyCache';
import type { Session } from '@/types';
import type {
  LogoutRequest,
  MessageResponse,
  OtpRequestRequest,
  OtpVerifyRequest,
  OtpVerifyResponse,
  RefreshRequest,
  TokenResponse,
} from '@/types/api';

/**
 * Service de session (skill `auth-otp`).
 *
 * Sécurité (CLAUDE.md §9) :
 *  - Jetons et deviceId dans le keystore sécurisé (expo-secure-store =
 *    Keychain iOS / Keystore Android), jamais dans AsyncStorage en clair.
 *  - Ne jamais logger de jeton ni de code OTP.
 *  - Les droits (abonnement) sont résolus côté serveur ; jamais un déblocage
 *    décidé côté app.
 *
 * OTP : envoyé par SMS (Nimba SMS, expéditeur « MohamedCherif »), 4 chiffres,
 * valable 5 min, 5 essais. Codes d'erreur à gérer par l'UI :
 *  - `otp/request` : neutre ; seuls `validation` (400), `rate-limited` (429) et
 *    `external-dependency` (502) empêchent de passer à la saisie du code.
 *  - `otp/verify` : `invalid-code` (401) → redemander un code ;
 *    `external-dependency` (502) → service SMS indisponible, réessayer sans
 *    effacer la saisie ; `device-limit-reached` (409) ; `account-blocked` (403).
 */

const ACCESS_TOKEN_KEY = 'mc.access_token';
const REFRESH_TOKEN_KEY = 'mc.refresh_token';
const DEVICE_ID_KEY = 'mc.device_id';

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

/** Normalise un numéro saisi (« +224 620 12 34 56 ») au format `+224620123456`. */
export function normaliserTelephone(telephone: string): string {
  return telephone.replace(/[^\d+]/g, '');
}

export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken, OPTIONS);
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken, OPTIONS);
}

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY, OPTIONS);
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY, OPTIONS);
}

export async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY, OPTIONS);
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY, OPTIONS);
}

function uuidV4(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string; getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/**
 * Identifiant d'appareil stable (UUID généré une fois par installation).
 * Envoyé à `otp/verify` puis requis par la délivrance de clé (`/key?deviceId=`).
 */
export async function getDeviceId(): Promise<string> {
  const existant = await SecureStore.getItemAsync(DEVICE_ID_KEY, OPTIONS);
  if (existant) return existant;
  const id = uuidV4();
  await SecureStore.setItemAsync(DEVICE_ID_KEY, id, OPTIONS);
  return id;
}

/**
 * Demande d'un code OTP par SMS. Lève une `ApiError` (`validation`,
 * `rate-limited`, `external-dependency`) ; sinon passer à la saisie du code.
 * Le numéro n'est jamais journalisé côté client.
 */
export async function requestOtp(telephoneComplet: string): Promise<void> {
  // Mode maquette (dev, sans EXPO_PUBLIC_API_URL) : aucun appel réseau.
  if (!isApiConfigured() && __DEV__) return;
  const body: OtpRequestRequest = { phone: normaliserTelephone(telephoneComplet) };
  await apiFetch<MessageResponse>('/auth/otp/request', { method: 'POST', body });
}

/**
 * Vérifie le code OTP. Le compte est créé automatiquement au premier code
 * validé. Stocke les jetons et le deviceId lié renvoyé par le serveur.
 */
export async function verifyOtp(telephoneComplet: string, code: string): Promise<Session> {
  const telephone = normaliserTelephone(telephoneComplet);
  if (!isApiConfigured() && __DEV__) {
    return { telephone, abonnement: null };
  }
  const body: OtpVerifyRequest = {
    phone: telephone,
    code,
    deviceId: await getDeviceId(),
    platform: Platform.OS === 'ios' ? 'iOS' : 'Android',
  };
  const res = await apiFetch<OtpVerifyResponse>('/auth/otp/verify', { method: 'POST', body });
  await saveTokens(res.tokens.accessToken, res.tokens.refreshToken);
  // Le serveur fait foi : on conserve le deviceId effectivement lié au compte.
  await SecureStore.setItemAsync(DEVICE_ID_KEY, res.deviceId, OPTIONS);
  // Abonnement : à résoudre via GET /me (source de vérité serveur).
  return { telephone, abonnement: null };
}

/**
 * Déconnexion : envoie le refresh de l'appareil courant (avec le Bearer) puis
 * purge le stockage local QUEL QUE SOIT le résultat. Le serveur répond toujours
 * 200 (idempotent) et ne révoque que les refresh du compte du Bearer.
 * Le deviceId est conservé : il identifie l'appareil, pas la session.
 */
export async function logout(): Promise<void> {
  try {
    const [accessToken, refreshToken] = await Promise.all([getAccessToken(), getRefreshToken()]);
    if (isApiConfigured() && accessToken && refreshToken) {
      const body: LogoutRequest = { refreshToken };
      await apiFetch<MessageResponse>('/auth/logout', { method: 'POST', body, accessToken });
    }
  } catch {
    // Réseau ou serveur indisponible : la purge locale reste obligatoire.
  } finally {
    await clearTokens();
    await clearKeyCache();
  }
}

/** Code levé quand la session est perdue (refresh absent, expiré ou refusé). */
export const SESSION_EXPIREE = 'unauthorized';

let refreshEnVol: Promise<string> | null = null;

async function purgerSession(): Promise<void> {
  await clearTokens();
  await clearKeyCache();
}

async function executerRefresh(): Promise<string> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    await purgerSession();
    throw new ApiError(401, SESSION_EXPIREE);
  }
  try {
    const body: RefreshRequest = { refreshToken };
    const res = await apiFetch<TokenResponse>('/auth/refresh', { method: 'POST', body });
    // Rotation à usage unique : l'ancien refresh est invalidé côté serveur.
    await saveTokens(res.accessToken, res.refreshToken);
    return res.accessToken;
  } catch (e) {
    if (e instanceof ApiError && e.code === 'network') throw e; // hors ligne : la session reste
    // Refresh refusé (`unauthorized`, `account-blocked`, …) : purge locale obligatoire.
    await purgerSession();
    throw e instanceof ApiError ? e : new ApiError(401, SESSION_EXPIREE);
  }
}

/**
 * Renouvelle le jeton d'accès via `POST /auth/refresh`.
 * Mono-vol : des 401 simultanés partagent UN seul refresh — le refresh étant à
 * usage unique, deux appels concurrents se révoqueraient l'un l'autre.
 */
export function rafraichirSession(): Promise<string> {
  if (!refreshEnVol) {
    refreshEnVol = executerRefresh().finally(() => {
      refreshEnVol = null;
    });
  }
  return refreshEnVol;
}

/**
 * Exécute un appel authentifié. Sur `401 unauthorized` (access expiré, 15 min),
 * rafraîchit la session puis rejoue UNE fois. Si le refresh échoue, la session
 * locale est purgée et l'erreur remonte : l'UI renvoie vers la connexion.
 * L'horloge locale n'est jamais utilisée : c'est le 401 serveur qui fait foi.
 */
export async function withSession<T>(appel: (accessToken: string | null) => Promise<T>): Promise<T> {
  const accessToken = await getAccessToken();
  try {
    return await appel(accessToken);
  } catch (e) {
    if (!estSessionExpiree(e)) throw e;
    const nouveau = await rafraichirSession();
    return appel(nouveau);
  }
}
