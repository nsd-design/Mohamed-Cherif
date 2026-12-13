import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/services/api/client';

/** Client React Query unique (données serveur). Pas de nouvelle tentative sur 4xx. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: (echecs, e) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && echecs < 2,
    },
  },
});
