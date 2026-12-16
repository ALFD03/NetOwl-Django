import { Layers, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';

import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import {
  ActionMessage,
  Button,
  DataTable,
  IconButton,
  Modal,
  ModalFooter,
  NeonContainer,
  SelectMenu,
  TextField,
} from '@/shared/ui';

import { saveStage } from '../lib/catalogApi';
import type { ProjectStageOptions, StageDraft } from '../types';

interface Props extends ProjectStageOptions {
  rows: StageDraft[];
  title: string;
  allowCreate?: boolean;
}

const EMPTY_STAGE: StageDraft = {
  project: 'installations',
  external_id: 0,
  name: '',
  role: 'open',
};

export function ProjectStageList({ projects, stage_roles, rows, title, allowCreate }: Props) {
  const [editor, setEditor] = useState<{ draft: StageDraft; existing: boolean } | null>(null);
  const stage = editor?.draft;
  const action = useAsyncAction(saveStage, {
    successMessage: (result) => result.message,
    errorMessage: 'No se pudo guardar la etapa.',
  });
  const edit = (draft: StageDraft, existing: boolean) => {
    action.reset();
    setEditor({ draft, existing });
  };
  const change = (patch: Partial<StageDraft>) =>
    setEditor((current) => current && { ...current, draft: { ...current.draft, ...patch } });
  const close = () => {
    if (!action.isPending) setEditor(null);
  };
  const projectLabel = (project: string) =>
    projects.find((option) => option.value === project)?.label ?? project;

  return (
    <>
      <NeonContainer
        title={title}
        icon={<Layers className="h-5 w-5" />}
        theme="blue"
        noPadding
        headerAction={
          allowCreate && (
            <Button
              size="sm"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => edit(EMPTY_STAGE, false)}
            >
              Nueva etapa
            </Button>
          )
        }
      >
        <DataTable
          data={rows}
          rowKey={(row) => `${row.project}/${row.external_id}`}
          searchable
          searchPlaceholder="Buscar por ID o nombre…"
          emptyMessage="Sin etapas en esta lista."
          scrollClassName="max-h-[60vh]"
          columns={[
            { header: 'ID de Odoo', accessor: 'external_id', sticky: true },
            {
              header: 'Etapa',
              accessor: (row) => row.name || 'Por descubrir',
              sortKey: 'name',
            },
            {
              header: 'Actividad',
              accessor: (row) => projectLabel(row.project),
              sortKey: 'project',
              filterable: true,
              filterValue: (row) => projectLabel(row.project),
            },
            {
              header: 'Tipo de etapa',
              accessor: (row) =>
                row.name ? stage_roles.find((option) => option.value === row.role)?.label : '—',
            },
            {
              header: 'Acciones',
              align: 'right',
              accessor: (row) => (
                <IconButton
                  icon={<Pencil />}
                  label={`${row.name ? 'Editar' : 'Clasificar'} etapa ${row.external_id}`}
                  onClick={() => edit(row, true)}
                />
              ),
            },
          ]}
        />
      </NeonContainer>

      <ActionMessage status={action.status} />
      <Modal
        isOpen={Boolean(stage)}
        onClose={close}
        title="Clasificación de etapa"
        size="md"
        theme="blue"
      >
        {stage && editor && (
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              const name =
                stage.name.trim() || (stage.role === 'ignore' ? `Etapa ${stage.external_id}` : '');
              if (await action.run({ ...stage, name })) setEditor(null);
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {editor.existing ? (
                <TextField label="Actividad" value={projectLabel(stage.project)} readOnly />
              ) : (
                <div>
                  <span className="mb-2 block text-xs font-semibold text-slate-300">Actividad</span>
                  <SelectMenu
                    aria-label="Actividad"
                    options={projects}
                    value={stage.project}
                    onChange={(project) => change({ project })}
                  />
                </div>
              )}
              <TextField
                label="ID de Odoo"
                type="number"
                min={1}
                max={2147483647}
                required
                readOnly={editor.existing}
                value={stage.external_id || ''}
                onChange={(event) => change({ external_id: Number(event.target.value) })}
              />
            </div>
            <TextField
              label="Nombre de la etapa"
              required={stage.role !== 'ignore'}
              maxLength={160}
              value={stage.name}
              onChange={(event) => change({ name: event.target.value })}
            />
            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-300">Tipo de etapa</span>
              <SelectMenu
                aria-label="Tipo de etapa"
                options={stage_roles}
                value={stage.role}
                onChange={(role) => change({ role })}
              />
            </div>
            <ModalFooter onCancel={close}>
              <Button type="submit" disabled={stage.external_id <= 0} isLoading={action.isPending}>
                Guardar etapa
              </Button>
            </ModalFooter>
          </form>
        )}
      </Modal>
    </>
  );
}
