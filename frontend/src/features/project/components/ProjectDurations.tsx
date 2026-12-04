import type { ReactNode } from 'react';
import { CheckCircle2, Clock, HardHat, Hourglass, Layers, Timer, UserRound } from 'lucide-react';

import { DataTable, NeonContainer, type Column } from '@/shared/ui';

import type { DurationStats, ProjectCut, ProjectDuration } from '../types';
import { durationLabel, durationMetrics, ProjectDurationTimeline } from './ProjectAnalyticsCharts';

export const durationMeasures = [
  {
    key: 'completion_hours',
    icon: <CheckCircle2 />,
    label: 'Finalización',
    detail: 'Creación → Hecho',
  },
  {
    key: 'assignment_hours',
    icon: <Timer />,
    label: 'Desde asignación',
    detail: 'Asignación → último cambio al corte',
  },
  { key: 'waiting_hours', icon: <Hourglass />, label: 'Espera', detail: 'Asignado' },
  { key: 'work_hours', icon: <HardHat />, label: 'Trabajo de cuadrilla', detail: 'En Progreso' },
  {
    key: 'manager_hours',
    icon: <UserRound />,
    label: 'Gestión GPI',
    detail: 'En Progreso + Por facturar',
  },
] satisfies { key: ProjectDuration; label: string; detail: string; icon: ReactNode }[];

export function durationColumns<T>(
  read: (row: T) => DurationStats | null,
  measure?: string,
): Column<T>[] {
  return durationMetrics.map(([metric, header]) => ({
    header: measure ? `${measure} · ${header}` : header,
    align: 'right',
    sortValue: (row) => {
      const stats = read(row);
      return stats?.sample ? stats[metric] : -1;
    },
    accessor: (row) => durationLabel(read(row), metric),
  }));
}

export function DurationVisuals({ summary }: { summary: ProjectCut }) {
  return (
    <div className="grid sm:grid-cols-2 min-w-0 items-start gap-4">
      <NeonContainer
        title="Tiempos por etapa"
        icon={<Layers className="h-5 w-5" />}
        theme="slate"
        noPadding
      >
        <ul>
          {summary.stages.map(({ id, label, stats }) => (
            <ProjectDurationTimeline
              key={id}
              title={label}
              icon={<Layers className="h-5 w-5" />}
              stats={stats}
              theme="slate"
            />
          ))}
        </ul>
      </NeonContainer>
      <NeonContainer
        title="Tiempos operativos"
        icon={<Clock className="h-5 w-5" />}
        theme="blue"
        noPadding
      >
        <ul>
          {durationMeasures.map(({ key, label, detail, icon }) => (
            <ProjectDurationTimeline
              key={key}
              title={label}
              detail={detail}
              icon={icon}
              stats={summary.durations[key]}
              theme="blue"
            />
          ))}
        </ul>
      </NeonContainer>
    </div>
  );
}

export function DurationTables({ summary }: { summary: ProjectCut }) {
  const measures = durationMeasures.map((measure) => ({
    ...measure,
    stats: summary.durations[measure.key],
  }));
  return (
    <div className="space-y-4">
      <NeonContainer
        title="Tiempos operativos"
        subtitle="Horas corridas por tarea con duración disponible"
        icon={<Clock className="h-5 w-5" />}
        theme="blue"
        noPadding
      >
        <DataTable
          data={measures}
          columns={[
            {
              header: 'Medida',
              accessor: (row) => (
                <>
                  <span className="block font-semibold">{row.label}</span>
                  <span className="text-xs text-slate-400">{row.detail}</span>
                </>
              ),
              sortKey: 'label',
              sticky: true,
            },
            ...durationColumns<(typeof measures)[number]>((row) => row.stats),
          ]}
        />
      </NeonContainer>
      <NeonContainer
        title="Tiempos por etapa"
        subtitle="Horas registradas en Tiempo del estado de Odoo"
        icon={<Layers className="h-5 w-5" />}
        theme="slate"
        noPadding
      >
        <DataTable
          data={summary.stages}
          columns={[
            { header: 'Etapa', accessor: 'label', sticky: true },
            ...durationColumns<ProjectCut['stages'][number]>((row) => row.stats),
          ]}
        />
      </NeonContainer>
    </div>
  );
}
