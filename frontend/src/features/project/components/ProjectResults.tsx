import { MetricCard, type Column } from '@/shared/ui';
import { formatInteger } from '@/shared/utils';

import type { Outcomes, ProjectGroup } from '../types';
import { percent } from './ProjectAnalyticsCharts';

export const groupLabel = (row: ProjectGroup) => row.label ?? 'Sin clasificar';

export function resultMetrics(doneLabel: string) {
  return [
    { key: 'done', rate: 'done_rate', label: doneLabel, color: 'green' },
    { key: 'cancelled', rate: 'cancelled_rate', label: 'Canceladas', color: 'red' },
    { key: 'pending', rate: 'pending_rate', label: 'Pendientes', color: 'yellow' },
  ] as const;
}

export function resultColumns<T extends Outcomes>(doneLabel: string): Column<T>[] {
  return [
    {
      header: 'Total',
      accessor: (row) => formatInteger(row.total),
      sortKey: 'total',
      align: 'right',
    },
    ...resultMetrics(doneLabel).flatMap(({ key, rate, label }): Column<T>[] => [
      {
        header: label,
        accessor: (row) => formatInteger(row[key]),
        sortKey: key,
        align: 'right',
      },
      {
        header: `% ${label.toLowerCase()}`,
        accessor: (row) => percent(row[rate]),
        sortKey: rate,
        align: 'right',
      },
    ]),
  ];
}

export function ResultCards({ summary, doneLabel }: { summary: Outcomes; doneLabel: string }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Tareas del corte" value={formatInteger(summary.total)} color="slate" />
      {resultMetrics(doneLabel).map(({ key, rate, label, color }) => (
        <MetricCard
          key={key}
          label={label}
          value={formatInteger(summary[key])}
          subValue={`${percent(summary[rate])} del corte`}
          color={color}
        />
      ))}
    </div>
  );
}
