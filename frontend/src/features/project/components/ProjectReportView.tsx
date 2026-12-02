import { useState } from 'react';

import { BarChart, getHorizontalBarOptions } from '@/shared/charts';
import { useVisit } from '@/shared/page/PageData';
import { DataTable, type Column } from '@/shared/ui/data/DataTable';
import { SummaryStrip } from '@/shared/ui/data/SummaryStrip';
import { EmptyState } from '@/shared/ui/feedback/EmptyState';
import { FilterField, FILTER_TRIGGER_CLASS } from '@/shared/ui/inputs/FilterField';
import { PeriodSelector } from '@/shared/ui/inputs/PeriodSelector';
import { SelectMenu } from '@/shared/ui/inputs/SelectMenu';
import { ToggleGroup } from '@/shared/ui/inputs/ToggleGroup';
import { ActionBar } from '@/shared/ui/surfaces/ActionBar';
import { Panel } from '@/shared/ui/surfaces/Panel';
import { formatInteger, formatTwoDecimals } from '@/shared/utils';

import { useProjectReport } from '../hooks/useProjectReport';
import { ACTIVITIES, DIMENSIONS } from '../options';
import type {
  ActivityReport,
  Dimension,
  DurationStats,
  ProjectKind,
  ProjectReportProps,
  Summary,
} from '../types';

const STAT_FIELDS = [
  ['mean', 'Promedio'],
  ['median', 'Mediana'],
  ['p25', 'P25'],
  ['p75', 'P75'],
  ['min', 'Mínimo'],
  ['max', 'Máximo'],
  ['std', 'Desv. estándar'],
] as const;

type TimeRow = { label: string; stats: DurationStats };
const percent = (value: number) => `${formatTwoDecimals(value)} %`;
const hours = (value: number) =>
  value > 0 && value < 1 / 60
    ? `${formatInteger(Math.round(value * 3600))} s`
    : `${formatTwoDecimals(value)} h`;
const labelFor = (value: string | null) => value ?? 'Sin dato';
const dimensionLabel = (dimension: Dimension) =>
  DIMENSIONS.find((item) => item.value === dimension)?.label;

const TIME_COLUMNS: Column<TimeRow>[] = [
  { header: 'Medida', accessor: 'label', sticky: true },
  {
    header: 'Muestra',
    accessor: (row) => formatInteger(row.stats.sample),
    sortValue: (row) => row.stats.sample,
    align: 'right',
  },
  ...STAT_FIELDS.map(([key, header]): Column<TimeRow> => ({
    header,
    accessor: (row) => (row.stats.sample ? hours(row.stats[key]) : '—'),
    sortValue: (row) => (row.stats.sample ? row.stats[key] : -1),
    align: 'right',
  })),
  {
    header: 'Sobre el promedio',
    accessor: (row) => (row.stats.sample ? percent(row.stats.above_mean_rate) : '—'),
    sortValue: (row) => (row.stats.sample ? row.stats.above_mean_rate : -1),
    align: 'right',
  },
];

const compositionOptions = getHorizontalBarOptions(undefined, ' %', 2);

