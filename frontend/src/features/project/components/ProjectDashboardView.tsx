import { useState } from 'react';
import { Clock } from 'lucide-react';

import { BarChart, DoughnutChart, getDoughnutOptions, horizontalBarOptions } from '@/shared/charts';
import { CHART_CHROME, CHART_PALETTE, METRIC_COLOR, SURFACE } from '@/shared/constants/theme';
import { useVisit } from '@/shared/page/PageData';
import {
  DataTable,
  EmptyState,
  EquidistantTimeline,
  Panel,
  ProgressBar,
  SelectMenu,
  StatTile,
  ToggleGroup,
  type Column,
} from '@/shared/ui';
import { CompositionBreakdown } from '@/shared/ui/metrics/CompositionBreakdown';
import type { MetricColor } from '@/shared/ui/theme/types';
import {
  formatInteger,
  formatOneDecimal,
  formatPeriodLabel,
  formatTwoDecimals,
} from '@/shared/utils';

import { ACTIVITIES } from '../options';
import type {
  DurationStats,
  Outcomes,
  ProjectDashboardProps,
  ProjectHistory,
  ProjectKind,
  ProjectZone,
  StageDuration,
} from '../types';

const count = formatInteger;
const taskCount = (value: number) => `${count(value)} ${value === 1 ? 'tarea' : 'tareas'}`;
const percent = (value: number) => `${formatOneDecimal(value)} %`;
const hours = (value: number) => `${formatTwoDecimals(value)} h`;
const activityOptions = ACTIVITIES.map(({ value, label }) => ({ key: value, label }));
const outcomeColors = { done: 'green', cancelled: 'red', pending: 'yellow' } as const;
const allPeriods = 'all';

function overviewItems(summary: Outcomes, doneLabel: string) {
  return [
    {
      label: 'Tareas en los cortes',
      value: count(summary.total),
      caption: 'Suma de los cortes mensuales',
    },
    {
      label: doneLabel,
      value: percent(summary.done_rate),
      caption: taskCount(summary.done),
    },
    {
      label: 'Canceladas',
      value: percent(summary.cancelled_rate),
      caption: taskCount(summary.cancelled),
    },
    {
      label: 'Pendientes',
      value: percent(summary.pending_rate),
      caption: taskCount(summary.pending),
    },
  ];
}

function MonthlyEvolution({
  months,
  activity,
  doneLabel,
}: {
  months: ProjectDashboardProps['months'];
  activity: ProjectKind;
  doneLabel: string;
}) {
  const series = [
    { key: 'done', label: doneLabel },
    { key: 'cancelled', label: 'Canceladas' },
    { key: 'pending', label: 'Pendientes' },
  ] as const;
  return (
    <Panel title="Evolución mensual" description="Volumen por resultado en cada corte.">
      <BarChart
        className="h-64 w-full sm:h-72"
        data={{
          labels: months.map(({ period }) => formatPeriodLabel(period)),
          datasets: series.map(({ key, label }) => ({
            label,
            backgroundColor: METRIC_COLOR[outcomeColors[key]],
            data: months.map(({ activities }) => activities[activity]?.[key] ?? 0),
            maxBarThickness: 52,
          })),
        }}
        options={{
          ...horizontalBarOptions,
          layout: { padding: { top: 8 } },
          scales: {
            x: {
              ...horizontalBarOptions.scales?.x,
              stacked: true,
              ticks: { ...horizontalBarOptions.scales?.x?.ticks, autoSkip: true },
            },
            y: {
              type: 'linear',
              stacked: true,
              beginAtZero: true,
              grid: { color: CHART_CHROME.grid },
              ticks: { color: CHART_CHROME.textAxis, font: { size: 10 }, precision: 0 },
            },
          },
          plugins: {
            ...horizontalBarOptions.plugins,
            legend: { ...horizontalBarOptions.plugins?.legend, align: 'start' },
            datalabels: {
              ...horizontalBarOptions.plugins?.datalabels,
              display: (context) => (context.datasetIndex === series.length - 1 ? 'auto' : false),
              color: 'white',
              formatter: (_value, context) =>
                count(months[context.dataIndex]?.activities[activity]?.total),
            },
          },
        }}
      />
    </Panel>
  );
}

