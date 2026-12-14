import { ProjectTags } from '@/features/project/components/ProjectTags';
import type { ProjectTagNotificationsProps } from '@/features/project/types';
import { AppLayout } from '@/shared/layout/AppLayout';
import { NotificationTabs } from '@/shared/layout/NotificationTabs';

export default function ProjectTagNotifications({
  tag_roles,
  tags,
  detected_tags,
}: ProjectTagNotificationsProps) {
  return (
    <AppLayout subpage="Etiquetas" toolbar={<NotificationTabs active="etiquetas" />}>
      <ProjectTags
        tagRoles={tag_roles}
        sections={[
          { key: 'pending', label: 'Por descubrir', rows: detected_tags },
          { key: 'ignored', label: 'Ignoradas', rows: tags.filter((tag) => tag.role === 'ignore') },
        ]}
      />
    </AppLayout>
  );
}
