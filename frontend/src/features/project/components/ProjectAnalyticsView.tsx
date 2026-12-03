import { useState } from 'react';
import { BarChart3, Clock, List, Users, XCircle } from 'lucide-react';

import { AppLayout } from '@/shared/layout/AppLayout';
import { useVisit } from '@/shared/page/PageData';
import {
  ActionBar,
  EmptyState,
  FilterField,
  FILTER_TRIGGER_CLASS,
  PeriodSelector,
  SectionHeading,
  SelectMenu,
  ToggleGroup,
} from '@/shared/ui';

import { useProjectActivity } from '../hooks/useProjectActivity';
import { activityOptions } from '../options';
import type { ProjectAnalyticsProps, ProjectDimension, ProjectKind } from '../types';
import { CancellationBreakdown, DimensionCharts, ManagerBreakdown } from './ProjectBreakdowns';
import { ProjectClosureComposition } from './ProjectClosureComposition';
import { DimensionTable } from './ProjectDimensionTable';
import { DurationVisuals } from './ProjectDurations';
import { ResultCards } from './ProjectResults';

const dimensionOptions = [
  { value: 'site', label: 'Site' },
  { value: 'zone', label: 'Zona' },
  { value: 'branch', label: 'Sucursal' },
  { value: 'crew', label: 'Cuadrilla' },
] satisfies { value: ProjectDimension; label: string }[];

export function ProjectAnalyticsView({ period, periods, activities }: ProjectAnalyticsProps) {
  const { activity, setActivity, doneLabel } = useProjectActivity(activities);
  const [dimension, setDimension] = useState<ProjectDimension>('site');
  const dimensionLabel = dimensionOptions.find(({ value }) => value === dimension)?.label ?? '';
  const visit = useVisit();
  const report = activities[activity];

  return (
    <AppLayout
      toolbar={
        <ActionBar>
          <ToggleGroup
            options={activityOptions}
            activeKey={activity}
            onChange={(key) => setActivity(key as ProjectKind)}
          />
          {period && (
            <PeriodSelector
              value={period}
              options={periods}
              onChange={(value) => visit({ period: value })}
            />
          )}
          {report && (
            <FilterField label="Dimensión">
              <SelectMenu
                aria-label="Dimensión"
                className={FILTER_TRIGGER_CLASS}
                options={dimensionOptions}
                value={dimension}
                onChange={(value) => setDimension(value as ProjectDimension)}
              />
            </FilterField>
          )}
        </ActionBar>
      }
    >
      <div className="min-w-0 space-y-8">
        {report?.summary.total ? (
          <>
            <section className="space-y-4">
              <SectionHeading
                title="Resultados"
                subtitle="Tareas creadas en el mes y tareas que llegaron abiertas de cortes anteriores"
                icon={<BarChart3 />}
              />
              <ResultCards summary={report.summary} doneLabel={doneLabel} />
              <ProjectClosureComposition
                composition={report.summary.composition}
                doneLabel={doneLabel}
                subtitle="Porcentaje sobre todas las tareas del corte"
              />
            </section>
            <section className="space-y-4">
              <SectionHeading title="Tiempos" icon={<Clock />} accent="blue" />
              <DurationVisuals summary={report.summary} />
            </section>
            <section className="space-y-4">
              <SectionHeading title="Desgloses" icon={<List />} accent="green" />
              <DimensionCharts
                key={`${period}/${activity}/${dimension}`}
                groups={report.dimensions[dimension]}
                dimensionLabel={dimensionLabel}
                doneLabel={doneLabel}
              />
            </section>
            <section className="space-y-4">
              <SectionHeading title="Cancelaciones" icon={<XCircle />} accent="red" />
              <CancellationBreakdown
                key={`${period}/${activity}`}
                reasons={report.cancellation_reasons}
              />
            </section>
            <section className="space-y-4">
              <SectionHeading
                title="Gestión GPI"
                subtitle="La clasificación de gestores se aplica a las tareas pendientes y finalizadas"
                icon={<Users />}
                accent="purple"
              />
              <ManagerBreakdown
                key={`${period}/${activity}`}
                managers={report.managers}
                doneLabel={doneLabel}
                summary={report.summary}
              />
            </section>
            <section className="space-y-4">
              <SectionHeading title="Datos del corte" icon={<List />} accent="slate" />
              <DimensionTable
                key={`${period}/${activity}/${dimension}`}
                groups={report.dimensions[dimension]}
                dimensionLabel={dimensionLabel}
                doneLabel={doneLabel}
                period={period}
                stages={report.summary.stages}
              />
            </section>
          </>
        ) : (
          <EmptyState
            bordered
            title={
              period
                ? 'Sin tareas para esta actividad en el corte'
                : 'Aún no hay periodos calculados'
            }
            description={
              period ? undefined : 'Carga y calcula un periodo desde Importaciones › Proyectos.'
            }
          />
        )}
      </div>
    </AppLayout>
  );
}
