import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';

import { basculerFavori, detailPreche, listerPreches, type FiltreServeur, type PagePreches } from '@/services/catalog/catalogApi';
import { chargerMoi } from '@/services/me/meApi';
import type { Preche, PrecheDetail } from '@/types';

export const clesCatalogue = {
  liste: (filtre: FiltreServeur, q: string) => ['preches', filtre, q] as const,
  fiche: (id: string) => ['preche', id] as const,
  moi: ['moi'] as const,
};

export function usePreches(filtre: FiltreServeur, q: string, actif = true) {
  return useInfiniteQuery({
    queryKey: clesCatalogue.liste(filtre, q),
    queryFn: ({ pageParam }) => listerPreches({ filtre, q, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (derniere: PagePreches) =>
      derniere.page + 1 < derniere.totalPages ? derniere.page + 1 : undefined,
    enabled: actif,
  });
}

export function usePreche(id: string | undefined) {
  return useQuery({
    queryKey: clesCatalogue.fiche(id ?? ''),
    queryFn: () => detailPreche(id as string),
    enabled: !!id,
  });
}

export function useMoi() {
  return useQuery({ queryKey: clesCatalogue.moi, queryFn: chargerMoi });
}

type Pages = InfiniteData<PagePreches, number>;

function appliquerFavori(pages: Pages | undefined, id: string, favori: boolean): Pages | undefined {
  if (!pages) return pages;
  return {
    ...pages,
    pages: pages.pages.map((p) => ({
      ...p,
      preches: p.preches.map((x: Preche) => (x.id === id ? { ...x, favori } : x)),
    })),
  };
}

/** Favori optimiste : l'UI bascule tout de suite, rollback si le serveur refuse. */
export function useBasculerFavori() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, favori }: { id: string; favori: boolean }) => basculerFavori(id, favori),
    onMutate: async ({ id, favori }) => {
      await client.cancelQueries({ queryKey: ['preches'] });
      const listes = client.getQueriesData<Pages>({ queryKey: ['preches'] });
      const fiche = client.getQueryData<PrecheDetail>(clesCatalogue.fiche(id));
      listes.forEach(([cle, data]) => client.setQueryData(cle, appliquerFavori(data, id, favori)));
      if (fiche) client.setQueryData(clesCatalogue.fiche(id), { ...fiche, favori });
      return { listes, fiche };
    },
    onError: (_e, { id }, ctx) => {
      ctx?.listes.forEach(([cle, data]) => client.setQueryData(cle, data));
      if (ctx?.fiche) client.setQueryData(clesCatalogue.fiche(id), ctx.fiche);
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['preches', 'favorites'] }),
  });
}
