import { apiFetch, encoderSegment } from '@/services/api/client';
import { withSession } from '@/services/auth/session';
import type { Preche, PrecheDetail } from '@/types';
import type { CatalogDetail, CatalogItem, PageResponse, ProgressRequest } from '@/types/api';

import { versPreche, versPrecheDetail } from './mappers';

/** Filtres serveur (« Téléchargés » est un filtre local, cf. API-MOBILE.md §5.3). */
export type FiltreServeur = 'all' | 'favorites';

export const TAILLE_PAGE = 20;

export type PagePreches = {
  preches: Preche[];
  page: number;
  totalPages: number;
  total: number;
};

export async function listerPreches(params: { q?: string; filtre: FiltreServeur; page: number }): Promise<PagePreches> {
  const query: Record<string, string> = {
    filter: params.filtre,
    page: String(params.page),
    size: String(TAILLE_PAGE),
    sort: 'recordedOn,desc',
  };
  const q = params.q?.trim();
  if (q) query.q = q;
  const res = await withSession((accessToken) =>
    apiFetch<PageResponse<CatalogItem>>('/prayers', { accessToken, query }),
  );
  return {
    preches: res.content.map(versPreche),
    page: res.page,
    totalPages: res.totalPages,
    total: res.totalElements,
  };
}

export async function detailPreche(id: string): Promise<PrecheDetail> {
  const d = await withSession((accessToken) =>
    apiFetch<CatalogDetail>(`/prayers/${encoderSegment(id)}`, { accessToken }),
  );
  return versPrecheDetail(d);
}

export async function basculerFavori(id: string, favori: boolean): Promise<void> {
  await withSession((accessToken) =>
    apiFetch<void>(`/prayers/${encoderSegment(id)}/favorite`, { method: favori ? 'PUT' : 'DELETE', accessToken }),
  );
}

export async function envoyerProgression(id: string, positionSec: number, listenedSec: number): Promise<void> {
  const body: ProgressRequest = {
    positionSec: Math.max(0, Math.round(positionSec)),
    listenedSec: Math.max(0, Math.round(listenedSec)),
  };
  await withSession((accessToken) =>
    apiFetch<void>(`/prayers/${encoderSegment(id)}/progress`, { method: 'PUT', accessToken, body }),
  );
}
