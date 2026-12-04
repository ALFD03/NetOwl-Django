import { useMemo, useState } from 'react';
import { Search, Table2 } from 'lucide-react';

import { DataTable, IconButton, Modal, NeonContainer, type Column } from '@/shared/ui';
import { formatInteger, formatPeriodLabel } from '@/shared/utils';

import type { ProjectCut, ProjectGroup } from '../types';
import { percent } from './ProjectAnalyticsCharts';
import { ProjectClosureComposition } from './ProjectClosureComposition';
import { durationColumns, durationMeasures, DurationTables } from './ProjectDurations';
import { groupLabel, resultColumns, ResultCards } from './ProjectResults';

const closureTypes = [
  { outcome: 'done', current: true },
  { outcome: 'done', current: false },
  { outcome: 'cancelled', current: true },
  { outcome: 'cancelled', current: false },
] as const;

export function DimensionTable({
  groups,
  dimensionLabel,
  doneLabel,
  period,
  stages,
}: {
  groups: ProjectGroup[];
  dimensionLabel: string;
  doneLabel: string;
  period: string | null;
  stages: ProjectCut['stages'];
}) {
  const [selectedLabel, setSelectedLabel] = useState<string | null | undefined>(undefined);
  const selected = groups.find(({ label }) => label === selectedLabel);
  const rows = useMemo(
    () =>
      groups.map((row) => ({
        ...row,
        stageStats: new Map(row.stages.map(({ id, stats }) => [id, stats])),
      })),
    [groups],
  );
  type Row = (typeof rows)[number];
  const closures = closureTypes.flatMap(({ outcome, current }): Column<Row>[] => {
    const label = `${outcome === 'done' ? doneLabel : 'Canceladas'} ${current ? 'del mes' : 'de arrastre'}`;
    const read = (row: Row) =>
      row.composition.find((entry) => entry.outcome === outcome && entry.new === current);
    return [
      {
        header: label,
        accessor: (row) => formatInteger(read(row)?.count ?? 0),
        sortValue: (row) => read(row)?.count ?? 0,
        align: 'right',
      },
      {
        header: `% ${label.toLowerCase()}`,
        accessor: (row) => percent(read(row)?.rate ?? 0),
        sortValue: (row) => read(row)?.rate ?? 0,
        align: 'right',
      },
    ];
  });

  return (
    <>
      <NeonContainer
        title={`Detalle por ${dimensionLabel.toLowerCase()}`}
        subtitle={`${rows.length} ${rows.length === 1 ? 'registro' : 'registros'}${period ? ` · Periodo ${formatPeriodLabel(period)}` : ''}`}
        icon={<Table2 className="h-5 w-5" />}
        theme="slate"
        noPadding
      >
        <DataTable
          data={rows}
          searchable
          searchPlaceholder={`Buscar ${dimensionLabel.toLowerCase()}...`}
          emptyMessage="Sin datos para esta dimensión en el corte."
          scrollClassName="max-h-[550px]"
          columns={[
            {
              header: dimensionLabel,
              accessor: groupLabel,
              sortValue: groupLabel,
              className: 'min-w-32',
              sticky: true,
            },
            {
              header: 'Detalle',
              align: 'right',
              accessor: (row) => (
                <IconButton
                  icon={<Search />}
                  label={`Ver detalle de ${groupLabel(row)}`}
                  onClick={() => setSelectedLabel(row.label)}
                />
              ),
            },
            ...resultColumns<Row>(doneLabel),
            ...closures,
            ...durationMeasures.flatMap(({ key, label }) =>
              durationColumns<Row>((row) => row.durations[key], label),
            ),
            ...stages.flatMap(({ id, label }) =>
              durationColumns<Row>((row) => row.stageStats.get(id) ?? null, `Etapa ${label}`),
            ),
          ]}
        />
      </NeonContainer>
      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelectedLabel(undefined)}
        title={selected ? groupLabel(selected) : dimensionLabel}
        subtitle={dimensionLabel}
        size="wide"
        theme="green"
      >
        {selected && (
          <div className="space-y-4">
            <ResultCards summary={selected} doneLabel={doneLabel} />
            <ProjectClosureComposition
              composition={selected.composition}
              doneLabel={doneLabel}
              subtitle="Porcentaje sobre todas las tareas del corte"
            />
            <DurationTables summary={selected} />
          </div>
        )}
      </Modal>
    </>
  );
}
