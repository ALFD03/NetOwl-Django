/** Comparación de clientes activos EVPET y tabla de upgrades con EVPET activo. */

import { ShieldCheck, TrendingUp } from 'lucide-react';

import {
  DataTable,
  EmptyState,
  MetricCard,
  Panel,
} from '@/shared/ui';
import { formatInteger, formatPeriodLabel, formatTwoDecimals } from '@/shared/utils';
import type { PlanChangesResponse } from '../../types';
import { UPGRADE_EVPET_COLUMNS } from './planChangesColumns';

const percentage = (part: number, total: number): number =>
  total > 0 ? (part / total) * 100 : 0;

interface Props {
  selectedMonth: string;
  summary: PlanChangesResponse['summary'];
  evpetSummary: PlanChangesResponse['evpetSummary'];
  upgradeWithEvpet: PlanChangesResponse['upgradeWithEvpet'];
}

export function PlanChangesEvpetSection({
  selectedMonth,
  summary,
  evpetSummary,
  upgradeWithEvpet,
}: Props) {
  const evpetPct = percentage(evpetSummary.totalEvpet, evpetSummary.totalSubscriptions);
  const upgradedEvpetPct = percentage(upgradeWithEvpet.total, summary.activeEvpet);
  const upgradedSharePct = percentage(upgradeWithEvpet.total, summary.upgradeClients);
  const monthLabel = formatPeriodLabel(selectedMonth);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <MetricCard
          label="Clientes EVPET sobre el total"
          value={`${formatTwoDecimals(evpetPct)}%`}
          caption={`${formatInteger(evpetSummary.totalEvpet)} de ${formatInteger(evpetSummary.totalSubscriptions)} suscripciones · todos los estados`}
          color="blue"
          icon={<ShieldCheck className="h-4 w-4 text-sky-400" />}
        />
        <MetricCard
          label={`Activos EVPET con upgrade · ${monthLabel}`}
          value={`${formatTwoDecimals(upgradedEvpetPct)}%`}
          caption={`${formatInteger(upgradeWithEvpet.total)} de ${formatInteger(summary.activeEvpet)} activos · ${formatTwoDecimals(upgradedSharePct)}% de los clientes con upgrade`}
          color="green"
          icon={<TrendingUp className="h-4 w-4 text-emerald-400" />}
        />
      </div>

      <Panel
        title="Clientes con Upgrade y EVPET activo"
        description={`${formatInteger(upgradeWithEvpet.total)} clientes detectados en ${monthLabel}`}
        bodyClassName="space-y-3"
      >
        {upgradeWithEvpet.clients.length === 0 ? (
          <EmptyState
            title="Sin coincidencias"
            description="No se encontraron clientes con upgrade en el mes seleccionado que tengan EVPET activo."
            icon={<TrendingUp />}
          />
        ) : (
          <DataTable
            columns={UPGRADE_EVPET_COLUMNS}
            data={upgradeWithEvpet.clients}
            rowKey={(row) => row.order}
            searchable
            searchPlaceholder="Buscar por suscripción, cliente o plan..."
            scrollClassName="max-h-[520px]"
          />
        )}
      </Panel>
    </div>
  );
}
