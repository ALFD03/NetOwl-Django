/** `/subscriptions/eta-report/`: el reporte de la reguladora. */

import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

import { ActionMessage } from '@/shared/ui';
import { PERMISSIONS } from '@/shared/constants/permissions';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { AppLayout } from '@/shared/layout/AppLayout';
import { EtaReportToolbar } from './EtaReportToolbar';
import { EtaReportView } from './EtaReportView';
import { useEtaReportPage } from '../../hooks/useEtaReportPage';
import type { SubscriptionEtaReportResponse } from '../../types';

export interface EtaReportProps {
  etaData: SubscriptionEtaReportResponse;
}

export function EtaReportScreen({ etaData }: EtaReportProps) {
  const canManage = usePermissions().can(PERMISSIONS.MANAGE_ETA);
  const { period, goToPeriod, lock, rate } = useEtaReportPage(etaData);

  return (
    <AppLayout
      toolbar={
        <EtaReportToolbar
          period={period}
          periods={etaData.periods ?? []}
          onPeriodChange={goToPeriod}
          report={etaData}
          isSaving={lock.isPending || rate.isPending}
          onToggleLock={() => void lock.run()}
          onRateChange={(value) => void rate.run(value)}
          onRateFetch={async () => {
            await rate.run();
          }}
        />
      }
    >
      <ActionMessage status={lock.status} />
      <ActionMessage status={rate.status} />
      <EtaReportView
        data={etaData}
        period={period}
        configLink={canManage && (
          <Link
            to={`/subscriptions/eta-report/config/?period=${period}`}
            className="flex items-center gap-2 rounded-2xl bg-amber-500 px-10 py-3.5 text-xs font-black uppercase tracking-widest text-surface-primary shadow-xl shadow-amber-500/30 transition-all hover:bg-amber-400"
          >
            Ir a Panel de Clasificación <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      />
    </AppLayout>
  );
}
