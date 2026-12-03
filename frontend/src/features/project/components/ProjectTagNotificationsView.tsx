import { useState } from 'react';
import { EyeOff, Pencil, Plus, Tags, X } from 'lucide-react';

import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { AppLayout } from '@/shared/layout/AppLayout';
import { NotificationTabs } from '@/shared/layout/NotificationTabs';
import { apiClient } from '@/shared/lib/api/client';
import {
  ActionBar,
  ActionMessage,
  Badge,
  Button,
  DataTable,
  FilterField,
  FILTER_TRIGGER_CLASS,
  IconButton,
  Modal,
  NeonContainer,
  SelectMenu,
  TextField,
  ToggleGroup,
  type Column,
} from '@/shared/ui';

import type { ProjectTagNotificationsProps, TagEntry } from '../types';

const saveRules = async (tags: TagEntry[]) =>
  (await apiClient.post<{ message: string }>('/api/project/catalog/tags/batch/', { tags })).data;

type TagView = 'pending' | 'registered' | 'ignored';

interface TagRow {
  name: string;
  role: string | null;
  detected_label?: string;
  review?: boolean;
}

function TagList({
  rows,
  title,
  tagRoles,
  onEdit,
}: {
  rows: TagRow[];
  title: string;
  tagRoles: ProjectTagNotificationsProps['tag_roles'];
  onEdit: (tag: TagEntry) => void;
}) {
  const [selection, setSelection] = useState<ReadonlySet<string>>(new Set());
  const [role, setRole] = useState('');
  const action = useAsyncAction(saveRules, {
    successMessage: (result) => result.message,
    errorMessage: 'No se pudieron guardar las reglas.',
  });
  const selectedRows = rows.filter(({ name }) => selection.has(name));
  const selectedNames = new Set(selectedRows.map(({ name }) => name));
  const suggestedRoles = new Set(selectedRows.map((row) => row.role));
  const selectedRole = role || (suggestedRoles.size === 1 ? (selectedRows[0]?.role ?? '') : '');
  const roleLabel = (value: string | null) =>
    tagRoles.find((option) => option.value === value)?.label ?? 'Sin clasificar';
  const updateSelection = (next: ReadonlySet<string>) => {
    setSelection(next);
    if (next.size === 0) setRole('');
  };
  const save = async (value: string) => {
    if (!value || !selectedRows.length) return;
    if (await action.run(selectedRows.map(({ name }) => ({ name, role: value })))) {
      updateSelection(new Set());
    }
  };
  const columns: Column<TagRow>[] = [
    { header: 'Etiqueta de Odoo', accessor: 'name', sticky: true },
    {
      header: 'Tipo',
      accessor: (row) => roleLabel(row.role),
      filterable: true,
      filterValue: (row) => roleLabel(row.role),
    },
    {
      header: 'Nombre detectado',
      accessor: (row) =>
        row.detected_label && row.detected_label !== row.name ? row.detected_label : '—',
    },
    {
      header: 'Estado',
      accessor: (row) => (
        <Badge tone={row.review ? 'yellow' : row.role === 'ignore' ? 'slate' : 'blue'}>
          {row.review
            ? 'Revisar'
            : row.detected_label
              ? 'Detección automática'
              : row.role === 'ignore'
                ? 'Ignorada'
                : 'Registrada'}
        </Badge>
      ),
    },
    {
      header: 'Acciones',
      align: 'right',
      accessor: (row) => (
        <div className="flex justify-end gap-2">
          <IconButton
            icon={<Pencil />}
            label={`Clasificar ${row.name}`}
            disabled={action.isPending}
            onClick={() => onEdit({ name: row.name, role: row.role ?? '' })}
          />
          {(row.detected_label || row.role !== 'ignore') && (
            <IconButton
              icon={<EyeOff />}
              label={`Ignorar ${row.name}`}
              disabled={action.isPending}
              onClick={() => void action.run([{ name: row.name, role: 'ignore' }])}
            />
          )}
        </div>
      ),
    },
  ];
  return (
    <NeonContainer
      title={title}
      theme="blue"
      icon={<Tags className="h-5 w-5" />}
      noPadding
      headerAction={
        <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => onEdit(EMPTY_RULE)}>
          Nueva regla
        </Button>
      }
    >
      <div className="border-b border-slate-800 p-4">
        {selectedNames.size ? (
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone="green">{selectedNames.size} seleccionadas</Badge>
            <FilterField label="Clasificar como">
              <SelectMenu
                aria-label="Clasificar como"
                className={FILTER_TRIGGER_CLASS}
                value={selectedRole}
                options={tagRoles}
                onChange={setRole}
              />
            </FilterField>
            <Button
              size="sm"
              disabled={!selectedRole}
              isLoading={action.isPending}
              onClick={() => void save(selectedRole)}
            >
              Guardar selección
            </Button>
            <Button
              size="sm"
              variant="outline"
              icon={<EyeOff className="h-4 w-4" />}
              disabled={action.isPending}
              onClick={() => void save('ignore')}
            >
              Ignorar selección
            </Button>
            <IconButton
              icon={<X />}
              label="Limpiar selección"
              onClick={() => updateSelection(new Set())}
            />
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            Marca las casillas para clasificar varias etiquetas. La casilla de la cabecera
            selecciona todas las filtradas.
          </p>
        )}
        <ActionMessage status={action.status} />
      </div>
      <DataTable
        data={rows}
        columns={columns}
        searchable
        searchPlaceholder="Buscar etiqueta..."
        emptyMessage="Sin etiquetas en esta lista."
        scrollClassName="max-h-[60vh]"
        selection={{
          rowKey: (row) => row.name,
          selected: selectedNames,
          onChange: updateSelection,
          keep: true,
        }}
      />
    </NeonContainer>
  );
}