function OutcomeOverview({ summary, activity }: { summary: Summary; activity: ProjectKind }) {
  const done = activity === 'installations' ? 'Instaladas' : 'Finalizadas';
  return (
    <>
      <SummaryStrip
        mono
        columns={4}
        items={[
          { id: 'total', label: 'Tareas del corte', value: formatInteger(summary.total) },
          {
            id: 'done',
            label: done,
            value: percent(summary.done_rate),
            caption: formatInteger(summary.done),
            tone: 'green',
          },
          {
            id: 'cancelled',
            label: 'Canceladas',
            value: percent(summary.cancelled_rate),
            caption: formatInteger(summary.cancelled),
            tone: 'red',
          },
          {
            id: 'pending',
            label: 'Pendientes',
            value: percent(summary.pending_rate),
            caption: formatInteger(summary.pending),
            tone: 'yellow',
          },
        ]}
      />
      <Panel
        title="Composición de cierres"
        description="Porcentaje sobre todas las tareas del corte."
      >
        <BarChart
          className="h-52 w-full"
          options={compositionOptions}
          data={{
            labels: [done, 'Canceladas'],
            datasets: [true, false].map((isNew, index) => ({
              label: isNew ? 'Creadas en el mes' : 'Arrastre',
              data: summary.composition.filter((row) => row.new === isNew).map((row) => row.rate),
              backgroundColor: ['#38bdf8', '#a78bfa'][index],
            })),
          }}
        />
        <DataTable
          data={summary.composition}
          columns={[
            {
              header: 'Resultado',
              accessor: (row) => (row.outcome === 'done' ? done : 'Canceladas'),
            },
            { header: 'Origen', accessor: (row) => (row.new ? 'Del mes' : 'Arrastre') },
            { header: 'Tareas', accessor: 'count', align: 'right' },
            {
              header: 'Tasa',
              accessor: (row) => percent(row.rate),
              sortKey: 'rate',
              align: 'right',
            },
          ]}
          pageSize={0}
        />
      </Panel>
    </>
  );
}

function ProjectTimes({ summary, activity }: { summary: Summary; activity: ProjectKind }) {
  const { durations } = summary;
  return (
    <>
      <Panel
        title="Tiempos de operación"
        description="Horarios corridos. La muestra indica cuántas tareas tienen datos para cada medida."
      >
        <DataTable
          columns={TIME_COLUMNS}
          data={[
            {
              label:
                activity === 'installations'
                  ? 'Tiempo de instalación'
                  : 'Tiempo hasta la finalización',
              stats: durations.completion_hours,
            },
            {
              label: 'Desde la asignación hasta el último cambio de etapa',
              stats: durations.assignment_hours,
            },
            { label: 'Espera en Asignado', stats: durations.waiting_hours },
            { label: 'Gestión en En Progreso', stats: durations.work_hours },
            { label: 'Gestión GPI (En Progreso + Por facturar)', stats: durations.manager_hours },
          ]}
          pageSize={0}
        />
      </Panel>
      <Panel
        title="Tiempo por etapa"
        description="Duraciones declaradas por Odoo en «Tiempo del estado»."
      >
        <DataTable columns={TIME_COLUMNS} data={summary.stages} />
      </Panel>
    </>
  );
}

function ProjectLabels({ report, activity }: { report: ActivityReport; activity: ProjectKind }) {
  const [crew, setCrew] = useState('');
  const { global, crews } = report.cancellation_reasons;
  const reasons = crews.find((item) => JSON.stringify(item.label) === crew) ?? global;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2">
      <Panel
        title="Motivos de cancelación"
        description={`${formatInteger(reasons.unclassified)} tareas canceladas sin motivo clasificado`}
        actions={
          <SelectMenu
            aria-label="Cuadrilla"
            value={crew}
            onChange={setCrew}
            options={[
              { value: '', label: 'Todas las cuadrillas' },
              ...crews.map(({ label }) => ({
                value: JSON.stringify(label),
                label: labelFor(label),
              })),
            ]}
          />
        }
      >
        <DataTable
          data={reasons.items}
          emptyMessage="No hay motivos clasificados."
          columns={[
            { header: 'Motivo', accessor: 'label', sticky: true },
            { header: 'Tareas', accessor: 'count', align: 'right' },
          ]}
        />
      </Panel>
      <Panel
        title="Gestores GPI"
        description={
          activity === 'installations'
            ? 'Tasa de instalación sobre las tareas con gestor identificado.'
            : 'Tasa de finalización sobre las tareas con gestor identificado.'
        }
      >
        <DataTable
          searchable
          data={report.managers}
          emptyMessage="No hay gestores identificados."
          columns={[
            { header: 'Gestor', accessor: 'label', sticky: true },
            { header: 'Tareas', accessor: 'total', align: 'right' },
            { header: 'Finalizadas', accessor: 'done', align: 'right' },
            {
              header: 'Tasa',
              accessor: (row) => percent(row.done_rate),
              sortKey: 'done_rate',
              align: 'right',
            },
            {
              header: 'Gestión acumulada',
              accessor: (row) => (row.hours.sample ? hours(row.hours_total) : '—'),
              sortKey: 'hours_total',
              align: 'right',
            },
          ]}
        />
      </Panel>
    </div>
  );
}

