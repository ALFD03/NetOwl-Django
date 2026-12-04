import { useState } from 'react';

import { EmptyState, FilterField, FILTER_TRIGGER_CLASS, SelectMenu } from '@/shared/ui';

import { dimensionOptions } from '../options';
import type { ProjectDimension, ProjectMonthlyReport } from '../types';
import { ProjectClosureComposition } from './ProjectClosureComposition';
import { DimensionTable } from './ProjectDimensionTable';
import { DurationTables } from './ProjectDurations';
import { ResultCards } from './ProjectResults';

interface Props {
  period: string;
  report?: ProjectMonthlyReport;
  doneLabel: string;
}

export function ProjectMonthDetail({ period, report, doneLabel }: Props) {
  const [dimension, setDimension] = useState<ProjectDimension>('site');
  const dimensionLabel = dimensionOptions.find(({ value }) => value === dimension)?.label ?? '';
  return (
    <section className="space-y-4">
      {report && report.summary.total > 0 ? (
        <>
          <ResultCards summary={report.summary} doneLabel={doneLabel} />
          <ProjectClosureComposition
            composition={report.summary.composition}
            doneLabel={doneLabel}
            subtitle="Porcentaje sobre todas las tareas del corte"
          />
          <DurationTables summary={report.summary} />
          <FilterField label="Dimensión">
            <SelectMenu
              aria-label="Dimensión"
              className={FILTER_TRIGGER_CLASS}
              value={dimension}
              options={dimensionOptions}
              onChange={(next) => setDimension(next as ProjectDimension)}
            />
          </FilterField>
          <DimensionTable
            key={dimension}
            groups={report.dimensions[dimension]}
            dimensionLabel={dimensionLabel}
            doneLabel={doneLabel}
            period={period}
            stages={report.summary.stages}
          />
        </>
      ) : (
        <EmptyState bordered title="Sin tareas para esta actividad en el corte" />
      )}
    </section>
  );
}
