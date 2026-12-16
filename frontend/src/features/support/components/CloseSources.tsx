/** De lo cerrado en el mes, cuánto nació en él y cuánto venía arrastrado. */

import { Layers } from 'lucide-react';

import { NeonContainer } from '@/shared/ui';
import { CompositionBreakdown } from '@/shared/ui/metrics/CompositionBreakdown';
import type { MetricColor } from '@/shared/ui/theme/types';
import { formatInteger, formatTwoDecimals } from '@/shared/utils';

import type { useSupportDashboard } from '../hooks/useSupportDashboard';

export function CloseSources({
  stats,
}: {
  stats: ReturnType<typeof useSupportDashboard>['stats'];
}) {
  const sources = [
    [
      'Resueltos del mes',
      'Resueltos del mes',
      stats.pct_resolved_in_period,
      stats.tickets_resolved_in_period,
      'green',
      'green',
    ],
    [
      'Resueltos arrastre',
      'Resueltos de meses anteriores',
      stats.pct_resolved_carryover,
      stats.tickets_resolved_carryover,
      'purple',
      'purple',
    ],
    [
      'Cancelados del mes',
      'Cancelados del mes',
      stats.pct_cancelled_in_period,
      stats.tickets_cancelled_in_period,
      'red',
      'red',
    ],
    [
      'Cancelados arrastre',
      'Cancelados de meses anteriores',
      stats.pct_cancelled_carryover,
      stats.tickets_cancelled_carryover,
      'purple',
      'yellow',
    ],
    [
      'Escalados del mes',
      'Escalados a Soporte del mes',
      stats.pct_escalated_in_period,
      stats.tickets_escalated_in_period,
      'yellow',
      'yellow',
    ],
    [
      'Escalados arrastre',
      'Escalados de meses anteriores',
      stats.pct_escalated_carryover,
      stats.tickets_escalated_carryover,
      'slate',
      'slate',
    ],
  ] satisfies [string, string, number, number, MetricColor, MetricColor][];

  return (
    <NeonContainer
      theme="slate"
      title="Origen de los Cierres"
      subtitle="De lo cerrado en el mes, cuánto nació en él y cuánto venía arrastrado · escalar a Soporte es cerrar para ATC"
      icon={<Layers className="h-5 w-5" />}
    >
      <CompositionBreakdown
        items={sources.map(([label, barLabel, rate, count, tone, barTone]) => ({
          label,
          barLabel,
          rate,
          valueLabel: `${formatTwoDecimals(rate)}%`,
          caption: `${formatInteger(count)} tickets`,
          tone,
          barTone,
        }))}
      />
    </NeonContainer>
  );
}
