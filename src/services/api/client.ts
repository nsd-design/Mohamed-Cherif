/**
 * Client HTTP vers l'API Spring Boot — STUB / placeholder.
 *
 * Sécurité (CLAUDE.md §8) : l'épinglage TLS vers l'API et le serveur de licences
 * est ajouté au durcissement (skill `release-hardening`). Ne jamais logger
 * d'URL signée, de jeton ni de réponse contenant des secrets.
 */

// À renseigner via la configuration d'environnement (jamais de secret en dur).
export const API_BASE_URL = '';

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  // STUB — ajoute Authorization (jeton secure-store), épinglage TLS, gestion 401→refresh.
  const res = await fetch(`${API_BASE_URL}${path}`, init);
  return (await res.json()) as T;
}
