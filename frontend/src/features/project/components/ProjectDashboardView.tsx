import { Layers } from 'lucide-react';

import { useVisit } from '@/shared/page/PageData';
import {
  ActionBar,
  DataTable,
  EmptyState,
  FilterField,
  FILTER_TRIGGER_CLASS,
  MetricCard,
  NeonContainer,
  SelectMenu,
  ToggleGroup,
  type Column,
} from '@/shared/ui';
import { formatInteger, formatPeriodLabel, formatTwoDecimals } from '@/shared/utils';

import { useProjectActivity } from '../hooks/useProjectActivity';
import { activityOptions, outcomeColors } from '../options';
import type { Outcomes, ProjectDashboardProps, ProjectKind, StageDuration } from '../types';
import { hours, percent } from './ProjectAnalyticsCharts';
import { ProjectClosureComposition } from './ProjectClosureComposition';
import {
  ActivityCompletion,
  CompletionTimeline,
  MonthlyEvolution,
  ZoneDistribution,
} from './ProjectHistoryCharts';

const count = formatInteger;

const taskCount = (value: number) => `${count(value)} ${value === 1 ? 'tarea' : 'tareas'}`;
const allPeriods = 'all';

function overviewItems(summary: Outcomes, doneLabel: string) {
  return [
    {
      label: 'Tareas en los cortes',
      value: count(summary.total),
      caption: 'Suma de los cortes mensuales',
      color: 'slate',
    },
    {
      label: doneLabel,
      value: percent(summary.done_rate),
      caption: taskCount(summary.done),
      color: outcomeColors.done,
    },
    {
      label: 'Canceladas',
      value: percent(summary.cancelled_rate),
      caption: taskCount(summary.cancelled),
      color: outcomeColors.cancelled,
    },
    {
      label: 'Pendientes',
      value: percent(summary.pending_rate),
      caption: taskCount(summary.pending),
      color: outcomeColors.pending,
    },
  ] as const;
}

const stageMetrics = [
  ['mean', 'Promedio'],
  ['median', 'Mediana'],
  ['p25', 'P25'],
  ['p75', 'P75'],
] as const;
const stageColumns: Column<StageDuration>[] = [
  { header: 'Etapa', accessor: 'label', sticky: true },
  ...stageMetrics.map(([metric, header]): Column<StageDuration> => ({
    header,
    sortValue: (row) => row.stats?.[metric] ?? -1,
    accessor: (row) => (row.stats?.sample ? hours(row.stats[metric]) : '—'),
    align: 'right',
  })),
  {
    header: 'Mín. / Máx.',
    accessor: (row) =>
      row.stats?.sample ? `${formatTwoDecimals(row.stats.min)} / ${hours(row.stats.max)}` : '—',
    align: 'right',
  },
  {
    header: 'Desv. estándar',
    sortValue: (row) => row.stats?.std ?? -1,
    accessor: (row) => (row.stats?.sample ? hours(row.stats.std) : '—'),
    align: 'right',
  },
  {
    header: 'Muestra',
    sortValue: (row) => row.stats?.sample ?? -1,
    accessor: (row) => (row.stats ? count(row.stats.sample) : '—'),
    align: 'right',
  },
];

export function ProjectDashboardView({
  period,
  periods,
  months,
  activities,
}: ProjectDashboardProps) {
  const { activity, setActivity, doneLabel } = useProjectActivity(activities);
  const visit = useVisit();
  const history = activities[activity];
  const installations = activity === 'installations';
  const first = formatPeriodLabel(months[0]?.period ?? '');
  const last = formatPeriodLabel(months.at(-1)?.period ?? '');
  return (
    <div className="min-w-0 space-y-6">
      <ActionBar className="mb-0">
        <ToggleGroup
          options={activityOptions}
          activeKey={activity}
          onChange={(value) => setActivity(value as ProjectKind)}
        />
        {periods.length > 1 && (
          <FilterField label="Periodo">
            <SelectMenu
              aria-label="Periodo"
              className={FILTER_TRIGGER_CLASS}
              value={period ?? allPeriods}
              options={[
                { value: allPeriods, label: 'Todos los periodos' },
                ...periods.map((value) => ({ value, label: formatPeriodLabel(value) })),
              ]}
              onChange={(value) => visit({ period: value === allPeriods ? undefined : value })}
            />
          </FilterField>
        )}
        {first && (
          <span className="text-xs font-bold text-slate-400">
            {first === last ? first : `${first} a ${last}`} · {count(months.length)}{' '}
            {months.length === 1 ? 'periodo calculado' : 'periodos calculados'}
          </span>
        )}
      </ActionBar>
      {history?.summary.total ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {overviewItems(history.summary, doneLabel).map((item) => (
              <MetricCard key={item.label} {...item} />
            ))}
          </div>
          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
            <MonthlyEvolution months={months} activity={activity} doneLabel={doneLabel} />
            <ActivityCompletion activities={activities} periodCount={months.length} />
          </div>
          <ProjectClosureComposition
            composition={history.composition}
            doneLabel={doneLabel}
            subtitle={`Origen de las ${count(history.summary.done + history.summary.cancelled)} tareas cerradas en los cortes seleccionados.`}
          />
          <CompletionTimeline stats={history.completion} installations={installations} />
          <ZoneDistribution
            key={`${activity}/${period ?? allPeriods}`}
            zones={history.zones}
            doneLabel={doneLabel}
          />
          <NeonContainer
            title="Tiempos por etapa"
            theme="slate"
            icon={<Layers className="h-5 w-5" />}
            noPadding
            subtitle="Horas registradas por Odoo. La muestra indica cuántas observaciones tienen duración."
          >
            {history.incomplete_durations && (
              <p className="px-4 py-3 text-xs text-slate-400 sm:px-6">
                Para completar las estadísticas históricas, vuelve a calcular los cortes anteriores
                desde Importaciones.
              </p>
            )}
            <DataTable data={history.stages} columns={stageColumns} />
          </NeonContainer>
        </>
      ) : (
        <EmptyState
          bordered
          title={
            periods.length ? 'Sin tareas para esta actividad' : 'Aún no hay periodos calculados'
          }
          description="Los resultados aparecen al cargar y calcular los periodos desde Importaciones › Proyectos."
        />
      )}
    </div>
  );
}
