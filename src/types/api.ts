/**
 * Types du contrat API mobile (DTO du back-end Spring Boot).
 * Référence : `docs/apiBackoffice.md` (copie du `docs/API-MOBILE.md` du back-end).
 * Noms en anglais : ce sont des types techniques, pas le domaine métier de l'app.
 */

/** Erreur RFC 7807. Se fier à `code` ; ne jamais afficher `detail` (CLAUDE.md §8). */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  code: string;
  timestamp?: string;
  errors?: string[];
}

export interface MessageResponse {
  message: string;
}

// ─── Auth ────────────────────────────────────────────────────────────────
export interface OtpRequestRequest {
  phone: string;
}

export interface OtpVerifyRequest {
  phone: string;
  /** 4 chiffres côté app (le serveur accepte 4 à 6). */
  code: string;
  deviceId?: string;
  deviceLabel?: string;
  platform?: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  /** Secondes (900), pas un timestamp. */
  expiresIn: number;
}

export interface OtpVerifyResponse {
  tokens: TokenResponse;
  deviceId: string;
}

export interface LogoutRequest {
  refreshToken: string;
}

/** `POST /auth/refresh` — rotation : le refresh renvoyé remplace l'ancien. */
export interface RefreshRequest {
  refreshToken: string;
}

// ─── Lecture protégée (HLS AES-128) ──────────────────────────────────────
export interface ContentKeyResponse {
  keyId: string;
  /** Clé AES-128 en base64 : jamais loggée, cachée uniquement chiffrée. */
  key: string;
  /** Absent ou null si gratuit ; sinon échéance de revalidation en ligne. */
  revalidateBy?: string | null;
}

export interface StreamResponse {
  /**
   * URL ABSOLUE et SIGNÉE du manifeste (15 min) : à passer telle quelle au lecteur, sans
   * Authorization, et à redemander à chaque lecture. Les segments y sont des URL signées (6 h).
   */
  manifestUrl: string;
  keyId: string;
  encrypted: boolean;
}

// ─── Enveloppes & catalogue (API-MOBILE.md §3, §5.3, §7) ──────────────────
export type PrayerAccess = 'FREE' | 'PREMIUM';
export type UserStatus = 'ACTIVE' | 'BLOCKED';
export type SubscriptionStatus = 'ACTIVE' | 'EXPIRED';

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface CatalogItem {
  id: string;
  title: string;
  theme: string | null;
  recordedOn: string | null;
  durationSec: number;
  access: PrayerAccess;
  coverUrl: string | null;
  playCount: number;
  favorite: boolean;
  entitled: boolean;
}

export interface CatalogDetail extends CatalogItem {
  language: string | null;
  description: string | null;
  publishedAt: string | null;
  positionSec: number;
}

export interface ProgressRequest {
  positionSec: number;
  listenedSec: number;
}

// ─── Profil ──────────────────────────────────────────────────────────────
export interface SubscriptionInfo {
  planCode: string;
  status: SubscriptionStatus;
  startedAt: string;
  expiresAt: string;
}

export interface MeResponse {
  id: string;
  phone: string;
  displayName: string | null;
  status: UserStatus;
  registeredAt: string;
  subscription: SubscriptionInfo | null;
  deviceCount: number;
}
