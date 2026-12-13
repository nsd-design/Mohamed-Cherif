/** Fabrique de réponses `fetch` pour les tests (aucun appel réseau réel). */
export function reponse(status: number, corps?: unknown): Response {
  const texte = corps === undefined ? '' : JSON.stringify(corps);
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => (corps === undefined ? Promise.reject(new Error('vide')) : corps),
    text: async () => texte,
  } as unknown as Response;
}

export type AppelFetch = { url: string; init: RequestInit };

export function fetchMock(): jest.Mock {
  return global.fetch as unknown as jest.Mock;
}

export function appels(): AppelFetch[] {
  return fetchMock().mock.calls.map(([url, init]) => ({ url: String(url), init: (init ?? {}) as RequestInit }));
}

export function enTetes(init: RequestInit): Record<string, string> {
  return (init.headers ?? {}) as Record<string, string>;
}

export function secureStore(): { __store: Map<string, string>; __options: Map<string, unknown> } {
  return jest.requireMock('expo-secure-store');
}
