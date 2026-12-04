import { useState } from 'react';
import { Users, XCircle } from 'lucide-react';

import {
  DataTable,
  FilterField,
  FILTER_TRIGGER_CLASS,
  NeonContainer,
  SelectMenu,
} from '@/shared/ui';
import { formatInteger } from '@/shared/utils';

import type { Outcomes, ProjectGroup, ProjectManager, ProjectMonthlyReport } from '../types';
import { hours, percent, ProjectShareChart } from './ProjectAnalyticsCharts';
import { durationColumns } from './ProjectDurations';
import { groupLabel, resultColumns, resultMetrics } from './ProjectResults';

export function DimensionCharts({
  groups,
  dimensionLabel,
  doneLabel,
}: {
  groups: ProjectGroup[];
  dimensionLabel: string;
  doneLabel: string;
}) {
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2 2xl:grid-cols-4 min-h-[40rem]">
      <ProjectShareChart
        title="Total de tareas"
        subtitle={`Cuota de cada ${dimensionLabel.toLowerCase()} sobre todas las tareas del corte`}
        theme="blue"
        slices={groups.map((row) => ({
          label: groupLabel(row),
          amount: row.total,
          hoverValue: `${percent(row.done_rate)} ${doneLabel.toLowerCase()}`,
        }))}
      />
      {resultMetrics(doneLabel).map(({ key, rate, label, color }) => (
        <ProjectShareChart
          key={key}
          title={label}
          subtitle={`Cuota del total de ${label.toLowerCase()} en el corte`}
          theme={color}
          slices={groups.map((row) => ({
            label: groupLabel(row),
            amount: row[key],
            hoverValue: `${percent(row[rate])} ${label.toLowerCase()}`,
          }))}
        />
      ))}
    </div>
  );
}

const GLOBAL_REASONS = 'all';

export function CancellationBreakdown({
  reasons,
}: {
  reasons: ProjectMonthlyReport['cancellation_reasons'];
}) {
  const [crew, setCrew] = useState(GLOBAL_REASONS);
  const crewOptions = reasons.crews.map((row) => ({
    value: JSON.stringify(row.label),
    label: row.label ?? 'Sin cuadrilla',
    reasons: row,
  }));
  const activeCrew = crewOptions.find(({ value }) => value === crew);
  const selected = activeCrew?.reasons ?? reasons.global;
  const rows = selected.unclassified
    ? [...selected.items, { label: 'Sin motivo clasificado', count: selected.unclassified }]
    : selected.items;

  return (
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <ProjectShareChart
        key={crew}
        title="Distribución de motivos"
        subtitle="Cada tarea puede aportar varios motivos"
        theme="red"
        slices={rows.map(({ label, count }) => ({ label, amount: count }))}
      />
      <NeonContainer
        title="Motivos de cancelación"
        icon={<XCircle className="h-5 w-5" />}
        theme="red"
        noPadding
        headerAction={
          reasons.crews.length > 0 && (
            <FilterField label="Cuadrilla">
              <SelectMenu
                aria-label="Cuadrilla"
                className={FILTER_TRIGGER_CLASS}
                value={activeCrew?.value ?? GLOBAL_REASONS}
                options={[{ value: GLOBAL_REASONS, label: 'Todas las cuadrillas' }, ...crewOptions]}
                onChange={setCrew}
              />
            </FilterField>
          )
        }
      >
        <DataTable
          key={crew}
          data={rows}
          searchable
          emptyMessage="Sin motivos de cancelación en este corte."
          columns={[
            { header: 'Motivo', accessor: 'label', sticky: true },
            {
              header: 'Tareas',
              accessor: (row) => formatInteger(row.count),
              sortKey: 'count',
              align: 'right',
            },
          ]}
        />
      </NeonContainer>
    </div>
  );
}

export function ManagerBreakdown({
  managers,
  doneLabel,
  summary,
}: {
  managers: ProjectManager[];
  doneLabel: string;
  summary: Outcomes;
}) {
  const columns = resultColumns<ProjectManager>(doneLabel).filter(
    ({ sortKey }) => sortKey !== 'cancelled' && sortKey !== 'cancelled_rate',
  );
  return (
    <div className="grid min-w-0 gap-4 xl:h-[70rem] xl:grid-cols-2 xl:grid-rows-1">
      <NeonContainer
        title="Tabla completa de gestores GPI"
        subtitle="Volumen y horas de gestión de las tareas con gestor identificado"
        icon={<Users className="h-5 w-5" />}
        theme="purple"
        bodyClassName="min-h-0"
        noPadding
      >
        <DataTable
          data={managers}
          searchable
          scrollClassName="max-h-80 xl:max-h-none"
          emptyMessage="Sin gestores identificados en este corte."
          columns={[
            { header: 'Gestor', accessor: 'label', sticky: true, className: 'min-w-40' },
            ...columns,
            {
              header: 'Horas acumuladas',
              accessor: (row) => (row.hours.sample ? hours(row.hours_total) : '—'),
              sortKey: 'hours_total',
              align: 'right',
            },
            ...durationColumns<ProjectManager>((row) => row.hours),
          ]}
        />
      </NeonContainer>
      <div className="grid min-h-0 min-w-0 auto-rows-[minmax(15rem,auto)] gap-4 sm:grid-cols-2 xl:auto-rows-fr">
        {[
          { key: 'total', rate: 'done_rate', label: 'Total de tareas', color: 'blue' } as const,
          ...resultMetrics(doneLabel).filter(({ key }) => key !== 'cancelled'),
        ].map(({ key, rate, label, color }) => {
          const slices = managers.map((row) => ({
            label: row.label,
            amount: row[key],
            hoverValue: `${percent(row[rate])} ${key === 'pending' ? 'pendientes' : doneLabel.toLowerCase()}`,
          }));
          const unassigned = summary[key] - slices.reduce((sum, slice) => sum + slice.amount, 0);
          if (unassigned > 0) {
            slices.push({
              label: 'Sin gestor identificado',
              amount: unassigned,
              hoverValue: `${formatInteger(unassigned)} tareas`,
            });
          }

          return (
            <ProjectShareChart
              key={key}
              title={label}
              subtitle="Cuota del resultado global del corte por gestor"
              theme={color}
              large
              slices={slices}
            />
          );
        })}
        <ProjectShareChart
          title="Horas de gestión GPI"
          subtitle="Cuota de horas medidas entre los gestores identificados"
          theme="purple"
          unit="hours"
          large
          slices={managers.map((row) => ({
            label: row.label,
            amount: row.hours_total,
            hoverValue: row.hours.sample ? `${hours(row.hours.median)} mediana` : '—',
          }))}
        />
      </div>
    </div>
  );
}
