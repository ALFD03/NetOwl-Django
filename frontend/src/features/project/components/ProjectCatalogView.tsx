import { useState } from 'react';

import { AppLayout } from '@/shared/layout/AppLayout';
import { ActionBar, ToggleGroup } from '@/shared/ui';

import type { ProjectCatalogProps } from '../types';
import { ProjectStageList } from './ProjectStageList';
import { ProjectTags } from './ProjectTags';

const catalogTabs = [
  { key: 'stages', label: 'Etapas' },
  { key: 'tags', label: 'Etiquetas' },
];

export function ProjectCatalogView({
  projects,
  stage_roles,
  stages,
  tag_roles,
  tags,
}: ProjectCatalogProps) {
  const [section, setSection] = useState('stages');
  return (
    <AppLayout
      toolbar={
        <ActionBar>
          <ToggleGroup activeKey={section} options={catalogTabs} onChange={setSection} />
        </ActionBar>
      }
    >
      {section === 'stages' ? (
        <ProjectStageList
          title="Etapas guardadas"
          rows={stages}
          projects={projects}
          stage_roles={stage_roles}
          allowCreate
        />
      ) : (
        <ProjectTags
          tagRoles={tag_roles}
          allowCreate
          sections={[
            {
              key: 'manager',
              label: 'Gestor GPI',
              rows: tags.filter((tag) => tag.role === 'manager'),
            },
            {
              key: 'reason',
              label: 'Motivo de cancelación',
              rows: tags.filter((tag) => tag.role === 'reason'),
            },
          ]}
        />
      )}
    </AppLayout>
  );
}
