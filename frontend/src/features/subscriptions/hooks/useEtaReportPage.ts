import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { getApiErrorMessage } from '@/shared/lib/api/client';
import { subscriptionsApi } from '@/shared/lib/api/subscriptions';

import type { SubscriptionEtaReportResponse } from '../types';

export function useEtaReportPage(initial: SubscriptionEtaReportResponse) {
  const [period, setPeriod] = useState(initial.period ?? '');
  const client = useQueryClient();
  const key = ['subscriptions', 'eta', period];
  const report = useQuery<SubscriptionEtaReportResponse>({
    queryKey: key,
    queryFn: async () => {
      const result = await subscriptionsApi.getEtaReport(period);
      return { ...result, period: result.period ?? period };
    },
    initialData: initial.period === period ? initial : undefined,
    enabled: Boolean(period),
  });
  const data = report.data?.period === period ? report.data : undefined;
  const lock = useAsyncAction(
    async () => {
      if (!data || data.status !== 'success') return;
      await subscriptionsApi.lockEtaReport({ period, lock: !data.is_locked });
      await report.refetch({ throwOnError: true });
    },
    {
      successMessage: () => 'Estado del reporte actualizado.',
      errorMessage: 'No se pudo actualizar el bloqueo del reporte.',
    },
  );
  const rate = useAsyncAction(
    async (value?: number) => {
      if (!data) return;
      const response =
        value === undefined
          ? await subscriptionsApi.fetchEtaRate(period)
          : await subscriptionsApi.setEtaRate({ period, rate: value });
      client.setQueryData<SubscriptionEtaReportResponse>(
        key,
        (current) =>
          current && {
            ...current,
            bcv_rate: response.bcv_rate,
            bcv_rate_source: response.bcv_rate_source,
            bcv_rate_warning: '',
          },
      );
    },
    {
      successMessage: () => 'Tasa del BCV actualizada.',
      errorMessage: 'No se pudo actualizar la tasa del BCV.',
    },
  );

  return {
    data,
    period,
    periods: report.data?.periods ?? initial.periods ?? [],
    loading: report.isLoading,
    error: report.error ? getApiErrorMessage(report.error, 'No se pudo cargar el reporte.') : null,
    retry: report.refetch,
    goToPeriod: (next: string) => {
      lock.reset();
      rate.reset();
      setPeriod(next);
    },
    lock,
    rate,
  };
}
