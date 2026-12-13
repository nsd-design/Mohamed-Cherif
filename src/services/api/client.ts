/**
 * Client HTTP vers l'API Spring Boot (préfixe `/api/v1`).
 *
 * Sécurité (CLAUDE.md §9) : l'épinglage TLS est ajouté au durcissement
 * (skill `release-hardening`). Ne jamais logger d'URL signée, de jeton, de code
 * OTP ni de clé de contenu ; ce client ne journalise rien.
 *
 * Erreurs : toute réponse non 2xx devient une `ApiError` portant le `code`
 * stable RFC 7807. L'UI le traduit via `messageErreur()` (i18n) et n'affiche
 * jamais `detail` (CLAUDE.md §8).
 */
import type { ProblemDetail } from '@/types/api';

/**
 * Base de l'API, fournie par l'environnement (jamais de secret en dur).
 * Le préfixe `/api/v1` est ajouté par `apiFetch` : s'il figure déjà dans la
 * variable (`http://hote:8080/api/v1`), il est retiré pour éviter `/api/v1/api/v1`.
 */
export function normaliserBaseUrl(brute: string): string {
  let base = brute.trim();
  while (base.endsWith('/')) base = base.slice(0, -1);
  if (base.endsWith('/api/v1')) base = base.slice(0, -'/api/v1'.length);
  return base;
}

export const API_BASE_URL = normaliserBaseUrl(process.env.EXPO_PUBLIC_API_URL ?? '');

/** Vrai si une API est configurée. Sinon, l'app tourne en mode maquette (dev uniquement). */
export function isApiConfigured(): boolean {
  return API_BASE_URL.length > 0;
}

/** Code utilisé quand le serveur est injoignable (aucune réponse HTTP). */
export const NETWORK_ERROR_CODE = 'network';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    // Message technique volontairement minimal : jamais de `detail` serveur.
    super(`API ${status} ${code}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export type ApiRequest = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Jeton d'accès à joindre en `Authorization: Bearer`. */
  accessToken?: string | null;
  query?: Record<string, string>;
};

/**
 * Chemin relatif d'API autorisé : `/segment/segment…` uniquement.
 * Refuse URL absolue, `//hote` (protocol-relative), `\`, `..`, retours chariot
 * et caractères de contrôle : le Bearer ne doit jamais partir vers un autre
 * hôte (exfiltration de jeton) ni permettre une injection d'en-tête.
 */
const CHEMIN_SUR = /^\/[A-Za-z0-9._~%\-/]*$/;

export function assertCheminSur(path: string): void {
  if (
    !CHEMIN_SUR.test(path) ||
    path.startsWith('//') ||
    path.split('/').some((segment) => segment === '..' || segment === '.')
  ) {
    throw new ApiError(0, 'malformed');
  }
}

/**
 * Encode une valeur (saisie, identifiant) en segment de chemin, strictement :
 * `encodeURIComponent` laisse passer `! ' ( ) *`, encodés ici aussi pour qu'aucune
 * saisie (ex. `admin'--`) n'atteigne le serveur sous forme brute.
 */
export function encoderSegment(valeur: string): string {
  return encodeURIComponent(valeur).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

/** Code d'erreur stable attendu du serveur ; tout le reste devient `internal`. */
const CODE_ERREUR = /^[a-z0-9-]{1,64}$/;

/** Hors développement, l'API doit être servie en HTTPS (pas de jeton en clair sur le réseau). */
function assertTransportSur(): void {
  if (!__DEV__ && API_BASE_URL.length > 0 && !API_BASE_URL.startsWith('https://')) {
    throw new ApiError(0, NETWORK_ERROR_CODE);
  }
}

export async function apiFetch<T>(path: string, req: ApiRequest = {}): Promise<T> {
  assertCheminSur(path);
  assertTransportSur();
  const qs = req.query ? `?${new URLSearchParams(req.query).toString()}` : '';
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (req.body !== undefined) headers['Content-Type'] = 'application/json';
  if (req.accessToken) headers.Authorization = `Bearer ${req.accessToken}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/api/v1${path}${qs}`, {
      method: req.method ?? 'GET',
      headers,
      body: req.body !== undefined ? JSON.stringify(req.body) : undefined,
      // Anti-CSRF : aucune authentification ambiante (cookie) n'est jamais
      // envoyée ; seule l'en-tête Authorization explicite authentifie.
      credentials: 'omit',
    });
  } catch {
    throw new ApiError(0, NETWORK_ERROR_CODE);
  }

  if (!res.ok) {
    let code = 'internal';
    try {
      const problem = (await res.json()) as Partial<ProblemDetail>;
      if (typeof problem.code === 'string' && CODE_ERREUR.test(problem.code)) code = problem.code;
    } catch {
      // Corps illisible : on garde le code générique.
    }
    throw new ApiError(res.status, code);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Vrai si l'erreur signifie « jeton d'accès absent ou expiré » (et non un mauvais code OTP). */
export function estSessionExpiree(e: unknown): boolean {
  return e instanceof ApiError && e.status === 401 && e.code === 'unauthorized';
}
