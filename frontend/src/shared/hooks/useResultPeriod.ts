import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';

import { apiClient } from '@/shared/lib/api/client';

export function useResultPeriod<T>(endpoint: string, initialPeriod: string | null, initial: T) {
  const { search, hash } = useLocation();
  const [selection, select] = useState<string | null>();
  const linked = new URLSearchParams(search).has('period') || hash === '#detalle';
  const period = selection === undefined && linked ? initialPeriod : (selection ?? null);
  const needsDetail = Boolean(period && period !== initialPeriod);
  const detail = useQuery({
    queryKey: ['result-detail', endpoint, period],
    queryFn: async ({ signal }) =>
      (await apiClient.get<T>(endpoint, { params: { period }, signal })).data,
    enabled: needsDetail,
  });

  return {
    period,
    select,
    data: needsDetail ? detail.data : initial,
    loading: needsDetail && detail.isPending,
    error: needsDetail ? detail.error : null,
    retry: () => void detail.refetch(),
  };
}
