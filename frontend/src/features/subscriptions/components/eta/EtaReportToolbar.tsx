/** Barra del reporte ETA: periodo, tasas del BCV, exportación y bloqueo del mes. */

import { Link } from 'react-router-dom';
import { AlertTriangle, Calendar, Lock, Settings, Unlock } from 'lucide-react';

import { PERMISSIONS } from '@/shared/constants/permissions';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { Button, PeriodSelector, StatusMessage } from '@/shared/ui';
import { BcvRateField, CurrentRateField } from './BcvRateFields';
import { EtaFormsExportButton } from './EtaFormsExportButton';
import { useCurrentBcvRate } from '../../hooks/useCurrentBcvRate';
import type { SubscriptionEtaReportResponse } from '@/shared/types/subscriptions';

interface EtaReportToolbarProps {
  period: string;
  periods: string[];
  onPeriodChange: (period: string) => void;
  report?: SubscriptionEtaReportResponse;
  isSaving: boolean;
  onToggleLock: () => void;
  onRateChange: (rate: number) => void;
  /** Vuelve a pedirle la tasa al BCV, pisando la guardada. */
  onRateFetch: () => Promise<void>;
}

export function EtaReportToolbar({
  period,
  periods,
  onPeriodChange,
  report,
  isSaving,
  onToggleLock,
  onRateChange,
  onRateFetch: onFetchRate,
}: EtaReportToolbarProps) {
  // La tasa vigente no se guarda en ninguna parte: no es un dato del periodo,
  // cambia cada día y su sitio es la pantalla, no la tabla del reporte.
  const currentRate = useCurrentBcvRate();
  const canManage = usePermissions().can(PERMISSIONS.MANAGE_ETA);
  const showActions = report?.status === 'success';
  const isLocked = report?.is_locked;
  const rateWarning = report?.bcv_rate_warning;

  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <PeriodSelector
          label="Mes Reporte"
          icon={<Calendar className="h-4 w-4 text-brand" />}
          value={period}
          options={periods}
          onChange={onPeriodChange}
          disabled={isSaving}
        />

        {report && (
          <BcvRateField
            key={period}
            rate={report.bcv_rate ?? 0}
            rateSource={report.bcv_rate_source}
            disabled={isSaving}
            readOnly={!canManage}
            onRateChange={onRateChange}
            onRateFetch={onFetchRate}
          />
        )}

        <CurrentRateField
          rate={currentRate.rate}
          source={currentRate.source}
          loading={currentRate.loading}
          onReload={currentRate.reload}
        />

        {canManage && (
          <Link
            to={`/subscriptions/eta-report/config/?period=${period}`}
            className="flex items-center gap-2 rounded-2xl border border-slate-700/50 bg-surface-secondary px-5 py-2.5 text-[10px] font-black uppercase tracking-wider text-slate-300 shadow-2xl transition-colors hover:text-white"
          >
            <Settings className="h-4 w-4 text-brand" /> Gestionar Maestro
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        {showActions && !isSaving && (
          <EtaFormsExportButton
            forms={report.forms}
            period={period}
            rate={report.bcv_rate ?? 0}
            currentRate={currentRate.rate}
            currentRateSource={currentRate.source}
            withoutRegulatory={report.plans_without_regulator}
          />
        )}

        {showActions && canManage && (
          <Button
            variant={isLocked ? 'outline' : 'primary'}
            onClick={onToggleLock}
            isLoading={isSaving}
            icon={isLocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
          >
            {isLocked ? 'Desbloquear mes' : 'Cerrar y bloquear mes'}
          </Button>
        )}
      </div>

      {/* A ancho completo y no en el `title` del campo: si la consulta falló,
          las rentas del libro saldrán vacías y eso hay que verlo sin pasar el
          ratón por encima. */}
      <StatusMessage
        status={
          rateWarning || currentRate.warning
            ? {
                type: 'warning',
                text: [rateWarning, currentRate.warning].filter(Boolean).join(' '),
              }
            : null
        }
        icon={<AlertTriangle />}
        className="w-full"
      />
    </div>
  );
}
