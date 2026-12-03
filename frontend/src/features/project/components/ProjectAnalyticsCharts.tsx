import { useMemo, useState, type ReactNode } from 'react';
import { PieChart } from 'lucide-react';

import { DoughnutChart, getDoughnutOptions } from '@/shared/charts';
import {
  EmptyState,
  EquidistantTimeline,
  NeonContainer,
  TimelineRow,
  type NeonTheme,
} from '@/shared/ui';
import { formatInteger, formatOneDecimal, formatTwoDecimals } from '@/shared/utils';
import { toDoughnutChartData } from '@/shared/utils/distribution';

import type { DurationStats } from '../types';

export const durationMetrics = [
  ['median', 'Mediana'],
  ['p75', 'P75'],
  ['sample', 'Muestra'],
  ['mean', 'Promedio'],
  ['p25', 'P25'],
  ['min', 'Mínimo'],
  ['max', 'Máximo'],
  ['std', 'Desv. estándar'],
  ['above_mean_rate', 'Sobre el promedio'],
] as const;

export const percent = (value: number) => `${formatOneDecimal(value)} %`;
export const hours = (value: number) => `${formatTwoDecimals(value)} h`;

export function durationLabel(stats: DurationStats | null, metric: keyof DurationStats) {
  if (metric === 'sample') return stats ? formatInteger(stats.sample) : '—';
  if (!stats?.sample) return '—';
  return metric === 'above_mean_rate' ? percent(stats[metric]) : hours(stats[metric]);
}

export function ProjectDurationTimeline({
  title,
  detail,
  stats,
  icon,
  theme,
}: {
  title: string;
  detail?: string;
  stats: DurationStats | null;
  icon: ReactNode;
  theme: NeonTheme;
}) {
  if (!stats?.sample) {
    return (
      <TimelineRow title={title} subtitle={detail} icon={icon}>
        <p className="pt-3 text-xs text-slate-400">Sin duraciones medidas</p>
      </TimelineRow>
    );
  }
  const round = (value: number) => Number(value.toFixed(2));
  return (
    <EquidistantTimeline
      compact
      title={title}
      subtitle={`${detail ? `${detail} · ` : ''}${formatInteger(stats.sample)} tareas medidas`}
      icon={icon}
      theme={theme}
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

export interface ProjectSlice {
  label: string;
  amount: number;
  hoverValue?: string;
}

export function ProjectShareChart({
  title,
  subtitle,
  theme,
  slices,
  unit = 'tasks',
  large = false,
}: {
  title: string;
  subtitle: string;
  theme: NeonTheme;
  slices: ProjectSlice[];
  unit?: 'tasks' | 'hours';
  large?: boolean;
}) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const { data, visible, total } = useMemo(() => {
    const visible = slices.filter(({ amount }) => amount > 0).sort((a, b) => b.amount - a.amount);
    const total = visible.reduce((sum, row) => sum + row.amount, 0);
    const data = toDoughnutChartData(
      visible.map(({ label, amount }) => ({
        label,
        value: amount,
        weight: (100 * amount) / total,
        plotted: amount,
      })),
    );
    // Conserva los valores originales incluso si una cuota es muy pequeña.
    data.datasets[0].data = visible.map(({ amount }) => amount);
    return { data, visible, total };
  }, [slices]);
  const hovered = hoverIndex === null ? undefined : visible[hoverIndex];
  const formatAmount = unit === 'hours' ? hours : formatInteger;
  const options = getDoughnutOptions(
    {
      title: hovered?.label ?? 'Total',
      value: hovered ? (hovered.hoverValue ?? formatAmount(hovered.amount)) : formatAmount(total),
    },
    (_event, elements) => setHoverIndex(elements[0]?.index ?? null),
  );
  const plugins = {
    ...options.plugins,
    legend: {
      ...options.plugins?.legend,
      position: 'bottom' as const,
      display: visible.length <= 8,
    },
    datalabels: {
      ...options.plugins?.datalabels,
      display: (context: { dataIndex: number }) =>
        visible[context.dataIndex].amount / total >= 0.05,
      formatter: (amount: number) => percent((100 * amount) / total),
    },
    tooltip: {
      enabled: true,
      callbacks: {
        label: ({ dataIndex }: { dataIndex: number }) => {
          const slice = visible[dataIndex];
          return `${formatAmount(slice.amount)} · ${percent((100 * slice.amount) / total)} del total`;
        },
        afterLabel: ({ dataIndex }: { dataIndex: number }) => visible[dataIndex].hoverValue,
      },
    },
  };

  return (
    <NeonContainer
      title={title}
      subtitle={subtitle}
      theme={theme}
      icon={<PieChart className="h-5 w-5" />}
      bodyClassName="min-h-0"
      noPadding={large}
    >
      {total > 0 ? (
        <DoughnutChart
          className={large ? 'h-52 w-full xl:h-full' : 'h-full w-full'}
          data={data}
          options={{ ...options, plugins }}
        />
      ) : (
        <EmptyState size="sm" title="Sin datos para este resultado" />
      )}
    </NeonContainer>
  );
}
