/**
 * El rendimiento del año en una fila: base al inicio, instalaciones,
 * crecimiento, churn promedio, churn del año (cohorte) y base final.
 *
 * Sin semáforo: los umbrales de Catálogos son mensuales y no valen para un año.
 */

import { AlertTriangle, CalendarRange, TrendingUp, UserMinus, UserPlus, Users } from 'lucide-react';

import { MetricCard, SectionHeading } from '@/shared/ui';
import { formatInteger, formatPeriodLabel } from '@/shared/utils';
import type { YearSummary } from '../../types';

interface YearPerformanceProps {
  year: string;
  summary: YearSummary;
}

export function YearPerformance({ year, summary: s }: YearPerformanceProps) {
  const range = s.months === 1
    ? formatPeriodLabel(s.since)
    : `${formatPeriodLabel(s.since)} – ${formatPeriodLabel(s.until)}`;
  const delta = s.active_end - s.active_start;

  return (
    <section className="mb-8">
      <SectionHeading
        title={`Rendimiento del año ${year}`}
        subtitle={`${range} · ${s.months} ${s.months === 1 ? 'mes calculado' : 'meses calculados'}`}
        icon={<CalendarRange className="h-5 w-5" />}
        className="mb-4"
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        <MetricCard label="Base Inicio" value={formatInteger(s.active_start)} color="slate" subValue={`Activos al empezar ${formatPeriodLabel(s.since)}`} icon={<Users className="h-4 w-4 text-slate-300" />} />
        <MetricCard label="Instalaciones del Año" value={formatInteger(s.new_in_month)} color="green" subValue="Nuevos sumados de los meses" icon={<UserPlus className="h-4 w-4 text-emerald-400" />} />
        <MetricCard label="Crecimiento del Año" value={`${s.growth.toFixed(2)}%`} color={s.growth >= 0 ? 'green' : 'red'} subValue={`${delta >= 0 ? '+' : ''}${formatInteger(delta)} activos`} icon={<TrendingUp className="h-4 w-4 text-sky-400" />} />
        <MetricCard label="Churn Promedio del Año" value={`${s.avg_gross_churn_pct.toFixed(2)}%`} color="red" subValue="Media del churn bruto mensual" icon={<AlertTriangle className="h-4 w-4 text-rose-400" />} />
        <MetricCard label="Churn del Año" value={`${s.cohort_churn_pct.toFixed(2)}%`} color="red" subValue={`${formatInteger(s.cohort_lost)} de ${formatInteger(s.cohort)} activos al cierre de ${formatPeriodLabel(s.since)} ya no están`} icon={<UserMinus className="h-4 w-4 text-rose-400" />} />
        <MetricCard label="Base Final" value={formatInteger(s.active_end)} color="blue" subValue={`Activos al cerrar ${formatPeriodLabel(s.until)}`} icon={<Users className="h-4 w-4 text-sky-400" />} />
      </div>
    </section>
  );
}
