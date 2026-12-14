import { useMemo, useState } from 'react';
import { BarChart3, Clock, ListChecks, PieChart } from 'lucide-react';

import {
  BarChart,
  DoughnutChart,
  getDoughnutOptions,
  handleHover,
  horizontalBarOptions,
  type DoughnutHoverValue,
} from '@/shared/charts';
import { CHART_CHROME, METRIC_COLOR } from '@/shared/constants/theme';
import { EmptyState, EquidistantTimeline, NeonContainer, ProgressBar } from '@/shared/ui';
import { formatInteger, formatPeriodLabel } from '@/shared/utils';
import { getSimpleDistribution, toDoughnutChartData } from '@/shared/utils/distribution';

import { ACTIVITIES, outcomeColors } from '../options';
import type { DurationStats, ProjectDashboardProps, ProjectKind, ProjectZone } from '../types';
import { percent } from './ProjectAnalyticsCharts';

const count = formatInteger;

export function MonthlyEvolution({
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
    <NeonContainer
      title="Evolución mensual"
      subtitle="Volumen por resultado en cada corte."
      theme="blue"
      icon={<BarChart3 className="h-5 w-5" />}
    >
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
    </NeonContainer>
  );
}

export function ActivityCompletion({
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
    <NeonContainer
      title="Finalización por actividad"
      theme="green"
      icon={<ListChecks className="h-5 w-5" />}
      subtitle={`Tasa acumulada en ${periodCount === 1 ? '1 periodo' : `los ${count(periodCount)} periodos`}.`}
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
    </NeonContainer>
  );
}

export function CompletionTimeline({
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
      <NeonContainer title={title} theme="blue" icon={<Clock className="h-5 w-5" />}>
        <EmptyState
          size="sm"
          title={
            stats
              ? 'Sin duraciones de cierre para este rango'
              : 'Faltan muestras históricas para el rango'
          }
        />
      </NeonContainer>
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

export function ZoneDistribution({
  zones,
  doneLabel,
}: {
  zones: ProjectZone[];
  doneLabel: string;
}) {
  const [hovered, setHovered] = useState<DoughnutHoverValue | null>(null);
  const { total, data } = useMemo(() => {
    const rows = zones
      .filter((zone) => zone.done > 0)
      .map((zone) => ({ ...zone, value: zone.label ?? 'Sin zona' }));
    const total = rows.reduce((sum, zone) => sum + zone.done, 0);
    const rates = new Map(rows.map((zone) => [zone.value, zone.done_rate]));
    const distribution = getSimpleDistribution(rows, 'done', total).map((item) => ({
      ...item,
      value: rates.get(item.label) ?? 0,
    }));
    return { total, data: toDoughnutChartData(distribution) };
  }, [zones]);
  const installations = doneLabel === 'Instaladas';
  const title = installations ? 'Instalaciones por zona' : 'Asistencias finalizadas por zona';
  const options = getDoughnutOptions(
    { title: hovered?.name ?? doneLabel, value: hovered?.val ?? count(total) },
    handleHover(setHovered, data, ' %'),
    { valueSuffix: ' %' },
  );

  return (
    <NeonContainer
      theme="green"
      title={title}
      subtitle="Participación de cada zona en las tareas finalizadas. Pasa el cursor por un segmento para ver su tasa."
      icon={<PieChart className="h-5 w-5" />}
    >
      {total ? (
        <DoughnutChart data={data} options={options} />
      ) : (
        <EmptyState title="Sin tareas finalizadas en este rango" className="h-[320px]" />
      )}
    </NeonContainer>
  );
}
