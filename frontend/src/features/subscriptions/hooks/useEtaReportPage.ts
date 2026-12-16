import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { subscriptionsApi } from '@/shared/lib/api/subscriptions';
import { useVisit } from '@/shared/page/PageData';

import type { SubscriptionEtaReportResponse } from '../types';

export function useEtaReportPage(data: SubscriptionEtaReportResponse) {
  const period = data.period ?? '';
  const visit = useVisit();
  const lock = useAsyncAction(
    async () => {
      if (data.status === 'success') {
        await subscriptionsApi.lockEtaReport({ period, lock: !data.is_locked });
      }
    },
    {
      successMessage: () => 'Estado del reporte actualizado.',
      errorMessage: 'No se pudo actualizar el bloqueo del reporte.',
    },
  );
  const rate = useAsyncAction(
    async (value?: number) => {
      if (value === undefined) await subscriptionsApi.fetchEtaRate(period);
      else await subscriptionsApi.setEtaRate({ period, rate: value });
    },
    {
      successMessage: () => 'Tasa del BCV actualizada.',
      errorMessage: 'No se pudo actualizar la tasa del BCV.',
    },
  );
  return {
    period,
    lock,
    rate,
    goToPeriod: (next: string) => visit({ period: next }, { remount: true }),
  };
}