function ActivityCompletion({
  activities,
  periodCount,
}: {
  activities: ProjectDashboardProps['activities'];
  periodCount: number;
}) {
  const rows = ACTIVITIES.flatMap(({ value, label }) => {
    const data = activities[value];
    return data ? [{ value, label, ...data }] : [];
  });
  return (
    <Panel
      title="Finalización por actividad"
      description={`Tasa acumulada en ${periodCount === 1 ? '1 periodo' : `los ${count(periodCount)} periodos`}.`}
    >
      <div className="space-y-5">
        {rows.map(({ value, label, summary }) => (
          <div key={value} className="space-y-2">
            <ProgressBar
              label={label}
              percent={summary.done_rate}
              valueLabel={summary.total ? percent(summary.done_rate) : '—'}
              color={value === 'installations' ? 'green' : 'blue'}
            />
            <p className="text-xs text-slate-400">
              {count(summary.done)} de {count(summary.total)} tareas en los cortes
            </p>
          </div>
        ))}
        <div className="border-t border-slate-800 pt-4">
          <p className="text-xs text-slate-400">Pendientes al último corte</p>
          <p className="mt-1 text-sm font-semibold text-white">
            {rows
              .map(
                ({ value, latest }) =>
                  `${count(latest.pending)} ${value === 'installations' ? 'instalaciones' : 'asistencias'}`,
              )
              .join(' · ')}
          </p>
        </div>
      </div>
    </Panel>
  );
}

function ClosureComposition({
  history,
  doneLabel,
}: {
  history: ProjectHistory;
  doneLabel: string;
}) {
  const closed = history.summary.done + history.summary.cancelled;
  const items = history.composition.map(({ outcome, new: current, count: amount, rate }) => {
    const result = outcome === 'done' ? doneLabel : 'Canceladas';
    const tone: MetricColor =
      outcome === 'done' ? (current ? 'green' : 'purple') : current ? 'red' : 'yellow';
    return {
      label: `${result} ${current ? 'del mes' : 'de arrastre'}`,
      rate,
      valueLabel: percent(rate),
      caption: taskCount(amount),
      tone,
    };
  });
  return (
    <Panel
      title="Composición de cierres"
      description={`Origen de las ${count(closed)} tareas cerradas en los cortes seleccionados.`}
    >
      <CompositionBreakdown items={items} />
    </Panel>
  );
}

function CompletionTimeline({
  stats,
  installations,
}: {
  stats: DurationStats | null;
  installations: boolean;
}) {
  const title = installations
    ? 'Distribución del tiempo de instalación'
    : 'Distribución del tiempo de finalización';
  if (!stats?.sample) {
    return (
      <Panel title={title}>
        <EmptyState
          size="sm"
          title={
            stats
              ? 'Sin duraciones de cierre para este rango'
              : 'Faltan muestras históricas para el rango'
          }
        />
      </Panel>
    );
  }
  const round = (value: number) => Number(value.toFixed(2));
  return (
    <EquidistantTimeline
      title={title}
      subtitle={`Creación → Hecho · ${count(stats.sample)} tareas medidas`}
      icon={<Clock className="h-5 w-5" />}
      theme="blue"
      min={round(stats.min)}
      p25={round(stats.p25)}
      median={round(stats.median)}
      average={round(stats.mean)}
      p75={round(stats.p75)}
      max={round(stats.max)}
      std={round(stats.std)}
      pctAboveAvg={round(stats.above_mean_rate)}
    />
  );
}

const zoneColors = [
  METRIC_COLOR.green,
  METRIC_COLOR.blue,
  METRIC_COLOR.purple,
  METRIC_COLOR.yellow,
  ...CHART_PALETTE,
];

