import { ProjectCatalogView } from '@/features/project';
import type { ProjectCatalogProps } from '@/features/project/types';
import { AppLayout } from '@/shared/layout/AppLayout';
import { NotificationTabs } from '@/shared/layout/NotificationTabs';

export default function ProjectCatalog(props: ProjectCatalogProps) {
  return (
    <AppLayout subpage="Etapas" toolbar={<NotificationTabs active="etapas" />}>
      <ProjectCatalogView {...props} />
    </AppLayout>
  );
}
