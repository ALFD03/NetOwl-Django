import { useState } from 'react';

import { AppLayout } from '@/shared/layout/AppLayout';
import { NotificationTabs } from '@/shared/layout/NotificationTabs';
import { ActionBar, ToggleGroup } from '@/shared/ui';

import type { ProjectStageNotificationsProps } from '../types';
import { ProjectStageList } from './ProjectStageList';

export function ProjectStageNotificationsView({
  projects,
  stage_roles,
  detected_stages,
  ignored_stages,
}: ProjectStageNotificationsProps) {
  const [view, setView] = useState('pending');
  const pending = view === 'pending';
  return (
    <AppLayout subpage="Etapas" toolbar={<NotificationTabs active="etapas" />}>
      <ActionBar>
        <ToggleGroup
          activeKey={view}
          options={[
            { key: 'pending', label: `Por descubrir (${detected_stages.length})` },
            { key: 'ignored', label: `Ignoradas (${ignored_stages.length})` },
          ]}
          onChange={setView}
        />
      </ActionBar>
      <ProjectStageList
        key={view}
        title={pending ? 'Etapas detectadas en las tareas' : 'Etapas ignoradas'}
        rows={pending ? detected_stages : ignored_stages}
        projects={projects}
        stage_roles={stage_roles}
      />
    </AppLayout>
  );
}