export function ProjectReportView(props: ProjectReportProps) {
  const state = useProjectReport(props);
  const visit = useVisit();
  const { report, summary, activity } = state;

  return (
    <>
      <ActionBar>
        <PeriodSelector
          value={props.period ?? ''}
          options={props.periods}
          onChange={(period) => visit({ period })}
        />
        <ToggleGroup
          options={ACTIVITIES.map(({ value, label }) => ({ key: value, label }))}
          activeKey={activity}
          onChange={(value) => state.selectActivity(value as ProjectKind)}
        />
      </ActionBar>
      {!report?.summary.total || !summary ? (
        <EmptyState
          bordered
          title={
            props.period ? 'No hay tareas para esta actividad' : 'Aún no hay periodos calculados'
          }
          description="Carga los archivos de Proyectos en Importaciones y ejecuta el análisis del mes."
        />
      ) : (
        <div className="min-w-0 space-y-6">
          <ActionBar className="!mb-0">
            <FilterField label="Desglose">
              <SelectMenu
                aria-label="Dimensión"
                className={FILTER_TRIGGER_CLASS}
                value={state.dimension}
                options={[...DIMENSIONS]}
                onChange={(value) => state.selectDimension(value as Dimension)}
              />
            </FilterField>
            <FilterField label={dimensionLabel(state.dimension) ?? 'Grupo'}>
              <SelectMenu
                aria-label="Grupo"
                className={FILTER_TRIGGER_CLASS}
                value={state.group}
                onChange={state.setGroup}
                options={[
                  { value: '', label: 'Todos' },
                  ...state.rows.map(({ label }) => ({
                    value: JSON.stringify(label),
                    label: labelFor(label),
                  })),
                ]}
              />
            </FilterField>
          </ActionBar>
          <OutcomeOverview summary={summary} activity={activity} />
          <Panel title={`Resultados por ${dimensionLabel(state.dimension)?.toLowerCase()}`}>
            <DataTable
              searchable
              data={state.rows}
              columns={[
                {
                  header: dimensionLabel(state.dimension) ?? 'Grupo',
                  accessor: (row) => labelFor(row.label),
                  sticky: true,
                },
                { header: 'Tareas', accessor: 'total', align: 'right' },
                {
                  header: activity === 'installations' ? 'Instaladas' : 'Finalizadas',
                  accessor: (row) => percent(row.done_rate),
                  sortKey: 'done_rate',
                  align: 'right',
                },
                {
                  header: 'Canceladas',
                  accessor: (row) => percent(row.cancelled_rate),
                  sortKey: 'cancelled_rate',
                  align: 'right',
                },
                {
                  header: 'Pendientes',
                  accessor: (row) => percent(row.pending_rate),
                  sortKey: 'pending_rate',
                  align: 'right',
                },
                {
                  header: 'Promedio hasta finalizar',
                  accessor: (row) =>
                    row.durations.completion_hours.sample
                      ? hours(row.durations.completion_hours.mean)
                      : '—',
                  sortValue: (row) => row.durations.completion_hours.mean,
                  align: 'right',
                },
              ]}
            />
          </Panel>
          <ProjectTimes summary={summary} activity={activity} />
          <ProjectLabels report={report} activity={activity} key={`${activity}/${props.period}`} />
        </div>
      )}
    </>
  );
}
