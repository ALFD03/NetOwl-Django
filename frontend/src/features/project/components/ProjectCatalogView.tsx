import { useState } from 'react';

import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { apiClient } from '@/shared/lib/api/client';
import { DataTable } from '@/shared/ui/data/DataTable';
import { ActionMessage } from '@/shared/ui/feedback/ActionMessage';
import { FilterField, FILTER_TRIGGER_CLASS } from '@/shared/ui/inputs/FilterField';
import { SelectMenu } from '@/shared/ui/inputs/SelectMenu';
import { TextField } from '@/shared/ui/inputs/TextField';
import { Button } from '@/shared/ui/primitives/Button';
import { Panel } from '@/shared/ui/surfaces/Panel';

import type { ProjectCatalogProps, StageDraft, TagEntry } from '../types';

const EMPTY_STAGE: StageDraft = {
  project: 'installations',
  external_id: 0,
  name: '',
  role: 'open',
};
const EMPTY_TAG: TagEntry = { name: '', role: 'manager' };
const saveStage = async (stage: StageDraft) =>
  (await apiClient.post<{ message: string }>('/api/project/catalog/stages/', stage)).data;
const saveTag = async (tag: TagEntry) =>
  (await apiClient.post<{ message: string }>('/api/project/catalog/tags/', tag)).data;

export function ProjectCatalogView({
  projects,
  stage_roles,
  tag_roles,
  stages,
  tags,
}: ProjectCatalogProps) {
  const [stage, setStage] = useState(EMPTY_STAGE);
  const [tag, setTag] = useState(EMPTY_TAG);
  const stageAction = useAsyncAction(saveStage, {
    successMessage: (result) => result.message,
    errorMessage: 'No se pudo guardar la etapa.',
  });
  const tagAction = useAsyncAction(saveTag, {
    successMessage: (result) => result.message,
    errorMessage: 'No se pudo guardar la etiqueta.',
  });

  return (
    <div className="space-y-6">
      <Panel
        title="Etapas de Odoo"
        description="El ID corresponde al que aparece en «Tiempo del estado». Hecho y Cancelado son etapas terminales."
      >
        <form
          className="mb-5 space-y-3"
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
            <FilterField label="Función">
              <SelectMenu
                aria-label="Función de la etapa"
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
              header: 'Función',
              accessor: (row) => stage_roles.find((option) => option.value === row.role)?.label,
            },
            { header: 'Terminal', accessor: (row) => (row.terminal ? 'Sí' : 'No') },
            {
              header: 'Acción',
              accessor: (row) => (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={stageAction.isPending}
                  aria-label={`Editar etapa ${row.name}`}
                  onClick={() => {
                    stageAction.reset();
                    setStage(row);
                  }}
                >
                  Editar
                </Button>
              ),
            },
          ]}
        />
      </Panel>
      <Panel
        title="Etiquetas de Odoo"
        description="Registra los nombres de gestores y los motivos tal como aparecen en el export. Usa «Ignorar» para descartar una etiqueta."
      >
        <form
          className="mb-5 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const result = await tagAction.run(tag);
            if (result) setTag(EMPTY_TAG);
          }}
        >
          <div className="grid items-end gap-3 sm:grid-cols-2">
            <TextField
              label="Nombre de la etiqueta"
              required
              maxLength={160}
              value={tag.name}
              onChange={(event) => setTag({ ...tag, name: event.target.value })}
            />
            <FilterField label="Clasificación">
              <SelectMenu
                aria-label="Clasificación de la etiqueta"
                className={FILTER_TRIGGER_CLASS}
                options={tag_roles}
                value={tag.role}
                onChange={(role) => setTag({ ...tag, role })}
              />
            </FilterField>
          </div>
          <Button type="submit" isLoading={tagAction.isPending}>
            Guardar etiqueta
          </Button>
          <ActionMessage status={tagAction.status} />
        </form>
        <DataTable
          searchable
          data={tags}
          columns={[
            { header: 'Etiqueta', accessor: 'name', sticky: true },
            {
              header: 'Clasificación',
              accessor: (row) => tag_roles.find((option) => option.value === row.role)?.label,
            },
            {
              header: 'Acción',
              accessor: (row) => (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={tagAction.isPending}
                  aria-label={`Editar etiqueta ${row.name}`}
                  onClick={() => {
                    tagAction.reset();
                    setTag(row);
                  }}
                >
                  Editar
                </Button>
              ),
            },
          ]}
        />
      </Panel>
    </div>
  );
}