const EMPTY_RULE: TagEntry = { name: '', role: '' };

export function ProjectTagNotificationsView({
  tag_roles,
  tags,
  detected_tags,
}: ProjectTagNotificationsProps) {
  const [view, setView] = useState<TagView>('pending');
  const [draft, setDraft] = useState<TagEntry | null>(null);
  const action = useAsyncAction(saveRules, {
    successMessage: (result) => result.message,
    errorMessage: 'No se pudo guardar la regla.',
  });
  const lists = {
    pending: { label: 'Por registrar', rows: detected_tags },
    registered: { label: 'Registradas', rows: tags.filter(({ role }) => role !== 'ignore') },
    ignored: { label: 'Ignoradas', rows: tags.filter(({ role }) => role === 'ignore') },
  };
  const current = lists[view];

  return (
    <AppLayout
      subpage="Etiquetas"
      toolbar={
        <>
          <NotificationTabs active="etiquetas" />
          <ActionBar>
            <ToggleGroup
              activeKey={view}
              options={Object.entries(lists).map(([key, { label, rows }]) => ({
                key,
                label: `${label} (${rows.length})`,
              }))}
              onChange={(key) => setView(key as TagView)}
            />
          </ActionBar>
        </>
      }
    >
      <TagList
        key={view}
        rows={current.rows}
        title={`Etiquetas · ${current.label}`}
        tagRoles={tag_roles}
        onEdit={(tag) => {
          action.reset();
          setDraft(tag);
        }}
      />
      <Modal
        isOpen={draft !== null}
        onClose={() => setDraft(null)}
        title="Regla de etiqueta"
        size="md"
      >
        {draft && (
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              if (draft.role && (await action.run([draft]))) setDraft(null);
            }}
          >
            <TextField
              label="Etiqueta tal como aparece en Odoo"
              required
              maxLength={160}
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            />
            <FilterField label="Tipo">
              <SelectMenu
                aria-label="Tipo de etiqueta"
                className={FILTER_TRIGGER_CLASS}
                value={draft.role}
                options={tag_roles}
                onChange={(role) => setDraft({ ...draft, role })}
              />
            </FilterField>
            <ActionMessage status={action.status} />
            <Button type="submit" disabled={!draft.role} isLoading={action.isPending}>
              Guardar regla
            </Button>
          </form>
        )}
      </Modal>
    </AppLayout>
  );
}