function ZoneDistribution({ zones, doneLabel }: { zones: ProjectZone[]; doneLabel: string }) {
  const data = zones.map((zone, index) => ({
    ...zone,
    name: zone.label ?? 'Sin zona',
    color: zoneColors[index % zoneColors.length],
  }));
  const total = data.reduce((result, zone) => result + zone.done, 0);
  const title =
    doneLabel === 'Instaladas' ? 'Instalaciones por zona' : 'Asistencias finalizadas por zona';
  const base = getDoughnutOptions({ title: doneLabel, value: count(total) });
  const options = {
    ...base,
    cutout: '73%',
    plugins: {
      ...base.plugins,
      legend: { display: false },
      datalabels: { display: false },
      tooltip: {
        enabled: true,
        callbacks: {
          label: ({ dataIndex }: { dataIndex: number }) =>
            `${count(data[dataIndex].done)} tareas · ${percent(data[dataIndex].done_rate)} de la zona`,
        },
      },
    },
  };
  return (
    <Panel
      title={title}
      description="Cada segmento representa las tareas finalizadas de una zona. La tasa usa todas las tareas de esa zona."
    >
      <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {total ? (
          <DoughnutChart
            className="mx-auto h-52 w-full max-w-sm sm:h-56"
            options={options}
            data={{
              labels: data.map((zone) => zone.name),
              datasets: [
                {
                  data: data.map((zone) => zone.done),
                  backgroundColor: data.map((zone) => zone.color),
                  borderColor: SURFACE.secondary,
                  borderWidth: 3,
                },
              ],
            }}
          />
        ) : (
          <EmptyState size="sm" title="Sin tareas finalizadas en este rango" />
        )}
        <DataTable
          data={data}
          columns={[
            {
              header: 'Zona',
              sortKey: 'name',
              accessor: (row) => (
                <span className="inline-flex items-center gap-3">
                  <span
                    className="h-2 w-2 shrink-0 rounded-sm"
                    style={{ backgroundColor: row.color }}
                    aria-hidden
                  />
                  {row.name}
                </span>
              ),
            },
            {
              header: doneLabel,
              sortKey: 'done',
              accessor: (row) => count(row.done),
              align: 'right',
            },
            {
              header: 'Tasa',
              sortKey: 'done_rate',
              accessor: (row) => percent(row.done_rate),
              align: 'right',
            },
          ]}
        />
      </div>
    </Panel>
  );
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
  const [activity, selectActivity] = useState<ProjectKind>(() =>
    !activities.installations?.summary.total && activities.assistance?.summary.total
      ? 'assistance'
      : 'installations',
  );
  const visit = useVisit();
  const history = activities[activity];
  const installations = activity === 'installations';
  const doneLabel = installations ? 'Instaladas' : 'Finalizadas';
  const first = formatPeriodLabel(months[0]?.period ?? '');
  const last = formatPeriodLabel(months.at(-1)?.period ?? '');
  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Resumen histórico</h1>
        {first && (
          <p className="mt-2 text-sm text-slate-400">
            {first === last ? first : `${first} a ${last}`} · {count(months.length)}{' '}
            {months.length === 1 ? 'periodo calculado' : 'periodos calculados'}
          </p>
        )}
      </div>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <ToggleGroup
          options={activityOptions}
          activeKey={activity}
          onChange={(value) => selectActivity(value as ProjectKind)}
        />
        {periods.length > 1 && (
          <SelectMenu
            aria-label="Periodo del Dashboard"
            value={period ?? allPeriods}
            options={[
              { value: allPeriods, label: 'Todos los periodos' },
              ...periods.map((value) => ({ value, label: formatPeriodLabel(value) })),
            ]}
            onChange={(value) => visit({ period: value === allPeriods ? undefined : value })}
          />
        )}
      </div>
      {history?.summary.total ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {overviewItems(history.summary, doneLabel).map((item) => (
              <StatTile key={item.label} {...item} variant="boxed" size="lg" mono />
            ))}
          </div>
          <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
            <MonthlyEvolution months={months} activity={activity} doneLabel={doneLabel} />
            <ActivityCompletion activities={activities} periodCount={months.length} />
          </div>
          <ClosureComposition history={history} doneLabel={doneLabel} />
          <CompletionTimeline stats={history.completion} installations={installations} />
          <ZoneDistribution zones={history.zones} doneLabel={doneLabel} />
          <Panel
            title="Tiempos por etapa"
            description="Horas registradas por Odoo. La muestra indica cuántas observaciones tienen duración."
          >
            {history.incomplete_durations && (
              <p className="mb-4 text-xs text-slate-400">
                Para completar las estadísticas históricas, vuelve a calcular los cortes anteriores
                desde Importaciones.
              </p>
            )}
            <DataTable data={history.stages} columns={stageColumns} />
          </Panel>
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
