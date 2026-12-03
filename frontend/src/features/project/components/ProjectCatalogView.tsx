import { Layers, Pencil } from 'lucide-react';
import { useState } from 'react';

import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { apiClient } from '@/shared/lib/api/client';
import {
  ActionMessage,
  Button,
  DataTable,
  FilterField,
  FILTER_TRIGGER_CLASS,
  IconButton,
  NeonContainer,
  SelectMenu,
  TextField,
} from '@/shared/ui';

import type { ProjectCatalogProps, StageDraft } from '../types';

const EMPTY_STAGE: StageDraft = {
  project: 'installations',
  external_id: 0,
  name: '',
  role: 'open',
};
const saveStage = async (stage: StageDraft) =>
  (await apiClient.post<{ message: string }>('/api/project/catalog/stages/', stage)).data;
export function ProjectCatalogView({ projects, stage_roles, stages }: ProjectCatalogProps) {
  const [stage, setStage] = useState(EMPTY_STAGE);
  const stageAction = useAsyncAction(saveStage, {
    successMessage: (result) => result.message,
    errorMessage: 'No se pudo guardar la etapa.',
  });
  return (
    <div className="space-y-6">
      <NeonContainer
        title="Etapas de Odoo"
        icon={<Layers className="h-5 w-5" />}
        theme="blue"
        noPadding
        subtitle="El ID corresponde al que aparece en «Tiempo del estado». Las terminales marcan un resultado. Las activas mantienen la tarea pendiente."
      >
        <form
          className="space-y-3 border-b border-slate-800 p-4 sm:p-6"
          onSubmit={async (event) => {
            event.preventDefault();
            const result = await stageAction.run(stage);
            if (result) setStage({ ...EMPTY_STAGE, project: stage.project });
          }}
        >
          <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FilterField label="Actividad">
              <SelectMenu
                aria-label="Actividad"
                className={FILTER_TRIGGER_CLASS}
                options={projects}
                value={stage.project}
                onChange={(project) => setStage({ ...EMPTY_STAGE, project })}
              />
            </FilterField>
            <TextField
              label="ID de Odoo"
              type="number"
              min={1}
              max={2147483647}
              required
              value={stage.external_id || ''}
              onChange={(event) => setStage({ ...stage, external_id: Number(event.target.value) })}
            />
            <TextField
              label="Nombre de la etapa"
              required
              maxLength={160}
              value={stage.name}
              onChange={(event) => setStage({ ...stage, name: event.target.value })}
            />
            <FilterField label="Tipo de etapa">
              <SelectMenu
                aria-label="Tipo de etapa"
                className={FILTER_TRIGGER_CLASS}
                options={stage_roles}
                value={stage.role}
                onChange={(role) => setStage({ ...stage, role })}
              />
            </FilterField>
          </div>
          <Button type="submit" isLoading={stageAction.isPending}>
            Guardar etapa
          </Button>
          <ActionMessage status={stageAction.status} />
        </form>
        <DataTable
          data={stages.filter((row) => row.project === stage.project)}
          columns={[
            { header: 'ID de Odoo', accessor: 'external_id' },
            { header: 'Etapa', accessor: 'name', sticky: true },
            {
              header: 'Tipo de etapa',
              accessor: (row) => stage_roles.find((option) => option.value === row.role)?.label,
            },
            {
              header: 'Acción',
              accessor: (row) => (
                <IconButton
                  icon={<Pencil />}
                  disabled={stageAction.isPending}
                  label={`Editar etapa ${row.name}`}
                  onClick={() => {
                    stageAction.reset();
                    setStage(row);
                  }}
                />
              ),
            },
          ]}
        />
      </NeonContainer>
    </div>
  );
}
