import type { ComponentProps } from 'react';
import type { ChartData, ChartOptions } from 'chart.js';
import { BarChart2 } from 'lucide-react';

import { DataTable, Modal, Panel, type Column } from '@/shared/ui';
import { LineChart } from './LineChart';

interface Props<T> {
  trend: { title: string; color: ComponentProps<typeof Modal>['theme'] } | null;
  subtitle?: string;
  onClose: () => void;
  chart: ChartData<'line'> | null;
  options: ChartOptions<'line'>;
  rows: T[];
  columns: Column<T>[];
  periodsLabel: string;
}

export function TrendHistoryModal<T>({
  trend,
  subtitle,
  onClose,
  chart,
  options,
  rows,
  columns,
  periodsLabel,
}: Props<T>) {
  return (
    <Modal
      isOpen={Boolean(trend)}
      onClose={onClose}
      title={`Evolución histórica: ${trend?.title ?? ''}`}
      subtitle={subtitle}
      theme={trend?.color ?? 'blue'}
      icon={<BarChart2 className="h-5 w-5 text-brand" />}
    >
      {trend && chart && (
        <div className="space-y-6">
          <Panel>
            <LineChart data={chart} options={options} />
          </Panel>
          <Panel title="Desglose numérico por período" description={periodsLabel}>
            <DataTable key={trend.title} columns={columns} data={rows} scrollClassName="max-h-60" />
          </Panel>
        </div>
      )}
    </Modal>
  );
}
