import { TrendHistoryModal } from '@/shared/charts/TrendHistoryModal';
import { METRIC_CHART, type Column } from '@/shared/ui';
import { formatInteger, formatPeriodLabel } from '@/shared/utils';

import type { useSupportDashboard } from '../hooks/useSupportDashboard';

type History = Pick<
  ReturnType<typeof useSupportDashboard>,
  'history' | 'selectedTrend' | 'setSelectedTrend' | 'modalChartData' | 'modalChartOptions'
>;

export function SupportHistoryModal({ data }: { data: History }) {
  const {
    history,
    selectedTrend: trend,
    setSelectedTrend,
    modalChartData,
    modalChartOptions,
  } = data;
  const suffix = trend?.unit === 'horas' ? ' h' : '%';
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
          header: 'Creados',
          accessor: (row) => formatInteger(row.tickets_created),
          sortKey: 'tickets_created',
          align: 'right',
        },
        {
          header: 'Cerrados',
          accessor: (row) => formatInteger(row.tickets_closed),
          sortKey: 'tickets_closed',
          align: 'right',
        },
        {
          header: trend.unitLabel,
          accessor: (row) => formatInteger(Number(row[trend.countKey]) || 0),
          sortValue: (row) => Number(row[trend.countKey]) || 0,
          align: 'right',
        },
        {
          header: suffix === '%' ? 'Tasa del período (%)' : 'Horas del período',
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
      subtitle={trend?.unitLabel}
      onClose={() => setSelectedTrend(null)}
      chart={modalChartData}
      options={modalChartOptions}
      rows={history}
      columns={columns}
      periodsLabel={`${history.length} períodos evaluados`}
    />
  );
}
