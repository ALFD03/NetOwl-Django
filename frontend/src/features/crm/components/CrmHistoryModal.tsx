import { TrendHistoryModal } from '@/shared/charts/TrendHistoryModal';
import { METRIC_CHART, type Column } from '@/shared/ui';
import { formatInteger, formatPeriodLabel } from '@/shared/utils';

import type { useCrmDashboard } from '../hooks/useCrmDashboard';

type History = Pick<
  ReturnType<typeof useCrmDashboard>,
  'history' | 'selectedTrend' | 'setSelectedTrend' | 'modalChartData' | 'modalChartOptions'
>;

export function CrmHistoryModal({ data }: { data: History }) {
  const {
    history,
    selectedTrend: trend,
    setSelectedTrend,
    modalChartData,
    modalChartOptions,
  } = data;
  const suffix = '%';
  const color = trend ? METRIC_CHART[trend.color].line : undefined;
  const columns: Column<(typeof history)[number]>[] = trend
    ? [
        {
          header: 'Período',
          accessor: (row) => formatPeriodLabel(String(row.report_period)),
          sortKey: 'report_period',
          sticky: true,
        },
        {
          header: 'Total oportunidades',
          accessor: (row) => formatInteger(row.total_opportunities),
          sortKey: 'total_opportunities',
          align: 'right',
        },
        {
          header: trend.unitLabel,
          accessor: (row) => formatInteger(Number(row[trend.countKey]) || 0),
          sortValue: (row) => Number(row[trend.countKey]) || 0,
          align: 'right',
        },
        {
          header: 'Tasa del período (%)',
          accessor: (row) => (
            <span style={{ color }}>
              {Number(row[trend.rateKey]) || 0}
              {suffix}
            </span>
          ),
          sortValue: (row) => Number(row[trend.rateKey]) || 0,
          align: 'right',
        },
      ]
    : [];

  return (
    <TrendHistoryModal
      trend={trend}
      subtitle={trend ? `Volumen mensual de ${trend.unitLabel}` : undefined}
      onClose={() => setSelectedTrend(null)}
      chart={modalChartData}
      options={modalChartOptions}
      rows={history}
      columns={columns}
      periodsLabel={`${history.length} períodos evaluados`}
    />
  );
}
