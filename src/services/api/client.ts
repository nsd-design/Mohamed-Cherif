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

/** Base de l'API, fournie par l'environnement (jamais de secret en dur). */
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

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

export async function apiFetch<T>(path: string, req: ApiRequest = {}): Promise<T> {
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
    });
  } catch {
    throw new ApiError(0, NETWORK_ERROR_CODE);
  }

  if (!res.ok) {
    let code = 'internal';
    try {
      const problem = (await res.json()) as Partial<ProblemDetail>;
      if (typeof problem.code === 'string' && problem.code.length > 0) code = problem.code;
    } catch {
      // Corps illisible : on garde le code générique.
    }
    throw new ApiError(res.status, code);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

// STUB restant (skill auth-otp) : sur 401 `unauthorized`, tenter /auth/refresh
// puis rejouer ; si le refresh échoue, retour à l'écran de connexion.
