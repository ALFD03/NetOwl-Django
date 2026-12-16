/**
 * Página `/subscriptions/dashboard/`.
 *
 * Las páginas son un contrato con Django: la vista nombra el componente por su
 * ruta bajo `pages/`, así que **renombrar o mover este fichero rompe la vista en
 * tiempo de ejecución**, sin error de compilación.
 */

import { AppLayout } from '@/shared/layout/AppLayout';
import { ActionBar, YearSelector } from '@/shared/ui';
import { DashboardMetrics } from '@/features/subscriptions/components/dashboard/DashboardMetrics';
import { DashboardCharts } from '@/features/subscriptions/components/dashboard/DashboardCharts';
import { YearPerformance } from '@/features/subscriptions/components/dashboard/YearPerformance';
import { useSubscriptionDashboard } from '@/features/subscriptions/hooks/useSubscriptionDashboard';
import type { SubscriptionDashboardProps } from '@/features/subscriptions/types';

export default function SubscriptionsDashboard(props: SubscriptionDashboardProps) {
  const data = useSubscriptionDashboard(props);

  return (
    <AppLayout>
      <ActionBar>
        <YearSelector value={data.year} options={data.years} onChange={data.changeYear} />
      </ActionBar>
      {data.yearSummary && <YearPerformance year={data.year} summary={data.yearSummary} />}
      <DashboardMetrics data={data} />
      <DashboardCharts data={data} />
    </AppLayout>
  );
}
