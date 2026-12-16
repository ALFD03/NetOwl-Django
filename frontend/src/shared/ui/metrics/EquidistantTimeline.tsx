import { METRIC_COLOR } from '@/shared/constants/theme';
import React from 'react';
import { cn } from '@/shared/lib/cn';
import { NeonContainer } from '../surfaces/NeonContainer';
import { MiniExceedRing } from './MiniExceedRing';
import type { NeonTheme } from '../theme/types';

interface TimelineHeaderProps {
  title: string;
  /** Texto que precede a la desviación estándar. */
  subtitle?: string;
  icon?: React.ReactNode;
}

interface Props extends TimelineHeaderProps {
  theme?: NeonTheme;
  compact?: boolean;
  /** Si la fuente solo guarda cuartiles, se omite el extremo. */
  min?: number;
  p25: number;
  median: number;
  average: number;
  p75: number;
  /** Si la fuente solo guarda cuartiles, se omite el extremo. */
  max?: number;
  std: number;
  pctAboveAvg: number;
}

/**
 * Accent for the mean node, per theme. An explicit map rather than a green/red
 * binary so a neutral theme does not borrow the colour that reads as "loss".
 */
const AVERAGE_ACCENT: Record<NeonTheme, { text: string; dot: string }> = {
  green: { text: 'text-emerald-400', dot: 'bg-emerald-400 ring-4 ring-emerald-400/20' },
  red: { text: 'text-rose-400', dot: 'bg-rose-400 ring-4 ring-rose-400/20' },
  blue: { text: 'text-blue-400', dot: 'bg-blue-400 ring-4 ring-blue-400/20' },
  yellow: { text: 'text-amber-400', dot: 'bg-amber-400 ring-4 ring-amber-400/20' },
  purple: { text: 'text-purple-400', dot: 'bg-purple-400 ring-4 ring-purple-400/20' },
  cyan: { text: 'text-cyan-400', dot: 'bg-cyan-400 ring-4 ring-cyan-400/20' },
  slate: { text: 'text-slate-300', dot: 'bg-slate-300 ring-4 ring-slate-300/20' },
};

export function TimelineRow({
  title,
  subtitle,
  icon,
  percentage,
  children,
}: TimelineHeaderProps & { percentage?: number; children: React.ReactNode }) {
  return (
    <li className="border-slate-400/20 px-4 py-3.5 [&+li]:border-t">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          {icon && (
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-lg bg-slate-400/10 text-slate-400 [&>svg]:size-4"
            >
              {icon}
            </span>
          )}
          <div>
            <h4 className="text-sm font-bold">{title}</h4>
            {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
          </div>
        </div>
        {percentage != null && (
          <MiniExceedRing label="Excede Prom" pct={percentage} color={METRIC_COLOR.blue} />
        )}
      </div>
      {children}
    </li>
  );
}

export function EquidistantTimeline({
  title,
  subtitle,
  icon,
  theme = 'green',
  compact = false,
  min,
  p25,
  median,
  average,
  p75,
  max,
  std,
  pctAboveAvg,
}: Props) {
  const averageAccent = AVERAGE_ACCENT[theme];

  const nodes = [
    ...(min != null
      ? [{ key: 'min', label: 'Min', val: min, textCol: 'text-slate-400', dotBg: 'bg-slate-500' }]
      : []),
    { key: 'p25', label: 'P25', val: p25, textCol: 'text-sky-400', dotBg: 'bg-sky-400' },
    {
      key: 'med',
      label: 'Mediana',
      val: median,
      textCol: 'text-amber-400',
      dotBg: 'bg-amber-400 ring-4 ring-amber-400/20',
    },
    {
      key: 'prom',
      label: 'Promedio',
      val: average,
      textCol: averageAccent.text,
      dotBg: averageAccent.dot,
    },
    {
      key: 'std_plus',
      label: '+1σ',
      val: Number((average + std).toFixed(1)),
      textCol: 'text-purple-400',
      dotBg: 'bg-purple-400',
    },
    { key: 'p75', label: 'P75', val: p75, textCol: 'text-sky-400', dotBg: 'bg-sky-400' },
    ...(max != null
      ? [{ key: 'max', label: 'Max', val: max, textCol: 'text-slate-400', dotBg: 'bg-slate-500' }]
      : []),
  ];

  const description = subtitle ? `${subtitle} · σ ${std} h` : `Desviación estándar (σ): ${std} h`;
  const timeline = (
    <div
      className={cn(
        'relative flex items-center justify-between',
        compact
          ? 'gap-1.5 px-0.5 pb-1.5 pt-3 sm:min-w-[22rem] max-sm:grid max-sm:grid-cols-4 max-sm:gap-y-3'
          : 'h-full',
      )}
    >
      <div
        className={cn(
          'absolute left-3 right-3 z-0 h-1.5 rounded-full bg-slate-800',
          compact && 'max-sm:hidden',
        )}
      />
      {nodes.map((node) => (
        <div key={node.key} className="relative z-10 flex flex-col items-center">
          <span className={`text-[10px] font-black uppercase tracking-tight mb-2 ${node.textCol}`}>
            {node.label}
          </span>
          <div
            className={`w-3.5 h-3.5 rounded-full border-2 border-surface-primary transition-transform hover:scale-125 ${node.dotBg}`}
          />
          <span className="text-xs font-black text-white font-mono mt-2">
            {node.val}
            <span className="text-[9px] text-slate-500 font-normal ml-0.5">h</span>
          </span>
        </div>
      ))}
    </div>
  );

  if (compact) {
    return (
      <TimelineRow title={title} subtitle={description} icon={icon} percentage={pctAboveAvg}>
        <div className="overflow-x-auto">{timeline}</div>
      </TimelineRow>
    );
  }

  return (
    <NeonContainer
      theme={theme}
      title={title}
      subtitle={description}
      icon={icon}
      headerAction={
        <MiniExceedRing label="Excede Prom" pct={pctAboveAvg} color={METRIC_COLOR.blue} />
      }
    >
      <div className="py-4 px-2 h-full">{timeline}</div>
    </NeonContainer>
  );
}
