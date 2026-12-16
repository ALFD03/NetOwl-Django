import { Table2 } from 'lucide-react';

import { AppLayout } from '@/shared/layout/AppLayout';
import { useResultPeriod } from '@/shared/hooks/useResultPeriod';
import {
  ActionBar,
  DataTable,
  NeonContainer,
  ResultPeriodModal,
  ToggleGroup,
  type Column,
} from '@/shared/ui';
import { formatPeriodLabel } from '@/shared/utils';

import { useProjectActivity } from '../hooks/useProjectActivity';
import { activityOptions } from '../options';
import type { ProjectKind, ProjectResultsProps, ProjectResultSummary } from '../types';
import { durationLabel } from './ProjectAnalyticsCharts';
import { ProjectMonthDetail } from './ProjectMonthDetail';
import { resultColumns } from './ProjectResults';

type ResultRow = ProjectResultSummary & { period: string };

export function ProjectResultsView(props: ProjectResultsProps) {
  const { period, activities, history } = props;
  const detail = useResultPeriod('/api/project/results/', period, props);
  const { activity, setActivity, doneLabel } = useProjectActivity(activities);
  const rows = history.flatMap((month) => {
    const result = month.activities[activity];
    return result ? [{ ...result, period: month.period }] : [];
  });
  const columns: Column<ResultRow>[] = [
    {
      header: 'Período',
      accessor: (row) => formatPeriodLabel(row.period),
      sortKey: 'period',
      className: 'min-w-32',
      sticky: true,
    },
    ...resultColumns<ResultRow>(doneLabel),
    {
      header: 'Mediana de finalización',
      accessor: (row) => durationLabel(row.durations.completion_hours, 'median'),
      sortValue: (row) =>
        row.durations.completion_hours.sample ? row.durations.completion_hours.median : -1,
      align: 'right',
    },
  ];

  return (
    <AppLayout
      toolbar={
        <ActionBar>
          <ToggleGroup
            options={activityOptions}
            activeKey={activity}
            onChange={(key) => setActivity(key as ProjectKind)}
          />
        </ActionBar>
      }
    >
      <NeonContainer
        theme="slate"
        title="Historial de cierres de Proyectos"
        subtitle="Selecciona un período para consultar sus resultados y desgloses."
        icon={<Table2 className="h-5 w-5" />}
        noPadding
      >
        <div className="h-[550px]">
          <DataTable
            key={activity}
            columns={columns}
            data={rows}
            rowKey={(row) => row.period}
            searchable
            searchPlaceholder="Buscar por período (AAAA-MM)…"
            emptyMessage="No hay cierres visibles para esta actividad."
            onRowClick={(row) => detail.select(row.period)}
          />
        </div>
      </NeonContainer>

      <ResultPeriodModal
        period={detail.period}
        subtitle="Composición de cierres, tiempos y desglose dimensional"
        onClose={() => detail.select(null)}
        loading={detail.loading}
        error={detail.error}
        retry={detail.retry}
      >
        {detail.period && detail.data?.period === detail.period ? (
          <ProjectMonthDetail
            key={`${detail.period}/${activity}`}
            period={detail.period}
            report={detail.data.activities[activity]}
            doneLabel={doneLabel}
          />
        ) : null}
      </ResultPeriodModal>
    </AppLayout>
  );
}
